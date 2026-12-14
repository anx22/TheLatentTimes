# Beta hosting

## Vercel and Convex

Connect the existing Vercel project to this repository once project ownership and access are verified. Select Next.js at the repository root. `vercel.json` builds with `npm run build:vercel`. The Convex directory is deployed separately. Use a private test deployment for the swap. The legacy Convex dev address in Git history identifies an old endpoint.

Set these server-only variables on the Vercel preview.

| Variable | Purpose |
|---|---|
| `LATENT_CONVEX_SITE_URL` | HTTP-actions origin of the verified beta deployment, ending in `.convex.site`. |
| `LATENT_DESK_TOKEN` | Random token of at least 32 characters. Set the same value in Convex. |
| `LATENT_BETA_PASSWORD` | Random ASCII password of at least 24 characters. Browser username is `editor`. |
| `LATENT_AUTOMATION_TOKEN` | Separate random token of at least 32 characters for an editorial runner. It requires the edition-v3 protocol header and grants only the two API routes. |

The Next.js host serves the paper and its published assets to readers without an account. The newsroom, drafts, editorial records, and write endpoints require editor or automation credentials. Give server variables only to the intended environment. Convex deploy keys are for deployment tooling and are separate from the desk token.

The owner-private Sites project is the scheduled newsroom's entry point. Its newsroom and artwork routes forward to the production Vercel deployment. Sites authenticates its owner and service callers, and forwards them with the corresponding editor and automation credentials. Keep those two server-side secrets synchronized across the two hosts. Vercel owns the editorial rules and uses Convex for newsroom state and artwork. The original D1 database and R2 bucket are retained for recovery.

The Radar currently groups feeds by exact headlines and cross-language token overlap. The Convex vector index is available for future integration with an embedding provider.

## Transfer and verification

1. Deploy the new Convex schema in the intended beta environment. Run the authenticated API smoke test before configuring a scheduler.
2. Export the existing desk rows through owner-authorized access. [Prepare and validate the import](REPLACEMENT.md). Import into the empty beta database and compare IDs, versions, locks, published story URLs and archive entries. Neither the source archive nor Git contains live data.
3. For each non-bundled image referenced by a current or archived story, copy R2 bytes through the owner-authorized host to the Convex `POST /latent-art?id=<old-uuid>` endpoint. Use the same ID and verified content type, authorizing with the desk token. Preserve captions and verify that each referenced image opens. The Vercel variant limits images to 4 MB. Resize larger assets before import while preserving their IDs and content type.
4. Verify that a signed-out reader can read published articles and see their images, and that drafts and write endpoints require authentication. In a separate test edition check a service write, A through D, and an image round-trip. Confirm the editor password and automation token have different capabilities.
5. Verify the private Sites gateway against production before running the existing editorial schedule. Compare the revision and request ID on both hosts after an editorial write. Vercel publishes successful production builds to the public domain automatically.
