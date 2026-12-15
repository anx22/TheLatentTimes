import {createHash,createHmac,timingSafeEqual} from "node:crypto"
import craft from "./craft.json"
import type { Story } from "./paper"
import type { ModuleStamp } from "./proof"

const sha=(text:string)=>createHash("sha256").update(text).digest("hex")
const required=["commissioning","reporting","writing","copy","editing"]
const lifetime=6*60*60*1000

export function fingerprint(s:Story) {
  return sha(JSON.stringify([s.id,s.title,s.deck,s.paragraphs,s.image,s.alt,s.caption,s.layout,s.format,s.section,s.focus,s.sources.map(x=>[x.name,x.url])]))
}
function sign(id:string,name:string,time:string,secret?:string){
  if (!secret || !Object.hasOwn(craft,name)) throw Error("Unavailable module.")
  const digest=sha(craft[name as keyof typeof craft])
  const mac=createHmac("sha256",secret).update(JSON.stringify(["module-v1",id,name,time,digest])).digest("hex")
  return {digest,receipt:[name,time,mac].join(".")}
}
export function issue(id:string,name:string,secret?:string){
  return sign(id,name,String(Date.now()),secret)
}

export function verify(s:Story,receipts:string[],secret?:string) {
  const seen=new Set<string>(), stamps:ModuleStamp[]=[]
  const reopened = s.log.findLast(e=>e.action==="reopened")?.at
  for(const token of receipts){
    const [name,time]=token.split(".")
    const stamp=sign(s.id,name,time,secret)
    const ms=Number(time)
    if(!/^\d{13}$/.test(time)||ms>Date.now()||ms<Date.now()-lifetime||seen.has(name)
      || (reopened && ms<Date.parse(reopened))
      || !timingSafeEqual(Buffer.from(sha(stamp.receipt)),Buffer.from(sha(token)))){
      throw Error("Invalid or expired module receipt. Fetch the modules again for this story.")
    }
    stamps.push({name,at:new Date(ms).toISOString(),digest:stamp.digest})
    seen.add(name)
  }
  if(required.some(name=>!seen.has(name)))throw Error("Missing required module receipts for this story.")
  return stamps
}

export function reviewIdentity(id:string,ref:string) {
  return sha(JSON.stringify([id,ref.trim().toLowerCase().replace(/^\/?root\//,"")]))
}
