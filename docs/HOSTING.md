# Hosting and newsroom operations

[The Latent Times](https://the-latent-times.vercel.app/) runs on Vercel with Convex. A successful build from GitHub `main` is assigned to the production domain.

| Vercel server variable | Purpose |
|---|---|
| `LATENT_CONVEX_SITE_URL` | HTTPS origin of the Convex HTTP actions. |
| `LATENT_DESK_TOKEN` | Random token of at least 32 characters. Configure the same value in Convex. |
| `LATENT_BETA_PASSWORD` | Editor credential of at least 24 characters. The browser username is `editor`. |
| `LATENT_AUTOMATION_TOKEN` | Separate service credential for the scheduled newsroom. Requests require `X-Latent-Run: edition-v3`. |

Anonymous readers can access published stories and their artwork. The editor and the scheduled newsroom use separate roles on the same origin. Authenticate the scheduled runner to the production origin and load `/api/desk?brief=1`, the runbook and station modules before editing. Keep its credentials in private storage and send them in the Authorization header. The editor alone can resolve a human decision or change settings. The runner honors the pause setting and uses revision checks and request IDs for retries.

The Radar scans its configured feeds and groups open files by headline and cross-language token overlap. The Convex vector index is available for future integration with an embedding provider.

## Release verification

Run `npm run check`, `npm test` and `npm run build`. Verify the public edition and a published image without credentials, then check authenticated routes and editor and runner permissions. Use an isolated backend for publication testing. Keep data exports and artwork backups outside Git.

### Publication records

For a commissioned English story fetch the station text with `GET /api/desk?craft=NAME&id=ID`. Each receipt binds the story, exact guide version and server time using HMAC-SHA256. Return the receipt strings as top-level `moduleReceipts` on the assessment command. The five core guides are mandatory for automated publication. Optional guides also appear when submitted. A receipt expires after six hours or a new editorial reopening. Changing the desk secret invalidates outstanding signatures. The newsroom stores verified metadata only. Public readers can compare guide digests but cannot independently verify an HMAC.

Use actual agent task references on the two reviewer notes. The API hashes them per story, compares them and invalidates the reviews on a copy or picture change. This proves two distinct references were filed. The runner is the sole authenticated principal, so independent execution remains an attestation until the runtime supplies separately signed identities. Never submit invented references. Earlier editions retain their own record and missing fields remain unknown.

Published updates compare the last public version with its replacement. Private history is excluded by default. Editors can release or withdraw individual fields from an earlier edit at Writing Desk → Public draft excerpts. Both sides of a selected field become public. Review for privacy and identify any error in the public explanation. Withdrawals cannot remove copies already downloaded.

### Edition quality and private follow-up

The existing edition schedule reads the production runbook. After the art decision the runner files a claim ledger, records a cold read, collects three separately signed findings and only then submits its assessment. The exact JSON command sequence and the Node signing example live in lib/service.ts. No new hosting secrets are needed. Any edits to text, art, evidence, candidate comparison or reading promise require a fresh panel. Session references are hashed. Ephemeral Ed25519 keys attest to three distinct keys signing one digest. They cannot establish three distinct operators without a trusted runtime identity provider.

The server checks linkage, figures, selected scope errors, obvious clichés and caption repetition. The source reader checks meaning against the original. The API does not independently retrieve and interpret the cited web pages. Support text is supplied by the desk. A self-consistent invented packet can still fool mechanical checks. Do not equate any test result with article quality.

An authenticated GET /api/desk?audit=1 reads the recent private log. POST {"action":"audit"} checks signed published copies and regression fixtures without modifying the edition. The same check runs on observe. POST {"action":"benchmark","trial":...} stores a separate fictional blind comparison. Failed gates leave the file revision unchanged. Audit writes use revision checks and the same Convex transaction as a successful station. The rolling reader returns at most 200 entries and 550 kB. Individual events are stored separately under v3:quality:event:. The desk drawer is available at #newsroom/audit. Neither the public replay nor the edition endpoint includes the ledger, blind material, signatures, or internal findings. Old publications without a signed packet are explicitly excluded from the signed count.
