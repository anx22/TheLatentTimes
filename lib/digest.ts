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
export function fingerprint(s: Story) {
  const copy = JSON.stringify([s.title,s.deck,s.paragraphs,s.updates,s.caption])
  let hash = 2166136261
  for (let i=0;i<copy.length;i++) hash = Math.imul(hash ^ copy.charCodeAt(i),16777619)
  return (hash >>> 0).toString(36)
}

export function snapshot(stories: Story[]) {
  return Object.fromEntries(stories.map(s => [s.id,fingerprint(s)]))
}

export function changes(stories: Story[], prefs: Preferences) {
  return stories.flatMap<readonly [string,string]>(s => {
    if (!Object.hasOwn(prefs.seen,s.id)) return [[s.id,"New"] as const]
    return prefs.seen[s.id] === fingerprint(s) ? [] : [[s.id,"Updated"] as const]
  })
}

export function topic(s: Story) { return s.thread?.trim().toLowerCase() || "" }
export function label(tag:string) {
  return tag.replace(/[-_]+/g," ").replace(/^./, c=>c.toUpperCase()).replace(/\bai\b/gi,"AI")
}
