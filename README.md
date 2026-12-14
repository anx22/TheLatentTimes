# The Latent Times

An English-language newspaper and agent newsroom about AI, people, culture and power. Read the [public beta](https://the-latent-times.vercel.app/).

- Next.js on Vercel serves the newspaper, protected newsroom and editorial API.
- Convex stores stories, revisions, settings, publication records and artwork.
- The scheduled newsroom uses the same API as the interactive desk, with a separate service credential.

See the [code map](AGENTS.md), [hosting configuration](docs/HOSTING.md) and [migration notes](docs/REPLACEMENT.md).

```sh
npm ci
npm run check
npm test
npm run build
```
