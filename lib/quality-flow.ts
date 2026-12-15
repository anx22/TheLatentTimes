import {authentic,defects,finalDefects,hash} from "./quality"
import type {Command} from "./machine"
import {normalized,type Story} from "./paper"
import {fingerprint} from "./receipts"

export function reviewTransition(old:Story,c:Command):Story{
 const s=structuredClone(old),at=new Date().toISOString()
 const {action,role,message,agentRef,reviewer,seal}=c
 if(s.status!=="In progress"||s.decision||s.manual||!s.pictureDecision||!s.paragraphs.length)throw Error("Complete copy and the picture decision first.")
 const log=(body:string)=>{
  s.log=[...s.log,{by:"AI desk",role,body,at}].slice(-150)
  s.approved=false
  delete s.proof;delete s.review;delete s.assessment;delete s.moduleStamps;delete s.copyDigest
  return s
 }
 if(action==="ledger"){
  const checks=c.patch.checks
  if(!checks?.length||!c.links||Object.keys(c.patch).length!==1)throw Error("Submit only patch.checks and top-level links.")
  s.checks=checks
  s.quality={filedAt:at,nonce:crypto.randomUUID(),links:c.links,contest:c.contest,rejected:s.quality?.rejected}
  delete s.reviewReceipts
  const issues=defects(s)
  if(issues.length)throw Error(issues.join(" / "))
  return log("Evidence filed for "+checks.length+" checks.")
 }
 const q=s.quality
 if(!q||!agentRef||!reviewer||message.length<24)throw Error("File the ledger and identify the reader with a specific finding.")
 if(q.rejected)throw Error("Resolve the objection by changing the copy before another review.")
 if(action==="cold"){
  if(role!==5||message.length>900||q.cold)throw Error("Record one cold read at Copy before reviews.")
  q.cold={promise:message,ref:agentRef,at}
  return log("Cold read · "+message)
 }
 if(!seal||!q.cold||![3,4,5].includes(role))throw Error("File the cold read then submit the signed review.")
 const station=role as 3|4|5
 const signed=q.signed||{}
 if(station===5&&(!signed[3]||!signed[4]||agentRef!==q.cold.ref))throw Error("The cold reader must finish after reporting and style.")
 if(station!==5&&agentRef===q.cold.ref)throw Error("Reserve the cold reader for final copy.")
 if(Object.values(signed).some(x=>x.key===seal.key||x.ref===agentRef))throw Error("Use a distinct agent and key for every station.")
 if(signed[station])throw Error("Station already filed. Repeat the ledger for a new panel.")
 if(!authentic(s,role,message,seal))throw Error("Review signature does not match this file and finding.")
 q.signed={...signed,[station]:{...seal,ref:agentRef,message,at}}
 if(seal.verdict!=="pass")q.rejected=textDigest(s)
 if(station!==4&&seal.verdict==="pass"){
  s.reviewReceipts={...s.reviewReceipts,[station===3?"reporting":"copy"]:{reviewer,outcome:message,ref:agentRef,at}}
 }
 log(reviewer+" · "+message)
 if(seal.verdict==="pass")s.log[s.log.length-1].action=station===3?"checked":station===4?"styled":"edited"
 if(seal.verdict==="hold"){s.status="Held";s.decision=message}
 return s
}

function textDigest(s:Story){
 return hash(normalized([s.title,s.deck,...s.paragraphs,s.caption||""].join(" ")))
}
export function invalidate(old:Story,s:Story,c:Command){
 if(!old.quality)return
 if(c.action==="write"&&!c.patch.assessment||!s.pictureDecision||c.action==="reopen"||c.action==="resume"||c.action==="resolve"){
  const rejected=old.quality.rejected
  delete s.quality;delete s.moduleStamps;delete s.copyDigest;delete s.reviewReceipts
  if(rejected&&rejected===textDigest(s))s.quality={links:[],rejected}
 }
}

export function requireProof(s:Story){
 if(!s.copyDigest||fingerprint(s)!==s.copyDigest)throw Error("The copy changed after review.")
 const issues=finalDefects(s)
 if(issues.length)throw Error(issues.join(" / "))
}
