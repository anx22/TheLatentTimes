import craft from '@/lib/craft.json'
import {handbook} from "@/lib/service"
import {runtimeEnv,privateHost} from '@/lib/runtime-env'
import {accessDenied,authenticate} from '@/lib/private-access'
import {mediaStore} from '@/lib/media-store'
import {convexDeskStore,d1DeskStore,type DeskRow} from '@/lib/desk-store'
import {edition} from '@/lib/edition'
import {type Story,type Settings,migrate,canonical,normalized,domain,pictures} from '@/lib/paper'
import {input,transition,start,fail,dupe} from '@/lib/machine'
import {radarMatch,collect,feeds,unique} from '@/lib/radar'
export const dynamic='force-dynamic'
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const settingId='_settings'
function database() {
 const env=runtimeEnv()
 const mode = env.LATENT_DESK_BACKEND || 'd1'
 if(mode === 'convex') {
  if(!env.LATENT_CONVEX_SITE_URL || !env.LATENT_DESK_TOKEN)fail('Convex desk is missing server configuration.')
  return convexDeskStore(env.LATENT_CONVEX_SITE_URL,env.LATENT_DESK_TOKEN)
 }
 if(mode !== 'd1' || !env.DB)fail('Desk storage is missing server configuration.')
 return d1DeskStore(env.DB)
}
async function load(db = database()){
 const rows=await db.current()
 const map=new Map(rows.map(r=>[r.id,{...JSON.parse(r.data),rev:r.rev}]))
 const settings:Settings=map.get(settingId)||{auto:true,rev:0,feeds:Object.keys(feeds)}
 map.delete(settingId)
 settings.feeds=settings.feeds?.map(x=>x==="arXiv · KI"?"arXiv · AI":x)
 const stories:Story[]=[...Array.from(map.values()).map(migrate),...edition.filter(s=>!map.has(s.id))]
 return {stories,settings}
}
export async function GET(req:Request){
 if(privateHost&&!await authenticate(req,runtimeEnv()))return accessDenied(runtimeEnv())
 const q=new URL(req.url).searchParams,id=q.get('id')
 if(q.has('craft')){
  const key=q.get('craft')||''
  if(!key||key==='1')return reply(Object.keys(craft))
  return Object.hasOwn(craft,key)?reply({module:key,text:craft[key as keyof typeof craft]}):reply({error:'Unknown desk module.'},404)
 }
 if(q.has('runbook'))return new Response(handbook,{headers:{'Content-Type':'text/plain; charset=utf-8'}})
 if(q.has('issues')){
 return reply(await database().issues())
 }
 if(q.has('snapshot')){const k=q.get('snapshot')||'';if(!k.startsWith('v3:issue:'))return reply(null,404)
 const r=await database().get(k)
 return r?reply(JSON.parse(r.data)):reply(null,404)}
 const desk=await load()
 if(q.has('watch'))return reply({stories:desk.stories.filter(t=>t.status==='Published').map(t=>({id:t.id,title:t.title,log:t.log.filter(e=>e.by==='AI desk'||t.reconstructed&&!e.by).map(e=>({role:e.role,at:e.at,body:!e.by&&t.reconstructed?e.body:undefined})),stage:t.stage,reconstructed:t.reconstructed}))})
 if(q.has('edition'))return reply({settings:{auto:desk.settings.auto,rev:desk.settings.rev},stories:desk.stories.flatMap(t=>t.status==='Published'||t.live?[{...(t.live||t),log:[],history:[],assessment:undefined,pictureDecision:undefined,pitch:undefined,locks:undefined,art:undefined,proof:undefined,review:undefined}]:[])})
 if(id)return reply(desk.stories.find(s=>s.id===id)||null)
 if(q.has('brief'))return reply({settings:desk.settings,queue:desk.stories.map(({id,rev,status,until,title,stage,sources,decision,manual,log,lang})=>({id,rev,status,until,title,stage,manual,lang,decision:!!decision,human:log.some(x=>x.by==="Editor"),urls:sources.map(s=>s.url)}))})
 return reply(desk)
}
export async function POST(req:Request){
 try{
 const identity=privateHost?await authenticate(req,runtimeEnv()):null
 if(privateHost&&!identity)return accessDenied(runtimeEnv())
 if(!req.headers.get('content-type')?.includes('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Access denied.'},403)
 const result=input.safeParse(await req.json());if(!result.success)return reply({error:'Check input · '+result.error.issues[0].path.join(' / ')+' · '+result.error.issues[0].message},400)
 const db=database(),c=result.data,{stories,settings}=await load(db),a=c.action
 const tag=req.headers.get('x-latent-run')
 if(tag&&tag!=='edition-v3')fail('Outdated newsroom protocol.')
 const agent=privateHost?identity==='automation':tag==='edition-v3'||(!req.headers.get('oai-authenticated-user-id')&&!req.headers.get('sec-fetch-site'))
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
 if(a==='publish')put('v3:issue:'+now+':'+key,{date:now,layout:item.layout,stories:[item,...stories.filter(t=>t.id!==key).map(t=>t.status==='Published'?t:t.live).filter(Boolean)].filter(t=>t?.lang==='en').slice(0,80).map(t=>({...t,log:[],assessment:undefined,pictureDecision:undefined,pitch:undefined,history:[],live:undefined,review:undefined,proof:undefined,art:undefined}))})
 }}
 const updates=items.map(([id,item])=>({id,rev:item.rev,data:JSON.stringify(item),updated:now}))
 if(updates.some(row=>new TextEncoder().encode(row.data).length>1450000))fail('Story file too large. Shorten the draft.')
 const settingsRevision=agent&&!['scan','observe'].includes(a)?settings.rev:undefined
 await db.commit({updates,inserts,settingsRevision});return reply(response)
 }
 const by=agent?'AI desk':'Editor'
 if(agent&&a==="create"&&c.patch.locks)fail("Only editors may set locks.")
 if(agent&&!settings.auto)fail("Automation paused.")
 if(c.patch.image&&!Object.hasOwn(pictures,c.patch.image)&&!await mediaStore(runtimeEnv()).has(c.patch.image))fail('Image not found.')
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
 prev.sources.push(source);prev.stage=1;delete prev.assessment;delete prev.review;delete prev.pictureDecision;prev.checks=[];prev.approved=false
 prev.log.push({
  at:new Date().toISOString(),role:1,by:'Radar',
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
 if(a==="publish"&&stories.some(t=>t.id!==s.id&&(t.decision||t.manual)&&(normalized(t.title)===normalized(s.title)||s.sources.some(x=>t.sources.some(y=>canonical(x.url)===canonical(y.url))))))fail("A related file requires an editor decision.")
 if(a==='publish'&&stories.some(t=>t.id!==s.id&&t.status==='Published'&&normalized(t.title)===normalized(s.title)))fail('Headline already published.')
 }
 items.push([s.id,s]);return persist(items,{ok:true,id:s.id,rev:s.rev+1,status:s.status})
 }catch(e){const msg=String((e as Error).message);if(/D1_|SQLITE|Cannot read|Unexpected/.test(msg)){console.error(msg);return reply({error:"Database write failed."},500)}return reply({error:msg},msg.includes('Reload the file')?409:400)}
}
