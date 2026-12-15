"use client"

import {useState} from "react"
import {ArrowUpRight, Check, ChevronDown, Minus} from "lucide-react"
import type {PublicFile} from "@/lib/newsroom"
import type {Change, ReviewRecord, Release} from "@/lib/proof"
import "./proof.css"

const stamp = (at:string) => new Date(at).toLocaleString("en-GB",{
  timeZone:"UTC",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",second:"2-digit"
}) + " UTC"

// Keep the original spacing and punctuation. Bound work for unusually long paragraphs.
function marked(change:Change) {
  const tokens=(value:string)=>value.match(/[\p{L}\p{M}\p{N}]+|\s+|./gu)||[]
  const a=tokens(change.before), b=tokens(change.after)
  if (a.length*b.length>450000) return [<del key="cut">{change.before}</del>,<ins key="add">{change.after}</ins>]
  const grid=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
    grid[i][j]=a[i]===b[j]?1+grid[i+1][j+1]:Math.max(grid[i+1][j],grid[i][j+1])
  const sameA=new Set<number>(),sameB=new Set<number>()
  let i=0,j=0
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){sameA.add(i++);sameB.add(j++)}
    else if(grid[i+1][j]>=grid[i][j+1])i++
    else j++
  }
  return [a.map((word,k)=>sameA.has(k)?word:<del key={k}>{word}</del>),
    b.map((word,k)=>sameB.has(k)?word:<ins key={k}>{word}</ins>)]
}

function Comparison({change,marks}:{change:Change,marks:boolean}){
  const [before,after]=marks?marked(change):[change.before,change.after]
  return <section className="proof-change">
    <h3>{change.field}</h3>
    <div><small>Before</small>{change.before?before:<em>Added in this edit</em>}</div>
    <div><small>After</small>{change.after?after:<em>Removed in this edit</em>}</div>
  </section>
}

function Editions({file,release}:{file:PublicFile,release:Release}) {
  const [marks,set]=useState(true)
  const list=file.releases.toSorted((a,b)=>a.at.localeCompare(b.at))
  const base="#watch/"+file.id+"/"
  return <>
    <div className="proof-bar">
      <label>Compare <select value={release.at} onChange={e=>location.hash=base+"change-"+e.target.value}>
        {list.map((r,i)=><option key={r.at} value={r.at}>{i+1} · {r.draft?"Draft edit":"Published update"} · {stamp(r.at)}</option>)}
      </select></label>
      <button aria-pressed={marks} onClick={()=>set(!marks)}>{marks?<Check size={16}/>:<Minus size={16}/>}Highlight edits</button>
    </div>
    <div className="proof-note">
      <small>{release.draft?"Selected draft excerpts · superseded":"Published versions"} · {stamp(release.at)}</small>
      <p>{release.note}</p>
      {release.draft&&<span>Drafts may contain errors. Only the published story is current.</span>}
    </div>
    {release.changes.map(change=><Comparison key={change.field} change={change} marks={marks}/>)}
    <a className="proof-jump" href={base+release.at}>Go to this step in the replay <ArrowUpRight size={16}/></a>
  </>
}

function RecordDetails({entry}:{entry:ReviewRecord}) {
  return <div className="proof-body">
    <section>
      <small>01 / Editorial assessment</small>
      <h3>How the story scored</h3>
      {entry.dimensions?<>{Object.entries(entry.dimensions).map(([key,value])=>
        <div className="proof-rating" key={key}>
          <span>{key==="promise"?"Promise kept":key}</span>
          <div aria-hidden>{[1,2,3].map(n=><i key={n} className={n<=value?"filled":""}/>)}</div>
          <b>{value} / 3</b>
        </div>)}
        <p>Each measure must reach 2. A cover also needs 3 for relevance and structure. Scores are editorial judgments.</p></>:<p>No scores on file.</p>}
      <p>{entry.checks} evidence links in the review.</p>
    </section>
    <section>
      <small>02 / Reviewers</small>
      <h3>Who checked the copy?</h3>
      <div className="proof-line">Source check <span>{entry.reporting?stamp(entry.reporting):"No timed receipt"}</span></div>
      {entry.style&&<div className="proof-line">Style review <span>{stamp(entry.style)}</span></div>}
      <div className="proof-line">Copy review <span>{entry.copy?stamp(entry.copy):"No timed receipt"}</span></div>
      <p>{entry.style?"The server checked three distinct signing keys against the same copy and evidence. The desk reports who operated them.":entry.reviewers==="reported"?"The desk reported two distinct agent references. The server checked that they differ. It cannot verify who ran each session.":entry.reviewers==="aliases"?"Two different reviewer names were recorded. There are no separate session references to check.":"Separate review records are incomplete."}</p>
      {entry.version&&<details><summary>Reviewed copy · SHA-256</summary><code>{entry.version}</code></details>}
    </section>
    <section>
      <small>03 / Station guides</small>
      <h3>Which guides were fetched?</h3>
      {entry.modules.length?<>{entry.modules.map(m=><details key={m.name}>
        <summary><span>{m.name.replaceAll("-"," ")}</span>{stamp(m.at)} <ChevronDown size={16}/></summary>
        <code>SHA-256 · {m.digest}</code>
      </details>)}
      <p>The server verified a delivery receipt for each guide listed here. A download alone cannot show how an editor used it.</p></>:<p>No delivery receipts for this version. We cannot confirm which guides the desk retrieved.</p>}
    </section>
  </div>
}

export function ProofNav({file,view}:{file:PublicFile,view?:string}){
  const base="#watch/"+file.id
  const changes=view==="changes"||view?.startsWith("change-")
  return <div className="proof-tabs" role="navigation" aria-label="Story records">
    <a href={base} aria-current={!changes&&view!=="proof"?"page":undefined}>Replay</a>
    <a href={base+"/changes"} aria-current={changes?"page":undefined}>Edits <sup>{file.releases.length}</sup></a>
    <a href={base+"/proof"} aria-current={view==="proof"?"page":undefined}>Review record</a>
  </div>
}

export function Proof({file,view}:{file:PublicFile,view:string}){
  const [edition,set]=useState(0)
  const selected=view==="changes"?file.releases.toSorted((a,b)=>b.at.localeCompare(a.at))[0]:
    file.releases.find(r=>"change-"+r.at===view)
  const record=file.reviews[edition]
  return <div className="proof-sheet">
    {view==="proof"?record?<><div className="proof-bar">
      <label>Publication <select value={edition} onChange={e=>set(Number(e.target.value))}>
        {file.reviews.map((r,i)=><option value={i} key={r.at}>{i?"Earlier":"Latest"} · {stamp(r.at)}</option>)}
      </select></label>
    </div><RecordDetails entry={record}/></>:<p>No review record available for this edition.</p>:
    selected?<Editions file={file} release={selected}/>:<p>{view==="changes"?"No wording has been released for comparison. Unpublished drafts stay private.":"This comparison is unavailable."}</p>}
  </div>
}
