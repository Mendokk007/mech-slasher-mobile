# Roadmap — Mech Slasher Mobile

## Phase 0 — Repo Seed & CI Pipeline ✅
- [x] Create `Mendokk007/mech-slasher-mobile` on GitHub.
- [x] Seed Folder Method docs: `AGENTS.md`, `index-map.md`, `docs/roadmap.md`, `docs/sessions/log.md`, `docs/GDD-TDD-MOBILE.md`.
- [x] Add `.github/workflows/pages.yml` (instant phone playtesting on GitHub Pages).
- [x] Add `.github/workflows/android-apk.yml` (cloud Capacitor Android debug APK artifact).

## Phase 1 — Mobile Core Shell & Feel Prototype ✅
- [x] `index.html` — Viewport-fit cover, safe-area CSS HUD, canvas mount, Web Audio unlock hook, `visibilitychange` RAF lifecycle.
- [x] `js/config.js` — Constants, `DPR <= 2` cap, pool capacities, `0.31H` overheat zone geometry, palette.
- [x] `js/input/touchController.js` — Initial touch input and clean pointer reset on cancel/blur (refined to direct finger-follow in Phase 2).
- [x] `js/render/visualEffects.js` — Zero-allocation pools for slash arcs, spark particles, ring pulses, and camera shake.
- [x] `js/render/renderer.js` — Crisp DPR-capped Canvas 2D renderer with mech avatar and pooled VFX.

## Phase 2 — Zero-Allocation Core Combat & Wave Cycle (PR Ready)
- [x] Playtest tweak: snappy direct finger-follow steering (removed D-pad reticle, drag sensitivity, and dash mechanic).
- [x] `js/config.js` — 5-lane perspective highway geometry (`0.18H`–`0.78H`, `0.965H` breach horizon), auto-cleave (`Z = 3.2 ± 0.85`), spawn-zone overheat (`4.0s`), Valkyrie homing missile defaults, and 4-phase sawtooth wave definitions.
- [x] `js/systems/waveManager.js` — Precomputed 4-phase sawtooth wave tables (`Scout` → `Swarm` → `Boss Hook` → `Starlight Cruise`) with exponential cycle scaling.
- [x] `js/combat/enemySystem.js` — Pre-allocated 5-lane drone pool with straight perspective trajectories and zero-lag `0.965H` breach deduction.
- [x] `js/combat/simulation.js` — Fixed-timestep combat loop, swept-ellipse auto-cleave, spawn-zone overheat (`y <= 0.31H`), and pooled Valkyrie homing missile salvos.
- [x] `js/combat/combat.js` — Acyclic orchestrator owning `resetRun()`, deferred state transitions, and downward callback injection.
- [x] `js/render/renderer.js` & `index.html` — Offscreen cached perspective highway, depth-scaled drones, homing missiles, zero-lag HUD (HULL, HEAT, score, combo, wave badge, Salvo button), and Game Over / Restart.

## Phase 3 — Boss Encounters, Dedicated Audio & Polish
- [ ] Boss entity & Valkyrie homing missile damage gate hooking into `waveManager` `bossHookActive`.
- [ ] `js/audio/audioEngine.js` — Dedicated procedural Web Audio synth module with safe suspend/resume.
- [ ] Tune native haptics (`@capacitor/haptics`) for slash impact, `PERFECT!`, breach, and overheat ticks.
- [ ] Verify Android back-button and app backgrounding lifecycle on real device.
