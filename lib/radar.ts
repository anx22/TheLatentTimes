import {canonical,domain,normalized,score,tokens,type Story,type Source} from "./paper"
export const feeds:Record<string,string>={
 "arXiv · AI":"https://rss.arxiv.org/rss/cs.AI",
 "OpenAI":"https://openai.com/news/rss.xml",
 "MIT News":"https://news.mit.edu/rss/topic/artificial-intelligence2",
 "The Guardian":"https://www.theguardian.com/technology/artificialintelligenceai/rss",
 "TechCrunch":"https://techcrunch.com/category/artificial-intelligence/feed/",
 "Hugging Face":"https://huggingface.co/blog/feed.xml"
}
function candidate(a:string,b:string){
 const overlap=score(a,b)
 if(overlap<.5)return 0
 const numbers=(s:string):string[]=>s.match(/\b\d+(?:\.\d+)?%?/g)||[]
 const x=numbers(a),y=numbers(b)
 if(x.length&&y.length&&!x.some(n=>y.includes(n)))return 0
 const neg=/\b(denies|not|never|debunks|withdraws|corrects|widerruft|nicht|dementiert)\b/i
 if(neg.test(a)!==neg.test(b))return 0
 const B=tokens(b)
 return [...tokens(a)].filter(k=>B.has(k)).length>=3?overlap:0
}
const plain=(s:string)=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(+n)).replace(/\s+/g,' ').trim()
export function parseFeed(xml:string,name:string){
 const out:{title:string,source:Source}[]=[]
 for(const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
 const field=(tag:string)=>plain(m[2].match(new RegExp('<'+tag+'(?: [^>]*)?>([\\s\\S]*?)</'+tag+'>','i'))?.[1]||'')
 const title=field('title').slice(0,200),url=canonical((field('link')||m[2].match(/<link[^>]*href=["']([^"']+)/)?.[1]||'').replace(/^http:\/\//,'https://'))
 if(title&&url)out.push({title,source:{name,url,published:(field("pubDate")||field("updated")||field("published")).slice(0,120),note:(field('description')||field('summary')).replace(/^arXiv:.*?Abstract: /,'').slice(0,420)||title}})
 if(out.length>=4)break
 }
 return out
}
export async function collect(enabled:string[]){
 const batches=await Promise.all(Object.entries(feeds).filter(([k])=>enabled.includes(k)).map(async ([name,url])=>{
 try{
 const r=await fetch(url,{headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml','User-Agent':'LatentTimes/1.0 RSS Reader'},signal:AbortSignal.timeout(8500)})
 if(!r.ok||!r.body)throw Error('HTTP '+r.status)
 const reader=r.body.getReader(),d=new TextDecoder();let xml=''
 while(xml.length<1200000){const {value,done}=await reader.read();if(done)break;xml+=d.decode(value,{stream:true});if((xml.match(/<\/(item|entry)>/gi)?.length||0)>=4)break}
 await reader.cancel()
 const items=parseFeed(xml,name);return {name,items,result:items.length?items.length+' items':'No readable items'}
 }catch(e){return {name,items:[],result:String(e).includes('HTTP')?String(e).slice(7,22):'Fetch failed'}}
 }))
 return batches
}
export function radarMatch(title: string, stories: Story[]) {
 const eligible = stories.filter(story => story.status === 'In progress' && !story.live
  && !story.log.some(event => event.by === 'Editor') && !story.approved && story.stage < 3)
 const match = eligible.find(story => normalized(story.title) === normalized(title))
 if (match) return { story: match, method: 'Exact headline', similarity: 1 }
 const [closest] = eligible.map(story => ({ story, similarity: candidate(title, story.title) }))
  .filter(result => result.similarity >= 0.74)
  .sort((a, b) => b.similarity - a.similarity || a.story.id.localeCompare(b.story.id))
 return closest && { ...closest, method: 'Title token overlap' }
}
export function cluster(title:string,list:Story[]){
 return radarMatch(title, list)?.story
}
export function unique(sources:Source[]){
 const seen=new Set<string>()
 return sources.filter(s=>{const k=canonical(s.url);if(!k||seen.has(k)||!domain(k))return false;seen.add(k);return true})
}
