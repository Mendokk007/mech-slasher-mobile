# Roadmap — Mech Slasher Mobile

## Phase 0 — Repo Seed & CI Pipeline ✅
- [x] Create `Mendokk007/mech-slasher-mobile` on GitHub.
- [x] Seed Folder Method docs: `AGENTS.md`, `index-map.md`, `docs/roadmap.md`, `docs/sessions/log.md`, `docs/GDD-TDD-MOBILE.md`.
- [x] Add `.github/workflows/pages.yml` (instant phone playtesting on GitHub Pages).
- [x] Add `.github/workflows/android-apk.yml` (cloud Capacitor Android debug APK artifact).

## Phase 1 — Mobile Core Shell & Feel Prototype (PR Ready)
- [x] `index.html` — Viewport-fit cover, safe-area CSS HUD, canvas mount, Web Audio unlock hook, `visibilitychange` RAF lifecycle.
- [x] `js/config.js` — Constants, `DPR <= 2` cap, pool capacities, `0.31H` overheat zone geometry, palette.
- [x] `js/input/touchController.js` — 1-thumb relative drag, tap-to-slash / release-to-dash feel, overheat zone detection, clean pointer reset on cancel/blur.
- [x] `js/render/visualEffects.js` — Zero-allocation pools for slash arcs, spark particles, ring pulses, and camera shake.
- [x] `js/render/renderer.js` — Crisp DPR-capped Canvas 2D renderer with mech avatar, overheat zone band, relative drag reticle, and pooled VFX.

## Phase 2 — Acyclic Combat Loop & Web Audio
- [ ] `js/combat/` — Fixed-pool enemies, telegraph → parry/slash loop, heat buildup & venting inside `0.31H` zone.
- [ ] `js/audio/audioEngine.js` — Procedural Web Audio synth (slash whoosh, metal hitstop, overheat hiss) with safe suspend/resume.
- [ ] Hitstop, directional knockback, and combo multiplier HUD.

## Phase 3 — Capacitor Android Polish & Haptics
- [ ] Tune native haptics (`@capacitor/haptics`) for slash impact, parry, and overheat trigger.
- [ ] Verify Android back-button and app backgrounding lifecycle on real device.
- [ ] Add signed release APK workflow secret support (optional).
