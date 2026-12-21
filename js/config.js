// Leaf module: single source of truth for game constants.
// Invariant: js/config.js must never import other project modules.

export const CONFIG = Object.freeze({
  MAX_DPR: 2,
  MAX_DT: 0.05,

  // Lower 31% of viewport height is the ergonomic overheat/venting thumb zone.
  OVERHEAT_ZONE_RATIO: 0.31,

  // 1-thumb relative drag feel tuning (CSS pixels).
  DRAG_DEADZONE: 10,
  DRAG_MAX_RADIUS: 78,
  DRAG_ANCHOR_FOLLOW: true,

  // Mech movement bounds & kinematics.
  MECH_SPEED: 310,
  MECH_DASH_IMPULSE: 540,
  MECH_RADIUS: 18,
  MECH_FRICTION: 7.5,

  // Heat telemetry (Phase 1 prototype tuning).
  HEAT_MAX: 100,
  HEAT_SLASH_COST: 16,
  HEAT_ZONE_GAIN_PER_SEC: 26,
  HEAT_COOL_PER_SEC: 18,
  HEAT_OVERHEAT_COOLDOWN: 1.15,

  // Pre-allocated pool sizes (zero runtime allocation in hot loops).
  POOL_PARTICLES: 120,
  POOL_SLASH_ARCS: 16,
  POOL_RINGS: 16,

  // Visual palette.
  COLORS: Object.freeze({
    bgTop: '#070b14',
    bgBottom: '#0c1322',
    grid: 'rgba(56, 189, 248, 0.07)',
    overheatFillIdle: 'rgba(249, 115, 22, 0.08)',
    overheatFillActive: 'rgba(239, 68, 68, 0.20)',
    overheatLine: 'rgba(251, 146, 60, 0.45)',
    overheatLineHot: 'rgba(248, 113, 113, 0.90)',
    mechBody: '#e2e8f0',
    mechAccent: '#38bdf8',
    mechHot: '#fb7185',
    slashCore: '#e0f2fe',
    slashGlow: '#38bdf8',
    slashHot: '#fb923c',
    reticleOuter: 'rgba(148, 163, 184, 0.42)',
    reticleInner: 'rgba(56, 189, 248, 0.85)',
  }),
});
