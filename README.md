# Mech Slasher Mobile

A portrait-first, one-thumb mech slasher designed to be built, playtested, and compiled into an Android APK entirely from your phone.

## Phone-First Workflow
1. **Instant Playtest (GitHub Pages)**: Enable **Settings → Pages → Source: GitHub Actions** once. Every push to `main` publishes a live URL you can open on Chrome/Safari to test touch feel, the `0.31H` overheat zone, safe-area HUD, and Web Audio unlock.
2. **Android APK (GitHub Actions + Capacitor)**: Trigger the **Build Android APK** workflow (or push to `main` / a PR) and download the `mech-slasher-debug-apk` artifact directly from the Actions run on your phone.
3. **Sync Back to PC Later**: A single `git pull` on your desktop brings the mobile-tested repo home.

## Key Docs
- [`AGENTS.md`](./AGENTS.md) — Hard invariants (zero-allocation pools, `DPR <= 2`, acyclic modules, lifecycle safety).
- [`index-map.md`](./index-map.md) — Repository layout map.
- [`docs/GDD-TDD-MOBILE.md`](./docs/GDD-TDD-MOBILE.md) — Starter mobile GDD/TDD.
- [`docs/roadmap.md`](./docs/roadmap.md) — Milestone checklist.
- [`docs/sessions/log.md`](./docs/sessions/log.md) — Chronological session handoff log.
