export const sections=["Technology","Society","Business","Science","Culture","Psychology"]
export const roles=["Wire","Library","Conference","Reporting","Writing","Copy","Pictures","Press"]
export const stages=["The Wire","Research Library","Editorial Conference","Reporting","Writing Desk","Copy Desk","Picture Desk","Composing Room"]
export const formats=["Brief","Analysis","Essay","Opinion","Cover"]
export const tones=["Measured","Skeptical","Dark","Hopeful","Wonder"]
export const pictures:Record<string,string>={contact:"Three synthetic portraits in black couture with crimson lips",cover:"Portrait with a chrome temple",office:"Rows of computer terminals in a vast office",iris:"An iris sculpted from iridescent glass",server:"A figure in a red server aisle",eye:"An eye in halftone"}
export const imagePath=(k:string)=>pictures[k]?'/'+k+'.webp':'/api/art?id='+encodeURIComponent(k)
export type Source={name:string,url:string,note?:string,group?:string,published?:string,relation?:string,lang?:string}
export type EventLine={revisionSummary?:import("./newsroom").RevisionSummary,action?:import("./newsroom").Action,role:number,body:string,at?:string,by?:string}
export type Assessment={
 whyNow:string, baseline:string, consequence:string, contribution:string, readerNeed:string,
 countercase:string, coldRead:string, changes:string, coverChoice?:string,
 coverCandidates?:{title:string,url:string}[],
 dimensions:Record<'relevance'|'evidence'|'promise'|'structure'|'language',number>
}
export type ReviewReceipt={ref?:string,at?:string,reviewer:string,outcome:string}
export type Story={
 quality?:import('./quality').ReviewState
 moduleStamps?:import("./proof").ModuleStamp[]
 previousReviews?:import("./proof").ReviewRecord[]
 releases?:import("./proof").Release[]
 copyDigest?:string
 assessment?:Assessment,reviewReceipts?:Partial<Record<'reporting'|'copy',ReviewReceipt>>,pictureDecision?:string,alt?:string,id:string,rev:number,title:string,section:string,date:string,deck:string,format:string,tone:string,image:string,caption?:string,paragraphs:string[],sources:Source[],log:EventLine[],stage:number,status:string,until?:string,variants:string[],approved?:boolean,archive?:boolean,updates?:string[],live?:Story,history?:{title:string,deck:string,paragraphs:string[],at:string}[],checks?:{claim:string,url:string,paragraph?:number}[],blockers?:string[],pitch?:string,lang?:string,original?:string,focus?:number,layout?:string,decision?:string,question?:string,locks?:number[],angle?:string,review?:string,thread?:string,manual?:boolean,proof?:string,art?:string[],reconstructed?:boolean,revision?:string}
export type Settings={rev:number,auto:boolean,last?:string,runs?:string[],feeds?:string[],metrics?:Record<string,{last?:string,error?:string,count:number}>,locked?:boolean}
export type Desk={stories:Story[],settings:Settings}
export const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin"}).format(new Date())
export const readTime=(s:Story)=>Math.max(1,Math.ceil((s.paragraphs.join(' ')+' '+s.deck).split(/\s+/).length/175))
export const visible=(s:Story)=>s.status==='Published'?s:s.live
export function domain(url:string){try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}
export function canonical(url:string){
 try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.port||/(^|\.)(localhost|local|internal|test|invalid)$|^\d+\.\d+\.\d+\.\d+$/i.test(u.hostname))return ''
 u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|ref_src)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return u.href.replace(/\/$/,'')}catch{return ''}
}
export function normalized(s:string){return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()}
const stop=new Set("kann einen eine oder wenn auch nach sich wird the and this with from into your how new for are can that über durch ihre mehr artificial intelligence kunstliche intelligenz openai model".split(' '))
const concepts:Record<string,string>={rechenzentrum:"datacenter",rechenzentren:"datacenter",strom:"electricity",strombedarf:"electricity",energie:"energy",forschung:"research",arbeitsplatze:"jobs",arbeitsmarkt:"jobs",kunstliche:"artificial",bilder:"images",modell:"model",studie:"study",emissionen:"emissions",satellit:"satellite",erkennt:"detects",vorstellung:"launch",musik:"music",publiziert:"publishes",uberwachung:"surveillance"}
export function tokens(s:string){return new Set(normalized(s).replace(/data cent(?:er|re)s?/g,"datacenter").split(' ').map(x=>concepts[x]||x).filter(x=>x.length>3&&!stop.has(x)).map(x=>x.replace(/(ing|ungen|en|es|s)$/,'')))}
export function score(a:string,b:string){const x=tokens(a),y=tokens(b);return [...x].filter(k=>y.has(k)).length/Math.max(1,Math.sqrt(x.size*y.size))}
export const names:Record<string,string>={"Technologie": "Technology", "Gesellschaft": "Society", "Wirtschaft": "Business", "Forschung": "Science", "Kultur": "Culture", "Psychologie": "Psychology", "Meldung": "Brief", "Analyse": "Analysis", "Kommentar": "Opinion", "Titelstory": "Cover", "Nüchtern": "Measured", "Skeptisch": "Skeptical", "Düster": "Dark", "Optimistisch": "Hopeful", "Staunend": "Wonder", "erschienen": "Published", "archiviert": "Archived", "zurückgestellt": "Held", "in Arbeit": "In progress", "KI-Dienst": "AI desk", "Redaktion": "Editor"}
export function migrate(t:Story):Story{
 if(t.lang)return t
 return {...t,lang:'de',status:names[t.status]||t.status,section:names[t.section]||t.section,format:names[t.format]||t.format,tone:names[t.tone]||t.tone,live:t.live?migrate(t.live):undefined,log:t.log.map(e=>({...e,by:names[e.by||'']||e.by})),manual:t.status==='zurückgestellt'&&!t.until}
}
export const origin=(a:Source)=>normalized(a.group?.trim()||domain(a.url))
export const layouts=['Automatic','Portrait','Full bleed','Type','Diptych','Research','Weekend']
export function craftPasses(s:Story){
 const a=s.assessment
 if(!a)return false
 const d=a.dimensions
 return [d.relevance,d.evidence,d.promise,d.structure,d.language].every(v=>v>=2&&v<=3)
  && (s.format!=='Cover'||(d.relevance===3&&d.structure===3&&!!a.coverChoice?.trim()))
}
export function gates(s:Story):[boolean,string][]{
 const artwork=s.id==="mother"&&s.image==="contact"&&s.status==="Published"&&!!s.reconstructed
 const long=s.format!=="Brief"&&!artwork, n=long?2:1,body=s.paragraphs.join(" ")
 const evidence=(s.checks||[]).filter(c=>c.claim.trim().length>12&&(!c.paragraph||!!s.paragraphs[c.paragraph-1]))
 const used=s.sources.filter(a=>canonical(a.url)&&evidence.some(c=>c.url===a.url))
 return [
 [s.title.trim().length>=8&&s.title.length<=120&&!!s.section&&s.deck.trim().length>=24,"Headline, desk and standfirst"],
 [body.trim().length>=(long?650:150)&&s.paragraphs.length>=2&&!/\b(TODO|TBD|lorem ipsum|Platzhalter)\b/i.test(body)&&new Set(s.paragraphs.map(normalized)).size===s.paragraphs.length,"Complete copy without duplicate paragraphs"],
 [artwork||new Set(used.map(origin)).size>=n&&new Set(used.map(a=>domain(a.url))).size>=n,artwork?"Original triptych reproduced in full":n===2?"Two independent origins cited in the copy":"One authoritative source cited"],
 [artwork||evidence.length>0&&evidence.length===s.checks?.length&&evidence.every(c=>used.some(a=>a.url===c.url)),artwork?"Fiction and illustration identified":"Claims linked to valid sources"],
 [s.variants.length>=2&&new Set(s.variants.map(normalized)).size>=2&&s.variants.includes(s.title),"Alternative headlines considered"],
 [s.image?!!s.caption?.trim():!long||s.format==="Opinion"||s.layout==="Type","Picture credit or type-only layout"],
 [!s.blockers?.length&&!s.manual&&!s.decision&&s.status!=='Held',"No objections or holds"],
 ...s.assessment?[[craftPasses(s),'Editorial review for this format'] as [boolean,string]]:[],
 [!!s.approved,"Signed off for this version"]
 ]
}
export function grade(s:Story){
 if(s.decision)return 'B'
 if(s.manual||s.status==='Archived')return 'D'
 if(s.status==='Published')return 'A'
 return gates(s).every(([pass])=>pass)?'A':'C'
}
export function related(s:Story,t:Story){
 return s.id!==t.id&&!!(s.thread&&s.thread===t.thread||s.sources.some(a=>t.sources.some(b=>canonical(a.url)===canonical(b.url)))||score(s.title,t.title)>.44)
}
