import { anyApi, httpActionGeneric, httpRouter } from "convex/server";
import { z } from "zod";
import { isMediaId, isMediaType, matchesImageType, portableMediaLimit } from "../lib/media";
import { matchesSecret } from "../lib/private-access";

const row = z.object({
  id: z.string().min(1).max(400),
  rev: z.number().int().nonnegative(),
  updated: z.string().datetime(),
  data: z.string(),
});
const query = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("current") }),
  z.object({ operation: z.literal("issues") }),
  z.object({ operation: z.literal("get"), args: z.object({ id: row.shape.id }) }),
  z.object({
    operation: z.literal("commit"),
    args: z.object({
      updates: z.array(row).max(64),
      inserts: z.array(row).max(70),
      settingsRevision: row.shape.rev.optional(),
    }),
  }),
]);

async function authorized(request: Request) {
  const header = request.headers.get("authorization") || "";
  return header.startsWith("Bearer ") && matchesSecret(process.env.LATENT_DESK_TOKEN, header.slice(7), 32);
}

const router = httpRouter();
router.route({
  path: "/latent-desk",
  method: "POST",
  handler: httpActionGeneric(async (ctx, request) => {
    if (!await authorized(request)) return new Response(null, { status: 401 });
    const parsed = query.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response(null, { status: 400 });
    const cmd = parsed.data;
    const respond = (body: unknown, status = 200) =>
      Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
    switch (cmd.operation) {
      case "current": return respond(await ctx.runQuery(anyApi.desk.current, {}));
      case "issues": return respond(await ctx.runQuery(anyApi.desk.issues, {}));
      case "get": return respond(await ctx.runQuery(anyApi.desk.get, cmd.args));
      case "commit": {
        const { result } = await ctx.runMutation(anyApi.desk.commit, cmd.args);
        if (result === "conflict") return respond({ result }, 409);
        if (result === "oversize") return respond({ result }, 413);
        return respond({ result });
      }
    }
  }),
});
router.route({
  path: "/latent-art",
  method: "GET",
  handler: httpActionGeneric(async (ctx, request) => {
    if (!await authorized(request)) return new Response(null, { status: 401 });
    const query = new URL(request.url).searchParams;
    const id = query.get("id") || "";
    if (!isMediaId(id)) return new Response(null, { status: 404 });
    const record = await ctx.runQuery(anyApi.art.get, { id });
    if (!record) return new Response(null, { status: 404 });
    if (query.has("meta")) return new Response(null, { status: 204 });
    const blob = await ctx.storage.get(record.storageId);
    return blob ? new Response(blob, {
      headers: { "content-type": record.contentType, "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
    }) : new Response(null, { status: 404 });
  }),
});

router.route({
  path: "/latent-art",
  method: "POST",
  handler: httpActionGeneric(async (ctx, request) => {
    if (!await authorized(request)) return new Response(null, { status: 401 });
    const id = new URL(request.url).searchParams.get("id") || "";
    const contentType = request.headers.get("content-type") || "";
    if (!isMediaId(id) || !isMediaType(contentType)) return new Response(null, { status: 400 });
    if (Number(request.headers.get("content-length")) > portableMediaLimit) return new Response(null, { status: 413 });
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > portableMediaLimit) return new Response(null, { status: 413 });
    if (!matchesImageType(bytes, contentType)) return new Response(null, { status: 400 });
    const storageId = await ctx.storage.store(new Blob([bytes], { type: contentType }));
    let registered = false;
    try {
      registered = await ctx.runMutation(anyApi.art.register, { id, storageId, contentType });
      return new Response(null, { status: registered ? 201 : 409 });
    } finally {
      if (!registered) await ctx.storage.delete(storageId);
    }
  }),
});

export default router;
