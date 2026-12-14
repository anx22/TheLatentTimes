import { internalAction, internalMutation } from "./model";
import { v } from "convex/values";
import { assertEmbedding } from "../lib/semantic";

export const indexSignal = internalMutation({
  args: {
    signalId: v.string(),
    fingerprint: v.string(),
    embeddingVersion: v.string(),
    embedding: v.array(v.float64()),
  },
  handler: async (ctx, args) => {
    assertEmbedding(args.embedding);
    const previous = await ctx.db.query("signalVectors")
      .withIndex("by_signal_version", q => q.eq("signalId", args.signalId).eq("embeddingVersion", args.embeddingVersion))
      .unique();
    if (previous?.fingerprint === args.fingerprint) return previous._id;
    if (previous) {
      await ctx.db.patch(previous._id, args);
      return previous._id;
    }
    return ctx.db.insert("signalVectors", args);
  },
});

export const candidates = internalAction({
  args: { embedding: v.array(v.float64()), embeddingVersion: v.string() },
  handler: async (ctx, { embedding, embeddingVersion }) => {
    assertEmbedding(embedding);
    return ctx.vectorSearch("signalVectors", "by_embedding", {
      vector: embedding,
      limit: 24,
      filter: q => q.eq("embeddingVersion", embeddingVersion),
    });
  },
});
