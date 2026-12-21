# Index Map — Mech Slasher Mobile

Quick navigation map for humans and agents. Keep updated whenever files are added, renamed, or removed.

## Root
- `AGENTS.md` — Hard architectural invariants and phone-first workflow rules.
- `index-map.md` — This file.
- `README.md` — Repo overview, GitHub Pages playtest instructions, and APK download instructions.
- `.gitignore` — Excludes `node_modules/`, Android build artifacts, and local temp files.
- `index.html` — Mobile-first shell, safe-area HUD (HULL, HEAT, score, combo, wave badge, Salvo button, Game Over/Restart), canvas mount, and ES module bootstrap.

## Docs
- `docs/GDD-TDD-MOBILE.md` — Game & Technical Design Document (mobile controls, `0.31H` overheat zone, pools, lifecycle).
- `docs/roadmap.md` — Phased milestones and slice status.
- `docs/sessions/log.md` — Chronological session log for handoffs between phone and PC.

## Source (`js/`) — Active & Planned
- `js/config.js` — Leaf module: DPR cap, `0.31H` overheat zone, direct-follow tuning, 5-lane perspective highway geometry, auto-cleave timing, homing missile defaults, wave pacing, and palette.
- `js/input/touchController.js` — Snappy direct finger-follow touch controller (no D-pad / no dash mechanic), spawn-zone tracking, and safe pointer reset.
- `js/systems/waveManager.js` — *(Phase 2)* Precomputed 4-phase sawtooth wave manager (`Scout`, `Swarm`, `Boss Hook`, `Starlight Cruise`) with exponential cycle scaling and zero-allocation scalar emission.
- `js/combat/enemySystem.js` — *(Phase 2)* Pre-allocated 5-lane perspective drone pool (straight trajectories, no lane-changing) with zero-lag `0.965H` breach horizon detection.
- `js/combat/simulation.js` — *(Phase 2)* Fixed-timestep combat simulation: direct finger-follow movement, swept-ellipse auto-cleave (`PERFECT!` at `Z = 3.2 ± 0.85`), spawn-zone overheat (`y <= 0.31H`), and pooled Valkyrie homing missile salvos.
- `js/combat/combat.js` — *(Phase 2)* Acyclic combat orchestrator owning `resetRun()`, deferred state transitions, and downward callback injection.
- `js/render/visualEffects.js` — Zero-allocation pools for slash arcs, spark particles, shockwave rings, floating text codes, and screen shake.
- `js/render/renderer.js` — DPR-capped Canvas 2D renderer with offscreen cached backdrop & 5-lane perspective highway, spawn-zone overheat band, pooled drones, homing missiles, and VFX pass.
- `js/audio/audioEngine.js` — *(Planned Phase 3)* Dedicated procedural Web Audio synth module with safe suspend/resume.

## CI / Packaging
- `.github/workflows/pages.yml` — Deploys static web build directly to GitHub Pages for instant phone playtesting.
- `.github/workflows/android-apk.yml` — Syncs web assets into Capacitor (`npx cap sync android`) and uploads a debug APK artifact.
