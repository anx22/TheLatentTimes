import {useState} from "react"
import {draftChanges} from "@/lib/proof"
import type {Story} from "@/lib/paper"

type Send=(body:Record<string,unknown>)=>Promise<boolean>

function Selection({file,at,send}:{file:Story,at:string,send:Send}) {
  const prior=file.releases?.find(r=>r.draft&&r.at===at)
  const [picked,set]=useState(prior?.changes.map(c=>c.field)||[])
  const [note,write]=useState(prior?.note||"")
  const [ready,confirm]=useState(false)
  const changes=draftChanges(file,at)
  return <div>
    {changes.map(({field,before,after})=><div key={field}>
      <label className="feed"><input type="checkbox" checked={picked.includes(field)}
        onChange={e=>{confirm(false);set(e.target.checked?[...picked,field]:picked.filter(f=>f!==field))}}/>
        {field}</label>
      <del>{before}</del><ins>{after}</ins>
    </div>)}
    {changes.length>0&&<>
      <label>Public explanation<textarea maxLength={700} value={note} onChange={e=>{write(e.target.value);confirm(false)}}/></label>
      <label className="feed"><input type="checkbox" checked={ready} onChange={e=>confirm(e.target.checked)}/>
        Both versions of every selected passage are safe to publish.</label>
      <button className="btn hot" disabled={!ready||note.trim().length<15||!picked.length}
        onClick={()=>send({action:"disclose",target:at,fields:picked,message:note})}>Publish selected passages ({picked.length})</button>
    </>}
    {prior&&<button className="btn" onClick={()=>send({action:"disclose",target:at,fields:[]})}>Withdraw excerpts</button>}
  </div>
}

export function Disclosure({file,send}:{file:Story,send:Send}){
  const [selected,select]=useState("")
  const options=Array.from(new Set([...(file.history||[]).map(h=>h.at).filter(at=>draftChanges(file,at).length),
    ...(file.releases||[]).filter(r=>r.draft).map(r=>r.at)]))
  if(!options.length||file.reconstructed||file.lang!=="en"||file.status!=="Published")return null
  return <details className="diff"><summary>Public draft excerpts</summary>
    <p>Release only passages cleared for readers. Remove confidential details and explain any rejected claims.</p>
    <label>Revision<select value={selected} onChange={e=>select(e.target.value)}>
      <option value="">Select a revision</option>
      {options.map(at=><option key={at} value={at}>{new Date(at).toUTCString()} {file.releases?.some(r=>r.at===at&&r.draft)?"· Public":""}</option>)}
    </select></label>
    {selected&&<Selection key={selected} file={file} at={selected} send={send}/>}
  </details>
}
