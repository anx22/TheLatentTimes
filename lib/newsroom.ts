import {records,type Release,type ReviewRecord} from "./proof"
import { canonical, domain, roles, visible, type Desk, type EventLine, type Story } from "./paper"

export const actions = {
  disclosure: "Draft selection updated",
  source: "Source received",
  draft: "Draft saved",
  revision: "Copy revised",
  picture: "Picture decision recorded",
  styled: "Style review filed",
  checked: "Source check filed",
  edited: "Copy review filed",
  assessment: "Final assessment filed",
  approved: "Signed off",
  published: "Published",
  reopened: "Revision opened",
  hold: "Story held",
  resumed: "Back in conference",
  decision: "Decision requested",
  resolved: "Decision recorded",
}

export type Action = keyof typeof actions
export type RevisionSummary = { headline: boolean; deck: boolean; paragraphs: number }
export type PublicEvent = Pick<EventLine, "role" | "at" | "action" | "revisionSummary">
export type Activity = PublicEvent & { at: string; storyId?: string; count: number }
export type PublicFile = {
  id: string
  title: string
  original?: string
  date: string
  reconstructed: boolean
  releases: Release[]
  reviews: ReviewRecord[]
  log: PublicEvent[]
  edition: {
    sources: string[]
    claims: number
    paragraphs: number
    deck: string
    format: string
    illustrated: boolean
  }
}
export type Newsroom = {
  stories: PublicFile[]
  activity: Activity[]
  automatic: boolean
  held: number
  open: number
}

function publicEvent(event: EventLine): PublicEvent[] {
  if (!Number.isInteger(event.role) || !roles[event.role]) return []
  const at = event.at && Number.isFinite(Date.parse(event.at)) ? new Date(event.at).toISOString() : undefined
  const action = event.action && Object.hasOwn(actions, event.action) ? event.action : undefined
  const summary = event.revisionSummary
  const revisionSummary =
    action === "revision" && summary && Number.isInteger(summary.paragraphs)
      ? { headline: Boolean(summary.headline), deck: Boolean(summary.deck), paragraphs: summary.paragraphs }
      : undefined
  return [{ role: event.role, at, action, revisionSummary }]
}

// A history entry contains the copy immediately before the edit at its timestamp.
// Recover older milestones only from exact matches with stored records.
export function publicationLog(story: Story): PublicEvent[] {
  const versions = [...(story.history || [])].reverse()
  return story.log.flatMap((entry) => {
    const [event] = publicEvent(entry)
    if (!event || story.reconstructed || !event.at) return event ? [event] : []
    if (event.action) return [event]
    const beforeIndex = versions.findIndex((version) => version.at === entry.at)
    if (beforeIndex >= 0) {
      const before = versions[beforeIndex]
      const after = versions[beforeIndex + 1] || story
      const length = Math.max(before.paragraphs.length, after.paragraphs.length)
      let paragraphs = 0
      for (let i = 0; i < length; i++) {
        if (before.paragraphs[i] !== after.paragraphs[i]) paragraphs++
      }
      const headline = before.title !== after.title
      const deck = before.deck !== after.deck
      if (headline || deck || paragraphs) {
        return [{ ...event, action: "revision" as const, revisionSummary: { headline, deck, paragraphs } }]
      }
    }
    const receipt = entry.role === 3 ? story.reviewReceipts?.reporting : story.reviewReceipts?.copy
    if (
      (entry.role === 3 || entry.role === 5) &&
      receipt &&
      entry.body === receipt.reviewer + " · " + receipt.outcome
    ) {
      event.action = entry.role === 3 ? "checked" : "edited"
    } else if (entry.role === 5 && story.proof && entry.body === story.proof) event.action = "approved"
    else if (entry.role === 5 && story.assessment && entry.body === story.review) event.action = "assessment"
    else if (entry.role === 6 && story.pictureDecision && entry.body === story.pictureDecision)
      event.action = "picture"
    return [event]
  })
}

// Only the published version can supply a headline or file identifier.
// Unpublished activity is aggregated per desk and minute, without notes or source data.
export function newsroom({ stories, settings }: Desk): Newsroom {
  const files: PublicFile[] = []
  const activity: Activity[] = []
  const privateEvents = new Map<string, Activity>()
  let held = 0,
    open = 0
  for (const story of stories) {
    if (story.status === "Held") held++
    if (story.status === "In progress") open++
    const published = visible(story)
    if (published?.status === "Published" && published.lang === "en") {
      const log = publicationLog(published)
      const reconstructed = Boolean(published.reconstructed)
      const urls = new Set(published.sources.map((source) => source.url).filter(canonical))
      const edition = {
        sources: [...new Set([...urls].map(domain))],
        claims: published.checks?.filter((check) => urls.has(check.url)).length || 0,
        paragraphs: published.paragraphs.filter((text) => !text.startsWith("##")).length,
        deck: published.deck,
        format: published.format,
        illustrated: Boolean(published.image),
      }
      files.push({
        id: published.id,
        original: published.original,
        title: published.title,
        date: published.date,
        reconstructed,
        releases: published.releases || [],
        reviews: records(published),
        log,
        edition,
      })
      if (!reconstructed) {
        for (const event of log) {
          if (event.at) activity.push({ ...event, at: event.at, storyId: published.id, count: 1 })
        }
      }
    }
    if (story.status === "Published" || story.status === "Archived" || story.reconstructed) continue
    // A reopened story retains its previous history. Only count work on the new version.
    const start = story.live ? story.log.findLastIndex((event) => event.action === "reopened") : 0
    if (start < 0) continue
    for (const event of story.log.slice(start).flatMap(publicEvent)) {
      if (!event.at) continue
      const at = event.at.slice(0, 16) + ":00.000Z"
      const key = at + "/" + event.role
      const bucket = privateEvents.get(key)
      if (bucket) bucket.count++
      else privateEvents.set(key, { role: event.role, at, count: 1 })
    }
  }
  activity.push(...privateEvents.values())
  activity.sort((a, b) => b.at.localeCompare(a.at))
  files.sort(
    (a, b) =>
      Number(a.reconstructed) - Number(b.reconstructed) ||
      (b.log.at(-1)?.at || b.date).localeCompare(a.log.at(-1)?.at || a.date),
  )
  return { stories: files, activity: activity.slice(0, 100), held, open, automatic: settings.auto }
}
