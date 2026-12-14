import { runtimeEnv, privateHost } from "@/lib/runtime-env";
import { accessDenied, authenticate } from "@/lib/private-access";
import { isMediaId, isMediaType, matchesImageType } from "@/lib/media";
import { mediaStore } from "@/lib/media-store";
import { loadDesk } from "@/lib/editorial-store";
import { publishedStories } from "@/lib/publication";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const config = runtimeEnv();
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!isMediaId(id)) return new Response(null, { status: 404 });
  try {
    if (privateHost && !await authenticate(request, config)) {
      const { stories } = await loadDesk();
      if (!publishedStories(stories).some(story => story.image === id)) {
        return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
      }
    }
    const file = await mediaStore(config).read(id);
    return file ? new Response(file.body, {
      headers: {
        "Content-Type": file.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=86400",
      },
    }) : new Response(null, { status: 404 });
  } catch {
    return new Response("Media storage unavailable.", { status: 503 });
  }
}

export async function POST(request: Request) {
  const config = runtimeEnv();
  if (privateHost && !await authenticate(request, config)) return accessDenied(config);
  const mime = request.headers.get("content-type") || "";
  if (request.headers.get("sec-fetch-site") === "cross-site" || !isMediaType(mime)) {
    return new Response(null, { status: 400 });
  }
  try {
    const store = mediaStore(config);
    if (Number(request.headers.get("content-length")) > store.maxSize) return new Response(null, { status: 413 });
    const data = await request.arrayBuffer();
    if (data.byteLength > store.maxSize) return new Response(null, { status: 413 });
    if (!matchesImageType(data, mime)) return new Response(null, { status: 400 });
    const id = crypto.randomUUID();
    await store.put(id, data, mime);
    return Response.json({ id });
  } catch {
    return new Response("Media storage unavailable.", { status: 503 });
  }
}
