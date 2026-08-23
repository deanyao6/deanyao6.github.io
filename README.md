# deanyao6.github.io

Personal site — Philadelphia in a Big Hero 6 register. Static, no build step:
push to `main` and GitHub Pages serves it.

The vantage point is South Philly looking north: the stadium cluster and
rowhouses in the foreground, Boathouse Row across the middle distance, Center
City on the horizon. Midnight green is the theme colour, Phillies red the
counterpoint, Liberty Bell bronze the warm tone.

## Local preview

    python3 -m http.server 4173

then open http://localhost:4173

## Layout

    index.html          all content, one page
    css/tokens.css      colors, type, spacing — both themes live here
    css/base.css        reset, panels, chips, buttons
    css/network.css     the fixed sky + node-network canvas, topbar, rail
    css/sections.css    hero, about, experience, projects, beyond, contact
    js/network.js       the node-network background (scroll-reactive)
    js/city.js          the fixed sky gradient
    js/ui.js            reveals, rail, theme, konami
    js/paimap.js        BEM 114 interactive PAI tile map (reads assets/data/pai.json)
    js/main.js          wiring
    assets/data/        raw political data + pai.json
    scripts/build_pai.py  rebuilds pai.json from the raw CSVs (python3 scripts/build_pai.py)

## The background

`js/network.js` draws one fixed full-page canvas: nodes drifting at
different depths, edges between anything within reach. Scroll is an input,
not just a position —

- nodes parallax by depth, so the field has thickness
- a focus band brightens whatever is level with the reader
- scroll *velocity* energizes the field: links reach further and burn
  brighter while you move, then settle when you stop
- pulses periodically run along an edge from node to node
- the pointer pulls nearby nodes into a temporary fan

Everything is one canvas, so the whole background is a single compositor
layer. Under `prefers-reduced-motion` it renders one static frame.

## Filling in the placeholders

Every unfinished spot is marked with `PLACEHOLDER` in the HTML and rendered
with a dashed amber outline, so nothing ships half-filled by accident:

    grep -n PLACEHOLDER index.html

Still to drop in:

    assets/img/projects/saluslink-*    app screenshots
    assets/img/og-card.png             1200x630 link preview

`assets/Dean_Yao_Resume.pdf` is the Fall 2026 résumé. Replace that file to
update the download button; the filename is what the page links to.

## Photos

Full-resolution camera originals live in `_raw/`, which is gitignored — they
are ~26 MB each and must never be committed. The web copies in `assets/img/`
are generated from them:

    python3 _raw/optimize.py

That writes a 1400px JPEG + WebP for each photo, and a 4:5 crop of `dean.JPG`
to `assets/img/dean.{jpg,webp}`. Drop a new photo in `_raw/`, rerun it, and add
a `<figure class="photo">` to the strip in index.html.

## The city

`js/city.js` holds three named structures worth knowing about:

- `LANDMARKS` — clip-path silhouettes for Comcast Technology Center, Comcast
  Center, One and Two Liberty Place, City Hall (with Billy Penn on the finial)
  and BNY Mellon. `CENTER_CITY` orders them west to east with procedural filler
  between.
- `VENUES` + `SOUTH_PHILLY` — the stadium cluster in the near layer, shapes
  only, no names or marks. They must stay far wider than they are tall; at
  anything near 1:1 a stadium reads as an office tower.
- `buildBoathouses` — Boathouse Row. The outlines use a dotted SVG stroke,
  which is literally a string of bulbs.

## Easter eggs

- Konami code (↑↑↓↓←→←→ B A) → accent colours flip
- The pointer pulls nearby network nodes toward it
