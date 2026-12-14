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
