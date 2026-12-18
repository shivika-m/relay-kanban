# Relay

Relay is a Kanban workspace for organizing projects into boards, lists, and cards. Move cards as work progresses, pick up where you left off, and use Gemini to summarize progress, blockers, and next steps.

**[Try the live demo](https://relay-kanban-zeta.vercel.app/)**

## Features

- Create and manage multiple boards, lists, and cards.
- Drag cards between lists or reorder them within a list. You can also move cards using the edit dialog.
- Search cards, set priorities and due dates, and track progress based on lists marked complete.
- Save boards and card order in browser storage so changes persist after a refresh.
- Generate an AI board summary with a progress overview, risks, and suggested next steps.

## Run locally

Install [Node.js](https://nodejs.org/) 22.9 or later. Clone the repository, open the project folder in a terminal, and run:

```sh
npm run dev
```

If PowerShell blocks `npm` on Windows, use `npm.cmd run dev`. Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The project has no npm dependencies to install.

Relay starts with a sample board called **Studio launch**. Each browser profile and site address has its own workspace. Clearing site data resets that workspace.

## Configure the AI summary

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Relay uses Gemini 3.1 Flash-Lite by default. Set `GEMINI_MODEL` only if you want to use a different model.
3. Restart the local server, open a board, and select **AI summary → Generate summary**.

Board management works without an API key. Relay sends the active board’s details to Gemini when you request a summary. The API key stays on the server, and Git ignores `.env`.

## Project structure

| Path | Purpose |
| --- | --- |
| `public/` | HTML, CSS, and vanilla JavaScript for the board interface, drag-and-drop, and browser storage |
| `functions/api/summary.js` | Validates the board data, calculates progress, calls Gemini, and checks the response |
| `api/summary.js` | Exposes the summary handler at `POST /api/summary` on Vercel |
| `dev-server.js` | Runs the frontend and API locally using Node.js |

## Tests

Run `npm test`, or `npm.cmd test` on Windows. The tests cover card ordering, progress calculations, saved workspace state, and the summary endpoint using simulated Gemini responses.

## Deploy to Vercel

1. Import the repository into [Vercel](https://vercel.com/new) and select the **Other** preset. Keep the root directory at the repository root and leave the build command blank. `vercel.json` sets `public` as the output directory.
2. Add `GEMINI_API_KEY` as a **Production** environment variable. Add `GEMINI_MODEL` only if you use a custom model.
3. Deploy. If you change an environment variable afterward, redeploy to apply it.
