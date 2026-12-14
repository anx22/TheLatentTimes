import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  deskRows: defineTable({
    id: v.string(),
    rev: v.number(),
    data: v.string(),
    updated: v.string(),
    kind: v.union(v.literal("current"), v.literal("issue"), v.literal("event")),
  }).index("by_external_id", ["id"]).index("by_kind_updated", ["kind", "updated"]),
  artFiles: defineTable({
    id: v.string(), storageId: v.id("_storage"), contentType: v.string(),
  }).index("by_external_id", ["id"]),
  signalVectors: defineTable({
    signalId: v.string(),
    fingerprint: v.string(),
    embeddingVersion: v.string(),
    embedding: v.array(v.float64()),
  }).index("by_signal_version", ["signalId", "embeddingVersion"])
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: 3072,
      filterFields: ["embeddingVersion"],
    }),
});
