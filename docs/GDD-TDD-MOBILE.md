# GDD & TDD — Mech Slasher Mobile (Starter Spec)

> Starter design and technical contract drafted for the phone-first vertical slice. Update freely as playtesting on real glass refines game feel.

## 1. Concept & Core Loop
A snappy, portrait-first **one-thumb mech slasher** built for short mobile sessions.
1. **Drag** anywhere with one thumb to steer and wind up directional momentum (relative drag).
2. **Release / flick** to execute a fast dash-slash through incoming targets.
3. **Heat management**: Rapid slashes build reactor heat. Dragging or holding inside the lower **`0.31H` overheat zone** triggers emergency venting / overheat pulse—risking a brief cooldown window in exchange for shockwave clear.
4. **Survive & chain**: Keep the combo alive across escalating waves while staying readable under one thumb.

## 2. Mobile Ergonomics & Controls
- **Orientation**: Portrait-primary (`100dvh` / `100vw`, `viewport-fit=cover`).
- **1-Thumb Relative Drag**:
  - Touch-down sets a dynamic anchor origin (no fixed D-pad to miss).
  - Deadzone filters micro-jitter; max drag radius normalizes vector magnitude `[0..1]`.
  - If the thumb pulls beyond max radius, the anchor subtly drags behind so reversal stays instant.
- **`0.31H` Overheat Zone**:
  - Defined as the bottom 31% of viewport height (`y >= H * (1 - 0.31)` = `0.69H`).
  - Renders a subtle diegetic heat-grid band and status label so the player immediately sees when their thumb is inside the venting/overheat region.
- **Safe-Area HUD**:
  - Top bar uses `padding-top: max(12px, env(safe-area-inset-top))`.
  - Bottom indicators respect `env(safe-area-inset-bottom)`.
  - Canvas enforces `touch-action: none` and `user-select: none`.

## 3. Technical Design & Invariants
| Concern | Strategy |
| :--- | :--- |
| Rendering | HTML5 Canvas 2D with `DPR = Math.min(devicePixelRatio || 1, 2)` |
| Memory / GC | Fixed-size pre-allocated pools in `js/render/visualEffects.js` (zero per-frame heap allocations) |
| Module Architecture | Acyclic ES modules (`config` → `input` / `combat` / `audio` / `render`) |
| Frame Timing | `requestAnimationFrame` loop with clamped `dt <= 0.05s` |
| Audio | Web Audio API unlocked on first `pointerdown`; suspended on `visibilitychange` hidden |
| Lifecycle | Cancel RAF + reset active pointers on `visibilitychange` / `pagehide`; resume cleanly on return |
| Instant Playtest | Zero-build ES modules deployed straight to GitHub Pages |
| Native Android APK | Capacitor wraps the static web root in `.github/workflows/android-apk.yml` (cloud build only) |

## 4. Phase 1 Acceptance Criteria
- Opens cleanly on Chrome (Android) and Safari (iOS) with zero console errors.
- 1-thumb relative drag moves the mech smoothly and triggers a pooled slash burst on release.
- Entering the `0.31H` overheat zone clearly highlights the zone and increments/displays heat telemetry.
- Safe-area HUD does not collide with notches, gesture bars, or Dynamic Island.
- Switching apps and returning suspends/resumes AudioContext and RAF without runaway `dt` spikes or stuck touches.
