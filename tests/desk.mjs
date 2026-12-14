import {build} from 'esbuild'
import {DatabaseSync} from "node:sqlite"
import {readFileSync,readdirSync} from "node:fs"
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/'+readdirSync('drizzle').find(f=>f.endsWith('.sql')),'utf8'))
globalThis.testEnv={DB:{
 prepare(sql){const stmt=db.prepare(sql);return {bind(...args){this.args=args;return this},all(){return {results:stmt.all(...this.args||[])}},first(){return stmt.get(...this.args||[])},run(){return stmt.run(...this.args||[])}}},
 batch(ops){db.exec('BEGIN');try{ops.forEach(o=>o.run());db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
}}
const r=await build({entryPoints:['app/api/desk/route.ts'],platform:'node',bundle:true,format:'esm',write:false,plugins:[{name:'d1',setup(b){
 b.onResolve({filter:/^@\/lib\/runtime-env$/},()=>({path:'db',namespace:'d1'}))
 b.onLoad({filter:/.*/,namespace:'d1'},()=>({contents:'export const runtimeEnv=()=>globalThis.testEnv; export const privateHost=false'}))
}}]})
const {GET,POST}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'))
const url='https://example.org/api/desk'
const read=async q=>(await GET(new Request(url+'?'+q))).json()
const send=async(body,expect=200,human=false)=>{
 const res=await POST(new Request(url,{method:'POST',headers:{'content-type':'application/json',...human?{'oai-authenticated-user-id':'test'}:{'x-latent-run':'edition-v3'}},body:JSON.stringify(body)}))
 const v=await res.json();assert.equal(res.status,expect,JSON.stringify(v)+' '+body.action);return v
}
const modules=await read('craft=1')
assert.equal(modules.length,8)
for(const name of modules)assert.ok((await read('craft='+name)).text.length>1000)
assert.equal((await GET(new Request(url+'?craft=constructor'))).status,404)
const assessment={whyNow:'The test opened on Monday.',baseline:'The protocol was closed.',consequence:'Editors can repeat the test.',contribution:'We compared the two protocols.',readerNeed:'Understand',countercase:'The sample is small.',coldRead:'An explanation of the experiment.',changes:'Narrowed the second paragraph.',dimensions:{relevance:2,evidence:2,promise:2,structure:2,language:2}}
const tip={action:'create',patch:{title:'What does the test show?',pitch:'Private assignment',sources:[{url:'https://example.com/paper',name:'Paper'}]},requestId:'new'}
const a=await send(tip)
assert.deepEqual(a,await send(tip))
const id=a.id
let rev=1
async function go(action,args={},human=false){const x=await send({action,id,rev,...args},200,human);rev++;assert.equal(x.rev,rev)}
await go('note',{role:0,message:'Original located.'})
await send({id,action:'write',rev:1,patch:{title:'stale edit'}},409)
await go('decision',{message:'Name the firm or withhold the name?'})
await send({id,rev,action:'resume'},400)
await send({id,rev,action:'resolve',message:'no'},400)
await go('resolve',{message:'Omit the name.'},true)
await go('write',{role:4,patch:{deck:'A test of the editorial process, run in isolation.',variants:[tip.patch.title,'The paper under review'],paragraphs:['First paragraph. '.repeat(10),'Second paragraph.']}})
await go('write',{role:4,patch:{paragraphs:['First paragraph. '.repeat(10),'Second paragraph revised.']}})
await go('write',{patch:{locks:[0]}},true)
await send({id,rev,action:'write',patch:{paragraphs:['Changed','Second paragraph.']}},400)
await go('write',{role:6,message:'No illustration.',patch:{image:'',caption:''}})
await go('write',{role:5,patch:{checks:[{url:tip.patch.sources[0].url,paragraph:1,claim:'Verified in the abstract.'}],blockers:[]},message:'Checked at source.'})
await send({id,rev,action:'approve',message:'Missing review.'},400)
const review={role:5,patch:{checks:[{url:tip.patch.sources[0].url,paragraph:1,claim:'Verified in the abstract.'}],blockers:[],assessment},message:'Checked at source.'}
await send({id,rev,action:'write',...review,role:4},400)
await go('write',{...review,patch:{...review.patch,assessment:{...assessment,dimensions:{...assessment.dimensions,promise:1}}}})
await send({id,rev,action:'approve',message:'Weak title.'},400)
await go('write',review)
await go('approve',{role:7,message:'Ready to print.'})
await go('write',{role:2,patch:{tone:'Dark'}})
assert.equal((await read('id='+id)).assessment,undefined)
await send({id,rev,action:'publish'},400)
await send({id,rev,action:'write',...review},400)
await go('write',{role:6,message:'Still type only.',patch:{image:'',caption:'',alt:''}})
await go('write',review)
await go('approve',{role:7,message:'New proof checked.'})
await send({action:'settings',auto:false,rev:0},200,true)
await send({id,rev,action:'publish'},400)
await send({action:'settings',auto:true,rev:1},200,true)
await go('publish',{requestId:'press'})
assert.equal((await read('id='+id)).status,'Published')
assert.equal((await read('issues=1')).length,1)
assert.ok(!JSON.stringify(await read('edition=1')).includes('Private assignment'))
assert.ok(!JSON.stringify(await read('edition=1')).includes(assessment.coldRead))
assert.ok(!JSON.stringify(await read('snapshot='+(await read('issues=1'))[0].id)).includes(assessment.coldRead))
await go('reopen',{},true)
assert.ok((await read('edition=1')).stories.some(v=>v.id===id))
assert.equal((await read('snapshot='+(await read('issues=1'))[0].id)).stories[0].title,tip.patch.title)
console.log('SQLite integration passed: create, idempotency, conflict, human decision, locks, evidence, pause, print, archive, revision.')
