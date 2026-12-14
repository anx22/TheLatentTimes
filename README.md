# The Latent Times

An English-language newspaper and agent newsroom about AI, people, culture and power. The beta is private.

- **Newspaper** — headlines, stories, linked evidence and archived editions.
- **Newsroom** — source radar, independent reporting and review, drafts, pictures and controlled publication.
- **Storage** — D1 and R2 on the existing Sites host. On standalone Next.js, Convex stores the desk and images.

Read [AGENTS.md](AGENTS.md) for the code map, [Hosting](docs/HOSTING.md) to connect the beta, and [the legacy outline](legacy/README.md) for the old system.

```sh
npm ci
npm run check
npm test
npm run build:vercel
```

`npm run build` builds the existing Workers variant. [Replacement notes](docs/REPLACEMENT.md) cover data transfer, verification and rollback.
