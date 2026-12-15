import {type DeskStore,type DeskRow,revisionConflict} from "./desk-store"
import {finalDefects,regression} from "./quality"
import {fingerprint} from "./receipts"
import {craftPasses,visible,type Story} from "./paper"
import {z} from "zod"

const rating=z.number().int().min(0).max(3)
const result=z.object({
 headline:z.string().max(160),text:z.string().max(3000).optional(), scores:z.tuple([rating,rating,rating,rating,rating]),
 finding:z.string().trim().min(15).max(600)
})
export const trial=z.object({
 topic:z.string().trim().min(6).max(150),packet:z.string().trim().min(80).max(4000),
 guided:result,control:result,winner:z.enum(["guided","control","tie"]),
 reason:z.string().trim().min(20).max(600)
})
export type Entry={
 at:string,stage:string,status:"passed"|"blocked"|"recorded"|"attention",detail:string,
 id?:string,title?:string,rev?:number,version?:string,trial?:z.infer<typeof trial>,
 findings?:string[]
}
const key="v3:quality:recent"
export async function recent(db:DeskStore){
 const row=await db.get(key)
 return {rev:row?.rev||0,entries:row?JSON.parse(row.data) as Entry[]:[]}
}
export async function append(db:DeskStore,entry:Entry):Promise<DeskRow>{
 const {rev,entries}=await recent(db)
 const kept=[entry,...entries].slice(0,200)
 const bytes=new TextEncoder()
 while(kept.length>1&&bytes.encode(JSON.stringify(kept)).length>550000)kept.pop()
 return {rev,id:key,updated:entry.at,data:JSON.stringify(kept)}
}
export async function logFailure(db:DeskStore,entry:Entry,settingsRevision:number){
 for(let attempt=0;attempt<3;attempt++){
  try{
   await db.commit({updates:[await append(db,entry)],inserts:[{id:"v3:quality:event:"+entry.at+":"+crypto.randomUUID(),rev:1,updated:entry.at,data:JSON.stringify(entry)}],settingsRevision})
   return
  }catch(err){
   if((err as Error).message!==revisionConflict||attempt===2)throw err
  }
 }
}
export function audit(stories:Story[]):Entry{
 const tests=regression()
 const findings=tests.map(t=>(t.ok?"Pass · ":"Failed · ")+t.name)
 let count=0,legacy=0,needs=0
 for(const file of stories){
  const s=visible(file)
  if(!s||s.status!=="Published"||s.lang!=="en"||s.reconstructed)continue
  if(!s.quality?.links.length){legacy++;continue}
  count++
  const problems=finalDefects(s)
  if(!craftPasses(s)||!s.approved||s.blockers?.length)problems.push("Missing approval or assessment below threshold")
  if(!["commissioning","reporting","writing","copy","editing"].every(name=>s.moduleStamps?.some(m=>m.name===name)))problems.push("Incomplete module record")
  if(s.copyDigest!==fingerprint(s))problems.push("Version mismatch")
  if(problems.length){needs++;findings.push(s.title+" · "+problems.join(" / ").slice(0,480))}
 }
 return {at:new Date().toISOString(),stage:"Edition check",status:needs||tests.some(t=>!t.ok)?"attention":"passed",
  detail:tests.filter(t=>t.ok).length+"/"+tests.length+" controls · "+count+" signed stories checked · "+needs+" exceptions · "+legacy+" without signed records excluded",
  findings:findings.slice(0,40)}
}
