import type { Story } from "./paper"

export type ModuleStamp = { name: string; digest: string; at: string }
export type Change = { field: string; before: string; after: string }
export type Release = { at: string; note: string; changes: Change[]; draft: boolean }
export type ReviewRecord = {
  at: string
  modules: ModuleStamp[]
  checks: number
  dimensions?: NonNullable<Story["assessment"]>["dimensions"]
  reviewers: "reported" | "aliases" | "incomplete"
  style?: string
  reporting?: string
  copy?: string
  version?: string
}

type Copy = Pick<Story,"title"|"deck"|"paragraphs">
export function compare(before: Copy, after: Copy) {
  const changes: Change[] = []
  function add(field:string, a = "", b = "") {
    if (a !== b) changes.push({field, before:a, after:b})
  }
  add("Headline", before.title, after.title)
  add("Standfirst", before.deck, after.deck)
  for (let i=0; i<Math.max(before.paragraphs.length,after.paragraphs.length); i++) {
    add("Paragraph " + (i+1),before.paragraphs[i],after.paragraphs[i])
  }
  return changes
}

// History is newest first. Never infer the contents of a missing version.
export function draftChanges(story: Story, at: string) {
  const history=story.history || []
  const i=history.findIndex(h=>h.at===at)
  if (i<0 || history.filter(h=>h.at===at).length!==1 || !story.log.some(e=>e.at===at)) return []
  return compare(history[i], i ? history[i-1] : story)
}

export function records(story: Story): ReviewRecord[] {
  if (story.reconstructed) return []
  const r=story.reviewReceipts?.reporting, c=story.reviewReceipts?.copy
  const at=story.log.findLast(e=>e.action==="published"||e.role===7)?.at
  const dims=story.assessment?.dimensions
  if (!at) return story.previousReviews || []
  const entry: ReviewRecord={
    at, modules:story.moduleStamps||[], checks:story.checks?.length||0,
    dimensions:dims && {relevance:dims.relevance,evidence:dims.evidence,promise:dims.promise,structure:dims.structure,language:dims.language},
    reviewers:r && c && r.reviewer!==c.reviewer
      ? r.ref && c.ref && r.ref!==c.ref ? "reported" : "aliases"
      : "incomplete",
    style:story.quality?.signed?.[4]?.at,
    reporting:r?.at || (r && story.log.findLast(e=>e.role===3 && e.body===r.reviewer+" · "+r.outcome)?.at),
    copy:c?.at || (c && story.log.findLast(e=>e.role===5 && e.body===c.reviewer+" · "+c.outcome)?.at),version:story.copyDigest,
  }
  return [entry,...story.previousReviews||[]].slice(0,8)
}
