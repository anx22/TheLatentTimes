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
