import { v } from "convex/values";
import { internalMutation, internalQuery } from "./model";

export const get = internalQuery({
  args: { id: v.string() },
  handler: async (ctx, { id }) => ctx.db.query("artFiles")
    .withIndex("by_external_id", q => q.eq("id", id)).unique(),
});

export const register = internalMutation({
  args: { id: v.string(), storageId: v.id("_storage"), contentType: v.string() },
  handler: async (ctx, file) => {
    const existing = await ctx.db.query("artFiles")
      .withIndex("by_external_id", q => q.eq("id", file.id)).unique();
    if (existing) return false;
    await ctx.db.insert("artFiles", file);
    return true;
  },
});
