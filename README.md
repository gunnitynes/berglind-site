# Berglind Erna Tryggvadóttir – website

An artist's portfolio in wet watercolour on white paper. Every object is cut out of one of her own photographs, lies in its own puddle of paint and opens that work. Plain files; nothing to install for visitors.

## Editing
Open `/admin/`. Every word, picture, object, colour, effect and the arrangement of the pages can be changed there, with a live preview, undo and earlier versions. Nothing is public until **Publish**. There is a Help page inside.

- `admin/` – the editor. `preview.html` stands in for the real page inside the preview.
- `service/` – the sign-in service (a free Cloudflare Worker). It checks the password, slows down guessing, and holds the key to this repository, so neither is ever in the website itself. It can write content, pages and pictures, never code.
  - Set up once: `cd service && node setup.mjs`. Forgotten password: `node setup.mjs password`. New GitHub key: `node setup.mjs key`.
  - Tests: `npm install && npm test` (runs the real service against a pretend GitHub).

## How it is made
- `content/site.json` – all words, dates, tags, colours, objects and positions; `content/sizes.json` – sizes of the pictures
- `assets/build.js` – turns the content into pages. The editor and `node tools/build.mjs` use the same code. Run the latter after changing anything in `assets/` or `admin/`, and pull first: the editor publishes to this repository too.
- `assets/paper.js` – the watercolour (WebGL). `Paper.sign()` keeps the letters of a title as bare paper, or shows a photograph through them (About).
- `assets/site.js` – behaviour: page changes, painted letters (`ABC`, `letter`), poster titles (`compose`, `title`; letters are never stretched), drifting and throwing the works.
- `assets/garnish.js` – one effect per work: honey, chocolate, ants, steam …

Look at it: `python3 -m http.server 8811`, then http://localhost:8811

Page addresses are the same as on the old site, so old links keep working if it moves to www.berglinderna.is. When it moves: change the address and turn on Google under *Look and settings*.

Fonts: Jost and League Gothic, both under the SIL Open Font License (https://openfontlicense.org). Photographs, texts and artworks © Berglind Erna Tryggvadóttir.
