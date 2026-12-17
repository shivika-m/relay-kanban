Relay
Relay is a Kanban workspace for organizing projects into boards, lists, and cards. Move cards as work progresses, resume from the same browser, and use Gemini to summarize progress, blockers, and next steps.
Features
- Create and manage multiple boards, lists, and cards.
- Drag cards between lists or reorder them within a list. You can also change a card’s list from its edit dialog.
- Search cards, set priorities and due dates, and track completion based on lists marked complete.
- Save boards and card order in browser storage so changes persist after a refresh.
- Generate a board summary with Google Gemini, including an overview, risks, and suggested next steps.
Run locally
Clone the repository and open the project folder. Install Node.js 22.9 or later, then run:
npm run dev
On Windows, use npm.cmd run dev if PowerShell blocks npm. Open http://127.0.0.1:3000. The app has no npm dependencies.

Relay starts with a sample board called Studio launch. Each browser profile and site address stores its own workspace. Clearing site data resets that workspace.
Configure Gemini
1. Create an API key in Google AI Studio.
2. Copy .env.example to .env and set GEMINI_API_KEY. The default model is Gemini 3.1 Flash-Lite. Set GEMINI_MODEL to override it.
3. Restart the local server. Open a board and select AI summary → Generate summary.
Board management works without an API key. Relay sends the current board’s details to Gemini when a user requests a summary. The API key stays on the server, and Git ignores .env.
Project structure
Path	Purpose
public/	HTML, CSS, and vanilla JavaScript for the board interface, interactions, and browser storage
functions/api/summary.js	Validates board snapshots, computes totals, calls Gemini, and validates the structured response
api/summary.js	Exposes the summary handler at POST /api/summary on Vercel
dev-server.js	Serves the frontend and summary endpoint locally using Node.js
Tests
Run npm test or npm.cmd test on Windows. The tests cover card ordering, progress calculations, saved state, and summary endpoint behavior with simulated Gemini responses.
Deploy to Vercel
1. Import the GitHub repository into Vercel. Use the Other framework preset, leave the root directory at the repository root, and leave the build command blank. The included vercel.json sets public as the static output directory.
2. Set GEMINI_API_KEY as a Production environment variable. Add GEMINI_MODEL only if you use a custom model.
3. Deploy. If you add or change an environment variable after deployment, redeploy to apply it.
The live site starts with its own browser workspace. The public summary endpoint uses the configured Gemini project’s quota.
