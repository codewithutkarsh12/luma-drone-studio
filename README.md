# LUMA — Drone Show Studio
A dependency-free browser-based particle art studio inspired by https://gist.github.com/aiwithaarzoo/7cc624b98e515cd990d99da30dd75495. Original implementation; not a physical drone controller.
## Run
Serve the repository with a static server: python -m http.server 8000. Open http://localhost:8000.
## Features
Photo sampling, perspective-projected procedural globe, morphing particles, three color presets and original colors, density controls, fireworks, titles, pause/restart, 2x PNG export, 8/10 second 1080p MediaRecorder video (MP4 or WebM depending on browser), landscape/portrait/square output.
Images are processed locally. No account, API key or dependencies. Video export is real-time; keep the tab visible. Browser codec support and device performance vary. This is Canvas 2D perspective rendering, not Three.js/WebGL. No audio or facial animation.
## Deployment
Static site on Vercel; no build step. 
