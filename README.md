# Visual Resume

Oskar Norborg's resume as data: a story, impact numbers, a timeline, a map, a skill network, skills over time, where the months went, projects, an investing method and a bookshelf.
Made for Data Visualization (CSC 5093), Palm Beach Atlantic University.

Live: https://oskar-norborg.github.io/visual-resume/

## How it is organized

Plain HTML, CSS and JavaScript. No build step.

| Path | What it holds |
|---|---|
| `data/site-data.json` | **All facts.** Roles, places, residences, skills, the skill network, books, investing method. Edit this to update the site. |
| `index.html` | Page structure and the short section texts |
| `css/style.css` | All styling (ink and gold palette, print styles at the end) |
| `js/main.js` | Loads the data and starts each section; list of dates still to confirm |
| `js/header.js` | Hero, headline numbers, the "Now" panel, links |
| `js/impact.js` | Big-number cards with one-dot-per-unit graphics |
| `js/timeline.js` | Gantt-style timeline with expandable rows and "skills used" |
| `js/map.js` | Leaflet map of places lived and worked |
| `js/network.js` | Skill network: skills linked to the work, projects and courses that used them |
| `js/skills.js` | Small-multiple line charts of skill areas over time |
| `js/breakdown.js` | Months per area and months per country |
| `js/projects.js` | Featured project and project cards |
| `js/extras.js` | Story chapters, toolkit, investing method, bookshelf, section numbering |
| `vendor/` | Leaflet 1.9.4, Chart.js 4.6.3, Fraunces and Inter fonts (stored locally, licenses included) |
| `images/og-image.png` | Link-preview image |
| `tools/check-data.mjs` | Checks the data file before publishing |

Adding a role, place, skill or book means editing the JSON only. The months chart and the "Now" panel are computed from `timeline[]` on each page load, so they stay current.

Items marked `"confirm": true` in the JSON have inferred dates. They are listed in a `TODO confirm` comment at the top of `js/main.js` and in the browser console.

## Before you publish

```bash
node tools/check-data.mjs
```

It checks dates, places and skill-network links, and flags em dashes, buzzwords and wording that the NDA does not allow.

## Run locally

The page loads its data with `fetch`, so open it through a local server rather than as a file:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

Every push to `main` publishes the site to GitHub Pages through `.github/workflows/deploy.yml`.
