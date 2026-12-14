import { canonical, visible, type Story } from "./paper";

export function publishedStories(stories: Story[]) {
  return stories.flatMap(story => {
    const publication = visible(story);
    return publication?.status === "Published" ? [publication] : [];
  });
}

export function publicCopy(story: Story): Story {
  const { id, title, section, date, deck, format, tone, image, caption, alt,
    paragraphs, sources, updates, checks, lang, original, focus, layout,
    thread, reconstructed } = story;
  const references = sources.filter(source => canonical(source.url));
  const urls = new Set(references.map(source => source.url));
  return {
    id, title, section, date, deck, format, tone, image, caption, alt,
    paragraphs, updates, lang, original, focus, layout, thread, reconstructed,
    sources: references.map(({ name, url }) => ({ name, url })),
    checks: checks?.filter(check => urls.has(check.url)).map(({ claim, url, paragraph }) => ({ claim, url, paragraph })),
    rev: 0, stage: 7, status: "Published", log: [], variants: [],
  };
}
