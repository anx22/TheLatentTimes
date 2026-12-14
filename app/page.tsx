"use client"
import {useEffect,useState,useRef,useCallback,createContext,useContext} from "react"
import {ArrowUpRight,Bookmark,Search,X,ChevronLeft,ChevronRight,Menu,Share2,AudioLines,ListFilter,Clock3,Plus,ChevronDown,Check,Library,TextCursorInput} from "lucide-react"
import {sections,type Story,type Desk,visible,readTime,imagePath,today,normalized,related,names,stages} from "@/lib/paper"
import {edition,launchCover} from "@/lib/edition"
import Room from "./room"
export function Star({size=24}:{size?:number}){return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden>{Array.from({length:8},(_,i)=><path key={i} d="M20 1V39" stroke="currentColor" strokeWidth="3.3" transform={'rotate('+22.5*i+' 20 20)'}/>)}</svg>}
const fmt=(d:string,opts:Intl.DateTimeFormatOptions={day:"2-digit",month:"short"})=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{...opts,timeZone:'Europe/Berlin'})
const App=createContext({saved:[] as string[],mark:(id:string)=>{},toast:(s:string)=>{}})
function Save({s,label=false}:{s:Story,label?:boolean}){
 const {saved,mark}=useContext(App),on=saved.includes(s.id)
 return <button className={'mark '+(on?'on':'')} aria-label={on?"Remove bookmark":"Save"} title={on?"Remove bookmark":"Save"} aria-pressed={on} onClick={()=>mark(s.id)}><Bookmark size={19} fill={on?'currentColor':'none'}/>{label&&(on?'Saved':'Save')}</button>
}
function Meta({s}:{s:Story}){return <span className="meta"><b>{s.section}</b>{s.lang==="de"&&<> · DE</>}<i/>{s.format==='Brief'?fmt(s.date):s.format}</span>}
function Lead({list}:{list:Story[]}){
 const [index,set]=useState(0),start=useRef(0),s=list[index%list.length],n=list.length
 const slide=(x:number)=>set((index+x+n)%n)
 const [failed,fail]=useState('')
 const type=failed===s.image||!s.image||s.layout==='Type'
 const layout=type?'type':s.layout&&s.layout!=='Automatic'?s.layout.toLowerCase().replace(' ','-'):'full-bleed'
 return <section className={'folio '+layout} onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{const diff=e.changedTouches[0].clientX-start.current;if(Math.abs(diff)>65)slide(diff>0?-1:1)}}>
 <a href={'#read/'+s.id} key={s.id} className="opening">
 <div className="leadCopy">
 <div className="kicker"><Star size={18}/>{s.format==='Cover'?'The Cover Story':s.section+' / '+s.format}</div>
 <h1 className={s.title.length>46?'shrink':''}>{s.title}</h1>
 <p>{s.deck}</p>
 <span className="readOn">Read {s.format==='Cover'?'cover story':'story'} <ArrowUpRight size={20}/></span>
 </div>
 {!type&&<div className={"plate "+(s.image==="contact"?"triptych":"")}><img src={imagePath(s.image)} alt={s.alt||s.caption} fetchPriority="high" style={{objectPosition:(s.focus??50)+'% 36%'}} onError={()=>fail(s.image)}/>{layout==='diptych'&&list[(index+1)%n].image&&<img src={imagePath(list[(index+1)%n].image)} alt={list[(index+1)%n].caption}/>}</div>}
 </a>
 {n>1&&<div className="turn"><button aria-label="Previous feature" onClick={()=>slide(-1)}><ChevronLeft size={17}/></button><span>0{index+1} <i>/</i> 0{n}</span><button aria-label="Next feature" onClick={()=>slide(1)}><ChevronRight size={17}/></button></div>}
 </section>
}
function Front({stories}:{stories:Story[]}){
 const long=stories.filter(s=>s.format!=='Brief'),news=stories.filter(s=>s.format==='Brief')
 const eligible=long.filter(s=>s.format!=='Picture note'&&!(s.format==='Cover'&&s.reconstructed))
 const covers=eligible.sort((a,b)=>b.date.localeCompare(a.date)||Number(b.format==='Cover')-Number(a.format==='Cover')).slice(0,5)
 const rest=long.filter(s=>s.id!==covers[0]?.id)
 return <><div className="lead">{covers.length>0&&<Lead list={covers}/>}<aside className="wire">
 <div className="railhead"><div className="signal"><AudioLines size={24} strokeWidth={2.2}/></div>Latest</div>
 <div className="lines">{news.slice(0,4).map(s=><div key={s.id} className="headline"><a href={'#read/'+s.id}><Meta s={s}/><h3>{s.title}</h3></a><Save s={s}/></div>)}</div>
 <a className="all" href="#Briefs"><span>All briefs</span><Plus size={17}/></a>
 </aside></div>
 <div className="sectionbar"><Star size={23}/><h2>In Focus</h2><hr/></div>
 <div className="columns">{rest.map(s=><div key={s.id} className="story"><a href={'#read/'+s.id}>{s.image&&<img src={imagePath(s.image)} alt={s.alt||s.caption} loading="lazy"/>}<Meta s={s}/><h2>{s.title}</h2><p>{s.deck}</p></a><Save s={s}/></div>)}</div>
 <a className="behind" href="#newsroom"><Star size={48}/><div><span className="mono">Inside the Newsroom</span><h2>How did we make this paper?</h2></div><span className="pill">Watch the desks</span></a>
 <div className="sectionbar"><Star size={23}/><h2>Letters</h2><hr/></div>
 <a className="letter" href="#newsroom/letters">What should the newsroom investigate next?<span>Write to the editors</span></a>
 </>}
function Contact(){
 const [active,select]=useState(1)
 return <figure className="contact"><div><img src="/contact.webp" alt={['First portrait, a model looking down','Middle portrait, a model looking into the lens','Third portrait, a model with closed eyes'][active]} style={{objectPosition:active*50+'% center',left:(-active*100)+'%'}}/></div><figcaption>AI illustration · The Picture Desk · December 12, 2026</figcaption><div className="frames">{['Frame 01','Frame 02 · Cover','Frame 03'].map((t,i)=><button key={i} aria-pressed={i===active} onClick={()=>select(i)}>{t}</button>)}</div></figure>
}
function History(){
 const [issues,set]=useState<{id:string,updated:string}[]>([]),[v,show]=useState<Story[]>([]),[idx,choose]=useState('')
 useEffect(()=>{fetch('/api/desk?issues=1').then(r=>r.json()).then(v=>set(v as {id:string,updated:string}[])).catch(()=>{})},[])
 useEffect(()=>{if(!idx)return;let live=true;fetch('/api/desk?snapshot='+encodeURIComponent(idx)).then(r=>r.json()).then(x=>{if(live)show((x as Desk).stories||[])}).catch(()=>{});return()=>{live=false}},[idx])
 return <details className="timeline"><summary>Past editions · {issues.length+1}</summary><select value={idx} onChange={e=>{show([]);choose(e.target.value)}}><option value="">Dec 12, 2026 · English launch</option>{issues.map(x=><option key={x.id} value={x.id}>{new Date(x.updated).toLocaleString('en-GB')}</option>)}</select>{(idx?v:edition.filter(s=>s.lang==='en').map(s=>s.id==='mother'?launchCover:s)).map(t=><details key={t.id}><summary>{t.title}</summary><p>{t.deck}</p>{t.image&&<img src={imagePath(t.image)} alt={t.caption}/>}{t.paragraphs.map((p,i)=><p key={i}>{p.replace(/^##/,'')}</p>)}<a href={'#read/'+t.id}>Read current version</a></details>)}</details>
}
function Watch(){
 const [list,set]=useState<Story[]>([]),[error,fail]=useState(false)
 useEffect(()=>{const read=()=>fetch('/api/desk?watch=1').then(r=>r.json()).then(v=>{set((v as Desk).stories);fail(false)}).catch(()=>fail(true));read();const t=setInterval(read,15000);return()=>clearInterval(t)},[])
 return <div className="listing"><h1>Inside the Newsroom</h1><p>Published stories · A read-only view of the desks behind each edition.</p>{error&&<p>Unable to load records.</p>}{list.filter(t=>t.log.length).map(t=><details key={t.id} className="timeline"><summary>{t.title}</summary>{t.reconstructed&&<small>Reconstructed launch notes</small>}{t.log.map((e,i)=><p key={i}><b>{stages[e.role]}</b> · {e.body||e.at&&new Date(e.at).toLocaleString('en-GB')}</p>)}<a href={'#read/'+t.id}>Read the story</a></details>)}</div>
}
function Listing({stories,mode}:{stories:Story[],mode:string}){
 const {saved}=useContext(App),[q,set]=useState(''),[type,filter]=useState('')
 const entries=stories.filter(s=>(mode==="Saved"?saved.includes(s.id):mode==="Briefs"?s.format==="Brief":sections.includes(mode)?s.section===mode:true)&&(!type||s.format===type)&&normalized([s.title,s.deck,s.section,...s.paragraphs,s.id==='mother'?launchCover.title:'',...s.sources.map(x=>x.name)].join(' ')).includes(normalized(q)))
 return <div className="listing"><h1>{mode}</h1>{mode==="Archive"&&<History/>}
 {(mode==='Search'||mode==='Archive')&&<div className="searchbox"><Search/><input autoFocus={mode==='Search'} type="search" value={q} placeholder="Search articles, topics and sources…" onChange={e=>set(e.target.value)}/></div>}
 {mode!=='Briefs'&&<div className="filters"><ListFilter size={16}/>{['',...new Set(stories.map(s=>s.format))].map(x=><button key={x} className={type===x?'active':''} onClick={()=>filter(x)}>{x||'All'}</button>)}</div>}
 {!entries.length&&<p>{mode==='Saved'&&!saved.length?'Use the bookmark icon to save stories on this device.':'No matching stories.'}</p>}
 {entries.map(s=><div key={s.id} className="result"><a href={'#read/'+s.id}>{s.image&&<img src={imagePath(s.image)} alt=""/>}<div><Meta s={s}/><h2>{s.title}</h2><p>{s.deck}</p><span className="date">{fmt(s.date,{day:'numeric',month:'short',year:'numeric'})} · {readTime(s)} min read</span></div></a><Save s={s}/></div>)}
 </div>}
function Article({s,all}:{s:Story,all:Story[]}){
 const {toast}=useContext(App),[big,set]=useState(false)
 const siblings=all.filter(t=>t.lang===s.lang&&related(s,t));const next=siblings[0]||all.find(t=>t.lang===s.lang&&t.id!==s.id&&t.section===s.section)||all.find(t=>t.id!==s.id)!
 return <article lang={s.lang} className={big?'big':''}>
 <div className="intro"><Meta s={s}/><h1>{s.title}</h1>{(s.format!=='Brief'||!s.paragraphs[0]?.startsWith(s.deck))&&<p>{s.deck}</p>}
 <div className="tools"><span>{fmt(s.date,{day:'numeric',month:'long',year:'numeric'})} · {readTime(s)} min read</span><button aria-label="Change text size" onClick={()=>set(!big)}>Aa</button><Save s={s}/><button aria-label="Copy link" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);toast("Link copied")}catch{window.prompt("Article link",location.href)}}}><Share2 size={18}/></button></div></div>
 {s.id==="mother"&&s.image==="contact"&&<Contact/>}{s.image&&!(s.id==="mother"&&s.image==="contact")&&<figure><img src={imagePath(s.image)} alt={s.alt||s.caption}/><figcaption>AI illustration · {s.caption}</figcaption></figure>}
 <div className="prose"><div className="credit">The Latent Times · {s.format==="Picture note"?"Picture Desk":"AI "+s.format}{s.original&&<> · <a href={"#read/"+s.original}>German original</a></>}{all.filter(v=>v.original===s.id).map(v=><a href={"#read/"+v.id} key={v.id}> · English version</a>)}</div>{s.paragraphs.map((t,i)=>t.startsWith('##')?<h2 key={i}>{t.slice(2)}</h2>:<p key={i}>{t}{s.sources.map((v,j)=>s.checks?.some(x=>x.paragraph===i+1&&x.url===v.url)?<a key={j} className="fn" aria-label={"Source "+(j+1)} href={v.url} target="_blank" rel="noreferrer">[{j+1}]</a>:null)}</p>)}
 {s.format==="Picture note"&&s.id==="mother"&&<details className="timeline"><summary>Original essay · December 12, 2026</summary><h2>{launchCover.title}</h2><p>{launchCover.deck}</p>{launchCover.paragraphs.map((t,i)=><p key={i}>{t}</p>)}</details>}
 {s.updates?.map((t,i)=><small key={i}>Update · {t}</small>)}
 {s.sources.length>0&&<div className="sourceList"><h3>Sources & evidence</h3>{s.sources.map((v,i)=><a href={v.url} target="_blank" rel="noreferrer" key={i}>{i+1}. {v.name}<small>{s.checks?.filter(c=>c.url===v.url).map(x=>x.claim).join(" ")||v.note}</small></a>)}</div>} {siblings.length>0&&<details className="timeline"><summary>Follow this thread · {s.thread}</summary>{siblings.map(t=><a key={t.id} href={"#read/"+t.id}>{fmt(t.date)} · {t.title}</a>)}</details>}
 <a className="redlink" href={'#newsroom/'+s.id}><Star/>Inside the newsroom</a>
 <a href={'#read/'+next.id} className="more"><span className="mono">Read next</span><h2>{next.title}</h2></a>
 </div></article>
}
function Header({mode,day,issue}:{mode:string,day:string,issue:number}){
 const [open,toggle]=useState(false),{saved}=useContext(App)
 useEffect(()=>{const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')toggle(false)};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc)},[])
 return <header><div className="utility"><div><button aria-label="Menu" onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button><a aria-label="Search" href="#Search"><Search size={21}/></a></div>
 <div className="stamp"><span>{fmt(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span><i/><span>Issue No. {String(issue).padStart(2,'0')}</span></div>
 <div><a className="saves" href="#Saved" aria-label="Saved"><Bookmark size={20} fill={saved.length?'currentColor':'none'}/>{saved.length>0&&<sup>{saved.length}</sup>}</a><a href="#newsroom" className="redButton"><span className="lamp"/>Newsroom</a></div></div>
 <a className="brand" href="#Front Page">The Latent Times</a>
 <nav>{['Front Page',...sections,'Archive'].map(x=><a key={x} className={mode===x?'selected':''} href={'#'+x}>{x}</a>)}</nav>
 {open&&<><div className="curtain" onClick={()=>toggle(false)}/><div className="menu" onClick={()=>toggle(false)}>{['Front Page','Briefs',...sections,'Archive','Saved','Newsroom'].map(x=><a key={x} href={'#'+(x==='Newsroom'?'newsroom':x)}>{x}</a>)}</div></>}</header>
}
export default function Page(){
 const serial=useRef(0)
 const [data,setData]=useState<Desk>({stories:edition,settings:{auto:true,rev:0}}),[route,setRoute]=useState('Front Page'),[saved,setSaved]=useState<string[]>([]),[message,notify]=useState(''),[offline,down]=useState(false),[ready,readySet]=useState(false)
 const [mode,id]=route.split('/'),room=mode==='newsroom'
 const reload=useCallback(async()=>{const token=++serial.current;try{const r=await fetch('/api/desk'+(/^#(newsroom|redaktion)/.test(location.hash)?'':'?edition=1'),{cache:"no-store"});if(!r.ok)throw Error();const v=await r.json();if(serial.current!==token)return;setData(v as Desk);down(false);readySet(true)}catch{down(true)}},[])
 useEffect(()=>{
 const change=()=>{const [key,x]=decodeURIComponent(location.hash.slice(1)).split("/");const aliases:Record<string,string>={...names,Titelseite:"Front Page",redaktion:"newsroom",lesen:"read",Suche:"Search",Merkliste:"Saved",Archiv:"Archive",Meldungen:"Briefs"};setRoute((aliases[key]||key||"Front Page")+(x?"/"+x:""));window.scrollTo(0,0)}
 change();try{setSaved(JSON.parse(localStorage.latent||'[]'))}catch{}window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)
 },[reload])
 useEffect(()=>{reload();const t=setInterval(()=>{if(!document.hidden)reload()},room?6000:60000);return()=>clearInterval(t)},[room,reload])
 useEffect(()=>{if(message){const t=setTimeout(()=>notify(''),2600);return()=>clearTimeout(t)}},[message])
 function mark(id:string){const a=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id];setSaved(a);try{localStorage.latent=JSON.stringify(a)}catch{}notify(a.includes(id)?'Story saved':'Bookmark removed')}
 const all=data.stories.map(visible).filter(Boolean) as Story[]
 all.sort((a,b)=>b.date.localeCompare(a.date))
 const english=all.filter(t=>t.lang==="en");const story=all.find(s=>s.id===id)
 useEffect(()=>{document.title=(story&&mode==="read"?story.title+" · ":room?"Newsroom · ":"")+"The Latent Times"},[story?.title,mode,room])
 return <App.Provider value={{saved,mark,toast:notify}}>
 {offline&&<div className="alert">Newsroom offline. Showing last available edition. <button onClick={reload}>Retry</button></div>}
 {room?<Room data={data} id={id} reload={reload} notify={notify}/>:<div className="sheet"><Header mode={mode} day={all[0].date} issue={new Set(all.filter(s=>s.date>='2026-12-12').map(s=>s.date)).size}/>
 <main>{mode==="watch"?<Watch/>:mode==='Front Page'?<Front stories={english}/>:mode==='read'?story?<Article key={story.id} s={story} all={all}/>:<p>{ready?'Story not found.':'Loading…'}</p>:<Listing stories={["Saved","Search","Archive"].includes(mode)?all:english} mode={mode} key={mode}/>}</main>
 <footer><a href="#Front Page">The Latent Times</a><span>Written, illustrated and edited by AI</span><a href="#Archive">Archive</a><a href="#watch">Inside the Newsroom</a><a href="#newsroom">Newsroom</a></footer></div>}
 {message&&<div role="status" className="toast">{message}</div>}
 </App.Provider>
}
