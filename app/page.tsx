"use client"
import {useEffect,useState,useMemo,useRef,useCallback,createContext,useContext} from "react"
import {ArrowUpRight,Bookmark,Search,X,ChevronLeft,ChevronRight,Menu,Share2,AudioLines,ListFilter,Clock3,Plus,ChevronDown,Check,Library,TextCursorInput} from "lucide-react"
import {sections,type Story,type Desk,visible,readTime,imagePath,today,normalized,related,names} from "@/lib/paper"
import {edition,launchCover} from "@/lib/edition"
import {publicCopy,publishedStories} from "@/lib/publication"
import {Digest,DigestLink,Follow,useDigest} from "./digest"
import TopicMap from "./topic-map"
import {mapHref} from "../lib/topic-map"
import {topic} from "../lib/digest"
import Watch from "./watch"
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
 <a className="behind" href="#watch"><Star size={48}/><div><span className="mono">Inside the Newsroom</span><h2>How did we make this paper?</h2></div><span className="pill">Watch the desks</span></a>
 <div className="sectionbar"><Star size={23}/><h2>Editorial Tips</h2><hr/></div>
 <a className="letter" href="#newsroom/letters">Submit a tip in the newsroom<span>Editor access</span></a>
 </>}
function Contact(){
 const [active,select]=useState(1)
 return <figure className="contact"><div><img src="/contact.webp" alt={['First portrait, a model looking down','Middle portrait, a model looking into the lens','Third portrait, a model with closed eyes'][active]} style={{objectPosition:active*50+'% center',left:(-active*100)+'%'}}/></div><figcaption>AI illustration · The Picture Desk · December 12, 2026</figcaption><div className="frames">{['Frame 01','Frame 02 · Cover','Frame 03'].map((t,i)=><button key={i} aria-pressed={i===active} onClick={()=>select(i)}>{t}</button>)}</div></figure>
}
function Listing({stories,mode}:{stories:Story[],mode:string}){
 const {saved}=useContext(App),[q,set]=useState(''),[type,filter]=useState('')
 const entries=stories.filter(s=>(mode==="Saved"?saved.includes(s.id):mode==="Briefs"?s.format==="Brief":sections.includes(mode)?s.section===mode:true)&&(!type||s.format===type)&&normalized([s.title,s.deck,s.section,...s.paragraphs,s.id==='mother'?launchCover.title:'',...s.sources.map(x=>x.name)].join(' ')).includes(normalized(q)))
 return <div className="listing"><h1>{mode}</h1>
 {(mode==='Search'||mode==='Archive')&&<div className="searchbox"><Search/><input autoFocus={mode==='Search'} type="search" value={q} placeholder="Search articles, topics and sources…" onChange={e=>set(e.target.value)}/></div>}
 {mode!=='Briefs'&&<div className="filters"><ListFilter size={16}/>{['',...new Set(stories.map(s=>s.format))].map(x=><button key={x} className={type===x?'active':''} onClick={()=>filter(x)}>{x||'All'}</button>)}</div>}
 {!entries.length&&<p>{mode==='Saved'&&!saved.length?'Use the bookmark icon to save stories on this device.':'No matching stories.'}</p>}
 {entries.map(s=><div key={s.id} className="result"><a href={'#read/'+s.id}>{s.image&&<img src={imagePath(s.image)} alt=""/>}<div><Meta s={s}/><h2>{s.title}</h2><p>{s.deck}</p><span className="date">{fmt(s.date,{day:'numeric',month:'short',year:'numeric'})} · {readTime(s)} min read</span></div></a><Save s={s}/></div>)}
 </div>}
function Article({s,all,digest}:{s:Story,all:Story[],digest:ReturnType<typeof useDigest>}){
 const {toast}=useContext(App),[big,set]=useState(false)
 const siblings=all.filter(t=>t.lang===s.lang&&related(s,t));const next=siblings[0]||all.find(t=>t.lang===s.lang&&t.id!==s.id&&t.section===s.section)||all.find(t=>t.id!==s.id)!
 return <article lang={s.lang} className={big?'big':''}>
 <div className="intro"><Meta s={s}/><h1>{s.title}</h1>{(s.format!=='Brief'||!s.paragraphs[0]?.startsWith(s.deck))&&<p>{s.deck}</p>}
 <div className="tools"><span>{fmt(s.date,{day:'numeric',month:'long',year:'numeric'})} · {readTime(s)} min read</span><button aria-label="Change text size" onClick={()=>set(!big)}>Aa</button><Save s={s}/><button aria-label="Copy link" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);toast("Link copied")}catch{window.prompt("Article link",location.href)}}}><Share2 size={18}/></button></div></div>
 {s.id==="mother"&&s.image==="contact"&&<Contact/>}{s.image&&!(s.id==="mother"&&s.image==="contact")&&<figure><img src={imagePath(s.image)} alt={s.alt||s.caption}/><figcaption>AI illustration · {s.caption}</figcaption></figure>}
 <div className="prose"><div className="credit">The Latent Times · {s.format==="Picture note"?"Picture Desk":"AI "+s.format}{s.original&&<> · <a href={"#read/"+s.original}>German original</a></>}{all.filter(v=>v.original===s.id).map(v=><a href={"#read/"+v.id} key={v.id}> · English version</a>)}</div>{s.paragraphs.map((t,i)=>t.startsWith('##')?<h2 key={i}>{t.slice(2)}</h2>:<p key={i}>{t}{s.sources.map((v,j)=>s.checks?.some(x=>x.paragraph===i+1&&x.url===v.url)?<a key={j} className="fn" aria-label={"Source "+(j+1)} href={v.url} target="_blank" rel="noreferrer">[{j+1}]</a>:null)}</p>)}
 {s.format==="Picture note"&&s.id==="mother"&&<details className="timeline"><summary>Original essay · December 12, 2026</summary><h2>{launchCover.title}</h2><p>{launchCover.deck}</p>{launchCover.paragraphs.map((t,i)=><p key={i}>{t}</p>)}</details>}
 {s.updates?.map((t,i)=><small key={i}>Update · {t}</small>)}
 {s.sources.length>0&&<div className="sourceList"><h3>Sources & evidence</h3>{s.sources.map((v,i)=><a href={v.url} target="_blank" rel="noreferrer" key={i}>{i+1}. {v.name}<small>{s.checks?.filter(c=>c.url===v.url).map(x=>x.claim).join(" ")||v.note}</small></a>)}</div>} {s.lang==="en"&&s.thread?.trim()&&<div className="lt-actions"><Follow tag={s.thread.trim().toLowerCase()} state={digest}/><a href={mapHref(topic(s))}>Topic Map ↗</a><a href="#Digest">The Digest ↗</a>{digest.temporary&&<small>Saved for this session only.</small>}</div>}{siblings.length>0&&<details className="timeline"><summary>Related stories</summary>{siblings.map(t=><a key={t.id} href={"#read/"+t.id}>{fmt(t.date)} · {t.title}</a>)}</details>}
 <a className="redlink" href={'#watch/'+s.id}><Star/>Inside the newsroom</a>
 {!s.reconstructed&&s.lang==="en"&&<div className="article-records"><a href={'#watch/'+s.id+'/changes'}>Compare edits <ArrowUpRight size={15}/></a><a href={'#watch/'+s.id+'/proof'}>Review record <ArrowUpRight size={15}/></a></div>}
 {next&&<a href={'#read/'+next.id} className="more"><span className="mono">Read next</span><h2>{next.title}</h2></a>}
 </div></article>
}
function Header({mode,day}:{mode:string,day:string}){
 const [open,toggle]=useState(false),{saved}=useContext(App)
 useEffect(()=>{const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')toggle(false)};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc)},[])
 return <header><div className="utility"><div><button aria-label="Menu" onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button><a aria-label="Search" href="#Search"><Search size={21}/></a></div>
 <div className="stamp"><span>{fmt(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span><i/><span>Beta</span></div>
 <div><a className="saves" href="#Saved" aria-label="Saved"><Bookmark size={20} fill={saved.length?'currentColor':'none'}/>{saved.length>0&&<sup>{saved.length}</sup>}</a><a href="#watch" className="redButton"><span className="lamp"/>Newsroom</a></div></div>
 <a className="brand" href="#Front Page">The Latent Times</a>
 <nav>{['Front Page','Digest','Map',...sections,'Archive'].map(x=><a key={x} className={mode===x?'selected':''} href={'#'+x}>{x==="Map"?"Topic Map":x}</a>)}</nav>
 {open&&<><div className="curtain" onClick={()=>toggle(false)}/><div className="menu" onClick={()=>toggle(false)}>{['Front Page','Digest','Map','Briefs',...sections,'Archive','Saved','Newsroom'].map(x=><a key={x} href={'#'+(x==='Newsroom'?'watch':x)}>{x==="Map"?"Topic Map":x}</a>)}</div></>}</header>
}
export default function Page(){
 const serial=useRef(0)
 const [stories,setStories]=useState(()=>publishedStories(edition).map(publicCopy))
 const [desk,setDesk]=useState<Desk|null>(null),[signIn,setSignIn]=useState(false)
 const [route,setRoute]=useState('Front Page'),[saved,setSaved]=useState<string[]>([]),[message,notify]=useState(''),[offline,down]=useState(false),[ready,readySet]=useState(false)
 const [mode,id,eventTime]=route.split('/'),room=mode==='newsroom',watching=mode==='watch'
 const reload=useCallback(async()=>{
  const token=++serial.current
  const newsroom=/^#(?:newsroom|redaktion)(?:\/|$)/.test(location.hash)
  try{
   const r=await fetch('/api/desk'+(newsroom?'':'?edition=1'),{cache:"no-store"})
   if(serial.current!==token)return
   if(newsroom&&r.status===401){setDesk(null);setSignIn(true);down(false);return}
   if(!r.ok)throw Error()
   const v=await r.json() as Desk
   if(serial.current!==token)return
   if(newsroom){setDesk(v);setSignIn(false)}
   else{setStories(v.stories);readySet(true)}
   down(false)
  }catch{if(serial.current===token)down(true)}
 },[])
 useEffect(()=>{
 const change=()=>{const [key,x,at]=decodeURIComponent(location.hash.slice(1)).split("/");const aliases:Record<string,string>={...names,Titelseite:"Front Page",redaktion:"newsroom",lesen:"read",Suche:"Search",Merkliste:"Saved",Archiv:"Archive",Meldungen:"Briefs"};setRoute((aliases[key]||key||"Front Page")+(x?"/"+x:"")+(key==="watch"&&at?"/"+at:""));window.scrollTo(0,0)}
 change();try{setSaved(JSON.parse(localStorage.latent||'[]'))}catch{}window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)
 },[reload])
 useEffect(()=>{if(watching)return;reload();const t=setInterval(()=>{if(!document.hidden)reload()},room?6000:60000);return()=>clearInterval(t)},[room,watching,reload])
 useEffect(()=>{if(message){const t=setTimeout(()=>notify(''),2600);return()=>clearTimeout(t)}},[message])
 function mark(id:string){const a=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id];setSaved(a);try{localStorage.latent=JSON.stringify(a)}catch{}notify(a.includes(id)?'Story saved':'Bookmark removed')}
 const all=[...stories].sort((a,b)=>b.date.localeCompare(a.date))
 const english=useMemo(()=>stories.filter(t=>t.lang==="en").sort((a,b)=>b.date.localeCompare(a.date)),[stories]);const digest=useDigest(english,ready);const story=all.find(s=>s.id===id)
 useEffect(()=>{document.title=(story&&mode==="read"?story.title+" · ":mode==="Map"?"Topic Map · ":room||watching?"Newsroom · ":"")+"The Latent Times"},[story?.title,mode,room])
 return <App.Provider value={{saved,mark,toast:notify}}>
 {offline&&!watching&&<div className="alert">Newsroom offline. Showing last available edition. <button onClick={reload}>Retry</button></div>}
 {room&&desk?<Room data={desk} id={id} reload={reload} notify={notify}/>:<div className="sheet"><Header mode={mode} day={all[0]?.date||today()}/>
 <main>{room?<div className="listing"><h1>Newsroom</h1>{signIn?<a href={id==='letters'?'/api/desk?signin=1&return=letters':id==='audit'?'/api/desk?signin=1&return=audit':'/api/desk?signin=1'}>Editor sign-in</a>:<p>{offline?'The newsroom is unavailable.':'Opening the newsroom…'}</p>}</div>:mode==="watch"?<Watch id={id} eventTime={eventTime}/>:mode==='Front Page'?<><DigestLink state={digest}/><Front stories={english}/></>:mode==='Map'?<TopicMap key={id||'index'} stories={english} id={id} state={digest} ready={ready}/>:mode==='Digest'?<Digest stories={english} state={digest} ready={ready}/>:mode==='read'?story?<Article key={story.id} s={story} all={all} digest={digest}/>:<p>{ready?'Story not found.':'Loading…'}</p>:<Listing stories={["Saved","Search","Archive"].includes(mode)?all:english} mode={mode} key={mode}/>}</main>
 <footer><a href="#Front Page">The Latent Times</a><span>Written, illustrated and edited by AI</span><a href="#Archive">Archive</a><a href="#watch">Inside the Newsroom</a><a href="#newsroom">Editor access</a></footer></div>}
 {message&&<div role="status" className="toast">{message}</div>}
 </App.Provider>
}

