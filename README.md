# Relay

Relay is a Kanban workspace for organizing projects into boards, lists, and cards. Move cards as work progresses, pick up where you left off, and use Gemini to summarize progress, blockers, and next steps.

Live Demo: https://relay-kanban-zeta.vercel.app/

## Features

- Create and manage multiple boards, lists, and cards.
- Drag cards between lists or reorder them within a list. You can also move a card from its edit dialog.
- Search cards, set priorities and due dates, and track progress using lists marked complete.
- Save boards and card order in browser storage so changes persist after a refresh.
- Generate an AI board summary with a progress overview, risks, and suggested next steps.
Relay is a Kanban workspace for organizing projects into boards, lists, and cards. Move cards as work progresses, pick up where you left off, and use Gemini to summarize progress, blockers, and next steps.

## Features

- Create and manage multiple boards, lists, and cards.
- Drag cards between lists or reorder them within a list. You can also move a card from its edit dialog.
- Search cards, set priorities and due dates, and track progress using lists marked complete.
- Save boards and card order in browser storage so changes persist after a refresh.
- Generate an AI board summary with a progress overview, risks, and suggested next steps.

## Run locally

Install [Node.js](https://nodejs.org/) 22.9 or later. Open a terminal in the project folder and run:

```sh
npm run dev
```

If PowerShell blocks `npm` on Windows, use `npm.cmd run dev`. Open [http://127.0.0.1:3000](http://127.0.0.1:3000) to get started. The app has no npm dependencies.

Relay opens with a sample board called **Studio launch**. Each browser profile and site address has its own workspace. Clearing the site's browser data resets that workspace.
## Run locally

Install [Node.js](https://nodejs.org/) 22.9 or later. Open a terminal in the project folder and run:

```sh
npm run dev
```

If PowerShell blocks `npm` on Windows, use `npm.cmd run dev`. Open [http://127.0.0.1:3000](http://127.0.0.1:3000) to get started. The app has no npm dependencies.

Relay opens with a sample board called **Studio launch**. Each browser profile and site address has its own workspace. Clearing the site's browser data resets that workspace.

## Configure the AI summary
## Configure the AI summary

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Relay uses Gemini 3.1 Flash-Lite by default. You can override it with `GEMINI_MODEL`.
3. Restart the local server, open a board, and select **AI summary → Generate summary**.

Board management works without an API key. Relay sends board details to Gemini when a user requests a summary. The API key stays on the server, and Git ignores `.env`.
1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Relay uses Gemini 3.1 Flash-Lite by default. You can override it with `GEMINI_MODEL`.
3. Restart the local server, open a board, and select **AI summary → Generate summary**.

Board management works without an API key. Relay sends board details to Gemini when a user requests a summary. The API key stays on the server, and Git ignores `.env`.

## Project structure
## Project structure

| Path | Purpose |
| Path | Purpose |
| --- | --- |
| `public/` | HTML, CSS, and vanilla JavaScript for the board interface and browser storage |
| `functions/api/summary.js` | Validates board data, calculates progress, calls Gemini, and checks the response |
| `api/summary.js` | Exposes the summary handler at `POST /api/summary` on Vercel |
| `dev-server.js` | Serves the frontend and summary endpoint locally using Node.js |

## Tests

Run `npm test` or `npm.cmd test` on Windows. The tests cover card ordering, progress calculations, saved workspace state, and summary endpoint behavior using simulated Gemini responses.
| `public/` | HTML, CSS, and vanilla JavaScript for the board interface and browser storage |
| `functions/api/summary.js` | Validates board data, calculates progress, calls Gemini, and checks the response |
| `api/summary.js` | Exposes the summary handler at `POST /api/summary` on Vercel |
| `dev-server.js` | Serves the frontend and summary endpoint locally using Node.js |

## Tests

Run `npm test` or `npm.cmd test` on Windows. The tests cover card ordering, progress calculations, saved workspace state, and summary endpoint behavior using simulated Gemini responses.

## Deploy to Vercel
## Deploy to Vercel

1. Import the repository into [Vercel](https://vercel.com/new) using the **Other** framework preset. Keep the repository root as the root directory and leave the build command blank. The included `vercel.json` sets `public` as the output directory.
2. Add `GEMINI_API_KEY` as a Production environment variable. Set `GEMINI_MODEL` if you use a custom model.
3. Deploy. If you add or change an environment variable after deployment, redeploy to apply it.

The deployed site has its own browser workspace. Summary requests share the configured Gemini project's quota.