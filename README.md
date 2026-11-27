# Notes.io

Static front end (HTML/CSS/JS) + Netlify Functions backend. No build step, no terminal commands.

## Folders
- `index.html` – page shell
- `css/style.css` – styles (responsive: PC + phone)
- `js/app.js` – UI and pages
- `js/ai.js` – AI router: built-in AI for general topics, Gemini for complex ones
- `js/db.js` – JSON database (localStorage, export/import, server sync)
- `data/knowledge.json` – built-in AI's offline knowledge (add your own topics here)
- `netlify/functions/generate.js` – backend: Gemini proxy
- `netlify/functions/db.js` – backend: JSON database stored on Netlify

## Deploy (GitHub + Netlify)
1. Push this folder to a GitHub repo.
2. Netlify > Add new site > Import from GitHub. Leave build command empty.
3. Site settings > Environment variables: add `GEMINI_API_KEY` (from aistudio.google.com) and `SYNC_PASSWORD` (any password you choose).
4. Redeploy. Done.

## Run locally in VS Code
Install the "Live Server" extension and open `index.html`. Built-in AI works right away.
For complex topics locally, paste a Gemini key in Settings. (Functions only run on Netlify or with `netlify dev`.)
