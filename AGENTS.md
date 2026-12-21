# AGENTS.md — Mech Slasher Mobile

Guidance and hard invariants for AI agents and human contributors working on `mech-slasher-mobile`.

## Workflow Rules (Phone-First Loop)
- **Keep `main` clean**: Implement vertical slices on feature branches (e.g., `feat/phase-1-core-shell`) and open a PR so mobile diffs stay small and reviewable.
- **One slice at a time**: Scope each prompt and PR to a single phase or focused fix.
- **Update docs at the end of every slice**: Refresh `docs/roadmap.md`, `index-map.md` (if files changed), and append an entry to `docs/sessions/log.md`.
- **No local Gradle on phone**: Rely on GitHub Pages for instant touch playtesting and `.github/workflows/android-apk.yml` for Capacitor Android APK builds.

## Hard Architectural Invariants
1. **Zero-allocation hot loops**
   - Pre-allocate fixed-size object pools for particles, slash arcs, hit sparks, floating numbers, and projectiles in `js/render/visualEffects.js` and future combat modules.
   - Do **not** allocate arrays, objects, closures, or strings per frame inside `update()` or `render()`.
2. **Display resolution cap (`DPR <= 2`)**
   - Clamp `window.devicePixelRatio` with `Math.min(window.devicePixelRatio || 1, 2)` on resize and init to avoid melting mobile GPUs on 3×/4× OLED screens.
3. **Acyclic module graph**
   - Dependencies flow strictly downward:
     - `index.html` → `js/main.js` (or inline bootstrap)
     - `js/config.js` (leaf — no imports)
     - `js/input/*` → may import `js/config.js` only
     - `js/combat/*` (Phase 2+) → may import `js/config.js` and pure math helpers only; **never** import `js/render/*` or DOM
     - `js/render/*` → may import `js/config.js` and read-only state snapshots; **never** mutate combat state
     - `js/audio/*` (Phase 2+) → may import `js/config.js` only
4. **1-thumb relative drag & `0.31H` overheat zone**
   - Movement/aiming uses **relative drag** from the initial touch-down point (virtual thumb origin moves smoothly if dragged past deadzone/radius).
   - The lower **`0.31 * H`** band of the viewport (from `0.69H` to `1.00H`, adjusted above safe-area bottom inset) is reserved as the **Overheat / Venting** ergonomic thumb zone with clear visual telemetry so the player's thumb never blocks the combat center.
5. **Safe-area HUD**
   - Respect `viewport-fit=cover` and CSS `env(safe-area-inset-top|right|bottom|left)` on all HUD elements and touch overlays.
   - Use `touch-action: none` and `user-select: none` on the game canvas to prevent accidental scrolling, pinch-zoom, or text selection.
6. **Web Audio unlock & lifecycle safety**
   - Unlock/resume `AudioContext` strictly on the first user gesture (`pointerdown`/`touchstart`).
   - Listen to `visibilitychange` (and `pagehide`): suspend `AudioContext`, cancel `requestAnimationFrame`, clear active pointer state, and reset frame delta clamping when hidden; cleanly resume when visible.

## Coding Conventions
- Pure ES Modules (`type="module"`) with zero build step required for GitHub Pages.
- Deterministic `dt` clamping (`dt = Math.min(rawDt, 0.05)`) to protect physics after tab switches.
- Plain, readable code with concise comments explaining *why* for invariants and ergonomics.
