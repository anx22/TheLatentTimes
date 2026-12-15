"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from "lucide-react"
import { actions, type Newsroom, type Activity, type PublicEvent, type PublicFile } from "@/lib/newsroom"
import { roles, stages } from "@/lib/paper"
import { Emblem } from "./emblem"
import "./watch.css"
import {Proof, ProofNav} from "./proof"

const descriptions = [
  "The wire picks up new reports, research papers and tips.",
  "The library traces reports to their origins and groups related leads.",
  "Editors weigh the strongest angles and decide what deserves a story.",
  "Reporters check the evidence and look for facts that could overturn the story.",
  "Writers turn the reporting into a draft and test alternative headlines.",
  "Copy editors check the claims and test the promise of the headline against the text.",
  "The picture desk chooses an illustration or lets the type carry the story.",
  "The press desk records releases, holds and requests for an editor’s decision.",
]
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" })
const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
})
const dateLabel = (iso: string) => calendar.format(new Date(iso))
const eventName = (event: PublicEvent) => (event.action ? actions[event.action] : stages[event.role])

function useNewsroom(paused: boolean) {
  const [data, setData] = useState<Newsroom>()
  const [error, setError] = useState(false)
  const [checked, setChecked] = useState<Date>()
  const [retry, refresh] = useState(0)
  const etag = useRef("")
  useEffect(() => {
    if (paused) return
    let timeout: ReturnType<typeof setTimeout>
    let request: AbortController | undefined
    let failures = 0
    async function read() {
      if (document.hidden || request) return
      const controller = new AbortController()
      request = controller
      try {
        const response = await fetch("/api/desk?watch=1", {
          headers: etag.current ? { "If-None-Match": etag.current } : {},
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
          cache: "no-store",
        })
        if (response.status !== 304) {
          if (!response.ok) throw Error()
          const snapshot: Newsroom = await response.json()
          if (controller.signal.aborted) return
          if (!Array.isArray(snapshot.activity) || !Array.isArray(snapshot.stories)) throw Error()
          etag.current = response.headers.get("etag") || ""
          setData(snapshot)
        }
        if (controller.signal.aborted) return
        setChecked(new Date())
        setError(false)
        failures = 0
      } catch {
        if (controller.signal.aborted) return
        failures++
        setError(true)
      } finally {
        if (!controller.signal.aborted) {
          request = undefined
          timeout = setTimeout(read, Math.min(60000, 15000 * 2 ** failures))
        }
      }
    }
    function stop() {
      clearTimeout(timeout)
      request?.abort()
      request = undefined
    }
    function visibility() {
      stop()
      if (!document.hidden) void read()
    }
    void read()
    document.addEventListener("visibilitychange", visibility)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", visibility)
    }
  }, [paused, retry])
  return { data, error, checked, refresh: () => refresh((n) => n + 1) }
}

function Desks({
  events,
  active,
  select,
  playing = false,
  recordedOnly = false,
}: {
  events: PublicEvent[]
  active?: number
  select: (role: number) => void
  playing?: boolean
  recordedOnly?: boolean
}) {
  const counts = roles.map((_, role) => events.filter((e) => e.role === role).length)
  return (
    <div className={"press-desks" + (playing ? " running" : "")} aria-label="Editorial stations" role="group">
      {roles.map((name, role) => (
        <button
          key={name}
          disabled={recordedOnly && !counts[role]}
          onClick={() => select(role)}
          className={[
            counts[role] ? "visited" : "",
            active === undefined && role === events[0]?.role ? "latest" : "",
          ].join(" ")}
          aria-pressed={active === role}
        >
          <span>
            <Emblem i={role} />
          </span>
          {name}
        </button>
      ))}
    </div>
  )
}

function groupActivity(events: Activity[]) {
  const groups: Activity[][] = []
  for (const event of events) {
    const group = groups.at(-1)
    if (
      group &&
      event.storyId &&
      group[0].storyId === event.storyId &&
      group[0].at.slice(0, 10) === event.at.slice(0, 10)
    ) {
      group.push(event)
    } else groups.push([event])
  }
  return groups
}

function Live({ data }: { data: Newsroom }) {
  const [filter, setFilter] = useState<number>()
  const [limit, extend] = useState(8)
  const list = useRef<HTMLDivElement>(null)
  const latest = data.activity[0]
  const [pinned, pin] = useState<Newsroom>()
  const snapshot = pinned || data
  const showNew = snapshot !== data
  function reset() {
    pin(undefined)
    if (list.current) list.current.scrollTop = 0
  }
  function select(role?: number) {
    setFilter(role === filter ? undefined : role)
    extend(8)
    reset()
  }
  const events = snapshot.activity.filter((event) => filter === undefined || event.role === filter)
  const groups = groupActivity(events)
  const files = new Map(snapshot.stories.map((file) => [file.id, file]))
  const total = snapshot.activity.reduce((sum, event) => sum + event.count, 0)
  return (
    <div className="press-layout">
      <div className="press-machine">
        <div className="press-strip">
          <span>{data.automatic ? "Automatic edition" : "Automation paused"}</span>
          <span>
            {data.open} open · {data.held} on hold
          </span>
        </div>
        <Desks events={data.activity} active={filter} select={select} />
        <div className="press-explain">
          {filter === undefined ? (
            <>
              <div className="press-label">{latest ? "Last recorded activity" : "No recorded activity"}</div>
              {latest && (
                <h2>
                  {stages[latest.role]} <i>{clock.format(new Date(latest.at))} UTC</i>
                </h2>
              )}
              <p>{latest && dateLabel(latest.at) + " · "}Select a desk to explore its recent work.</p>
            </>
          ) : (
            <>
              <button className="press-back" onClick={() => select()}>
                <X size={15} />
                All desks
              </button>
              <h2>{stages[filter]}</h2>
              <p>{descriptions[filter]}</p>
            </>
          )}
        </div>
      </div>
      <div className="press-ledger">
        <div className="press-subhead">
          <h2>{filter === undefined ? "Activity" : roles[filter]}</h2>
          {showNew ? <button onClick={reset}>Show latest ↑</button> : <span>UTC</span>}
        </div>
        <div
          className="press-rows"
          ref={list}
          onScroll={(event) => {
            if (event.currentTarget.scrollTop <= 8) pin(undefined)
            else if (!pinned) pin(data)
          }}
          tabIndex={0}
          aria-label="Recent activity"
          role="region"
        >
          {groups.slice(0, limit).map((group, index) => {
            const event = group[0]
            const file = event.storyId ? files.get(event.storyId) : undefined
            const row = (
              <>
                <time dateTime={event.at}>{clock.format(new Date(event.at))}</time>
                <div>
                  <strong>
                    {eventName(event)}
                    {group.length > 1 && <small> · {group.length} events</small>}
                  </strong>
                  <p>
                    {file
                      ? file.title
                      : event.count === 1
                        ? "Unpublished work"
                        : event.count + " updates on unpublished work"}
                  </p>
                </div>
                {file && <ChevronRight size={17} />}
              </>
            )
            return (
              <div key={[event.at, event.role, event.storyId, index].join("/")}>
                {event.at.slice(0, 10) !== groups[index - 1]?.[0].at.slice(0, 10) && (
                  <div className="press-day">{dateLabel(event.at)}</div>
                )}
                {file ? (
                  <a className="press-row" href={"#watch/" + file.id + "/" + event.at}>
                    {row}
                  </a>
                ) : (
                  <div className="press-row">{row}</div>
                )}
              </div>
            )
          })}
          {!events.length && <p className="press-empty">No recent events at this desk.</p>}
          {limit < groups.length && (
            <button className="press-load" onClick={() => extend(limit + 12)}>
              Show more ↓
            </button>
          )}
        </div>
        <div className="press-footnote">Last {total} events · Unpublished work is grouped by minute.</div>
      </div>
    </div>
  )
}

function gap(previous?: string, current?: string) {
  if (!previous || !current) return ""
  const seconds = Math.round((Date.parse(current) - Date.parse(previous)) / 1000)
  if (seconds <= 0) return ""
  if (seconds < 60) return "+" + seconds + "s"
  if (seconds < 3600) return "+" + Math.floor(seconds / 60) + "m " + (seconds % 60) + "s"
  return "+" + Math.floor(seconds / 3600) + "h " + Math.floor((seconds % 3600) / 60) + "m"
}

function editionDetail(file: PublicFile, event: PublicEvent) {
  const { role, revisionSummary } = event
  if (revisionSummary) {
    const { headline, deck, paragraphs } = revisionSummary
    const changes = [
      headline && "headline",
      deck && "standfirst",
      paragraphs > 0 && paragraphs + (paragraphs === 1 ? " paragraph" : " paragraphs"),
    ].filter(Boolean)
    return "Changed in this revision · " + changes.join(", ")
  }
  if(event.action==="disclosure")return "An editor updated the selection of public draft excerpts."
  if (event.action === "styled") return "The style editor checked the wording, rhythm and image text against the story."
  if (event.action === "checked")
    return "The source checker filed a review of the claims and their supporting evidence."
  if (event.action === "edited")
    return "The copy editor checked the story against the promise of the headline and standfirst."
  if (event.action === "assessment")
    return "The final review covered relevance, evidence, promise, structure and language."
  if (event.action === "approved") return "The reviewed version was cleared for publication."

  const { sources, claims, paragraphs, deck, format, illustrated } = file.edition
  const domains =
    sources.slice(0, 3).join(", ") + (sources.length > 3 ? " and " + (sources.length - 3) + " more" : "")
  switch (role) {
    case 0:
    case 1:
      if (domains) return "Published sources · " + domains
      break
    case 2:
      if (deck) return deck
      break
    case 3:
    case 5:
      if (claims)
        return (
          "Published evidence · " +
          claims +
          " source references across " +
          sources.length +
          (sources.length === 1 ? " domain." : " domains.")
        )
      break
    case 4:
      return "Published text · " + paragraphs + " paragraphs in the final " + format.toLowerCase() + "."
    case 6:
      return illustrated
        ? "The published story includes an illustration."
        : "The published story ran without an illustration."
    case 7:
      return format + " · Published " + dateLabel(file.date)
  }
  return descriptions[role]
}

function StoryFile({ file, eventTime }: { file: PublicFile; eventTime?: string }) {
  const [frame, setFrame] = useState(() =>
    eventTime
      ? Math.max(
          0,
          file.log.findIndex((event) => event.at === eventTime),
        )
      : 0,
  )
  const [playing, play] = useState(false)
  const [speed, pace] = useState(1)
  const list = useRef<HTMLDivElement>(null)
  const end = file.log.length - 1
  const index = Math.min(frame, end)
  const event = file.log[index]
  const timed = !file.reconstructed && file.log.length > 1 && file.log.every((item) => item.at)
  function jump(next: number) {
    play(false)
    setFrame(next)
  }
  useEffect(() => {
    if (!playing || index >= end) return
    const timer = setTimeout(() => {
      setFrame(index + 1)
      if (index + 1 === end) play(false)
    }, 2600 / speed)
    const stop = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener("visibilitychange", stop)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", stop)
    }
  }, [playing, index, end, speed])
  useEffect(() => {
    const box = list.current
    const row = box?.children[index] as HTMLElement | undefined
    if (!box || !row) return
    if (
      row.offsetTop < box.scrollTop ||
      row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight
    ) {
      box.scrollTop = row.offsetTop - box.clientHeight / 2
    }
  }, [index])
  function select(role: number) {
    const next = file.log.findIndex((e, i) => e.role === role && i > index)
    const first = file.log.findIndex((e) => e.role === role)
    if (first >= 0) jump(next >= 0 ? next : first)
  }
  return (
    <>
      <div className="press-file">
        <div className="press-label">
          {file.reconstructed ? "Reconstructed launch notes" : "Story file"} · {dateLabel(file.date)}
        </div>
        <h2>{file.title}</h2>
        <a href={"#read/" + file.id}>
          Read story <ArrowUpRight size={17} />
        </a>
      </div>
      {!file.reconstructed&&<ProofNav view={eventTime} file={file}/>}
      {!file.reconstructed&&eventTime&&(eventTime==="proof"||eventTime==="changes"||eventTime.startsWith("change-"))?<Proof file={file} view={eventTime}/>:event ? (
        <div className="press-layout">
          <div className="press-machine">
            <div className="press-strip">
              <span>{timed ? "Replay · Time compressed" : "Station sequence"}</span>
              <span>
                {index + 1} / {end + 1}
              </span>
            </div>
            <Desks events={file.log} active={event.role} recordedOnly select={select} playing={playing} />
            <div className="press-explain" aria-live="polite">
              <div className="press-label">
                {event.at
                  ? dateLabel(event.at) + " · " + clock.format(new Date(event.at)) + " UTC"
                  : "No timestamp"}{" "}
                {gap(file.log[index - 1]?.at, event.at)}
              </div>
              <h2>{eventName(event)}</h2>
              <p>{editionDetail(file, event)}</p>
              {event.at && file.releases.some(r=>r.at===event.at)&&<a className="proof-jump" href={"#watch/"+file.id+"/change-"+event.at}>Compare wording <ArrowUpRight size={16}/></a>}
            </div>
            <div className="press-controls">
              <button aria-label="Previous event" disabled={!index} onClick={() => jump(index - 1)}>
                <ChevronLeft />
              </button>
              {timed && (
                <button
                  className="press-play"
                  onClick={() => {
                    if (index === end) setFrame(0)
                    play(!playing)
                  }}
                >
                  {playing ? (
                    <Pause size={16} />
                  ) : index === end ? (
                    <RotateCcw size={16} />
                  ) : (
                    <Play size={16} />
                  )}
                  {playing ? "Pause" : index === end ? "Replay" : "Play"}
                </button>
              )}
              <button aria-label="Next event" disabled={index === end} onClick={() => jump(index + 1)}>
                <ChevronRight />
              </button>
              <input
                type="range"
                aria-label="Event number"
                min={1}
                max={end + 1}
                value={index + 1}
                onChange={(e) => jump(Number(e.target.value) - 1)}
              />
              {timed && (
                <button aria-label={"Replay speed " + speed + "×"} onClick={() => pace(speed === 1 ? 2 : 1)}>
                  {speed}×
                </button>
              )}
            </div>
          </div>
          <div className="press-ledger">
            <div className="press-subhead">
              <h2>{timed ? "Sequence" : "Launch notes"}</h2>
              {timed && <span>UTC</span>}
            </div>
            <div className="press-rows" ref={list}>
              {file.log.map((entry, i) => (
                <button
                  className="press-row"
                  key={i}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => jump(i)}
                >
                  <time dateTime={entry.at}>{entry.at ? clock.format(new Date(entry.at)) : "—"}</time>
                  <strong>{eventName(entry)}</strong>
                  <span>{gap(file.log[i - 1]?.at, entry.at)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="press-empty">No station records are available for this story.</p>
      )}
    </>
  )
}

export default function Watch({ id, eventTime }: { id?: string; eventTime?: string }) {
  const [paused, pause] = useState(false)
  const { data, error, checked, refresh } = useNewsroom(paused && !id)
  const file = id ? data?.stories.find((s) => s.id === id || s.original === id) : undefined
  const [expanded, expand] = useState(false)
  const files = data?.stories.filter((s) => s.id !== file?.id && s.log.length > 0) || []
  return (
    <section className="press">
      <div className="press-title">
        <h1>
          Inside the <em>Newsroom</em>
        </h1>
        {id ? (
          <a href="#watch">
            <ArrowLeft size={16} />
            Back to activity
          </a>
        ) : (
          <button
            disabled={!data}
            onClick={() => pause(!paused)}
            aria-label={paused ? "Resume live updates" : "Pause live updates"}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
            {paused
              ? "Updates paused"
              : error
                ? "Updates offline"
                : checked
                  ? "Checked " + clock.format(checked) + " UTC"
                  : "Connecting…"}
          </button>
        )}
      </div>
      {error && (
        <div className="press-error" role="status">
          Updates unavailable. {data && "Showing the last record."}
          <button
            onClick={() => {
              pause(false)
              refresh()
            }}
          >
            Retry
          </button>
        </div>
      )}
      {!data && !error && (
        <p role="status" className="press-empty">
          Opening the newsroom…
        </p>
      )}
      {data &&
        (id ? (
          file ? (
            <StoryFile key={file.id + (eventTime || "")} file={file} eventTime={eventTime} />
          ) : (
            <p className="press-empty">
              This story file is unavailable. <a href="#watch">View activity</a>
            </p>
          )
        ) : (
          <Live data={data} />
        ))}
      {files.length > 0 && (
        <div className="press-files">
          <div className="press-subhead">
            <h2>Story files</h2>
            <span>
              {files.length} {id ? "other " : ""}stories
            </span>
          </div>
          {files.slice(0, expanded ? files.length : 5).map((story) => (
            <a href={"#watch/" + story.id} key={story.id}>
              <time dateTime={story.date}>{dateLabel(story.date)}</time>
              <h3>{story.title}</h3>
              <span>{story.reconstructed ? "Reconstructed" : story.log.length + " events"}</span>
              <ArrowUpRight size={19} />
            </a>
          ))}
          {files.length > 5 && (
            <button className="press-load" onClick={() => expand(!expanded)}>
              {expanded ? "Show fewer ↑" : "All story files ↓"}
            </button>
          )}
        </div>
      )}
      <a className="press-access" href="#newsroom">
        Editor access <ArrowUpRight size={16} />
      </a>
    </section>
  )
}
