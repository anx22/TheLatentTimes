import { convexDeskStore } from "@/lib/desk-store";
import { edition } from "@/lib/edition";
import { fail } from "@/lib/machine";
import { migrate, type Settings } from "@/lib/paper";
import { feeds } from "@/lib/radar";
import { runtimeEnv } from "@/lib/runtime-env";

const settingId = "_settings";

export function database() {
  const env = runtimeEnv();
  if (!env.LATENT_CONVEX_SITE_URL || !env.LATENT_DESK_TOKEN) fail("Convex desk is missing server configuration.");
  return convexDeskStore(env.LATENT_CONVEX_SITE_URL, env.LATENT_DESK_TOKEN);
}

export async function loadDesk(db = database()) {
  const rows = await db.current();
  const map = new Map(rows.map(row => [row.id, { ...JSON.parse(row.data), rev: row.rev }]));
  const settings: Settings = map.get(settingId) || { auto: true, rev: 0, feeds: Object.keys(feeds) };
  map.delete(settingId);
  settings.feeds = settings.feeds?.map(feed => feed === "arXiv · KI" ? "arXiv · AI" : feed);
  const stories = [...Array.from(map.values()).map(migrate), ...edition.filter(story => !map.has(story.id))];
  return { stories, settings };
}
