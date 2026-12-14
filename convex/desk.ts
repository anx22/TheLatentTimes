import { internalMutation, internalQuery } from "./model";
import { v } from "convex/values";
import type { DeskRow } from "../lib/desk-store";

const row = v.object({ id: v.string(), rev: v.number(), data: v.string(), updated: v.string() });
const project = ({ id, rev, data, updated }: DeskRow): DeskRow => ({ id, rev, data, updated });

export const current = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query("deskRows").withIndex(
    "by_kind_updated", (q) => q.eq("kind", "current"),
  ).order("desc").collect()).map(doc => project(doc)),
});

export const issues = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query("deskRows").withIndex(
    "by_kind_updated", (q) => q.eq("kind", "issue"),
  ).order("desc").take(100)).map(doc => ({ id: doc.id, updated: doc.updated })),
});

export const get = internalQuery({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const doc = await ctx.db.query("deskRows").withIndex("by_external_id", q => q.eq("id", id)).unique();
    return doc ? project(doc) : null;
  },
});

export const commit = internalMutation({
  args: { updates: v.array(row), inserts: v.array(row), settingsRevision: v.optional(v.number()) },
  handler: async (ctx, { updates, inserts, settingsRevision }) => {
    const lookup = (id: string) => ctx.db.query("deskRows").withIndex("by_external_id", q => q.eq("id", id)).unique();
    if (settingsRevision !== undefined && ((await lookup("_settings"))?.rev ?? 0) !== settingsRevision) {
      return { result: "conflict" } as const;
    }
    const records = [...updates, ...inserts];
    if (new Set(records.map(r => r.id)).size !== records.length) return { result: "conflict" } as const;
    if (records.some(r => new TextEncoder().encode(r.data).byteLength > 900_000)) {
      return { result: "oversize" } as const;
    }
    // Read every revision before writing. Convex retries transactional conflicts.
    const existing = await Promise.all(records.map(r => lookup(r.id)));
    if (updates.some((r, i) => (existing[i]?.rev ?? 0) !== r.rev)
        || inserts.some((_, i) => existing[updates.length + i])) {
      return { result: "conflict" } as const;
    }
    for (const [i, value] of records.entries()) {
      const current = existing[i];
      const kind = value.id.startsWith("v3:issue:") ? "issue"
        : value.id.startsWith("v3:") ? "event" : "current";
      const doc: DeskRow & { kind: "current" | "issue" | "event" } = {
        ...value,
        rev: i < updates.length ? value.rev + 1 : 1,
        kind,
      };
      if (current) await ctx.db.replace(current._id, doc);
      else await ctx.db.insert("deskRows", doc);
    }
    return { result: "ok" } as const;
  },
});
