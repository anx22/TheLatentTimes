"use client"
import {useEffect,useMemo,useState} from "react"
import {ArrowUpRight,Check,Plus} from "lucide-react"
import {readTime,type Story} from "../lib/paper"
import {changes,label,parsePreferences,snapshot,storageKey,topic,upgradePreferences,type Preferences} from "../lib/digest"
import "./digest.css"

export function useDigest(stories:Story[],ready:boolean) {
  const [prefs,setPrefs]=useState<Preferences|null>(null)
  const [temporary,setTemporary]=useState(false)
  const marks=useMemo(()=>new Map(prefs?changes(stories,prefs):[]),[stories,prefs])
  function save(next:Preferences) {
    setPrefs(next)
    try { localStorage.setItem(storageKey,JSON.stringify(next)); setTemporary(false) }
    catch { setTemporary(true) }
  }
  useEffect(()=>{
    if(!ready || prefs) return
    let previous=null
    try { previous=parsePreferences(localStorage.getItem(storageKey)) } catch {}
    if(previous) {
      const upgraded = upgradePreferences(stories,previous)
      if(upgraded!==previous) save(upgraded)
      else setPrefs(previous)
    }
    else if(stories.length) save({seen:snapshot(stories),following:[]})
  },[ready,prefs,stories])
  useEffect(()=>{
    function sync(e:StorageEvent) {
      if(e.key===storageKey || e.key===null) setPrefs(parsePreferences(e.newValue))
    }
    window.addEventListener("storage",sync)
    return ()=>window.removeEventListener("storage",sync)
  },[])
  const following=prefs?.following||[]
  function follow(tag:string) {
    if(prefs && tag) save({...prefs,following:following.includes(tag)?following.filter(t=>t!==tag):[...following,tag]})
  }
  function catchUp() {
    if(prefs) save({...prefs,seen:snapshot(stories)})
  }
  return {marks,following,follow,catchUp,temporary,enabled:!!prefs}
}
type State=ReturnType<typeof useDigest>

export function Follow({tag,state}:{tag:string,state:State}) {
  const on=state.following.includes(tag)
  return <button className="lt-follow" disabled={!state.enabled} aria-pressed={on}
    onClick={()=>state.follow(tag)}>{on?<Check size={15}/>:<Plus size={15}/>}
    {on?"Following":"Follow"} {label(tag)}</button>
}

export function DigestLink({state}:{state:State}) {
  const count=state.marks.size
  return <a className="lt-strip" href="#Digest"><strong>The Digest</strong>
    <span>{count?count+" new or updated":"Latest stories"}</span><ArrowUpRight size={18}/></a>
}

export function Digest({stories,state,ready}:{stories:Story[],state:State,ready:boolean}) {
  const [mode,select]=useState("Latest")
  const [tag,pick]=useState("")
  const [limit,more]=useState(5)
  const {following,marks}=state
  const topics=[...new Set([...following,...stories.map(topic).filter(Boolean)])]
  const entries=stories.filter(s=>(!tag||topic(s)===tag) && (mode==="Changes"?marks.has(s.id):mode==="Following"?following.includes(topic(s)):true))
  function filter(next:string,thread="") { select(next);pick(thread);more(5) }
  return <div className="lt-digest">
    <h1>The <em>Digest</em></h1>
    <p>Changes stay here until marked seen. {state.temporary?"Preferences last for this session only.":"Preferences stay on this device."}</p>
    <div className="lt-tabs">{["Latest","Changes","Following"].map(t=>
      <button key={t} aria-pressed={mode===t} onClick={()=>filter(t)}>{t} {t==="Changes"&&marks.size>0&&marks.size}</button>)}</div>
    <div className="lt-picker"><select aria-label="Filter by topic" value={tag} onChange={e=>filter(mode,e.target.value)}>
      <option value="">All topics</option>{topics.filter(t=>mode!=="Following"||following.includes(t)||tag===t).map(t=>
      <option value={t} key={t}>{label(t)}</option>)}</select>
      {tag&&<Follow tag={tag} state={state}/>}</div>
    {!entries.length&&<p role="status">{!ready?"Waiting for the live edition…":mode==="Following"&&!following.length?"Follow a topic in Latest to collect its stories here.":mode==="Changes"?"No unseen changes in this selection.":"No stories in this selection."}</p>}
    {entries.slice(0,limit).map(s=><div key={s.id} className="lt-item">
      <div><time dateTime={s.date}>{new Date(s.date+"T12:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}</time>
      {marks.has(s.id)&&<b>{marks.get(s.id)}</b>}</div>
      <div><small>{s.section} · {readTime(s)} min read</small>
      <h2><a href={"#read/"+s.id}>{s.title}</a></h2>
      <p>{s.deck}</p>{topic(s)&&!tag&&<Follow tag={topic(s)} state={state}/>}</div>
    </div>)}
    {entries.length>limit?<button className="lt-more" onClick={()=>more(limit+5)}>Show more · {entries.length-limit} left</button>:
      !tag&&mode!=="Following"&&marks.size>0&&<button className="lt-more" onClick={state.catchUp}>Mark all changes as seen ({marks.size})</button>}
  </div>
}
