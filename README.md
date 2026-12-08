# Visual Resume

Oskar Norborg's resume as data: a timeline, a map, skills over time and where the months went.
Made for Data Visualization (CSC 5093), Palm Beach Atlantic University.

Live: https://oskar-norborg.github.io/visual-resume/

## How it is organized

Plain HTML, CSS and JavaScript. No build step.

| Path | What it holds |
|---|---|
| `data/site-data.json` | **All facts.** Roles, places, residences, skills, languages. Edit this to update the site. |
| `index.html` | Page structure and the short section texts |
| `css/style.css` | All styling |
| `js/` | One module per section: `timeline.js`, `map.js`, `skills.js`, `breakdown.js`, `projects.js` |
| `vendor/` | Leaflet 1.9.4 and Chart.js 4.6.3, stored locally so the site has no CDN dependency |

Adding a role, place or skill means editing the JSON only. The "months per area" chart is computed from `timeline[]` on each page load, so it stays current.

Items marked `"confirm": true` in the JSON have inferred dates. They are listed in a `TODO confirm` comment at the top of `js/main.js` and in the browser console.

## Run locally

The page loads its data with `fetch`, so open it through a local server rather than as a file:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

Every push to `main` publishes the site to GitHub Pages through `.github/workflows/deploy.yml`.
