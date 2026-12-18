import {canonical,normalized,type Story} from "./paper"
import {topic} from "./digest"

// An interpretable concept vocabulary. Match whole phrases, never bare "AI" or "model".
const vocabulary: [string, RegExp][] = [
  ["Image generation",/\b(image generator|image generation|image models?|generate images|generative fill|nano banana|synthetic images?|ai generated images?|photoshop)\b/],
  ["Image editing",/\b(photoshop|retouch\w*|edit(?:ing)? (?:an? |the )?(?:photo|image|picture)|image edit\w*|generative fill|drag the glass|qwen svg)\b/],
  ["Photography",/\b(photographs?|telescope images|footage|single camera|camera records)\b/],
  ["Computing hardware",/\b(graphics processors?|gpus?|ai chips?|chips|data cent(?:er|re)s?|webgpu)\b/],
  ["Control over actions",/\b(human agency|approval|ask the traveler|permission to|freedom to decide|human oversight|human control)\b/],
  ["Autonomous agents",/\b(ai agents?|autonomous agents?|agent tab|agentic|background tasks|run tasks in the background)\b/],
  ["Digital assistants",/\b(assistants?|gemini|ai companions?|conversational ai)\b/],
  ["Fairness",/\b(bias|biased|fairness|discrimination|disparate impact)\b/],
  ["Hiring",/\b(hiring|job applicants?|resumes|new hire|recruitment|entry level)\b/],
  ["Evidence of origin",/\b(provenance|content credentials|c2pa|production credits|ai persona badge|watermarks?|ai labels?)\b/],
  ["Sound",/\b(soundtrack|audio|music|recording|sound of|songs?|speech synthesis)\b/],
  ["Model testing",/\b(benchmarks?|fairness test|accuracy|comparisons with other models|test set|false positives?)\b/],
  ["Creative rights",/\b(copyright|royalties|licen[cs]ing|likeness rights|digital replicas?)\b/],
  ["Power supply",/\b(electricity|power grid|power plants?|megawatts?|energy demand)\b/],
  ["Financing",/\b(financing|lenders|loans|venture capital|funding round)\b/],
  ["Personal data",/\b(privacy|personal data|biometrics?|facial recognition)\b/],
  ["Mental health",/\b(mental health|loneliness|lonely|psychological distress|depression)\b/],
]
type Evidence={story:Story,text:string}
type Group={tag:string,stories:Story[],facts:Map<string,Evidence>}
export type Link={tag:string,reason:string,url?:string,left:Evidence,right:Evidence,weight:number}
export const mapHref=(tag:string)=>"#Map/"+encodeURIComponent(tag)
export function atlas(stories:Story[]){
  const groups=new Map<string,Group>()
  const seen=new Set<string>()
  for(const s of stories){
    const tag=topic(s)
    if(!tag||tag.includes("/")||s.lang!=="en"||s.status!=="Published"||seen.has(s.id))continue
    seen.add(s.id)
    if(!groups.has(tag))groups.set(tag,{tag,stories:[],facts:new Map()})
    const group=groups.get(tag)!
    group.stories.push(s)
    for(const source of s.sources){
      const url=canonical(source.url)
      if(url&&!group.facts.has(url))group.facts.set(url,{story:s,text:source.name})
    }
    for(const passage of [s.deck,...s.paragraphs,s.title]){
      if(passage.startsWith("##"))continue
      for(const sentence of passage.split(/(?<=[.!?])\s+(?=[A-Z“])/u)){
        const words=normalized(sentence)
        for(const [name,re] of vocabulary){
          if(!group.facts.has(name)&&re.test(words))group.facts.set(name,{story:s,text:sentence})
        }
      }
    }
  }
  const topics=[...groups.values()].sort((a,b)=>b.stories.length-a.stories.length||a.tag.localeCompare(b.tag))
  const frequency=new Map<string,number>()
  for(const g of topics)for(const key of g.facts.keys())frequency.set(key,(frequency.get(key)||0)+1)
  function connections(tag:string){
    const focus=groups.get(tag)
    const links:Link[]=[]
    if(focus)for(const other of topics){
      if(tag===other.tag)continue
      let best:Link|undefined
      for(const [key,left] of focus.facts){
        const right=other.facts.get(key)
        if(!right)continue
        const url=key.startsWith("https:")?key:undefined
        const weight=url?100:1/frequency.get(key)!
        if(!best||weight>best.weight||(weight===best.weight&&key<(best.url||best.reason)))best={tag:other.tag,reason:url?"Shared source":key,url,left,right,weight}
      }
      if(best)links.push(best)
    }
    return links.sort((a,b)=>b.weight-a.weight||a.tag.localeCompare(b.tag))
  }
  return {topics,groups,connections}
}
