# Atlantic Sim Racing

Landing page for Atlantic Sim Racing. Plain HTML, CSS and JS, with no build step and no dependencies.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure, the inline SVG GT3, the HUD and the About/Join sections |
| `styles.css` | Look and layout |
| `main.js` | Scroll-driven camera: zoom, door opening, dive into the dashboard, HUD reveal |
| `config.js` | **Edit this first.** Your Discord, YouTube and iRacing links |

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Publish on GitHub Pages

1. Commit these files to the root of the repo's main branch.
2. Repo **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder = `/ (root)`.
3. The site appears at `https://<your-username>.github.io/<repo-name>/` after a minute or so.

## Tuning the scroll story

- Total scroll length: `.stage { height: 700vh }` in `styles.css`.
- Camera path and timing: the `frames()` list in `main.js` (`t` is scroll progress 0 to 1).
- Door timing: `seg(p, .34, .5)` in `update()`.
- HUD fade-in and tile timing: the `.7`–`.95` ranges in `update()`.

Visitors with "reduce motion" turned on skip the scroll animation and get the HUD directly.
