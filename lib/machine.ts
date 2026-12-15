import {stamp,contest,evidenceLink} from "./quality"
import {trial} from "./audit"
import {records,compare,draftChanges} from "./proof"
import {publicationLog} from "./newsroom"
import {z} from 'zod'
import {type Story,type EventLine,gates,tones,sections,formats,today,pictures,canonical,domain,normalized} from './paper'
const txt=z.string().trim().min(1)
const url=txt.max(1800).refine(u=>!!canonical(u),'Enter a public HTTPS address.')
const source=z.object({name:txt.max(120),url,note:z.string().max(1200).optional(),published:z.string().max(120).optional(),relation:z.string().max(120).optional(),lang:z.string().max(40).optional(),group:z.string().max(120).optional()})
const evidence=z.object({claim:txt.max(900),url,paragraph:z.number().int().min(1).max(35).optional()})
const finding=txt.min(8).max(900)
const rating=z.number().int().min(0).max(3)
const assessment=z.object({
 whyNow:finding,baseline:finding,consequence:finding,contribution:finding,readerNeed:txt.max(240),
 countercase:finding,coldRead:finding,changes:finding,coverChoice:finding.optional(),
 coverCandidates:z.tuple([z.object({title:finding,url}),z.object({title:finding,url})]).optional(),
 dimensions:z.object({relevance:rating,evidence:rating,promise:rating,structure:rating,language:rating})
})
export const changes=z.object({
 assessment,alt:z.string().max(400),
 title:txt.max(120),deck:z.string().max(620),paragraphs:z.array(txt.max(3500)).max(35),section:z.enum(sections as [string,...string[]]),format:z.enum(formats as [string,...string[]]),tone:z.enum(tones as [string,...string[]]),image:z.string().refine(k=>k===''||Object.hasOwn(pictures,k)||/^[a-f0-9-]{36}$/.test(k)),caption:z.string().max(240),variants:z.array(txt.max(120)).max(8),sources:z.array(source).max(32),checks:z.array(evidence).max(30),blockers:z.array(txt.max(500)).max(12),pitch:z.string().max(5000),thread:z.string().max(100),angle:z.string().max(1200),focus:z.number().min(0).max(100),layout:z.enum(["Automatic","Portrait","Full bleed","Type","Diptych","Research","Weekend"]),locks:z.array(z.number().int().min(0).max(34)).max(35),art:z.array(z.string().regex(/^[a-f0-9-]{36}$/)).max(8)
}).partial()
export const input=z.object({
 seal:stamp.optional(),contest:contest.optional(),links:z.array(evidenceLink).min(1).max(60).optional(),
 trial:trial.optional(),
 action:z.enum(['ledger','cold','audit','benchmark','disclose','decision','resolve','split','scan','settings','create','write','hold','resume','approve','publish','archive','observe','note','merge','reopen']),id:txt.max(80).optional(),rev:z.number().int().min(0).default(0),role:z.number().int().min(0).max(7).default(0),message:z.string().trim().max(1800).default(''),reviewer:txt.max(80).optional(),agentRef:txt.min(3).max(160).optional(),moduleReceipts:z.array(txt.max(200)).max(8).optional(),fields:z.array(txt.max(32)).max(37).optional(),patch:changes.default({}),auto:z.boolean().optional(),feeds:z.array(txt.max(60)).optional(),days:z.number().int().min(0).max(30).default(0),target:txt.max(1800).optional(),targetRev:z.number().int().optional(),requestId:txt.max(120).optional()})
export type Command=z.infer<typeof input>
export function fail(message:string):never {throw new Error(message)}
export function start(p:Command['patch'],by:string):Story{
 const at=new Date().toISOString()
 if(p.assessment)fail('Review an edited draft first.')
 const title=p.title||p.sources?.[0]?.name||p.pitch?.slice(0,90)||fail('Enter a title, a link or a tip.')
 return {lang:"en",id:crypto.randomUUID(),rev:0,stage:0,status:'In progress',section:'Society',tone:'Measured',format:'Brief',date:today(),variants:[],deck:'',paragraphs:[],sources:[],image:'',...p,title,approved:false,log:[{role:0,action:p.sources?.length?'source':undefined,body:by==='Radar'?'Feed item · '+domain(p.sources?.[0]?.url||''):'Assignment received. '+(p.pitch||title).slice(0,450),by,at}]}
}
export function transition(old:Story,c:Command,by:string):Story{
 const s=structuredClone(old),at=new Date().toISOString(),{action:a,patch:p,message,role}=c
 const record=(body:string,r=role,action?:EventLine['action'])=>{const entry:EventLine={body,role:r,by,at,action};s.log=[...s.log,entry].slice(-150)}
 const bot=by==='AI desk'
 const checkDraft=()=>{
  const body=s.paragraphs.join(' ')
  if(!s.history?.some(h=>h.paragraphs.length&&normalized(h.paragraphs.join(' '))!==normalized(body)))fail('Save a distinct first draft and revised body with a change to the wording.')
  if(s.image&&normalized(s.alt||'')===normalized(s.caption||''))fail('Separate the image description from the caption.')
  if(!s.pictureDecision||s.image&&!s.alt?.trim())fail('Record the final picture decision and image description.')
  const sentences=new Map<string,number>()
  for(const {segment} of new Intl.Segmenter('en',{granularity:'sentence'}).segment(body)){
   const sentence=normalized(segment)
   if(sentence.split(' ').length<4)continue
   const repetitions=(sentences.get(sentence)||0)+1
   if(repetitions>=3)fail('Remove repeated sentences before signing off.')
   sentences.set(sentence,repetitions)
  }
 }
 const checkReviews=(final:Story['assessment'])=>{
  const reporting=s.reviewReceipts?.reporting, copy=s.reviewReceipts?.copy
  if(!reporting||!copy||normalized(reporting.reviewer)===normalized(copy.reviewer)||normalized(reporting.outcome)===normalized(copy.outcome))fail('Record separate reporting and copy reviews for this version.')
  if(s.format!=='Cover')return
  const [chosen,rival]=final?.coverCandidates||[]
  if(!chosen||!rival||normalized(chosen.title)===normalized(rival.title)||canonical(chosen.url)===canonical(rival.url)||!s.sources.some(source=>canonical(source.url)===canonical(chosen.url)))fail('Record two distinct, sourced cover candidates and cite the selected candidate in the story.')
 }
 if(bot&&(a==='approve'||a==='publish')){
  checkDraft()
  if(!s.assessment)fail('Final editorial assessment required.')
  checkReviews(s.assessment)
 }
 if(bot&&['resolve','reopen','settings'].includes(a))fail('An editor is required.')
 if(bot&&s.status==="Held"&&!["resume","note"].includes(a))fail("Resume the held file first.")
 if(bot&&p.locks)fail('Only an editor may change paragraph locks.')
 if(bot&&s.manual&&a!=='note')fail('Editor hold in effect.')
 if(s.decision&&a!=='resolve'&&a!=='note')fail('An editorial decision is pending.')
 if(a==='resolve'){
 if(!s.decision||!message)fail('Record a decision first.')
 delete s.assessment;delete s.review;delete s.reviewReceipts;delete s.decision;s.status='In progress';s.approved=false;delete s.until;record(message,7,'resolved');return s
 }
 if(a==='disclose'){
  if(bot||s.status!=='Published'||s.lang!=='en'||s.reconstructed||!c.target||!c.fields)fail("Choose a published revision as an editor.")
  const selected=c.fields
  const changes=draftChanges(s,c.target).filter(x=>selected.includes(x.field))
  if(changes.length!==selected.length||changes.length&&message.length<15)fail("Choose existing changes and explain them for readers.")
  const rest=(s.releases||[]).filter(r=>!r.draft||r.at!==c.target)
  if(changes.length)rest.push({at:c.target,note:message,changes,draft:true})
  s.releases=rest
  record(changes.length?"Released selected changes for readers.":"Withdrew draft excerpts.",5,'disclosure')
  return s
 }
 if(a==='note'){
  if(c.reviewer){
   if(s.status!=='In progress'||!s.pictureDecision||!normalized(c.reviewer)||![3,5].includes(role)||message.length<24)fail('Record the separate review after the final picture decision.')
   s.reviewReceipts={...s.reviewReceipts,[role===3?'reporting':'copy']:{reviewer:c.reviewer,outcome:message,ref:c.agentRef,at}}
   s.approved=false;delete s.assessment;delete s.review;delete s.proof
   record(`${c.reviewer} · ${message}`,role,role===3?'checked':'edited')
   return s
  }
  if(!bot&&s.status!=="Published"){s.approved=false;delete s.assessment;delete s.review;delete s.reviewReceipts}
  record(message||fail("Enter a note."));return s
 }
 if(a==='reopen'&&s.status==='Published'){
 s.previousReviews=records(old)
 const log=publicationLog(old)
 s.log=s.log.map((e,i)=>({...e,...log[i]}))
 delete s.moduleStamps;delete s.copyDigest
 delete s.assessment;delete s.pictureDecision;delete s.review;delete s.reviewReceipts;s.live={...old,reviewReceipts:old.reviewReceipts&&{reporting:old.reviewReceipts.reporting&&{...old.reviewReceipts.reporting,at:s.previousReviews[0]?.reporting},copy:old.reviewReceipts.copy&&{...old.reviewReceipts.copy,at:s.previousReviews[0]?.copy}},log:log.map(event=>({...event,body:''})),history:[],live:undefined};s.status='In progress';s.stage=4;s.approved=false;record('Revision opened. The published version remains available.',7,'reopened');return s}
 if(s.status==='Published')fail('Open a revision first.')
 if(a==='decision'){if(!message||s.status!=='In progress')fail('A specific question is required.');s.approved=false;s.status='Held';s.decision=message;delete s.until;record(message,7,'decision');return s}
 if(a==='hold'){s.manual=!bot||!c.days;s.approved=false;s.status='Held';s.until=c.days?new Date(Date.now()+c.days*86400000).toISOString():undefined;record(message||'On hold '+(c.days?'for '+c.days+' days.':'pending review.'),7,'hold');return s}
 if(a==='archive'){s.status='Archived';record(message||'Filed in the archive.',7);return s}
 if(a==="resume"){if(by==="AI desk"&&(!s.until||Date.parse(s.until)>Date.now()))fail("Hold still active.")
delete s.assessment;delete s.review;delete s.reviewReceipts;s.status='In progress';delete s.until;delete s.manual;s.approved=false;record('Returned to conference.',2,'resumed');return s}
 if(s.status==='Archived')fail('Reopen this file first.')
 if(a==='write'){
 if(p.assessment){
  if(role!==5||!message||!p.checks?.length||Object.keys(p).some(k=>!['checks','assessment','blockers'].includes(k)))fail('Submit the assessment with final copy checks only.')
  checkDraft()
  if(bot)checkReviews(p.assessment)
 }
 const contentChanged=Object.keys(p).some(k=>!['assessment','checks','blockers','locks'].includes(k))
 if(contentChanged){delete s.moduleStamps;delete s.copyDigest;delete s.pictureDecision;delete s.reviewReceipts}
 if(contentChanged||p.checks||p.blockers){
  delete s.assessment
  delete s.proof
  delete s.review
 }
 if(role===6&&message&&p.image!==undefined&&p.caption!==undefined&&Object.keys(p).every(k=>['image','caption','alt','art','focus','layout'].includes(k)))s.pictureDecision=message
 if(p.image!==undefined&&p.image!==old.image&&!p.alt)delete s.alt
 if(p.checks&&p.checks.some(c=>!s.sources.some(v=>c.url===v.url)||c.paragraph&&!s.paragraphs[c.paragraph-1]))fail('Choose a valid source and paragraph.')
 if(p.paragraphs&&old.locks?.some(i=>p.paragraphs![i]!==old.paragraphs[i]))fail("Unlock the protected paragraph before changing it.")
 if(p.sources&&new Set(p.sources.map(x=>canonical(x.url))).size!==p.sources.length)fail('Duplicate source.')
 if((p.title||p.paragraphs||p.deck)&&old.paragraphs.length)s.history=[{title:s.title,deck:s.deck,paragraphs:s.paragraphs,at},...(s.history||[])].slice(0,12)
 if(p.sources||p.paragraphs||p.deck||p.title||p.image!==undefined&&p.image!==old.image||p.caption!==undefined&&p.caption!==old.caption||p.focus!==undefined&&p.focus!==old.focus){
 s.checks=(old.checks||[]).filter(c=>c.paragraph&&p.paragraphs&&p.paragraphs[c.paragraph-1]===old.paragraphs[c.paragraph-1]&&(!p.title||p.title===s.title)&&(!p.deck||p.deck===s.deck)&&!p.sources&&p.image===undefined)
 delete p.checks
 delete s.review
 }
 if(p.paragraphs&&(bot||!s.live))s.lang='en'
 if(role===5&&p.checks?.length&&message)s.review=message
 Object.assign(s,p);s.approved=false
 if(p.title&&!s.variants.includes(p.title))s.variants=[p.title,...s.variants].slice(0,8)
 s.stage=role
 let action:EventLine['action']
 if(p.assessment)action='assessment'
 else if(p.paragraphs?.length&&!old.paragraphs.length)action='draft'
 else if(role===6&&s.pictureDecision&&p.image!==undefined)action='picture'
 record(message||'Updated '+Object.keys(p).join(', '),role,action);return s
 }
 if(a==='approve'){
 if(!message)fail('Add a signed review.')
 if(bot&&(!s.history?.length||!s.review||!s.checks?.every(x=>x.paragraph&&s.paragraphs[x.paragraph-1])||!s.log.some(x=>x.role===6)||s.lang!=="en"))fail("Edited draft, final claim review, English copy and art decision required.")
 s.approved=true;s.proof=message;const bad=gates(s).find(([ok])=>!ok)
 if(bad)fail('Incomplete · '+bad[1])
 s.stage=7;record(message,5,'approved');return s
 }
 if(a==='publish'){
 if(bot&&(!s.review||!s.proof||s.lang!=='en'))fail('Missing review for this edition.')
 if(s.status!=='In progress')fail('Resume this file first.')
 const bad=gates(s).find(([ok])=>!ok);if(bad)fail('Blocked · '+bad[1])
 if(s.live&&!message)fail('Explain the revision for readers.')
 if(s.live){
  const changes=compare(s.live,s)
  if(changes.length)s.releases=[...(s.releases||[]),{at,note:message,changes,draft:false}].slice(-24)
 }
 if(s.live)s.updates=[...(s.updates||[]),today()+' · '+message]
 delete s.live;s.status='Published';s.date=today();s.stage=7;record(message||'Released to press.',7,'published');return s
 }
 return fail("Unavailable action.")
}
export function dupe(s:Story,list:Story[]){
 return list.some(t=>t.id!==s.id&&t.status!=='Archived'&&(normalized(t.title)===normalized(s.title)||s.sources.length>0&&s.sources.every(a=>t.sources.some(b=>canonical(a.url)===canonical(b.url)))))
}
