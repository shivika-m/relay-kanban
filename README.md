# Relay

Relay is a Kanban workspace for organizing boards, lists, and cards. The starter board, **Studio launch**, includes a realistic overdue item and a dependency so you can see what the AI summary does.

## Run on Windows

1. Install [Node.js](https://nodejs.org/) version 22.9 or newer. Extract the ZIP and open the **relay** folder in VS Code.
2. In the VS Code terminal, run:

   ```powershell
   npm.cmd run dev
   ```

3. Open [http://127.0.0.1:3000](http://127.0.0.1:3000) in your browser. On macOS or Linux, use `npm run dev`. This project has no npm dependencies to install.

Create a board using **New board**. Use **Add list** and **Add card** to organize work. Drag a card onto another card to insert immediately before it, or drop it on the open space in a column to append it. On a touchscreen or keyboard, open a card, change **List**, and save. Use the three-dot button on a list to rename it, change whether its cards count as complete, or delete it. **Board settings** edits the board title and description.

Boards and card order are saved with browser `localStorage`. Each browser profile and site address has its own workspace. Clearing site data resets it. Reloading the same address in the same browser keeps changes.

## Enable the AI board summary

1. Open [Google AI Studio’s API key page](https://aistudio.google.com/apikey). Create a Gemini API key in a project on the free tier. Google lists free standard input and output for [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite), subject to availability and quota.
2. In the project folder, copy the example configuration.

   ```powershell
   Copy-Item .env.example .env
   ```

   On macOS or Linux, run `cp .env.example .env`.

3. Open `.env` and put your key after `GEMINI_API_KEY=`. Save, stop the server with **Ctrl+C**, and run the start command again.
4. Open **Studio launch**, click **AI summary**, then click **Generate summary**. The result includes an overview, risks and blockers, and suggested next steps based on the current board.

The key stays on the server. `.env` is ignored by Git. When you generate a summary, Relay sends the active board’s title, description, list names and completion flags, and card details to Gemini. Use sample data for your public demo or video. The app works without a key for board management, and the summary dialog explains how to configure one.

## How it works

| File | What it does |
| --- | --- |
| `public/index.html` and `public/styles.css` | Board layout, responsive styles, and editing dialogs |
| `public/app.js` | Renders boards, handles editing and drag-and-drop, saves changes, and requests summaries |
| `public/board.js` | Models boards, lists, and cards, creates starter data, and moves cards between arrays |
| `functions/api/summary.js` | Validates a board snapshot, computes counts, asks Gemini for structured JSON, and checks its response |
| `dev-server.js` | Runs the same frontend and summary handler locally using Node’s built-in HTTP server |

A card drop removes the card from its current list and inserts it into the destination list. The resulting workspace is saved as one JSON value, then the interface redraws from that saved state. The completion percentage uses the number of cards in lists marked complete.

The frontend sends a POST request to `/api/summary` only when you click **Generate summary**. The function sends Gemini an allowlisted snapshot and asks it to ground its response in the board. The response is displayed as text. The endpoint accepts up to 30 lists, 120 total cards, and 72 KB per request.

Use `npm.cmd test` on Windows or `npm test` on macOS/Linux to run the board logic and summary endpoint tests. The Gemini response is simulated in those tests. Verify one real generation after adding your key.

## Deploy later on Cloudflare Pages

1. Create a public GitHub repository and push the **contents** of the `relay` folder to its root. Check `git status` before committing. Keep `.env` local.
2. In [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), import the GitHub repository on the free plan. Select **None** for the framework, leave the build command blank, and set the build output directory to `public`. Leave the repository root setting blank. Pages reads the sibling `functions` directory for the summary route.
3. In the Pages project, open **Settings → Variables and Secrets** and add **GEMINI_API_KEY** as an encrypted production secret. Add the optional **GEMINI_MODEL** variable only to override the default model. Redeploy after saving the secret.
4. Open the `.pages.dev` URL, move a card, reload, and generate a real summary. The live site's browser storage starts fresh. Keep the Gemini project on the free tier for the demo. The public summary endpoint shares the project's free quota across visitors.

## Loom walkthrough · about 4 minutes

| Time | What to show and explain |
| --- | --- |
| 0:00–0:25 | “Hi, I’m Shivika. This is Relay, a Kanban board for tracking tasks from backlog to done.” Open **Studio launch**. |
| 0:25–1:20 | Add a card to **To do**. Drag it into **Done**, point out the changed completion count, and reload to show the saved move. |
| 1:20–2:15 | Generate the AI summary. Point to one risk or next step and show the source card. Explain that Google Gemini receives the active board snapshot through a server function. |
| 2:15–3:20 | Show `moveCard` in `board.js` and the call to `/api/summary`. Explain browser storage, structured responses, and where the API key lives. Keep the secret off-screen. |
| 3:20–4:00 | Explain what you’d improve next. A shared database and sign-in would let teammates work on the same board. Authentication and per-user usage limits would help protect the summary endpoint. |

For the submission form, select **AI board summary**. Submit the public GitHub URL, the verified live URL, and a Loom link under five minutes.
