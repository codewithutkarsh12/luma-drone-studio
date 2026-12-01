# LUMA — Drone Show Studio
A dependency-free browser-based particle art studio inspired by https://gist.github.com/aiwithaarzoo/7cc624b98e515cd990d99da30dd75495. Original implementation; not a physical drone controller.
## Run
Serve the repository with a static server: python -m http.server 8000. Open http://localhost:8000.
## Features
Photo sampling, perspective-projected procedural globe, morphing particles, three color presets and original colors, density controls, fireworks, titles, pause/restart, 2x PNG export, 8/10 second 1080p MediaRecorder video (MP4 or WebM depending on browser), landscape/portrait/square output.
Images are processed locally. No account, API key or dependencies. Video export is real-time; keep the tab visible. Browser codec support and device performance vary. This is Canvas 2D perspective rendering, not Three.js/WebGL. No audio or facial animation.
## Deployment
Static site on Vercel; no build step. 

## V2 clarity
8,000 default total fleet; at 8,000 exactly 4,000 unique portrait points when enough opaque pixels exist. 4,000 fleet uses 3,500 portrait points. Sparse transparent images may have fewer points. Stratified edge-aware sampling, natural color default, smaller non-additive particle glow, 10 short multicolor bursts with toggle, matched preview duration and aspect, photo upload pauses at clear frame. PNG export selects the clear portrait frame. Press Play to watch the full show. Run pure logic regression tests with `node engine.test.mjs`.
