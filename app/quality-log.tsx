"use client"
import {useEffect,useState} from "react"
import {ArrowUpRight,RefreshCw} from "lucide-react"
import type {Entry} from "@/lib/audit"

const date=new Intl.DateTimeFormat("en-GB",{timeZone:"UTC",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",second:"2-digit"})
const labels=["Relevance","Evidence","Promise","Structure","Language"]

export function QualityLog({close}:{close:()=>void}){
 const [entries,show]=useState<Entry[]>(),[status,set]=useState(""),[query,search]=useState("")
 const [error,warn]=useState(false),[busy,wait]=useState(false),[generation,refresh]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  let timer:ReturnType<typeof setTimeout>
  async function load(){
   try{
    if(document.hidden)return
    const response=await fetch("/api/desk?audit=1",{cache:"no-store",signal:controller.signal})
    if(!response.ok)throw Error()
    show((await response.json()).entries)
    warn(false)
   }catch{if(!controller.signal.aborted)warn(true)}
   finally{if(!controller.signal.aborted)timer=setTimeout(load,30000)}
  }
  void load()
  return ()=>{controller.abort();clearTimeout(timer)}
 },[generation])
 async function check(){
  wait(true)
  try{
   const r=await fetch("/api/desk",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action:"audit",requestId:crypto.randomUUID()})})
   if(!r.ok)throw Error()
   refresh(n=>n+1);set("");search("")
  }catch{warn(true)}finally{wait(false)}
 }
 const tests=entries?.filter(e=>e.trial)||[]
 const last=entries?.find(e=>e.stage==="Edition check")
 const list=entries?.filter(e=>(!status||status===e.stage||status===e.status)&&
  [e.title,e.detail,e.stage,e.id,e.trial?.reason].join(" ").toLowerCase().includes(query.toLowerCase()))
 return <div className="qa">
  <small>Private · Latest 200 entries · UTC</small>
  <div className="qa-summary">
   <h3>Edition check</h3>
   <p>{last?.detail||"No check recorded yet."}</p>
   <button className="btn" disabled={busy} onClick={check}><RefreshCw size={15} className={busy?"spin":""}/>{busy?"Checking…":"Check again"}</button>
  </div>
  {tests.length>0&&<div className="qa-summary">
   <h3>Blind comparisons</h3>
   <p>{tests.filter(e=>e.trial?.winner==="guided").length} guided wins · {tests.filter(e=>e.trial?.winner==="control").length} control wins · {tests.filter(e=>e.trial?.winner==="tie").length} ties</p>
   <small>Preference is separate from readiness to publish.</small>
  </div>}
  <input type="search" value={query} aria-label="Search audit log" placeholder="Find a story or finding…" onChange={e=>search(e.target.value)}/>
  <select value={status} aria-label="Filter audit log" onChange={e=>set(e.target.value)}>
   <option value="">All checks</option>
   <option value="blocked">Blocked</option><option value="attention">Needs attention</option>
   <option>Blind test</option><option>Edition check</option><option>Style</option><option>Source check</option><option>Final copy</option>
  </select>
  {error&&<p role="alert">Could not refresh the log. <button className="btn" onClick={()=>refresh(n=>n+1)}>Retry</button></p>}
  {!entries&&!error&&<p>Loading checks…</p>}
  {list?.length===0&&<p>No matching checks.</p>}
  {list?.map((e,i)=><details key={[e.at,e.id,e.stage,i].join("-")}>
   <summary>
    <small>{date.format(new Date(e.at))} · <b data-status={e.status}>{e.status}</b></small>
    <strong>{e.stage}{e.title?" · "+e.title:""}</strong>
    <span>{e.detail}</span>
   </summary>
   {e.trial&&<>
    <p>{e.trial.reason}</p>
    {(["guided","control"] as const).map(side=>{
     const x=e.trial![side]
     return <div className="qa-trial" key={side}>
      <small>{side} · {x.scores.every(n=>n>=2)?"Score threshold met":"Below threshold"}</small>
      <h3>{x.headline||"Held"}</h3>
      <p>{x.finding}</p>
      {x.scores.map((n,j)=><div className="row" key={j}><span>{labels[j]}</span><meter min={0} max={3} value={n}/>{n}/3</div>)}
      {x.text&&<p>{x.text}</p>}
     </div>
    })}
    <p>Test material · {e.trial.packet}</p>
   </>}
   {e.findings?.map((finding,j)=><p key={j}>{finding}</p>)}
   {e.id&&<><small>Revision {e.rev} · Copy {e.version?.slice(0,12)}</small>
    <a className="btn" href={"#newsroom/"+e.id} onClick={close}>Open file <ArrowUpRight size={14}/></a></>}
  </details>)}
 </div>
}
