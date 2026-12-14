"use client"
import {portableMediaLimit} from "@/lib/media"
import {useEffect,useState,useRef} from "react"
import {Newspaper,Radio,Plus,X,Check,Pause,Play,Settings2,BookOpen,Layers3,ChevronDown,History,Scan,RotateCcw,RefreshCw,Upload,ChevronRight,Clock3} from 'lucide-react'
import {type Story,type Desk,type Source,roles,stages,sections,tones,formats,gates,domain,score,layouts,grade,pictures,imagePath,visible,normalized} from '@/lib/paper'
import {feeds} from '@/lib/radar'
import './room.css'
type Args={data:Desk,id:string,reload:()=>Promise<void>,notify:(s:string)=>void}
type Cmd=(body:Record<string,unknown>)=>Promise<boolean>
const stamp=(x?:string)=>x?new Date(x).toLocaleString("en-GB",{timeZone:"Europe/Berlin",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):'First edition'
const split=(x:string)=>x.split(/\n+/).map(s=>s.trim()).filter(Boolean)
const rep=(n:number)=>Array.from({length:n},(_,i)=>i)
function Emblem({i}:{i:number}){
 return <svg viewBox="-54 -54 108 108" fill="none" stroke="currentColor" strokeWidth="1.25" className={'emblem em'+i} aria-hidden="true">
 {i===0&&<>{rep(5).map(j=><circle key={j} r={8+8*j}/>)}<g className="spin"><path d="M0 0 L0 -41 A41 41 0 0 1 36 -20Z" fill="currentColor" opacity=".35"/><path d="M0 0V-45"/><circle cx={-19} cy={-15} r={3} fill="currentColor"/></g><path d="M-45 0H45 M0 -45V45" strokeDasharray="2 3"/></>}
 {i===1&&<g className="spin">{rep(7).map(j=><circle key={j} cy="-19" r="22" transform={'rotate('+j*360/7+')'}/>)}</g>}
 {i===2&&<g className="reverse">{rep(16).map(j=><ellipse key={j} rx="42" ry="17" transform={'rotate('+j*11.25+')'}/>)}</g>}
 {i===3&&<>{rep(12).map(j=><path key={j} d="M-38 0Q0 -53 38 0Q0 53 -38 0Z" transform={'scale(1 '+(j+1)/12+')'}/>)}<circle r="15" fill="var(--panel)"/><circle className="scanDot" r="7" fill="currentColor"/></>}
 {i===4&&<g transform="skewY(-19)">{rep(11).map(j=><path key={j} d={'M-33 '+(j*5-24)+'h'+(j%3===0?48:65)} strokeWidth={2.8} strokeDasharray="43 3 19" className="dash" style={{animationDelay:-j*.18+'s'}}/>)}</g>}
 {i===5&&<g className="reverse">{rep(12).map(j=><rect key={j} x="-31" y="-31" width="62" height="62" transform={'rotate('+j*7.5+')'}/>)}</g>}
 {i===6&&<g className="spin">{rep(12).map(j=><path key={j} transform={'rotate('+j*30+')'} d="M-4 -14L-25 -33Q-20 -37 -13 -39L2 -15Z" fill="currentColor"/>)}</g>}
 {i===7&&rep(10).map(j=><path key={j} d={'M-38 '+(j*5-23)+'l38 17 38 -17'+(j===0?'l-38 -17Z':'')}/>)}
 </svg>
}
function Engine({s,step,pick,run}:{s:Story,step:number,pick:(i:number)=>void,run:boolean}){
 return <div className={'engine '+(run?'run':'')}>
 <svg viewBox="0 0 800 164" preserveAspectRatio="none" className="cables" fill="none" aria-hidden="true">
 {rep(7).map(i=><g key={i}>{[-1,0,1].map(k=><path key={k} d={'M'+(50+i*100)+' 82 c45 '+(k*26)+' 55 '+(-k*26)+' 100 0'} stroke="#595a58" strokeWidth=".7"/>)}
 <path d={'M'+(50+i*100)+' 82h100'} stroke={i<step?'#ff4635':'#aaa'} strokeWidth="2" strokeDasharray="4 96" className="pulse"/></g>)}
 {[[150,350,13],[250,550,5],[450,650,151],[350,750,159]].map(([x,y,h],i)=><path key={i} d={'M'+x+' 82 C'+x+' '+h+' '+x+' '+h+' '+(x+45)+' '+h+' H'+(y-45)+' Q'+y+' '+h+' '+y+' 82'} stroke="#666764" strokeWidth=".65" strokeDasharray="3 3"/>)}
 </svg>
 {roles.map((name,i)=><button key={i} onClick={()=>pick(i)} aria-pressed={i===step} className={(i===step?'here ':'')+(s.log.some(x=>x.role===i)?'done':'')}><div><Emblem i={i}/></div><span>{name}</span></button>)}</div>
}
function Sources({s}:{s:Story}){return <>{s.sources.map((v,i)=><div className="cite" key={i}><a target="_blank" rel="noreferrer" href={v.url}>{v.name}</a><small>{domain(v.url)} {v.group?' · '+v.group:''} {v.published&&' · '+v.published} {v.relation&&' · '+v.relation}</small><p>{s.checks?.find(c=>c.url===v.url)?.claim||v.note}</p></div>)}{!s.sources.length&&<p>Original assignment · No external source attached.</p>}</>}
function Edit({step,s,stories,send,notify}:{step:number,s:Story,stories:Story[],send:Cmd,notify:Args['notify']}){
 const can=!s.decision&&s.status!=='Published'&&s.status!=='Archived'
 const [draft,set]=useState(s),[url,link]=useState(''),[group,origin]=useState(''),[note,remark]=useState(''),[sign,signoff]=useState(''),[merge,pick]=useState('')
 const update=(obj:Partial<Story>)=>set({...draft,...obj})
 const write=(patch:Partial<Story>,message:string)=>send({action:'write',patch,message,role:step,rev:draft.rev})
 const checklist=gates(s)
 const similar=stories.filter(t=>t.id!==s.id&&t.status==='In progress'&&!t.live).sort((a,b)=>score(b.title,s.title)-score(a.title,s.title))
 async function upload(f?:File){if(!f)return
 if(f.size>portableMediaLimit){notify('Choose a PNG, JPEG or WebP up to 4 MB.');return}
 try{const r=await fetch('/api/art',{method:'POST',headers:{'Content-Type':f.type},body:f});if(!r.ok)throw Error();const id=(await r.json() as {id:string}).id;update({image:id,art:[...new Set([id,...draft.art||[]])].slice(0,8),caption:'',alt:''})}catch{notify('Choose a PNG, JPEG or WebP up to 4 MB.')}}
 const patchSelect=(key:"section"|"tone"|"format",opts:string[],label:string)=><label>{label}<select disabled={!can} value={draft[key]} onChange={e=>update({[key]:e.target.value})}>{opts.map(t=><option key={t}>{t}</option>)}</select></label>
 return <div className="work">
 {step===0&&<><Sources s={s}/>{s.id==="mother"&&<img src="/contact.webp" alt={s.alt||s.caption}/>}{s.pitch&&<blockquote>{s.pitch}</blockquote>}
 {can&&<><label>Add a source<input type="url" placeholder="https://…" value={url} onChange={e=>link(e.target.value)}/></label>
 <input placeholder="Origin, e.g. Reuters" value={group} onChange={e=>origin(e.target.value)}/><input placeholder="What should we check?" value={note} onChange={e=>remark(e.target.value)}/>
 <button className="btn" disabled={!domain(url)} onClick={()=>write({sources:[...s.sources,{url,name:domain(url),note,group}]},'Source added · '+domain(url))}>Attach source</button></>}</>}
 {step===1&&<><div className="numbers"><strong>{s.sources.length}</strong> sources <strong>{new Set(s.sources.map(t=>t.group||domain(t.url))).size}</strong> origins</div>
 <p>The score compares headlines. Check the original reporting before connecting two stories.</p>
 {s.sources.map((t,i)=><label key={i}>{t.name}<input disabled={!can} value={draft.sources[i]?.group??domain(t.url)} onChange={e=>update({sources:draft.sources.map((x,j)=>i===j?{...x,group:e.target.value}:x)})}/></label>)}
 {can&&<><button className="btn" onClick={()=>write({sources:draft.sources},'Source origins reviewed.')}>Save origins</button>
 <label>Merge another file<select value={merge} onChange={e=>pick(e.target.value)}><option value="">Select an open file</option>{similar.map(t=><option value={t.id} key={t.id}>{Math.round(score(t.title,s.title)*100)} % · {t.title}</option>)}</select></label>
 <button className="btn" disabled={!merge} onClick={()=>send({action:'merge',target:merge,targetRev:stories.find(t=>t.id===merge)?.rev})}>Merge sources and archive second file</button></>}
 {can&&s.sources.length>1&&s.sources.map(t=><button key={t.url} className="btn" onClick={()=>send({action:"split",target:t.url})}>Separate {t.name}</button>)}<h4>Related coverage</h4>{stories.filter(t=>t.id!==s.id&&visible(t)&&(t.section===s.section||t.sources.some(u=>s.sources.some(v=>v.url===u.url)))).map(t=><a className="cross" key={t.id} href={'#read/'+t.id}>{t.title}</a>)}</>}
 {step===2&&<><div className="selects">{patchSelect('section',sections,'Section')}{patchSelect('format',formats,'Format')}{patchSelect('tone',tones,'Tone')}</div>
 <label>Editorial angle<textarea disabled={!can} value={draft.angle||""} placeholder="What changed? What would change our mind?" onChange={e=>update({angle:e.target.value})}/></label><label>Story thread<input disabled={!can} value={draft.thread||""} onChange={e=>update({thread:e.target.value})}/></label><h4>Headline selection</h4>{s.log.filter(e=>e.role===2||e.role===5).map((e,i)=><div className="cite" key={i}><small>{roles[e.role]}</small><p>{e.body}</p></div>)}{draft.variants.map((x,i)=><button className={'variant '+(draft.title===x?'chosen':'')} key={i} disabled={!can} onClick={()=>update({title:x})}>{draft.title===x&&<Check size={18}/>}{x}</button>)}
 {can&&<><label>Working headline<input value={draft.title} maxLength={120} onChange={e=>update({title:e.target.value})}/></label>
 <label>Other headlines, one per line<textarea defaultValue={s.variants.join('\n')} onChange={e=>update({variants:split(e.target.value)})}/></label>
 <button className="btn" onClick={()=>write({thread:draft.thread,angle:draft.angle,section:draft.section,format:draft.format,tone:draft.tone,title:draft.title,variants:[...new Set([draft.title,...draft.variants])].slice(0,8)},draft.format+' · '+draft.tone+' · “'+draft.title+'”')}>Save selection</button></>}</>}
 {(step===3||step===5)&&<>{step===5&&<details><summary>Reading copy</summary><h2>{s.title}</h2><p>{s.deck}</p>{s.paragraphs.map((t,i)=><p key={i}>{t}</p>)}</details>}
 <h4>Claims & evidence</h4>
 {s.sources.map((v,i)=><div className="cite" key={i}><a href={v.url} target="_blank" rel="noreferrer">{v.name}</a>
 {draft.checks?.map((check,j)=>check.url===v.url&&<div className="checkEdit" key={j}><select aria-label="Supporting paragraph" disabled={!can} value={check.paragraph||0} onChange={e=>update({checks:draft.checks?.map((t,k)=>j===k?{...t,paragraph:Number(e.target.value)||undefined}:t)})}><option value={0}>Whole story</option>{s.paragraphs.map((t,k)=><option key={k} value={k+1}>¶ {k+1} · {t.slice(0,55)}</option>)}</select><textarea disabled={!can} value={check.claim} placeholder="Claim and location in the original" onChange={e=>update({checks:draft.checks?.map((t,k)=>j===k?{...t,claim:e.target.value}:t)})}/>{can&&<button className="btn" onClick={()=>update({checks:draft.checks?.filter((_,k)=>j!==k)})}>Remove claim</button>}</div>)}
 {can&&<button className="btn" onClick={()=>update({checks:[...draft.checks||[],{url:v.url,claim:''}]})}>+ Add claim</button>}</div>)}
 {!s.sources.length&&<p>Add a source at the Wire first.</p>}
 <label>Open objections<textarea placeholder="No open objections" disabled={!can} value={draft.blockers?.join('\n')||''} onChange={e=>update({blockers:e.target.value.split('\n')})}/></label>
 {can&&<button className="btn" onClick={()=>write({checks:draft.checks?.filter(x=>x.claim.trim()),blockers:draft.blockers?.filter(x=>x.trim())},'Updated evidence and objections.')}>Save checks</button>}</>}
 {step===4&&<>{s.history?.length?<details className="diff"><summary>Compare with previous draft</summary>{s.paragraphs.map((t,i)=>t!==s.history![0].paragraphs[i]&&<div key={i}><del>{s.history![0].paragraphs[i]}</del><ins>{t}</ins></div>)}{s.history[0].paragraphs.slice(s.paragraphs.length).map((t,i)=><del key={i}>{t}</del>)}</details>:null}<label>Headline<input disabled={!can} value={draft.title} onChange={e=>update({title:e.target.value})}/></label>
 <label>Standfirst<textarea disabled={!can} value={draft.deck} onChange={e=>update({deck:e.target.value})}/></label>
 <label>Body · Separate paragraphs with blank lines<textarea className="copy" disabled={!can} value={draft.paragraphs.join('\n\n')} onChange={e=>update({paragraphs:e.target.value.split('\n\n')})}/></label>
 {can&&<button className="btn" onClick={()=>write({title:draft.title,deck:draft.deck,paragraphs:split(draft.paragraphs.join('\n'))},'Updated copy. Recheck the affected claims.')}>Save draft</button>}
 {can&&s.paragraphs.length>0&&<details><summary>Protect paragraphs · {draft.locks?.length||0}</summary>{s.paragraphs.map((p,i)=><label className="feed" key={i}><input type="checkbox" checked={draft.locks?.includes(i)||false} onChange={e=>update({locks:e.target.checked?[...draft.locks||[],i]:draft.locks?.filter(n=>n!==i)})}/>¶ {i+1} {p.slice(0,55)}</label>)}<button className="btn" onClick={()=>write({locks:draft.locks||[]},"Paragraph protection changed.")}>Save protection</button></details>}{s.history?.map((t,i)=><details key={i}><summary>{stamp(t.at)} · {t.title}</summary>{t.paragraphs.map((p,j)=><p key={j}>{p}</p>)}{can&&<button className="btn" onClick={()=>update(t)}>Load into editor</button>}</details>)}</>}
 {step===6&&<>{draft.image?<img style={{aspectRatio:"1.6",objectPosition:(draft.focus??50)+"% center"}} src={imagePath(draft.image)} alt={draft.alt||draft.caption}/>:<p>No image selected. Briefs, opinion and type-only layouts can run without art.</p>}
 {draft.image&&<label>Crop center · {draft.focus??50}%<input type="range" min="0" max="100" disabled={!can} value={draft.focus??50} onChange={e=>update({focus:+e.target.value})}/></label>}<label>Caption<input disabled={!can} value={draft.caption||''} onChange={e=>update({caption:e.target.value})}/></label>
 {draft.image&&<label>Image description for screen readers<textarea value={draft.alt||""} disabled={!can} onChange={e=>update({alt:e.target.value})}/></label>}
 {can&&<><div className="gallery">{Object.entries({...pictures,...Object.fromEntries((draft.art||[]).map((v,i)=>[v,"Study "+(i+1)]))}).map(([k,v])=><button key={k} className={draft.image===k?'chosen':''} onClick={()=>update({image:k,caption:'',alt:v})}><img src={imagePath(k)} alt={v}/></button>)}</div>
 <div className="row"><label className="btn"><Upload size={15}/> Upload AI art<input type="file" hidden accept="image/png,image/webp,image/jpeg" onChange={e=>upload(e.target.files?.[0])}/></label>
 <button className="btn" onClick={()=>update({image:'',caption:'',alt:''})}>Remove image</button><button className="btn hot" onClick={()=>write({art:draft.art,alt:draft.alt,focus:draft.focus,image:draft.image,caption:draft.caption},draft.image?'Selected · '+draft.caption:'Set without an image.')}>Save selection</button></div></>}</>}
 {step===7&&<><label>Page layout<select disabled={!can} value={draft.layout||"Automatic"} onChange={e=>update({layout:e.target.value})}>{layouts.map(l=><option key={l}>{l}</option>)}</select></label>
 <div className={"proof "+(draft.layout==="Type"?"typeProof":"")}>{draft.image&&draft.layout!=="Type"&&<img src={imagePath(draft.image)} alt={draft.alt||draft.caption} style={{objectPosition:(draft.focus??50)+"% center"}}/>}<div><small>{draft.section} / {draft.format}</small><h2>{draft.title}</h2><p>{draft.deck}</p></div></div>
 {can&&<button className="btn" onClick={()=>write({layout:draft.layout||"Automatic"},"Page layout chosen.")}>Save layout</button>}
 {s.assessment&&<details className="timeline" open><summary>Editorial review</summary>
 {Object.entries(s.assessment.dimensions).map(([k,v])=><div key={k}>{k} · {v} / 3</div>)}
 {([['Why now',s.assessment.whyNow],['Before',s.assessment.baseline],['Reader need',s.assessment.readerNeed],['Who decides',s.assessment.consequence],['Original finding',s.assessment.contribution],['Strongest objection',s.assessment.countercase],['First impression',s.assessment.coldRead],['What changed',s.assessment.changes],['Cover choice',s.assessment.coverChoice]]).map(([k,v])=>v?<p key={k}><b>{k}</b> · {v}</p>:null)}
 </details>}
 <div className="checklist">{checklist.map(([ok,k])=><div key={k}>{ok?<Check size={17}/>:<X color="#ff604b" size={17}/>}{k}</div>)}</div>
 {can&&<><label>{s.approved?'Publication note':'Review note'}<textarea value={sign} onChange={e=>signoff(e.target.value)} placeholder={s.approved?'What changed?':'Check sources, quotes, objections, tone and imagery.'}/></label>
 {s.status==="In progress"&&<button className="btn" disabled={!sign.trim()} onClick={()=>send({action:"decision",message:sign})}>Request a decision</button>} {!s.approved?<button className="btn" disabled={draft.layout!==s.layout||!sign||checklist.slice(0,-1).some(x=>!x[0])} onClick={()=>send({action:'approve',message:sign})}>Sign off</button>:<button className="btn hot" disabled={draft.layout!==s.layout||s.status!=='In progress'||!!s.live&&!sign} onClick={()=>send({action:'publish',message:sign})}>Publish</button>}</>}</>}
 </div>
}
function Proposal({send}:{send:Cmd}){
 const [url,set]=useState(''),[title,titleSet]=useState(location.hash.endsWith("/letters")?"Letter · Which photograph would you never let a machine fix?":""),[pitch,body]=useState('')
 return <form onSubmit={e=>{e.preventDefault();send({action:'create',patch:{title:title.trim()||domain(url)||pitch.slice(0,90),pitch,sources:url?[{name:domain(url),url}]:[]}})}}>
 <label>Source URL<input type="url" placeholder="https://…" value={url} onChange={e=>set(e.target.value)}/></label>
 <label>Working headline<input value={title} onChange={e=>titleSet(e.target.value)} placeholder="Optional" maxLength={120}/></label>
 <label>Article, excerpt or assignment<textarea value={pitch} onChange={e=>body(e.target.value)} rows={7} maxLength={5000} placeholder="What would you like us to investigate?"/></label>
 <p>A tip goes to the Wire for the next editorial meeting. It stays private while the desk checks the source.</p>
 <button className="btn hot" disabled={!url.trim()&&!pitch.trim()&&(!title.trim()||title.startsWith("Letter ·"))}>Send to the Wire</button></form>
}
export default function Room({data,id,reload,notify}:Args){
 const {stories,settings}=data
 const [follow,watch]=useState(false),[pinned,pin]=useState(''),[editing,freeze]=useState<Story>()
 const recent=[...stories].sort((a,b)=>(b.log.at(-1)?.at||'').localeCompare(a.log.at(-1)?.at||''))
 const current=(!pinned&&!id&&!follow?recent.find(t=>t.decision)||recent.find(t=>t.lang==='en'&&t.status!=='Archived'&&t.log.some(e=>e.by==='AI desk'||e.by==='Editor')):follow?recent.find(t=>t.log.some(e=>e.by==='AI desk'||e.by==='Editor')&&t.status!=='Archived'):stories.find(t=>t.id===(pinned||id)))||stories.find(t=>t.id==='mother')||stories[0]
 const s=editing||current
 const stale=!!editing&&stories.find(t=>t.id===editing.id)?.rev!==editing.rev
 const [step,stage]=useState(0),[drawer,open]=useState(''),[busy,wait]=useState(false),[playing,play]=useState(false),[note,set]=useState(''),[filter,search]=useState(''),[status,choose]=useState(''),[err,error]=useState(''),[days,delay]=useState(2)
 const last=useRef(s.rev)
 const [frame,jump]=useState(0),[answer,respond]=useState('')
 const decisions=stories.filter(t=>t.decision)
 const activity=recent.filter(t=>t.log.at(-1)?.at&&t.status!=='Archived').slice(0,4)
 useEffect(()=>{freeze(undefined);watch(false);pin('');if(id==='letters')open('Send a tip')},[id])
 useEffect(()=>{stage(follow?s.log.at(-1)?.role||0:s.status==='Published'?0:s.stage);play(false);jump(0);respond('');open(id==='letters'?'Send a tip':'');set('');error('');last.current=s.rev},[s.id])
 useEffect(()=>{if(s.rev!==last.current){last.current=s.rev;if(!busy&&!drawer&&!playing){stage(s.log.at(-1)?.role??s.stage)}}},[s.rev,busy,drawer,playing,s.stage,s.log])
 useEffect(()=>{if(!playing)return;const t=setTimeout(()=>{if(frame>=s.log.length-1)play(false);else{jump(frame+1);stage(s.log[frame+1].role)}},3200);return()=>clearTimeout(t)},[playing,frame,s.log.length])
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape')open('')};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[])
 const pick=(n:number)=>{pin(s.id);watch(false);if(n!==step)freeze(undefined);stage(n);play(false);error('')}
 const send:Cmd=async b=>{
 if(busy)return false
 if(stale&&b.action!=='scan'&&b.action!=='settings'){notify("A new version is available. Compare changes first.");return false}
 wait(true);error('')
 try{
 const r=await fetch('/api/desk',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),id:s.id,role:step,rev:s.rev,...b})}),j=await r.json() as {id:string,report:string,error:string}
 if(!r.ok){if(r.status===409)await reload();throw Error(j.error||'Could not save.')}
 await reload()
 freeze(undefined)
 if(b.action==='create'){location.hash='newsroom/'+j.id;open('')}
 if(b.action==='scan'){open('Source desk');notify(j.report.split('| ')[1].split('\n')[0])}
 else if(b.action==='note')set('')
 else notify(b.action==='publish'?'Published':'Saved')
 if(b.action==='reopen')pick(4)
 if(b.action==='approve')pick(7);if(b.action==='publish')notify('Published')
 return true
 }catch(e){error((e as Error).message);notify((e as Error).message);return false}finally{wait(false)}
 }
 const logs=s.log.filter(e=>e.role===step),boot=s.reconstructed||s.id.length<10
 const extra=stories.filter(t=>t.status==='In progress'||t.status==='Held').length
 const state=visible(s)
 const feedset=settings.feeds||Object.keys(feeds)
 return <div className="room"><div className="board">
 <div className="rbar"><a href="#Front Page" className="paperbrand">The Latent Times</a><span className="separator"/><a href="#Front Page" className="btn"><Newspaper size={16}/>Paper</a>
 <button className="btn auto" disabled={busy} onClick={()=>send({action:'settings',auto:!settings.auto,rev:settings.rev})}>{settings.auto?<Pause size={15}/>:<Play size={15}/>}Auto {settings.auto?'on':'off'}</button>
 <button className="btn" aria-label="Source desk" onClick={()=>open('Source desk')}><Settings2 size={17}/></button><button className="btn hot" onClick={()=>open('Send a tip')}><Plus size={17}/>Add tip</button></div>
 <div className="rtop"><h1>Newsroom<span>.</span></h1><div className="row"><button className={'btn '+(follow?'following':'')} aria-label="Follow the latest event" title="Follow the latest event" aria-pressed={follow} onClick={()=>{freeze(undefined);pin(follow?s.id:'');play(false);watch(!follow);if(!follow)stage(current.log.at(-1)?.role??0)}}><Scan size={16}/><span className="followlabel">{follow?'Following':'Follow live'}</span></button><button className="btn" onClick={()=>{choose('');open('Files')}}><Layers3 size={17}/>Files · {extra} open</button><button className="btn" disabled={busy||!feedset.length} onClick={()=>send({action:'scan',rev:settings.rev})}><Radio size={17} className={busy?'spin':''}/>{busy?'Working…':'Scan feeds'}</button></div></div>
 <div className="tray"><button onClick={()=>{choose('Decision');open('Files')}} className="decisionCount"><b>{decisions.length}</b> Decision needed</button>{(activity.length?activity:stories.filter(t=>t.lang==="en").slice(0,4)).map(t=><a href={"#newsroom/"+t.id} key={t.id} onClick={()=>{watch(false);pin(t.id);freeze(undefined)}}><small>{roles[t.log.at(-1)?.role??t.stage]} · {t.status}</small><span>{t.title}</span></a>)}</div>
 <div className="machine">
 <div className="rmeta"><button className="topic" onClick={()=>open('Files')}>{s.title}<ChevronDown size={18}/></button><span className="tag">{grade(s)} · {s.decision?"Decision needed":s.status}{s.until?' until '+stamp(s.until):''}</span>
 <button className="replay" disabled={!s.log.length||!!editing} onClick={()=>{watch(false);pin(s.id);if(!playing){stage(s.log[0]?.role??0);jump(0)}play(!playing)}}>{playing?<Pause size={14}/>:<Play size={14}/>}{playing?'Stop':'Replay'}</button></div>
 <Engine s={playing?{...s,log:s.log.slice(0,frame+1)}:s} step={step} pick={pick} run={playing||busy}/>
 {playing&&s.log[frame]&&<div className="event"><small>{frame+1} / {s.log.length} · {stamp(s.log[frame].at)} · {roles[step]}</small>{s.log[frame].body}</div>}
 </div>
 <div className="deskgrid">
 <section className="inspect"><div className="row station"><span className="micro">Desk 0{step+1} / 08</span><div className="row">
 {state&&<a href={'#read/'+s.id} className="btn"><BookOpen size={15}/>Read</a>}
 {s.decision?null:s.status==='Published'?<button className="btn" onClick={()=>send({action:'reopen'})}>New revision</button>:s.status!=='In progress'?<button className="btn" onClick={()=>send({action:'resume'})}>Resume</button>:<button className="btn" onClick={()=>open('Hold')}><Clock3 size={14}/>Hold</button>}</div></div>
 {s.decision&&<div className="verdict"><b>Decision needed</b><p>{s.decision}</p><textarea value={answer} placeholder="Record your decision and reasoning" onChange={e=>respond(e.target.value)}/><button className="btn" disabled={!answer.trim()||busy} onClick={()=>send({action:"resolve",message:answer})}>Return for review</button></div>}
 <h2>{stages[step]}</h2>
 {!playing&&logs.length>0&&<div className="verdict">{logs.at(-1)?.body}</div>}
 {err&&!drawer&&<p role="alert">{err}</p>}
 {stale&&<div className="alertline">New version available. Copy unsaved changes before reloading.<button className="btn" onClick={()=>freeze(undefined)}>Load new version</button></div>}
 <fieldset onChangeCapture={()=>{if(!editing){freeze(s);play(false);pin(s.id);watch(false)}}} disabled={busy||playing}><Edit key={s.id+':'+s.rev+':'+step} s={s} step={step} stories={stories} send={send} notify={notify}/></fieldset>
 </section>
 <section className="log"><div className="row"><h3>Desk notes</h3><History size={17}/></div>
 <small>{boot?'Launch edition · reconstructed notes':'Event log · Updates automatically'}</small>
 <form onSubmit={async e=>{e.preventDefault();await send({action:'note',message:note})}}><input placeholder={'Note to '+roles[step]+' …'} maxLength={1400} value={note} onChange={e=>set(e.target.value)}/><button className="btn" disabled={busy||!note.trim()} aria-label="Add note"><Plus size={20}/></button></form>
 <div className="logscroll">{[...s.log].reverse().map((e,i)=><button className={'entry '+(step===e.role?'focus':'')} onClick={()=>pick(e.role)} key={i}><div className="row"><b>{roles[e.role]}</b><span>{e.by&&e.by+' · '}{stamp(e.at)}</span></div>{e.body}</button>)}</div></section>
 </div>
 <div className="rfoot"><a href="#watch">Reader view</a>Last edition check · {settings.last?stamp(settings.last):'No scans yet'} <button onClick={()=>open('Source desk')}>Sources & logs</button></div>
 </div>
 {drawer&&<><div className="shade" onClick={()=>open('')}/><aside className="drawer" role="dialog" aria-label={drawer}>
 <div className="row"><h2>{drawer}</h2><button className="btn" aria-label="Close" onClick={()=>open('')}><X size={20}/></button></div>
 <fieldset disabled={busy}>
 {drawer==='Files'&&<><input placeholder="Find a story …" value={filter} onChange={e=>search(e.target.value)}/><select value={status} onChange={e=>choose(e.target.value)}><option value="Decision">Decision needed ({decisions.length})</option><option value="">All files ({stories.length})</option>{['In progress','Held','Published','Archived'].map(t=><option key={t} value={t}>{t} ({stories.filter(v=>v.status===t).length})</option>)}</select>
 {stories.filter(t=>(!status||t.status===status||status==="Decision"&&t.decision)&&normalized(t.title+' '+t.section+' '+t.sources.map(a=>a.name).join(' ')).includes(normalized(filter))).map(t=><a key={t.id} className={'file '+(s.id===t.id?'fsel':'')} href={'#newsroom/'+t.id} onClick={()=>{watch(false);pin(t.id);freeze(undefined);open('')}}><small>{t.status} · {t.sources.length} sources · {roles[t.stage]}</small>{t.title}</a>)}</>}
 {drawer==='Send a tip'&&<Proposal send={send}/>}
 {drawer==='Hold'&&<><p>An editor must release a manual hold before publication.</p>
 <select value={days} onChange={e=>delay(+e.target.value)}>{[1,2,3,7,0].map(n=><option key={n} value={n}>{n?n+' day'+(n>1?'s':''):'Until released by an editor'}</option>)}</select>
 <div className="row"><button className="btn hot" onClick={async()=>{if(await send({action:'hold',days}))open('')}}>Hold</button>
 <button className="btn" onClick={async()=>{if(await send({action:'archive'}))open('')}}>Archive</button></div></>}
 {drawer==='Source desk'&&<><p>Daily meetings at 07:00 and 17:00 Berlin time. Scans collect up to four items per feed. The editorial desks verify the original sources before publication.</p>
 {Object.keys(feeds).map(k=><label key={k} className="feed"><input type="checkbox" checked={feedset.includes(k)} onChange={()=>send({action:'settings',feeds:feedset.includes(k)?feedset.filter(v=>v!==k):[...feedset,k],rev:settings.rev})}/>{k} <small>{settings.metrics?.[k]?.error||settings.metrics?.[k]?.last&&stamp(settings.metrics[k].last)}</small><a target="_blank" rel="noreferrer" href={feeds[k]}>RSS</a></label>)}
 <button className="btn hot" disabled={!feedset.length} onClick={()=>send({action:'scan',rev:settings.rev})}><RefreshCw size={15}/>Scan now</button>
 <h4>Scan history</h4>{settings.runs?.map((t,i)=><div className="runline" key={i}><small>{stamp(t.split(' | ')[0])}</small>{t.split(' | ').slice(1).join(' | ')}</div>)||<p>No scans yet.</p>}</>}
 {err&&<p role="alert">{err}</p>}
 </fieldset></aside></>}
 </div>
}
