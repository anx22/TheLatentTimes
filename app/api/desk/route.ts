import {issue,verify,fingerprint,reviewIdentity} from "@/lib/receipts"
import {newsroom} from '@/lib/newsroom'
import craft from '@/lib/craft.json'
import {handbook} from "@/lib/service"
import {runtimeEnv} from '@/lib/runtime-env'
import {accessDenied,authenticate} from '@/lib/private-access'
import {mediaStore} from '@/lib/media-store'
import {type DeskRow} from '@/lib/desk-store'
import {database,loadDesk as load} from '@/lib/editorial-store'
import {publicCopy,publishedStories} from '@/lib/publication'
import {type Story,type Settings,canonical,normalized,domain,pictures} from '@/lib/paper'
import {input,transition,start,fail,dupe} from '@/lib/machine'
import {radarMatch,collect,feeds,unique} from '@/lib/radar'
export const dynamic='force-dynamic'
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const settingId='_settings'
export async function GET(req:Request){
 const q=new URL(req.url).searchParams,id=q.get('id')
 const config=runtimeEnv(), actor=await authenticate(req,config)
 if(q.size===1&&q.get('edition')==='1'){
  const {stories,settings}=await load()
  return reply({
   stories:publishedStories(stories).map(publicCopy),
   ...(actor?{settings:{auto:settings.auto,rev:settings.rev}}:{})
  })
 }
 if(q.size===1&&q.get('watch')==='1'){
  const data=newsroom(await load())
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)))
  const etag='"'+Buffer.from(hash).toString('base64url')+'"'
  const headers={'Cache-Control':'private, no-cache',ETag:etag}
  if(req.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers})
  return Response.json(data,{headers})
 }
 if(!actor)return accessDenied(config)
 if(q.get('signin')==='1'&&(q.size===1||q.size===2&&q.get('return')==='letters')){
  if(actor!=='editor')return accessDenied(config)
  return new Response(null,{status:303,headers:{Location:q.get('return')==='letters'?'/#newsroom/letters':'/#newsroom','Cache-Control':'private, no-store'}})
 }
 if(q.has('craft')){
  const key=q.get('craft')||''
  if(!key||key==='1')return reply(Object.keys(craft))
  if(id&&(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)))return reply({error:'Invalid file ID.'},400)
  return Object.hasOwn(craft,key)?reply({module:key,text:craft[key as keyof typeof craft],...(id?issue(id,key,config.LATENT_DESK_TOKEN):{})}):reply({error:'Unknown desk module.'},404)
 }
 if(q.has('runbook'))return new Response(handbook,{headers:{'Content-Type':'text/plain; charset=utf-8'}})
 if(q.has('issues')){
 return reply(await database().issues())
 }
 if(q.has('snapshot')){const k=q.get('snapshot')||'';if(!k.startsWith('v3:issue:'))return reply(null,404)
 const r=await database().get(k)
 return r?reply(JSON.parse(r.data)):reply(null,404)}
 const desk=await load()
 if(id)return reply(desk.stories.find(s=>s.id===id)||null)
 if(q.has('brief'))return reply({settings:desk.settings,queue:desk.stories.map(({id,rev,status,until,title,stage,sources,decision,manual,log,lang})=>({id,rev,status,until,title,stage,manual,lang,decision:!!decision,human:log.some(x=>x.by==="Editor"),urls:sources.map(s=>s.url)}))})
 return reply(desk)
}
export async function POST(req:Request){
 try{
 const config=runtimeEnv(), identity=await authenticate(req,config)
 if(!identity)return accessDenied(config)
 if(!req.headers.get('content-type')?.includes('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Access denied.'},403)
 const result=input.safeParse(await req.json());if(!result.success)return reply({error:'Check input · '+result.error.issues[0].path.join(' / ')+' · '+result.error.issues[0].message},400)
 const db=database(),c=result.data,{stories,settings}=await load(db),a=c.action
 const tag=req.headers.get('x-latent-run')
 if(tag&&tag!=='edition-v3')fail('Outdated newsroom protocol.')
 const agent=identity==='automation'
 if(agent&&['settings','resolve','reopen'].includes(a))fail("An editor is required.")

 if(c.requestId){
 const previous=await db.get('v3:req:'+c.requestId)
 if(previous)return reply(JSON.parse(previous.data))
 }
 const persist=async(items:[string,Story|Settings][],response:object)=>{
 const now=new Date().toISOString()
 const inserts:DeskRow[]=[]
 const put=(key:string,obj:unknown)=>inserts.push({id:key,rev:1,data:JSON.stringify(obj),updated:now})
 if(c.requestId)put('v3:req:'+c.requestId,response)
 for(const [key,item] of items){
 if('status' in item){
 put('v3:event:'+key+':'+(item.rev+1),{action:a,role:c.role,rev:item.rev+1,id:key,by:agent?'AI desk':'Editor',result:item.log.at(-1),status:item.status,patch:c.patch})
 if(a==='publish')put('v3:issue:'+now+':'+key,{date:now,layout:item.layout,stories:[item,...stories.filter(t=>t.id!==key).map(t=>t.status==='Published'?t:t.live).filter(Boolean)].filter(t=>t?.lang==='en').slice(0,80).map(t=>({...t,log:[],assessment:undefined,pictureDecision:undefined,pitch:undefined,history:[],live:undefined,review:undefined,reviewReceipts:undefined,previousReviews:undefined,moduleStamps:undefined,proof:undefined,art:undefined}))})
 }}
 const updates=items.map(([id,item])=>({id,rev:item.rev,data:JSON.stringify(item),updated:now}))
 if(updates.some(row=>new TextEncoder().encode(row.data).length>1450000))fail('Story file too large. Shorten the draft.')
 const settingsRevision=agent&&!['scan','observe'].includes(a)?settings.rev:undefined
 await db.commit({updates,inserts,settingsRevision});return reply(response)
 }
 const by=agent?'AI desk':'Editor'
 if(agent&&a==="create"&&c.patch.locks)fail("Only editors may set locks.")
 if(agent&&!settings.auto)fail("Automation paused.")
 if(c.patch.image&&!Object.hasOwn(pictures,c.patch.image)&&!await mediaStore(config).has(c.patch.image))fail('Image not found.')
 if(['scan','settings','observe'].includes(a)){
 if(settings.rev!==c.rev)fail("Revision changed. Reload the file.")
 const updates=new Map<string,Story|Settings>()
 if(a==='settings'){
 if(typeof c.auto==='boolean')settings.auto=c.auto
 if(c.feeds)settings.feeds=c.feeds.filter(k=>Object.hasOwn(feeds,k))
 }else{
 let info=c.message
 if(a==='scan'){
 const scan=await collect(settings.feeds||Object.keys(feeds))
 settings.metrics||={}
 for(const f of scan)settings.metrics[f.name]={count:f.items.length,last:f.items.length?new Date().toISOString():settings.metrics[f.name]?.last,error:f.items.length?undefined:f.result}
 let count=0,combined=0
 const urls=new Set(stories.flatMap(t=>t.sources.map(x=>canonical(x.url))))
 for(const batch of scan)for(const {title,source} of batch.items){
 if(urls.has(source.url))continue
 urls.add(source.url)
 const match=radarMatch(title,stories)
 if(match&&match.story.sources.length<30){
 const prev=match.story
 prev.sources.push(source);prev.stage=1;delete prev.assessment;delete prev.review;delete prev.reviewReceipts;delete prev.pictureDecision;prev.checks=[];prev.approved=false
 prev.log.push({
  at:new Date().toISOString(),role:1,by:'Radar',action:'source',
  body:match.method+' ('+match.similarity.toFixed(2)+') · '+title+' · '+source.url,
 })
 updates.set(prev.id,prev);combined++
 }else if(!stories.some(t=>normalized(t.title)===normalized(title))){
 const s=start({title:title.slice(0,120),sources:[source],section:batch.name.includes('arXiv')?'Science':'Technology'},'Radar')
 updates.set(s.id,s);stories.unshift(s);count++
 }
 }
 info=count+' new files · '+combined+' grouped\n'+scan.map(x=>x.name+' · '+x.result).join('\n')
 }
 settings.last=new Date().toISOString();settings.runs=[settings.last+' | '+info,...settings.runs||[]].slice(0,35)
 }
 updates.set(settingId,settings);return persist([...updates],{ok:true,rev:settings.rev+1,report:settings.runs?.[0]})
 }
 let s:Story
 const items:[string,Story][]=[]
 if(a==='create'){
 if(!c.patch.title&&c.patch.sources?.length)c.patch.title=domain(c.patch.sources[0].url)
 s=start(c.patch,by)
 if(dupe(s,stories))fail('This story already exists. Add the source to its file.')
 }else{
 const old=stories.find(s=>s.id===c.id)||fail('File not found.')
 if(old.rev!==c.rev)fail("Revision changed. Reload the file.")
 if(c.reviewer && a==='note'){
  if(c.agentRef)c.agentRef=reviewIdentity(old.id,c.agentRef)
  else if(agent)fail("Provide the distinct agentRef for this review.")
 }
 if(a==='split'){
 const picked=old.sources.find(x=>x.url===c.target)||fail('Select a source.')
 if(old.status!=='In progress'||old.sources.length<2)fail('Select an open cluster.')
 const other=start({title:(picked.note||picked.name).slice(0,120),sources:[picked]},by)
 items.push([other.id,other])
 s=transition(old,{...c,action:'write',patch:{sources:old.sources.filter(x=>x.url!==picked.url)},role:1,message:'Separated '+picked.name},by)
 }else if(a==='merge'){
 const other=stories.find(x=>x.id===c.target&&x.id!==old.id)||fail("Second file missing.")
 if(other.rev!==c.targetRev||old.status!=='In progress'||other.sources.length+old.sources.length>32||agent&&[old,other].some(t=>t.log.some(e=>e.by==='Editor')))fail('Recheck both files before merging.')
 if(other.status!=='In progress'||other.live)fail('Merge open files only.')
 s=transition(old,{...c,action:'write',patch:{sources:unique([...old.sources,...other.sources]).slice(0,32),pitch:[old.pitch,other.title,other.pitch].filter(Boolean).join('\n').slice(0,5000)},role:1,message:'Merged with “'+other.title+'”. Original filed in archive.'},by)
 items.push([other.id,transition(other,{...c,action:'archive',message:'Merged into “'+old.title+'“'},by)])
 }else s=transition(old,c,by)
 if(a==="write" && c.patch.assessment && (agent||c.moduleReceipts)){
  const r=s.reviewReceipts?.reporting, k=s.reviewReceipts?.copy
  if(!r?.ref||!k?.ref||r.ref===k.ref)fail("Two distinct agent references are required.")
  s.moduleStamps=verify(s,c.moduleReceipts||[],config.LATENT_DESK_TOKEN)
  s.copyDigest=fingerprint(s)
 }
 if(agent&&['approve','publish'].includes(a)&&(!s.moduleStamps?.length||s.copyDigest!==fingerprint(s)))fail("Missing module receipts or stale proof. Repeat final assessment.")
 if(a==="publish"&&stories.some(t=>t.id!==s.id&&(t.decision||t.manual)&&(normalized(t.title)===normalized(s.title)||s.sources.some(x=>t.sources.some(y=>canonical(x.url)===canonical(y.url))))))fail("A related file requires an editor decision.")
 if(a==='publish'&&stories.some(t=>t.id!==s.id&&t.status==='Published'&&normalized(t.title)===normalized(s.title)))fail('Headline already published.')
 }
 items.push([s.id,s]);return persist(items,{ok:true,id:s.id,rev:s.rev+1,status:s.status})
 }catch(e){const msg=String((e as Error).message);if(/D1_|SQLITE|Cannot read|Unexpected/.test(msg)){console.error(msg);return reply({error:"Database write failed."},500)}return reply({error:msg},msg.includes('Reload the file')?409:400)}
}
