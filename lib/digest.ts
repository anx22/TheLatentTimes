import type { Story } from "./paper"

export type Preferences = { seen: Record<string,string>, following: string[] }
export const storageKey = "latent.digest.v1"

export function parsePreferences(raw: string | null): Preferences | null {
  try {
    const data = JSON.parse(raw || "null")
    if (!data?.seen || typeof data.seen !== "object" || Array.isArray(data.seen)
      || !Object.values(data.seen).every(v => typeof v === "string")
      || !Array.isArray(data.following) || !data.following.every((v:unknown) => typeof v === "string")) return null
    return {seen:data.seen, following:[...new Set<string>(data.following)]}
  } catch { return null }
}

// Local change detection only. Never persist article text or source URLs.
function hash(value: unknown) {
  const serialized = JSON.stringify(value)
  let result = 2166136261
  for (let i=0;i<serialized.length;i++) result = Math.imul(result ^ serialized.charCodeAt(i),16777619)
  return (result >>> 0).toString(36)
}

const copy = (s: Story) => [s.title,s.deck,s.paragraphs,s.updates,s.caption]
const legacyFingerprint = (s: Story) => hash(copy(s))
export function fingerprint(s: Story) {
  // Retain exact URLs, including document anchors. Sorting avoids false updates
  // when the same references or checks are merely reordered.
  const sources = s.sources.map(({name,url})=>JSON.stringify([name,url])).sort()
  const checks = (s.checks ?? []).map(({claim,url,paragraph})=>JSON.stringify([claim,url,paragraph ?? null])).sort()
  return "v2:" + hash([copy(s),sources,checks])
}

// Old fingerprints do not contain source history. Adopt the live references as
// the baseline only for those articles whose text still matches the old record.
export function upgradePreferences(stories: Story[], prefs: Preferences): Preferences {
  const seen = {...prefs.seen}
  let upgraded = false
  for (const story of stories) {
    if (Object.hasOwn(seen,story.id) && seen[story.id] === legacyFingerprint(story)) {
      seen[story.id] = fingerprint(story)
      upgraded = true
    }
  }
  return upgraded ? {...prefs,seen} : prefs
}

export function snapshot(stories: Story[]) {
  return Object.fromEntries(stories.map(s => [s.id,fingerprint(s)]))
}

export function changes(stories: Story[], prefs: Preferences) {
  return stories.flatMap<readonly [string,string]>(s => {
    if (!Object.hasOwn(prefs.seen,s.id)) return [[s.id,"New"] as const]
    const previous = prefs.seen[s.id]
    const current = previous.startsWith("v2:") ? fingerprint(s) : legacyFingerprint(s)
    return previous === current ? [] : [[s.id,"Updated"] as const]
  })
}

export function topic(s: Story) { return s.thread?.trim().toLowerCase() || "" }
export function label(tag:string) {
  return tag.replace(/[-_]+/g," ").replace(/^./, c=>c.toUpperCase()).replace(/\bai\b/gi,"AI")
}
