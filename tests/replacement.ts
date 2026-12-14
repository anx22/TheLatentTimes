import assert from "node:assert/strict";
import { anyApi } from "convex/server";
import { convexTest } from "convex-test";
import { authenticate } from "../lib/private-access";
import { edition } from "../lib/edition";
import { publicCopy, publishedStories } from "../lib/publication";
import schema from "../convex/schema";
import { cosineSimilarity, embeddingDimensions, rankSignalCandidates } from "../lib/semantic";

const modules = {
  "../convex/_generated/api.js": async () => ({ internal: anyApi }),
  "../convex/art.ts": () => import("../convex/art"),
  "../convex/desk.ts": () => import("../convex/desk"),
  "../convex/http.ts": () => import("../convex/http"),
  "../convex/semantic.ts": () => import("../convex/semantic"),
};
const desk = convexTest(schema, modules);
const secret = "local-test-only-use-a-separate-secret-0419";
process.env.LATENT_DESK_TOKEN = secret;
const request = (operation: string, args?: unknown, authenticated = true) => desk.fetch("/latent-desk", {
  method: "POST",
  headers: { "content-type": "application/json", ...(authenticated ? { authorization: `Bearer ${secret}` } : {}) },
  body: JSON.stringify({ operation, args }),
});
const row = (id: string, rev: number, data: object) =>
  ({ id, rev, data: JSON.stringify(data), updated: "2026-12-14T09:00:00.000Z" });
assert.equal((await request("current", undefined, false)).status, 401);
assert.equal((await request("invalid")).status, 400);
const insert = row("v3:req:publish-1", 1, { ok: true });
assert.equal((await request("commit", {
  updates: [row("story", 0, { title: "First" })], inserts: [insert], settingsRevision: 0,
})).status, 200);
assert.equal((await request("commit", {
  updates: [row("story", 1, { title: "Conflict" })], inserts: [insert], settingsRevision: 0,
})).status, 409);
const current = (await (await request("current")).json()) as ReturnType<typeof row>[];
assert.deepEqual(current, [row("story", 1, { title: "First" })]);
assert.equal((await request("commit", {
  updates: [row("_settings", 0, { auto: false })], inserts: [],
})).status, 200);
assert.equal((await request("commit", {
  updates: [row("story", 1, { title: "Paused" })], inserts: [], settingsRevision: 0,
})).status, 409);
assert.equal((await request("commit", {
  updates: [row("story", 1, { title: "Published" })],
  inserts: [row("v3:issue:test", 1, { stories: ["story"] })],
  settingsRevision: 1,
})).status, 200);
assert.deepEqual(await (await request("issues")).json(), [
  { id: "v3:issue:test", updated: "2026-12-14T09:00:00.000Z" },
]);

const vector = Array.from({ length: embeddingDimensions }, (_, i) => i === 0 ? 1 : 0);
const seed = { id: "seed", published: "2026-12-14", embeddingVersion: "fixture-1", vector };
assert.equal(cosineSimilarity(vector, vector), 1);
assert.throws(() => cosineSimilarity(vector, [1]));
assert.deepEqual(rankSignalCandidates(seed, [
  { ...seed, id: "old-model", embeddingVersion: "fixture-0" },
  { ...seed, id: "b" },
  { ...seed, id: "a" },
]).map(({ signalId }) => signalId), ["a", "b"]);
const args = { signalId: "a", fingerprint: "a1", embeddingVersion: "fixture-1", embedding: vector };
const stored = await desk.mutation(anyApi.semantic.indexSignal, args);
assert.equal(await desk.mutation(anyApi.semantic.indexSignal, args), stored);
const matches = await desk.action(anyApi.semantic.candidates, { embedding: vector, embeddingVersion: "fixture-1" });
assert.equal(matches[0]?._id, stored);
console.log("Convex beta: authorization, issue snapshots, rollback on stale state, versioned vector ranking and cache passed.");

const password = "editor-password-fixture-123456";
const automationToken = "automation-token-fixture-789012345";
const config = { LATENT_BETA_PASSWORD: password, LATENT_AUTOMATION_TOKEN: automationToken };
const fakeOwner = new Request("https://example.test/api/desk", {
  headers: { "oai-authenticated-user-id": "anything" },
});
assert.equal(await authenticate(fakeOwner, config), null);
assert.equal(await authenticate(new Request("https://example.test/", {
  headers: { authorization: `Basic ${btoa("editor:" + password)}` },
}), config), "editor");
const automation = { authorization: `Bearer ${automationToken}`, "x-latent-run": "edition-v3" };
assert.equal(await authenticate(new Request("https://example.test/api/desk", { headers: automation }), config), "automation");
assert.equal(await authenticate(new Request("https://example.test/", { headers: automation }), config), null);

const imagePath = "/latent-art?id=66be8a4c-42d2-4798-bf3a-ad76d6c6d50c";
const headers = { authorization: `Bearer ${secret}`, "content-type": "image/png" };
const png = Uint8Array.from(Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=",
  "base64",
));
assert.equal((await desk.fetch(imagePath)).status, 401);
assert.equal((await desk.fetch(imagePath, { headers })).status, 404);
assert.equal((await desk.fetch(imagePath, { headers, method: "POST", body: png })).status, 201);
assert.equal((await desk.fetch(imagePath, { headers, method: "POST", body: png })).status, 409);
const image = await desk.fetch(imagePath, { headers });
assert.equal(image.headers.get("content-type"), "image/png");
assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png);
assert.equal((await desk.fetch(imagePath + "&meta=1", { headers })).status, 204);
console.log("Private Next host roles and Convex media round-trip passed.");

const published = { ...edition[0], status: "Published", decision: "private" };
const draft = { ...published, title: "Unpublished revision", status: "In progress" };
assert.deepEqual(publishedStories([draft]), []);
assert.deepEqual(publishedStories([{ ...draft, live: published }]), [published]);
const forReaders = publicCopy({
  ...published, log: [{ role: 0, body: "private" }],
  sources: [{ name: "Example", url: "https://example.com/report", note: "private" }],
});
assert.equal(forReaders.decision, undefined);
assert.deepEqual(forReaders.log, []);
assert.deepEqual(forReaders.sources, [{ name: "Example", url: "https://example.com/report" }]);
console.log("Public edition: published copy stays separate from drafts and private notes.");
