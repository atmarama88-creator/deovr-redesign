# DeoVR — Landing Page Redesign (Concept Prototype)

A modern, premium, conversion-focused redesign of the [DeoVR app page](https://deovr.com/app),
built entirely with AI vibe-coding tools — no Figma, no static screens.

> Concept prototype for evaluation. Not affiliated with the live DeoVR site. All product
> copy, reviews and store links are taken from the original public page.

## Stack

**Zero dependencies, no build step, no bundler, no external scripts.** Just static
files that deploy anywhere and open straight from `file://`.

- Semantic **HTML5**
- Hand-written **CSS** — design tokens, the exact DeoVR brand gradient
  (blue → violet → magenta → peach), an animated **grainy-gradient background**
  (SVG `feTurbulence` + `mix-blend-mode` over a drifting colour mesh),
  editorial typography, glowing hover states
- Vanilla **JS** — robust `IntersectionObserver` reveals (no-JS safe), scroll-reactive
  background, the **Users / Developers** audience switch, and a live deep-link generator
- One typeface: **Inter** (Google Fonts)
- **Hero videos** generated with AI (Higgsfield / Seedance) — dropped in as plain `<video>`

The background, reveals and effects all **degrade gracefully**: no video, no JS or
reduced-motion all leave a complete, readable page.

## Two funnels in one page

A segmented **Users · Developers** toggle in the header swaps the hero and sections
(also openable via `?type=developer`):

- **Users** — immersion story → features → auto-recognition → reviews → platform downloads
- **Developers** — "one link, every headset" → 3-step integration with real code →
  why-DeoVR → **live Open-in-DeoVR deep-link generator** → docs → CTA

## Media — drop in the videos

See `assets/video/README.txt`. In short:

```
assets/video/hero.mp4        ← users hero (optional)
assets/video/dev-hero.mp4    ← developers hero (optional)
```

Without them the animated grainy-gradient background shows instead.

## Run locally

Open `index.html` directly, or serve it:

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Deploy

Static site — any host works in one step:

| Host | How |
|------|-----|
| **Vercel** | Import the repo (Framework: Other, no build command, output `./`) — or `npx vercel` |
| **Netlify** | Drag the folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or connect the repo (publish dir `.`) |
| **GitHub Pages** | Settings → Pages → deploy from branch `main`, folder `/ (root)` |

`vercel.json` and `netlify.toml` are included (publish from root, no build).

## Structure

```
deovr-redesign/
├── index.html              # all markup (user + developer views)
├── assets/
│   ├── css/styles.css       # design system, background, components
│   ├── js/main.js           # reveals, view switch, deep-link generator
│   ├── video/               # drop hero.mp4 / dev-hero.mp4 here
│   └── img/                 # optional poster frames
├── vercel.json
├── netlify.toml
└── README.md
```

## What changed vs. the original

- One clear promise hero with a single primary CTA and social proof up top
- Cinematic AI-generated hero video (POV diving through VR into living worlds)
- Premium grainy-gradient brand background that intensifies on scroll
- Features / specs / reviews / downloads rebuilt as dense editorial rows — fewer boxes
- Filename auto-recognition explained simply (no fiddly input)
- A real **developer funnel** with copy-paste code and a live deep-link tool
- Single grotesque typeface, tight tracking, glowing cursor-edge hovers
