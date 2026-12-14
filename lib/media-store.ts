import { convexRequest } from "./desk-store";
import { portableMediaLimit } from "./media";

type StoredMedia = { body: ReadableStream | null; contentType: string };

export function mediaStore(env: Cloudflare.Env) {
  const bucket = env.BUCKET;
  if (bucket) return {
    maxSize: 6_000_000,
    has: async (id: string) => !!await bucket.head(id),
    async read(id: string): Promise<StoredMedia | null> {
      const file = await bucket.get(id);
      return file ? { body: file.body, contentType: file.httpMetadata?.contentType || "image/webp" } : null;
    },
    async put(id: string, data: ArrayBuffer, contentType: string) {
      await bucket.put(id, data, { httpMetadata: { contentType } });
    },
  };
  if (!env.LATENT_CONVEX_SITE_URL || !env.LATENT_DESK_TOKEN) throw new Error("Media storage is awaiting configuration.");
  const request = convexRequest(env.LATENT_CONVEX_SITE_URL, env.LATENT_DESK_TOKEN);
  const path = (id: string, meta = false) => "/latent-art?id=" + encodeURIComponent(id) + (meta ? "&meta=1" : "");
  return {
    maxSize: portableMediaLimit,
    async has(id: string) {
      const response = await request(path(id, true), { method: "GET" });
      if (response.status === 404) return false;
      if (!response.ok) throw new Error("Media lookup failed.");
      return true;
    },
    async read(id: string): Promise<StoredMedia | null> {
      const response = await request(path(id), { method: "GET" });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Media read failed.");
      return { body: response.body, contentType: response.headers.get("content-type") || "image/webp" };
    },
    async put(id: string, data: ArrayBuffer, contentType: string) {
      const response = await request(path(id), { method: "POST", headers: { "content-type": contentType }, body: data });
      if (!response.ok) throw new Error("Media upload failed.");
    },
  };
}
