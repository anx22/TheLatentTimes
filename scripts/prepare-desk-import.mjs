import { readFile, writeFile } from "node:fs/promises";

const [input, output] = process.argv.slice(2);
if (!input || !output || input === output) {
  throw new Error("Usage: node scripts/prepare-desk-import.mjs <private-export.json> <new-private-file.jsonl>");
}
const raw = JSON.parse(await readFile(input, "utf8"));
const rows = Array.isArray(raw?.[0]?.results) ? raw[0].results : raw;
if (!Array.isArray(rows) || !rows.length) throw new Error("No database rows to migrate.");
const seen = new Set();
const documents = rows.map(({ id, rev, data, updated }) => {
  if (typeof id !== "string" || seen.has(id) || !Number.isSafeInteger(rev) || rev < 1
      || typeof data !== "string" || typeof updated !== "string" || !Number.isFinite(Date.parse(updated))) {
    throw new Error("Invalid or duplicate desk row.");
  }
  if (Buffer.byteLength(data) > 900_000) throw new Error(`Row exceeds the Convex beta limit: ${id}`);
  JSON.parse(data);
  seen.add(id);
  const kind = id.startsWith("v3:issue:") ? "issue" : id.startsWith("v3:") ? "event" : "current";
  return { id, rev, data, updated, kind };
});
await writeFile(output, documents.map(doc => JSON.stringify(doc)).join("\n") + "\n", { mode: 0o600, flag: "wx" });
console.log(`Validated ${documents.length} rows with stable IDs and revisions.`);
