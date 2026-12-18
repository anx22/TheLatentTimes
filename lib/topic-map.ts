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
// Keep source overlap independent of passage similarity. Every passage is public copy.
type Passage = { story: Story, text: string, paragraph?: number, terms: Set<string>, concepts: Set<string> }
type Evidence = { story: Story, text: string | null, paragraph?: number, citation?: { name: string, url: string, claim?: string } }
type Group = { tag: string, stories: Story[], passages: Passage[], citations: Map<string, Evidence[]> }
export type LinkKind = "related" | "source"
export type Link = { tag: string, kind: LinkKind, reason: string, url?: string, left: Evidence, right: Evidence, weight: number }
export const mapHref = (tag: string) => "#Map/" + encodeURIComponent(tag)

const commonWords = new Set(("about above across after again against also among another around before being between both can could did does during each either even every first from have having here into just last later like made make many might more most much must near need next number once only other over people report reports reported said same says second several should since some still such take than that their them then there these they thing those through time today under until used uses using very want were what when where which while will with within would year years artificial intelligence ai model models system systems technology company companies research researcher researchers study studies paper published according example information service services new including because could work working part" ).split(" "))
function terms(text: string) {
  return new Set(normalized(text).split(" ").filter(word => word.length >= 4 && !commonWords.has(word) && /[a-z]/.test(word)).map(word => word.replace(/ies$/, "y").replace(/(?<!s)s$/, "")))
}
function passages(story: Story): Passage[] {
  const blocks = [{text: story.deck, paragraph: undefined}, ...story.paragraphs.map((text, i) => ({text, paragraph: i + 1}))]
  return blocks.flatMap(({text, paragraph}) => {
    if (!text.trim() || text.startsWith("##")) return []
    const parts = text.length <= 420 ? [text] : text.split(/(?<=[.!?])\s+(?=[A-Z“])/u)
    return parts.filter(Boolean).map(part => ({story, text: part, paragraph, terms: terms(part), concepts: new Set(vocabulary.filter(([, re]) => re.test(normalized(part))).map(([name]) => name))}))
  })
}

function citedPassages(story: Story, source: Story["sources"][number]): Evidence[] {
  // Use only explicitly linked claim checks, not inferred citations from the whole article.
  const matching = (story.checks ?? []).filter(check => check.url === source.url)
  const evidence = matching.map(check => {
    const body = check.paragraph && story.paragraphs[check.paragraph - 1]
    return {story, text: body && !body.startsWith("##") ? body : null, paragraph: body && !body.startsWith("##") ? check.paragraph : undefined,
      citation: {name: source.name, url: source.url, claim: check.claim}}
  })
  return evidence.length ? evidence : [{story, text: null, citation: {name: source.name, url: source.url}}]
}

export function atlas(stories: Story[]) {
  const groups = new Map<string, Group>()
  const seen = new Set<string>()
  for (const story of stories) {
    const tag = topic(story)
    if (!tag || tag.includes("/") || story.lang !== "en" || story.status !== "Published" || seen.has(story.id)) continue
    seen.add(story.id)
    if (!groups.has(tag)) groups.set(tag, {tag, stories: [], passages: [], citations: new Map()})
    const group = groups.get(tag)!
    group.stories.push(story)
    group.passages.push(...passages(story))
    for (const source of story.sources) {
      const url = canonical(source.url)
      if (!url) continue
      group.citations.set(url, [...(group.citations.get(url) ?? []), ...citedPassages(story, source)])
    }
  }
  const topics = [...groups.values()].sort((a,b) => b.stories.length - a.stories.length || a.tag.localeCompare(b.tag))
  const frequency = new Map<string, number>()
  for (const group of topics) {
    const keys = new Set(group.passages.flatMap(p => [...p.terms].map(t => "term:" + t).concat([...p.concepts].map(c => "concept:" + c))))
    for (const key of keys) frequency.set(key, (frequency.get(key) ?? 0) + 1)
  }

  function related(left: Group, right: Group): Link | undefined {
    let best: Link | undefined
    let bestKey = ""
    // Index the right-hand passages so unrelated passages never enter the comparison.
    const index = new Map<string, Passage[]>()
    const keys = (p: Passage) => [...p.concepts].map(c => "concept:" + c).concat([...p.terms].map(t => "term:" + t).filter(k => (frequency.get(k) ?? 0) <= Math.max(3, topics.length * .6)))
    for (const passage of right.passages) for (const key of keys(passage)) {
      const list = index.get(key)
      if (list) list.push(passage)
      else index.set(key, [passage])
    }
    for (const l of left.passages) {
      const matches = new Map<Passage, string[]>()
      for (const key of keys(l)) for (const r of index.get(key) ?? []) {
        const list = matches.get(r)
        if (list) list.push(key)
        else matches.set(r, [key])
      }
      for (const [r, shared] of matches) {
        const concepts = shared.filter(k => k.startsWith("concept:"))
        const words = shared.filter(k => k.startsWith("term:"))
        const overlap = words.length / Math.max(1, Math.min(l.terms.size, r.terms.size))
        // Two specific words plus meaningful overlap can surface questions outside our vocabulary.
        if (!concepts.length && (words.length < 2 || overlap < .3)) continue
        const byRarity = (a: string, b: string) => (frequency.get(a) ?? 1) - (frequency.get(b) ?? 1) || a.localeCompare(b)
        concepts.sort(byRarity)
        words.sort(byRarity)
        const reason = concepts.length ? concepts[0].slice(8) : "Shared terms: " + words.slice(0, 3).map(k => k.slice(5)).join(", ")
        const rarity = shared.reduce((sum,key) => sum + 1 / (frequency.get(key) ?? 1), 0)
        const weight = rarity + overlap + concepts.length * .5
        const key = [reason, l.story.id, l.paragraph ?? 0, l.text, r.story.id, r.paragraph ?? 0, r.text].join("\u0000")
        if (!best || weight > best.weight || (weight === best.weight && key < bestKey)) {
          best = {tag: right.tag, kind: "related", reason, left: l, right: r, weight}
          bestKey = key
        }
      }
    }
    return best
  }

  function sharedSource(left: Group, right: Group): Link | undefined {
    let best: Link | undefined
    // Prioritize an explicitly linked paragraph over a standalone bibliography entry.
    const quality = (e: Evidence) => e.text ? 2 : e.citation?.claim ? 1 : 0
    const choose = (items: Evidence[]) => [...items].sort((a,b) => quality(b) - quality(a) || a.story.id.localeCompare(b.story.id) || (a.paragraph ?? 0) - (b.paragraph ?? 0) || a.citation!.url.localeCompare(b.citation!.url))[0]
    for (const [url, evidence] of left.citations) {
      const other = right.citations.get(url)
      if (!other) continue
      const l = choose(evidence), r = choose(other)
      const weight = quality(l) + quality(r)
      if (!best || weight > best.weight || (weight === best.weight && url < best.url!)) best = {tag: right.tag, kind: "source", reason: "Shared source", url, left: l, right: r, weight}
    }
    return best
  }

  // Cache a canonical pair so both directions show the same evidence and ranking.
  const pairs = new Map<string, Link[]>()
  function connections(tag: string, kind?: LinkKind) {
    const focus = groups.get(tag)
    if (!focus) return []
    const links: Link[] = []
    for (const other of topics) {
      if (tag === other.tag) continue
      const forward = tag < other.tag
      const left = forward ? focus : other, right = forward ? other : focus
      const key = JSON.stringify([left.tag, right.tag])
      if (!pairs.has(key)) pairs.set(key, [related(left,right), sharedSource(left,right)].filter((link): link is Link => !!link))
      for (const link of pairs.get(key)!) {
        if (kind && link.kind !== kind) continue
        links.push(forward ? link : {...link, tag: other.tag, left: link.right, right: link.left})
      }
    }
    return links.sort((a,b) => Number(a.kind === "source") - Number(b.kind === "source") || b.weight - a.weight || a.tag.localeCompare(b.tag))
  }
  return {topics, groups, connections}
}
