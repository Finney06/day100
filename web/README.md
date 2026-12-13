# Day 100 · web app

The story site for Day 100. It reads an address's first 100 days on gno.land from the public indexer, tells them as a story of glass slides, and ends on a share card and the badge claim.

The project overview, the Gno code walkthrough and the tests are in the [main README](../README.md).

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | The site on your computer, reloading as you edit. |
| `npm run build` | The production build. |
| `npm run lint` | Checks the code with ESLint. |
| `node scripts/chain-snapshot.mjs` | Re-reads mainnet and rewrites the network snapshot in `src/data/`. Takes a few minutes. |

## Settings

| Variable | Example | What it's for |
|---|---|---|
| `NEXT_PUBLIC_DAY100_REALM` | `gno.land/r/nym-finney001/day100` | The realm the Claim badge button calls. |
| `NEXT_PUBLIC_DAY100_NETWORK` | `onyx`, or `mainnet` | The network the claim goes to. |
| `NEXT_PUBLIC_SITE_URL` | the site's own address | Full links in share cards and link previews. |

## Where things are

| Folder | What's in it |
|---|---|
| `src/app` | The pages: the start page, the story at `/u/<address or name>`, and `/deploy`, a publishing tool that only runs on your own computer. |
| `src/components/story` | The story player, every slide, and the share card. |
| `src/components/glass` | The 3D glass "100" and the moving glass backdrop. |
| `src/lib/chain` | Indexer queries, username lookups, and the mainnet snapshot used for ranks. |
| `scripts` | The mainnet snapshot script. |
