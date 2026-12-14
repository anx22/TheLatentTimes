# Migration and recovery

The public site and newsroom use Vercel and Convex. The retained legacy branch `legacy/main-before-beta-20261214` and [legacy outline](../legacy/README.md) document the earlier app. The original data export and artwork are held outside Git as a recovery copy.

To recover into an empty Convex deployment:

1. Verify the destination and deploy the schema from `convex/`.
2. Run `node scripts/prepare-desk-import.mjs <export.json> <deskRows.jsonl>`. The export must include each row's ID, revision, JSON data and update timestamp.
3. Import into the empty `deskRows` table. Compare IDs, exact data, revisions and timestamps. Keep request IDs and audit entries so retries retain their original meaning.
4. Upload referenced artwork to the authenticated Convex `/latent-art` action using its original UUID and content type. Validate the returned bytes. The newsroom accepts PNG, JPEG and WebP files up to 4 MB.
5. Check published entries, draft locks, archives and access control. Exercise a conflicting write, an idempotent retry, an editorial pause and a controlled release on an isolated backend before activating the scheduler.

See [Hosting and newsroom operations](HOSTING.md) for the current routing and [Legacy coverage](LEGACY-COVERAGE.md) for the feature inventory.
