import {generateKeyPairSync,sign} from "node:crypto"
import { anyApi } from "convex/server";
import { convexTest } from "convex-test";
import assert from "node:assert/strict";
import schema from "../convex/schema.ts";
import { GET, POST } from "../app/api/desk/route.ts";

const modules = {
  "../convex/_generated/api.js": async () => ({ internal: anyApi }),
  "../convex/art.ts": () => import("../convex/art.ts"),
  "../convex/desk.ts": () => import("../convex/desk.ts"),
  "../convex/http.ts": () => import("../convex/http.ts"),
};
const backend = convexTest(schema, modules);
const origin = "https://desk-connector.convex.site";
process.env.LATENT_CONVEX_SITE_URL = origin;
process.env.LATENT_DESK_TOKEN = "test-desk-credential-isolated-from-production";
process.env.LATENT_BETA_PASSWORD = "test-editor-credential-isolated-from-production";
process.env.LATENT_AUTOMATION_TOKEN = "test-automation-credential-isolated-from-production";
const runner = { authorization: `Bearer ${process.env.LATENT_AUTOMATION_TOKEN}`, "x-latent-run": "edition-v3" };
const editor = { authorization: "Basic " + btoa("editor:" + process.env.LATENT_BETA_PASSWORD) };
const nativeFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const target = new URL(input);
  assert.equal(target.origin, origin);
  return backend.fetch(target.pathname + target.search, init);
};

try {
  const url='https://example.org/api/desk'
  const read=async (q,authed=true)=>(await GET(new Request(url+'?'+q,{headers:authed?runner:{}}))).json()
  const send=async(body,expect=200,human=false)=>{
   const res=await POST(new Request(url,{method:'POST',headers:{'content-type':'application/json',...human?editor:runner},body:JSON.stringify(body)}))
   const v=await res.json();assert.equal(res.status,expect,JSON.stringify(v)+' '+body.action);return v
  }
  assert.equal((await GET(new Request(url+'?brief=1'))).status,401)
  assert.deepEqual((await read('edition=1',false)).settings,undefined)
  assert.equal((await GET(new Request(url+'?audit=1'))).status,401)
  assert.equal((await GET(new Request(url+'?proof=file'))).status,401)
  const modules=await read('craft=1')
  assert.equal(modules.length,8)
  for(const name of modules)assert.ok((await read('craft='+name)).text.length>1000)
  assert.equal((await GET(new Request(url+'?craft=constructor',{headers:runner}))).status,404)
  const assessment={whyNow:'The test opened on Monday.',baseline:'The protocol was closed.',consequence:'Editors can repeat the test.',contribution:'We compared the two protocols.',readerNeed:'Understand',countercase:'The sample is small.',coldRead:'An explanation of the experiment.',changes:'Narrowed the second paragraph.',dimensions:{relevance:2,evidence:2,promise:2,structure:2,language:2}}
  const tip={action:'create',patch:{title:'What does the test show?',pitch:'Private assignment',sources:[{url:'https://example.com/paper',name:'Paper'}]},requestId:'new'}
  const a=await send(tip)
  assert.deepEqual(a,await send(tip))
  const id=a.id
  const pending = await read('watch=1',false)
  assert.ok(pending.open>0 && pending.activity.some(event=>event.role===0 && !event.storyId))
  for (const hidden of [id,tip.patch.title,tip.patch.pitch,tip.patch.sources[0].url]) {
    assert.ok(!JSON.stringify(pending).includes(hidden))
  }
  const watch = await GET(new Request(url+'?watch=1'))
  const validator = watch.headers.get('etag')
  assert.ok(validator)
  const unchanged = await GET(new Request(url+'?watch=1',{headers:{'if-none-match':validator}}))
  assert.equal(unchanged.status,304)
  let rev=1
  async function go(action,args={},human=false){const x=await send({action,id,rev,...args},200,human);rev++;assert.equal(x.rev,rev)}
  await go('note',{role:0,message:'Original located.'})
  await send({id,action:'write',rev:1,patch:{title:'stale edit'}},409)
  await go('decision',{message:'Name the firm or withhold the name?'})
  await send({id,rev,action:'resume'},400)
  await send({id,rev,action:'resolve',message:'no'},400)
  await go('resolve',{message:'Omit the name.'},true)
  const first='The trial measured how often readers could complete the task without help. Twelve volunteers used the revised protocol.'
  const draft='The team recorded whether each volunteer needed help before completing the task.'
  const revision='The revised protocol was tested with twelve volunteers. The result measures completion without help in that group.'
  const picture={role:6,message:'No illustration.',patch:{image:'',caption:'',alt:''}}
  const required=['commissioning','reporting','copy','writing','editing']
  const moduleReceipts=await Promise.all(required.map(async name=>(await read('craft='+name+'&id='+id)).receipt))
  const review={role:5,moduleReceipts,patch:{checks:[{url:tip.patch.sources[0].url,paragraph:1,claim:'Twelve volunteers used the revised protocol, as Table 1 specifies.'}],blockers:[],assessment},message:'Checked at source.'}
  const ledger={role:3,patch:{checks:review.patch.checks},links:[{check:1,locator:'Table 1',support:'What does the test show? Twelve volunteers tested the protocol. Readers completed a task in isolation in a test of the editorial process. No control group.',covers:['headline','deck','p1','p2']}]}
  const reporting={role:3,agentRef:'agent-facts',reviewer:'Research checker',message:'Table 1 counts twelve participants. The study does not report a comparison group.'}
  const copy={role:5,agentRef:'agent-proof',reviewer:'Copy reader',message:'The title asks what the trial showed. The last paragraph limits the result to twelve volunteers.'}
  const style={role:4,agentRef:'agent-style',reviewer:'Style editor',message:'The subject and sample are explicit. The last sentence carries the limit.'}
  const cold={...copy,message:assessment.coldRead}
  function signed(person,version,verdict='pass',keys=generateKeyPairSync('ed25519')){
   const signature=sign(null,Buffer.from([version,person.role,verdict,person.message].join('\n')),keys.privateKey)
   return {...person,seal:{key:keys.publicKey.export({format:'jwk'}).x,signature:signature.toString('base64url'),verdict}}
  }
  async function panel(){
   await go('ledger',ledger)
   await go('cold',cold)
   const {digest}=await read('proof='+id)
   await go('note',signed(reporting,digest))
   await go('note',signed(style,digest))
   await go('note',signed(copy,digest))
  }
  await go('write',{role:4,patch:{deck:'A test of the editorial process, run in isolation.',variants:[tip.patch.title,'The paper under review'],paragraphs:[first,draft]}})
  await go('write',{role:4,patch:{paragraphs:[first,draft.replace(/\.$/,'!')]}})
  await go('write',picture)
  assert.match((await send({id,rev,action:'write',...review},400)).error,/change to the wording/)
  await go('write',{role:4,patch:{paragraphs:['Dieser einleitende Satz liefert keinerlei belegte Erkenntnis. '.repeat(10),revision]}})
  await go('write',picture)
  assert.match((await send({id,rev,action:'write',...review},400)).error,/repeated sentences/)
  await go('write',{role:4,patch:{paragraphs:[first,revision]}})
  await go('write',{patch:{locks:[0]}},true)
  await send({id,rev,action:'write',patch:{paragraphs:['Changed','Second paragraph.']}},400)
  await go('write',picture)
  await send({id,rev,action:'approve',message:'Missing review.'},400)
  assert.match((await send({id,rev,action:'write',...review},400)).error,/separate reporting and copy reviews/)
  await go('write',{role:4,patch:{title:'This AI Doubles Productivity for Every Worker'}})
  await go('write',picture)
  const failure=await send({action:'ledger',id,rev,...ledger},400)
  assert.match(failure.error,/Unsupported doubling/)
  assert.match(failure.error,/universal scope/)
  assert.equal((await read('audit=1')).entries[0].status,'blocked')
  await go('write',{role:4,patch:{title:tip.patch.title}})
  await go('write',picture)
  await send({action:'ledger',id,rev,...ledger,links:[{...ledger.links[0],covers:['p1']}]},400)
  await go('ledger',ledger)
  await go('cold',cold)
  const v=(await read('proof='+id)).digest
  await send({action:'note',id,rev,...signed(reporting,'stale')},400)
  await send({action:'note',id,rev,...signed(reporting,v),message:'A changed finding must fail signature verification.'},400)
  const firstKey=generateKeyPairSync('ed25519')
  await go('note',signed(reporting,v,'pass',firstKey))
  await send({action:'note',id,rev,...signed(style,v,'pass',firstKey)},400)
  await send({action:'note',id,rev,...signed({...style,agentRef:reporting.agentRef},v)},400)
  await go('note',signed({...style,message:'The standfirst is vague. Name the sample and explain what the reader will learn.'},v,'revise'))
  await send({action:'note',id,rev,...signed(copy,v)},400)
  await go('ledger',ledger)
  await send({action:'cold',id,rev,...cold},400)
  await go('write',{role:4,patch:{deck:'Twelve volunteers tested the protocol in isolation.'}})
  await go('write',picture)
  await panel()
  await send({id,rev,action:'write',...review,patch:{...review.patch,checks:[{...review.patch.checks[0],claim:'This text changed after independent review.'}]}},400)
  await send({id,rev,action:'write',...review,role:4},400)
  await go('write',{...review,patch:{...review.patch,assessment:{...assessment,dimensions:{...assessment.dimensions,promise:1}}}})
  await send({id,rev,action:'approve',message:'Weak title.'},400)
  for(const bad of [[],moduleReceipts.slice(1),[...moduleReceipts,moduleReceipts[0]],[moduleReceipts[0]+'a',...moduleReceipts.slice(1)],[(await read('craft=commissioning&id=wrong')).receipt,...moduleReceipts.slice(1)]]){
    assert.match((await send({id,rev,action:'write',...review,moduleReceipts:bad},400)).error,/module receipt/)
  }
  await go('write',review)
  await go('approve',{role:7,message:'Ready to print.'})
  await go('write',{role:2,patch:{tone:'Dark'}})
  assert.equal((await read('id='+id)).assessment,undefined)
  assert.equal((await read('id='+id)).reviewReceipts,undefined)
  await send({id,rev,action:'publish'},400)
  await send({id,rev,action:'write',...review},400)
  await go('write',{role:6,message:'Still type only.',patch:{image:'',caption:'',alt:''}})
  await panel()
  await go('write',review)
  await go('approve',{role:7,message:'New proof checked.'})
  await send({action:'settings',auto:false,rev:0},200,true)
  await send({id,rev,action:'publish'},400)
  await send({action:'settings',auto:true,rev:1},200,true)
  await go('publish',{requestId:'press'})
  assert.equal((await read('id='+id)).status,'Published')
  assert.equal((await read('issues=1')).length,1)
  assert.ok(!JSON.stringify(await read('edition=1',false)).includes('Private assignment'))
  assert.ok(!JSON.stringify(await read('edition=1',false)).includes(assessment.coldRead))
  assert.ok(!JSON.stringify(await read('edition=1',false)).includes(copy.message))
  assert.ok(!JSON.stringify(await read('snapshot='+(await read('issues=1'))[0].id)).includes(assessment.coldRead))
  const report=await send({action:'audit',requestId:'control-fixtures'})
  assert.equal(report.entry.status,'passed')
  assert.match(report.entry.detail,/1 signed stories/)
  assert.deepEqual(report,await send({action:'audit',requestId:'control-fixtures'}))
  assert.equal((await read('audit=1')).entries[0].stage,'Edition check')
  const mock={headline:'The testing desk',scores:[2,2,2,2,2],finding:'This exercise is private.'}
  const blind={topic:'Private calibration',packet:'A closed exercise assessing comparisons of draft wording and unsupported promotional statements.',guided:mock,control:mock,winner:'tie',reason:'The copy is identical in this control.'}
  await send({action:'benchmark',trial:blind})
  assert.equal((await read('audit=1')).entries[0].trial.topic,blind.topic)
  const printed = await read('watch=1',false)
  for(const publicFile of [printed,await read('edition=1',false)]){
    for(const text of [mock.finding,blind.topic,ledger.links[0].support,style.message,assessment.countercase])assert.ok(!JSON.stringify(publicFile).includes(text))
  }
  const file = printed.stories.find(item=>item.id===id)
  assert.equal(file.title,tip.patch.title)
  assert.ok(file.log.some(event=>event.action==='revision' && event.revisionSummary.paragraphs===1))
  assert.ok(!JSON.stringify(printed).includes('Dieser einleitende Satz'))
  assert.ok(!JSON.stringify(printed).includes(draft))
  assert.deepEqual(file.log.slice(-6).map(event=>event.action),['checked','styled','edited','assessment','approved','published'])
  assert.ok(printed.activity.some(event=>event.storyId===id && event.action==='published'))
  assert.ok(!JSON.stringify(printed).includes(copy.message))
  assert.ok(!JSON.stringify(printed).includes(reporting.reviewer))
  assert.equal(file.reviews[0].modules.length,5)
  assert.equal(file.reviews[0].reviewers,'reported')
  for(const secret of [copy.agentRef,reporting.agentRef,style.message,ledger.links[0].support,...moduleReceipts]) assert.ok(!JSON.stringify(printed).includes(secret))
  const edit=file.log.findLast(e=>e.action==='revision' && e.revisionSummary.deck)
  const share={target:edit.at,message:'We narrowed the finding to the sample.',fields:[]}
  const published=await read('id='+id)
  share.fields=['Standfirst']
  await send({id,rev,action:'disclose',...share},400)
  await send({id,rev,action:'disclose',...share,fields:['Headline']},400,true)
  await go('disclose',share,true)
  const shared=(await read('watch=1',false)).stories.find(item=>item.id===id)
  assert.equal(shared.releases[0].changes.length,1)
  assert.equal(shared.releases[0].changes[0].field,share.fields[0])
  await go('disclose',{...share,fields:[]},true)
  const withdrawn=(await read('watch=1',false)).stories.find(item=>item.id===id)
  assert.equal(withdrawn.releases.length,0)
  await go('reopen',{},true)
  await go('write',{role:4,patch:{title:'Private corrected headline'}},true)
  const reopened = await read('watch=1',false)
  assert.deepEqual(reopened.stories.find(item=>item.id===id),withdrawn)
  assert.ok(!JSON.stringify(reopened).includes('Private corrected headline'))
  assert.ok((await read('edition=1',false)).stories.some(v=>v.id===id))
  assert.equal((await read('snapshot='+(await read('issues=1'))[0].id)).stories[0].title,tip.patch.title)
  await go('write',{role:4,patch:{title:tip.patch.title,deck:'An updated public standfirst for the second printing.',paragraphs:[first,revision]}},true)
  await go('write',picture,true)
  await go('note',reporting,true)
  await go('note',copy,true)
  await send({id,rev,action:'write',...review},400,true)
  const fresh=await Promise.all(required.map(async name=>(await read('craft='+name+'&id='+id)).receipt))
  await go('write',{...review,moduleReceipts:fresh},true)
  await go('approve',{role:7,message:'Updated proof reviewed.'},true)
  await go('publish',{message:'A new standfirst for clarity.'},true)
  const latest=(await read('watch=1',false)).stories.find(item=>item.id===id)
  assert.equal(latest.reviews.length,2)
  assert.deepEqual(latest.reviews[1],file.reviews[0])
  assert.equal(latest.releases.length,1)
  assert.equal(latest.releases[0].changes[0].field,'Standfirst')
  assert.equal(latest.releases[0].changes[0].before,file.edition.deck)
  assert.ok(!JSON.stringify(latest).includes('Private corrected headline'))
  console.log('Vercel Desk API and Convex integration passed: create, idempotency, conflict, human decision, locks, evidence, pause, print, archive, revision.')
} finally {
  globalThis.fetch = nativeFetch;
}
