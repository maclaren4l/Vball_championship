# 2026 NCAA Women's Volleyball Family Bracket

An interactive 64-team bracket web app for **Jill, Zara, Leila, and Umair** to pick and track the **2026 NCAA Division I Women's Volleyball Championship**.

## Features

- **Classic 64-Team Interactive Bracket**: Pan-and-zoom canvas with a floating bird's-eye **Mini-Map** and quick-jump buttons (`Nebraska`, `Louisville`, `Final 4`, `Kentucky`, `Pitt`).
- **4-Player Family Mode**: First-visit **"Who's filling out a bracket?"** picker, color-coded player badges (`J`, `Z`, `L`, `U`) on every matchup, **Compare All 4** view, and a live **Family Leaderboard** (`10 / 20 / 40 / 80 / 160 / 320` pts + Max Possible Points).
- **Automatic NCAA Score Sync**: Polls the NCAA Women's Volleyball bracket feed via `/api/sync-ncaa` on load and every 2 minutes to update official winners and set scores.
- **Per-Game Start-Time Locking**: Picks are allowed right up until each match's scheduled start time, then lock automatically (`🔒`).
- **Share & Persist**: Shareable `#data=...` URL hash, `localStorage` + `/api/brackets` persistence, and optional **Vercel KV / Upstash Redis** (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) for live multi-device syncing on Vercel.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com) and click **Deploy**.
3. *(Optional)* Add an **Upstash Redis / Vercel KV** integration so all 4 family members' picks sync across devices automatically.
