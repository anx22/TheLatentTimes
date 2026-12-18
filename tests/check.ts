import assert from "node:assert/strict"
import {edition} from "../lib/edition"
import {canonical,gates,score} from "../lib/paper"
import {input,transition,start} from "../lib/machine"
import {parseFeed} from "../lib/radar"
const cmd=(action:string,data={})=>input.parse({action,...data})
const a=edition.find(s=>s.id==="en-echtheit")!
for(const s of edition)assert.ok(gates(s).every(([pass])=>pass),s.title+JSON.stringify(gates(s)))
assert.equal(canonical("https://x.com/a?utm_source=abc#hello"),"https://x.com/a")
assert.equal(canonical("javascript:alert(1)"),"")
assert.equal(score("Alpha Beta","Beta Alpha"),1)
const xml='<rss><item><title><![CDATA[AI &amp; Books]]></title><link>https://example.org/news</link><description>First</description></item></rss>'
assert.equal(parseFeed(xml,'Feed')[0].title,'AI & Books')
assert.equal(parseFeed('<entry><title>News</title><link href="https://example.org/paper"/></entry>','ArXiv')[0].source.url,'https://example.org/paper')
const blank=start({title:"Neues Thema"},"Scout")
assert.throws(()=>transition(blank,cmd('publish'),'Test'))
const draft=transition(a,cmd('reopen'),'Editor')
assert.equal(draft.live?.title,a.title)
const held=transition(draft,cmd('hold',{days:2}),'Editor')
assert.throws(()=>transition(held,cmd('resume'),'AI desk'))
assert.throws(()=>transition(held,cmd('publish'),'AI desk'))
const open=transition(held,cmd('resume'),'Editor')
const signed=transition(open,cmd('approve',{message:'Quellen geprüft'}),'Editor')
const edit=transition(signed,cmd('write',{patch:{title:'Ein anderer Titel'}}),'Editor')
assert.equal(edit.approved,false)
assert.equal(edit.checks?.length,0)
assert.throws(()=>transition(edit,cmd('publish'),'Editor'))
assert.throws(()=>transition({...open,blockers:['Widerspruch']},cmd('approve',{message:'Geprüft'}),'Editor'))
assert.throws(()=>transition({...open,sources:a.sources.map(x=>({...x,group:'Kopie'}))},cmd('approve',{message:'Geprüft'}),'Editor'))
assert.equal(transition(signed,cmd('publish',{message:'Kontext ergänzt'}),'Editor').status,'Published')
console.log('Edition, RSS, Atom, provenance, blocking, corrections, approval and publication passed')
import {cluster} from '../lib/radar'
import {grade} from '../lib/paper'
assert.equal(grade({...open,decision:'Which name?'}),'B')
assert.equal(grade(signed),'A')
assert.equal(grade(held),'D')
assert.equal(grade(edit),'C')
assert.equal(canonical('https://127.0.0.1/resource'),'')
assert.equal(cluster('Memphis data center emissions satellite',[{...blank,title:'Memphis Rechenzentrum Emissionen Satellit'}])?.id,blank.id)
assert.equal(cluster('Memphis data center emissions satellite 2024',[{...blank,title:'Memphis data center emissions satellite 2026'}]),undefined)
assert.equal(cluster('Memphis data center emissions satellite',[{...blank,title:'Memphis data center emissions satellite',status:'Held'}]),undefined)
const subset={...open,checks:open.checks?.slice(0,1)}
assert.throws(()=>transition(subset,cmd('approve',{message:'Ready'}),'Editor'))
const partial=transition(open,cmd('write',{patch:{paragraphs:open.paragraphs.map((t,i)=>i===1?'Changed':t)}}),'Editor')
assert.equal(partial.checks?.length,2)
assert.ok(!partial.checks?.some(c=>c.paragraph===2))
console.log("Confidence, changed claims, cross-language grouping, year conflicts and unused sources passed")
import {craftPasses} from '../lib/paper'
import {launchCover} from '../lib/edition'
const note=edition.find(t=>t.id==='mother')!
assert.equal(note.format,'Picture note')
assert.equal(launchCover.title,'The Model Has No Mother')
const assessment={whyNow:'A January filing',baseline:'The old rule applied.',consequence:'Workers can refuse.',contribution:'Two filings compared.',readerNeed:'Decide',countercase:'Most are exempt.',coldRead:'A change in contracts.',changes:'Added the exemption.',dimensions:{relevance:3,evidence:2,promise:2,structure:3,language:2}}
const cover={...open,format:'Cover',assessment}
assert.equal(craftPasses(cover),false)
const strong={...cover,assessment:{...assessment,coverChoice:'The signed contract changes the renewal terms for 30 workers.'}}
assert.ok(craftPasses(strong))
for(const key of ['relevance','structure']){
 const weak={...strong,assessment:{...strong.assessment,dimensions:{...assessment.dimensions,[key]:2}}}
 assert.ok(!craftPasses(weak))
 assert.ok(craftPasses({...weak,format:'Analysis'}))
}
assert.throws(()=>transition({...strong,pictureDecision:'No art',history:[{title:'Other title',paragraphs:open.paragraphs,deck:'Old',at:''}]},cmd('approve',{message:'Same copy'}),'AI desk'),/distinct/)
console.log('Picture note, cover comparison, reassignment, distinct copy and review checks passed')
assert.throws(()=>transition({...strong,image:'office',alt:'The same line',caption:'The same line.',pictureDecision:'Selected',history:[{title:'Other title',paragraphs:['Earlier text'],deck:'Old',at:''}]},cmd('approve',{message:'Same caption'}),'AI desk'),/Separate/)
const coverProof={...strong,image:'',pictureDecision:'No art',history:[{title:'Earlier title',paragraphs:['Earlier reporting.'],deck:'Old',at:''}],reviewReceipts:{reporting:{reviewer:'Reporter',outcome:'Matched the contract terms to the filing.'},copy:{reviewer:'Copy reader',outcome:'The promised terms appear in the opening.'}}}
const pressCover=cmd('approve',{message:'Check the cover candidates.'})
assert.throws(()=>transition(coverProof,pressCover,'AI desk'),/two distinct, sourced cover candidates/)
const selected={title:'New renewal terms',url:open.sources[0].url}
const sameSource={title:'Different proposed cover',url:selected.url+'#same-file'}
assert.throws(()=>transition({...coverProof,assessment:{...strong.assessment,coverCandidates:[selected,sameSource]}},pressCover,'AI desk'),/two distinct, sourced cover candidates/)


import {changes,parsePreferences,snapshot,topic,label,upgradePreferences} from "../lib/digest"
const prefs = {seen:snapshot([a]),following:["work"]}
assert.deepEqual(changes([a],prefs),[])
assert.deepEqual(changes([{...a,id:"another"}],prefs),[["another","New"]])
assert.deepEqual(changes([{...a,paragraphs:["Corrected"]}],prefs),[[a.id,"Updated"]])
assert.deepEqual(changes([{...a,updates:["New evidence"]}],prefs),[[a.id,"Updated"]])
assert.deepEqual(parsePreferences(JSON.stringify(prefs)),prefs)
assert.equal(parsePreferences("{"),null)
assert.equal(parsePreferences('{"following":[0],"seen":{}}'),null)
assert.equal(label(topic({...a,thread:" on-device-ai "})),"On device AI")

import {atlas} from "../lib/topic-map"
const mapStory = (id:string,deck:string) => ({
  ...a,id,title:id,thread:id,lang:"en",status:"Published",sources:[],paragraphs:[],deck
})
const agent=mapStory("agents","Approval is required for an AI agent.")
const autonomy=mapStory("human-agency","Freedom to decide matters with autonomous agents.")
const testMap=atlas([agent,autonomy,agent,mapStory("science","A model of the stars."),
  {...agent,id:"held",thread:"unreleased",status:"In progress"},{...agent,id:"de",thread:"translation",lang:"de"}])
assert.equal(testMap.topics.length,3)
assert.equal(testMap.groups.get("agents")!.stories.length,1)
assert.equal(testMap.connections("science").length,0)
const edge=testMap.connections("agents")[0]
assert.equal(edge.reason,testMap.connections("human-agency")[0].reason)
assert.equal(edge.right.text,autonomy.deck)
const cited=atlas([agent,autonomy].map((s,i)=>({...s,sources:[{name:"Report",url:"https://example.org/report?utm_source="+i}]})))
assert.equal(cited.connections("agents")[0].kind,"related")
assert.equal(cited.connections("agents","source")[0].url,"https://example.org/report")

// A bibliography overlap must never outrank a content connection.
const report = "https://example.org/annual-report"
const focus = {...mapStory("licensing","A licensing fee for a synthetic voice expires after twelve months."),
  sources:[{name:"Annual report",url:report+"#licenses"}],
  paragraphs:["The licensing fee for a synthetic voice expires after twelve months."],
  checks:[{claim:"The fee expires after twelve months.",url:report+"#licenses",paragraph:1}]}
const unrelated = {...mapStory("electricity","Annual electricity consumption increased in the northern region."),
  sources:[{name:"Annual report",url:report+"#energy"}],
  paragraphs:["Electricity consumption increased in the northern region."],
  checks:[{claim:"Electricity consumption increased.",url:report+"#energy",paragraph:1}]}
const relevant = {...mapStory("creative-labor","A synthetic voice licensing fee can continue beyond twelve months."),
  sources:[{name:"Contract",url:"https://another.example/contract"}]}
const regression = atlas([focus,unrelated,relevant])
assert.deepEqual(regression.connections("licensing").map(l=>[l.kind,l.tag]),[["related","creative-labor"],["source","electricity"]])
assert.equal(regression.connections("licensing","related")[0].right.text,relevant.deck)
const shared = regression.connections("licensing","source")[0]
assert.equal(shared.left.text,focus.paragraphs[0])
assert.equal(shared.right.text,unrelated.paragraphs[0])
assert.equal(shared.right.citation?.url,report+"#energy")
assert.equal(regression.connections("electricity","source")[0].right.text,focus.paragraphs[0])
assert.equal(atlas([focus,{...unrelated,checks:[]}]).connections("licensing","source")[0].right.text,null)
assert.equal(atlas([{...focus,checks:[]},unrelated]).connections("licensing","source")[0].left.text,null)

// Reference-only revisions surface in Digest, including changed claim anchors.
const seenFocus = {seen:snapshot([focus]),following:["licensing"]}
assert.deepEqual(changes([{...focus,sources:[{name:"New reference",url:"https://example.org/other"}]}],seenFocus),[[focus.id,"Updated"]])
assert.deepEqual(changes([{...focus,sources:[{...focus.sources[0],url:report+"#different-section"}]}],seenFocus),[[focus.id,"Updated"]])
assert.deepEqual(changes([{...focus,checks:[{...focus.checks[0],paragraph:2}]}],seenFocus),[[focus.id,"Updated"]])
assert.deepEqual(changes([{...focus,checks:[{...focus.checks[0],claim:"Corrected claim"}]}],seenFocus),[[focus.id,"Updated"]])
const multi = {...focus,sources:[...focus.sources,...relevant.sources]}
assert.deepEqual(changes([{...multi,sources:[...multi.sources].reverse()}],{seen:snapshot([multi]),following:[]}),[])
let oldHash = 2166136261
const oldCopy = JSON.stringify([focus.title,focus.deck,focus.paragraphs,focus.updates,focus.caption])
for (let i=0;i<oldCopy.length;i++) oldHash=Math.imul(oldHash^oldCopy.charCodeAt(i),16777619)
const oldPrefs = {seen:{[focus.id]:(oldHash>>>0).toString(36)},following:["licensing"]}
const migrated = upgradePreferences([focus],oldPrefs)
assert.deepEqual(migrated,seenFocus)
assert.deepEqual(changes([focus],migrated),[])
assert.deepEqual(changes([{...focus,sources:[]}],migrated),[[focus.id,"Updated"]])
const corrected = {...focus,deck:"New reporting"}
assert.deepEqual(upgradePreferences([corrected],oldPrefs),oldPrefs)
assert.deepEqual(changes([corrected],oldPrefs),[[focus.id,"Updated"]])
assert.equal(upgradePreferences([focus],migrated),migrated)
console.log("Topic map separates shared sources from related passages; Digest tracks reference-only changes and preserves legacy read state.")
