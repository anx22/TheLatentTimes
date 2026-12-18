"use client"
import {useMemo,useState} from "react"
import {ArrowUpRight,ArrowRight} from "lucide-react"
import {atlas,mapHref,type Link,type LinkKind} from "../lib/topic-map"
import {label} from "../lib/digest"
import {readTime,type Story} from "../lib/paper"
import {Follow,type useDigest} from "./digest"
import "./topic-map.css"

type Props={stories:Story[],id?:string,state:ReturnType<typeof useDigest>,ready:boolean}
const number=(n:number)=>String(n).padStart(2,"0")
const positions=[[50,13],[84,29],[84,71],[50,87],[16,71],[16,29]]
const slots=[[0],[0,3],[0,2,4],[1,2,4,5],[0,1,2,4,5],[0,1,2,3,4,5]]
function Evidence({link,tag}:{link:Link,tag:string}){
  return <section className="tm-evidence" aria-live="polite">
    <small>{link.kind === "related" ? "Related passages" : "Source overlap"}</small>
    <h2>{link.reason}</h2>
    {link.kind === "source" && <p className="tm-disclaimer">Both articles cite the same document. Their claims may differ.</p>}
    {[link.left,link.right].map(({story,text,paragraph,citation},i)=><div className="tm-excerpt" key={story.id}>
      <a href={"#read/"+story.id}>
        <small>{label(i?link.tag:tag)} <ArrowUpRight size={14}/></small>
        <h3>{story.title}</h3>
      </a>
      {text ? <blockquote>{text}</blockquote> : <p className="tm-disclaimer">No specific passage linked to this source.</p>}
      {text && <small className="tm-locator">{paragraph ? "Article paragraph "+paragraph : "Standfirst"}</small>}
      {citation && <>
        {citation.claim && <p className="tm-claim"><strong>Recorded claim</strong> {citation.claim}</p>}
        <a className="tm-source" href={citation.url} target="_blank" rel="noreferrer">{citation.name} <ArrowUpRight size={15}/></a>
      </>}
    </div>)}
    <a className="tm-go" href={mapHref(link.tag)}>Explore {label(link.tag)} <ArrowRight size={18}/></a>
  </section>
}

export default function TopicMap({stories,id,state,ready}:Props){
  const map=useMemo(()=>atlas(stories),[stories])
  const [picked,pick]=useState("")
  const [kind,setKind]=useState<LinkKind>("related")
  const [oldest,reverse]=useState(false)
  const focus=id?map.groups.get(id):map.topics[0]
  if(!focus)return <div className="lt-digest"><h1>Topic Map</h1>{!ready?"Loading the edition…":<a href="#Map">Topic unavailable · All topics ↗</a>}</div>
  const {tag}=focus
  const related=map.connections(tag,"related"), sources=map.connections(tag,"source")
  const links=kind==="related"?related:sources
  const current=links.find(l=>l.tag===picked)||links[0]
  const page=Math.max(0,Math.floor(links.indexOf(current)/6))
  const visible=links.slice(page*6,page*6+6)
  const nodes=visible.map((link,i)=>({link,xy:positions[slots[visible.length-1][i]]}))
  return <div className="tm">
    <div className="tm-head"><h1>Topic <em>Map</em></h1>
      <label>Explore <select value={tag} onChange={e=>{location.hash=mapHref(e.target.value)}}>
        {map.topics.map(t=><option key={t.tag} value={t.tag}>{label(t.tag)} ({t.stories.length})</option>)}
      </select></label>
    </div>
    <div className="tm-sub"><span>{number(map.topics.length)} topics · {number(links.length)} connections to {label(tag)}</span>
      <Follow tag={tag} state={state}/></div>
    {state.temporary&&<p>Follows last for this session only.</p>}
    <div className="tm-modes" role="group" aria-label="Connection type">
      <button aria-pressed={kind==="related"} onClick={()=>{setKind("related");pick("")}}>Related passages <span>{related.length}</span></button>
      <button aria-pressed={kind==="source"} onClick={()=>{setKind("source");pick("")}}>Shared sources <span>{sources.length}</span></button>
    </div>
    {current?<div className="tm-layout">
      <div className="tm-plot">
        <div className="tm-graph" role="group" aria-label={"Connections to "+label(tag)}>
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            {[18,36,47].map(r=><circle key={r} cx="50" cy="50" r={r}/>)}
            {nodes.map(({link,xy})=><path key={link.tag} className={(kind==="source"?"source-edge ":"")+(link===current?"active":"")} d={"M50 50 L"+xy.join(" ")}/>)}
          </svg>
          <div className="tm-hub">{label(tag)}</div>
          {nodes.map(({link,xy})=><button key={link.tag} style={{left:xy[0]+"%",top:xy[1]+"%"}}
            aria-pressed={link===current} onClick={()=>pick(link.tag)}>{label(link.tag)}</button>)}
        </div>
        <div className="tm-key">
          {links.length>6&&<button onClick={()=>pick(links[((page+1)*6>=links.length?0:(page+1)*6)].tag)}>More connections →</button>}
          <span>Select a topic to compare stories.</span>
        </div>
      </div>
      <Evidence link={current} tag={tag}/>
    </div>:<p>{kind==="related"?"No related passages found for this topic yet.":"No shared sources found for this topic yet."}</p>}
    <div className="tm-history"><h2>{label(tag)} · {number(focus.stories.length)}</h2>
      {focus.stories.length>1&&<button onClick={()=>reverse(!oldest)}>{oldest?"Oldest first ↑":"Newest first ↓"}</button>}</div>
    {(oldest?[...focus.stories].reverse():focus.stories).map(s=><a key={s.id} className="tm-row" href={"#read/"+s.id}>
      <time dateTime={s.date}>{new Date(s.date+"T12:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}</time>
      <h3>{s.title}</h3><small>{readTime(s)} min <ArrowUpRight size={16}/></small>
    </a>)}
    <details><summary>How connections are made</summary>
      Stories are grouped by editorial topic. Related passages are ranked using shared concepts and specific wording, with uncommon matches given more weight. Each connection shows an example passage from both articles. Shared sources form a separate view and show the recorded claim and linked paragraph when available. Similar wording or a common document does not establish agreement or causation.
    </details>
  </div>
}
