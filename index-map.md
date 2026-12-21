# Index Map — Mech Slasher Mobile

Quick navigation map for humans and agents. Keep updated whenever files are added, renamed, or removed.

## Root
- `AGENTS.md` — Hard architectural invariants and phone-first workflow rules.
- `index-map.md` — This file.
- `README.md` — Repo overview, GitHub Pages playtest instructions, and APK download instructions.
- `.gitignore` — Excludes `node_modules/`, Android build artifacts, and local temp files.
- `index.html` — *(Phase 1)* Mobile-first shell, safe-area HUD, canvas mount, and ES module bootstrap.

## Docs
- `docs/GDD-TDD-MOBILE.md` — Game & Technical Design Document (mobile controls, `0.31H` overheat zone, pools, lifecycle).
- `docs/roadmap.md` — Phased milestones and slice status.
- `docs/sessions/log.md` — Chronological session log for handoffs between phone and PC.

## Source (`js/`) — Planned & Active
- `js/config.js` — *(Phase 1)* Single source of truth for constants, DPR cap, pool sizes, `0.31H` overheat zone ratio, colors, and timings.
- `js/input/touchController.js` — *(Phase 1)* 1-thumb relative drag controller, pointer tracking, overheat zone detection, and safe-area coordinate mapping.
- `js/render/visualEffects.js` — *(Phase 1)* Zero-allocation pools for slash arcs, sparks, shockwaves, and screen shake state.
- `js/render/renderer.js` — *(Phase 1)* DPR-capped Canvas 2D renderer, overheat zone telemetry overlay, mech silhouette, and pooled VFX pass.
- `js/audio/audioEngine.js` — *(Phase 2)* Web Audio unlock on first gesture, procedural slash/overheat SFX, and `visibilitychange` suspend/resume.
- `js/combat/mechState.js` — *(Phase 2)* Acyclic combat simulation, heat gauge, dash-slash state machine, and enemy wave pool.

## CI / Packaging
- `.github/workflows/pages.yml` — Deploys static web build directly to GitHub Pages for instant phone playtesting.
- `.github/workflows/android-apk.yml` — Syncs web assets into Capacitor (`npx cap sync android`) and uploads a debug APK artifact.
