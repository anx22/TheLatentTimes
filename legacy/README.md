# The Latent Times · previous system

Frozen GitHub baseline `d4644588a6eb45c5960bd3a9da2d967b788eee4c`.
[Browse the original tree](https://github.com/anx22/TheLatentTimes/tree/d4644588a6eb45c5960bd3a9da2d967b788eee4c).
This folder is the short reference. Full source and early design assets are reachable through Git history.

## System outline

| Layer | Old implementation |
|---|---|
| Surface | Vite, React and GSAP. `App.tsx` routed between newsroom rooms and the magazine. |
| Intake | Convex fetch actions collected signals from configured sources. URL normalization reduced duplicates. |
| Clustering | Leader clustering grouped signals with cosine similarity. The model named the topic after grouping. Persisted inputs, threshold, scores and centroid explained the match. |
| Editorial | Shared orchestrator ran scout, board, columnist, editor and polisher. Both manual and cron paths shared the server-side model transport. |
| Art | The photo and layout roles selected art and placed a draft in a structured issue. Earlier design experiments explored asymmetric editorial layouts and type. |
| Database | Distinct Convex tables for signals, clusters, drafts, editorial runs, issues and images. A shared operator password served the original private desk. |
| Publication | Source and claim records traveled with an issue snapshot. Later roadmap proposed corrections, reader contribution, thematic timelines and a separate outbound queue. |
| Hosting | Netlify configuration targeted a Convex dev deployment. An old Vercel file rewrote routes to the Vite SPA. Neither file established a current authenticated account connection. |

Flow: source → signal → evidence-based cluster → editorial assignment → draft → review → issue.

## Working references

- [Signal retrieval and clustering](https://github.com/anx22/TheLatentTimes/blob/d4644588a6eb45c5960bd3a9da2d967b788eee4c/convex/newsroom/actions/clusteringActions.ts)
- [Shared automated execution](https://github.com/anx22/TheLatentTimes/blob/d4644588a6eb45c5960bd3a9da2d967b788eee4c/convex/newsroom/actions/autonomousActions.ts)
- [Old data model](https://github.com/anx22/TheLatentTimes/blob/d4644588a6eb45c5960bd3a9da2d967b788eee4c/convex/schema.ts)
- [Idea-by-idea transfer](../docs/LEGACY-COVERAGE.md)
