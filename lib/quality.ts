import {createHash, createPublicKey, verify} from "node:crypto"
import {z} from "zod"
import {canonical,normalized,type Story} from "./paper"
import {fingerprint} from "./receipts"

const detail=z.string().trim().min(12).max(500)
export const evidenceLink=z.object({
  check:z.number().int().positive(),
  locator:z.string().trim().min(3).max(160),
  support:detail,
  covers:z.array(z.string().regex(/^(headline|deck|caption|p[1-9][0-9]?)$/)).min(1).max(38)
})
export const stamp=z.object({
  key:z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  signature:z.string().regex(/^[A-Za-z0-9_-]{86}$/),
  verdict:z.enum(["pass","revise","hold"])
})
const offer=z.object({title:z.string().trim().min(8).max(120),url:z.string().max(1800).refine(v=>!!canonical(v)),change:detail,consequence:detail,independentFinding:detail,withoutArt:detail})
export const contest=z.tuple([offer,offer])
export type Signed=z.infer<typeof stamp>
export type Links=z.infer<typeof evidenceLink>[]
export type ReviewState={
 links:Links
 filedAt?:string
 nonce?:string
 cold?:{promise:string,ref:string,at:string}
 signed?:Partial<Record<3|4|5,Signed & {message:string,ref:string,at:string}>>
 rejected?:string
 contest?:z.infer<typeof contest>
}
export const hash=(s:string)=>createHash("sha256").update(s).digest("hex")
export function digest(s:Story){
 return hash(JSON.stringify(["proof-v1",s.quality?.nonce,fingerprint(s),s.checks,s.quality?.links,s.quality?.contest,s.pictureDecision,s.quality?.cold?.promise]))
}
export function authentic(s:Story,role:number,message:string,t:Signed){
 try{
  const key=createPublicKey({key:{kty:"OKP",crv:"Ed25519",x:t.key},format:"jwk"})
  return key.export({format:"jwk"}).x===t.key && verify(null,Buffer.from([digest(s),role,t.verdict,message.trim()].join("\n")),key,Buffer.from(t.signature,"base64url"))
 }catch{return false}
}

const stop=new Set("that this with what from only after before they their there still about could would should which into does test very have were when where every more than first most some over these been will then even other them".split(" "))
function terms(text:string){
 return normalized(text).split(" ").filter(t=>t.length>=4&&!stop.has(t)).map(t=>t.replace(/(ies|ing|ed|es|s)$/,""))
}
function numbers(text:string):string[]{
 return text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/\s*(percent\b|%)/g,"%").match(/\b\d+(?:\.\d+)?%?/g)||[]
}
const strongClaims:[RegExp,string][]=[
 [/\b(doubl(?:e[ds]?|ing)|twice|twofold|2x|100% increase)/i,"doubling"],
 [/\b(halv(?:e[ds]?|ing)|half|50% (?:cut|drop|reduction))/i,"halving"],
 [/\b(every(?:one|body)?|all|universally|anyone)\b/i,"universal scope"],
 [/\b(first ever|world.s first|never before|in history)\b/i,"historical priority"],
 [/\b(causes?|caused|proves?|proved|guarantees?)\b/i,"causality or certainty"],
 [/\b(paid|received payment|earned|was hired)\b/i,"payment or employment"]
]
const filler=/\b(?:you (?:already know|know what it feels like|must (?:think|feel)|can.t help but|gave (?:her|him) a childhood)|game[- ]changer|chang(?:es|ing) everything|in (?:today.s|an) (?:rapidly |ever[- ])?(?:evolving|changing) (?:world|landscape)|only time will tell|a new era (?:dawns|of)|the future is here)\b/i

export function inspect(text:string,support:string,anchor:boolean){
 const faults:string[]=[]
 if(filler.test(text))faults.push("Replace stock language or assumptions about the reader")
 const missing=[...new Set(numbers(text).filter(n=>!numbers(support).includes(n)))]
 if(missing.length)faults.push("Unmatched figure "+missing.join(", "))
 for(const [pattern,label] of strongClaims)if(pattern.test(text)&&!pattern.test(support))faults.push("Unsupported "+label)
 if(/\b(?:paid|earned|was hired)\b/i.test(text)&&/\b(?:unpaid|not paid|no payment|unsigned|proposed fee)\b/i.test(support)&&!/\b(?:not paid|no payment|unpaid)\b/i.test(text))faults.push("Payment is disputed or unconfirmed")
 if(/\b(?:have|has|had) \d+ days to (?:file|apply|request|make)\b/i.test(text)&&!/\b(?:file|apply|submit|make a request)\b/i.test(support))faults.push("Verify who faces the deadline")
 if(/\b(?:confirmed deleted|deletions? completed|requests? completed)\b/i.test(text)&&/\b(?:no deletions?|none confirmed|only acknowledged)\b/i.test(support))faults.push("Acknowledgment does not prove completion")
 if(anchor){
  const words=[...new Set(terms(text))], evidence=new Set(terms(support))
  if(words.length>0&&words.filter(w=>evidence.has(w)).length<Math.min(2,Math.ceil(words.length/3)))faults.push("No clear link between wording and evidence")
 }
 return faults
}
export function defects(s:Story){
 const q=s.quality,issues:string[]=[]
 if(!q?.links.length)return ["File a source ledger before review"]
 const surfaces:Record<string,string>={headline:s.title,deck:s.deck}
 s.paragraphs.forEach((v,i)=>{if(!v.startsWith("##"))surfaces["p"+(i+1)]=v})
 if(s.image&&s.caption)surfaces.caption=s.caption
 const evidence=new Map<string,string[]>()
 for(const link of q.links){
  const check=s.checks?.[link.check-1]
  if(!check||!check.paragraph||!canonical(check.url)||!s.sources.some(x=>x.url===check.url)||!link.covers.includes("p"+check.paragraph)){
   issues.push("Invalid paragraph link for check "+link.check);continue
  }
  for(const name of link.covers){
   if(!Object.hasOwn(surfaces,name))issues.push("Unknown passage "+name)
   evidence.set(name,[...evidence.get(name)||[],link.support])
  }
 }
 if(s.checks?.some((_,i)=>!q.links.some(l=>l.check===i+1)))issues.push("Each check needs a source passage")
 for(const [name,copy] of Object.entries(surfaces)){
  const support=evidence.get(name)?.join(" ")
  if(!support){issues.push("No evidence for "+name);continue}
  for(const msg of inspect(copy,support,name==="headline"||name==="deck"))issues.push(name+" · "+msg)
 }
 if(s.image&&s.caption&&s.alt){
  const alt=new Set(terms(s.alt)), words=terms(s.caption)
  if(words.length&&words.filter(w=>alt.has(w)).length/words.length>=.8)issues.push("Caption repeats the image description")
 }
 if(s.format==="Cover"){
  if(!q.contest)issues.push("Compare the reporting and human consequences of both cover candidates")
  else{
   const [winner,rival]=q.contest
   if(winner.title!==s.title||normalized(winner.title)===normalized(rival.title)||canonical(winner.url)===canonical(rival.url))issues.push("Choose two distinct sourced pitches and match the selected headline")
   if((["change","consequence","independentFinding","withoutArt"] as const).some(k=>normalized(winner[k])===normalized(rival[k])))issues.push("Compare each candidate on its own merits")
  }
 }
 return issues
}
export function finalDefects(s:Story){
 const issues=defects(s), q=s.quality
 const filed=q?.filedAt
 if(filed&&s.moduleStamps?.some(x=>x.at>filed))issues.push("Guide fetched after ledger. Read guides before filing, then repeat review")
 if(!q?.cold)issues.push("Missing cold read")
 if(q?.rejected)issues.push("A reviewer requested changes. Revise the copy and repeat review")
 const refs=new Set(),keys=new Set()
 for(const role of [3,4,5] as const){
  const receipt=q?.signed?.[role]
  if(!receipt||receipt.verdict!=="pass"||!authentic(s,role,receipt.message,receipt))issues.push("Missing or stale signature for role "+role)
  else{
   refs.add(receipt.ref);keys.add(receipt.key)
   if(role===5&&q?.cold?.ref!==receipt.ref)issues.push("Copy reviewer differs from cold reader")
  }
 }
 if(refs.size!==3||keys.size!==3)issues.push("Use three distinct reviewers and signing keys")
 if(q?.cold&&s.assessment?.coldRead!==q.cold.promise)issues.push("Retain the original cold read in assessment.coldRead")
 if(s.format==="Cover"){
  const candidates=s.assessment?.coverCandidates
  if(!candidates||candidates[0].title!==s.title||!s.checks?.some(c=>c.url===candidates[0].url))issues.push("Match the winning headline and its source to the cover")
  if(candidates&&q?.contest?.some((x,i)=>x.title!==candidates[i]?.title||x.url!==candidates[i]?.url))issues.push("Cover comparison changed after review")
 }
 return issues
}

export function regression(){
 const trials:[string,string,string,boolean][]=[
  ["unsupported gain","This AI Doubles Productivity for Every Worker","Twelve volunteers used the revised protocol.",false],
  ["reader projection","You know what it feels like.","You know what it feels like.",false],
  ["unaudited number","The test covered 90% of shifts","The test covered 90 shifts.",false],
  ["contract vs payment","The model was paid €9,000","The model received an unsigned offer for €9,000.",false],
  ["causality","The study proves a connection","The study reports a connection.",false],
  ["unrelated source","A hospital closes a ward","A distributor issued new licensing terms.",false],
  ["deadline ambiguity","Performers have 30 days to request deletion","Performers can request deletion within 30 days.",false],
  ["request vs outcome","The studio confirmed deleted voices","The studio recorded requests, none confirmed.",false],
  ["bounded result","Twelve volunteers tested the protocol","Twelve volunteers used the revised protocol.",true],
  ["qualified offer","A model gets a €9,000 offer","A model received an unsigned offer for €9,000.",true],
 ]
 return trials.map(([name,text,basis,want])=>({name,ok:(!inspect(text,basis,true).length)===want}))
}
