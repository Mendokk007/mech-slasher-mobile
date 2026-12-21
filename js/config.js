// Leaf module: single source of truth for game constants.
// Invariant: js/config.js must never import other project modules.

export const CONFIG = Object.freeze({
  MAX_DPR: 2,
  MAX_DT: 0.05,
  FIXED_DT: 1 / 60,
  MAX_SUBSTEPS: 4,

  // Phase 1 mobile baseline constants preserved.
  OVERHEAT_ZONE_RATIO: 0.31,
  DRAG_DEADZONE: 10,
  DRAG_MAX_RADIUS: 78,
  DRAG_ANCHOR_FOLLOW: true,

  // Direct finger-follow mech movement (snappy, no D-pad / no dash).
  MECH_FOLLOW_RATE: 30,
  MECH_SPEED: 310,
  MECH_RADIUS: 18,
  MECH_HIT_RADIUS: 14,
  MECH_PAD_X: 24,
  MECH_PAD_TOP: 28,
  MECH_PAD_BOTTOM: 28,

  // Frozen 5-lane perspective highway geometry.
  // Drones travel straight down their assigned lane from 0.18H to 0.965H.
  HIGHWAY_GEOMETRY: Object.freeze({
    horizonYRatio: 0.18,
    pathBottomYRatio: 0.78,
    breachYRatio: 0.965,
    topWidthRatio: 0.24,
    bottomWidthRatio: 0.96,
    zSpawn: 10.0,
    zBreach: 0.0,
    perspectiveK: 0.32,
  }),
  DEEMO_LANES: Object.freeze([-0.8, -0.4, 0.0, 0.4, 0.8]),
  LANE_COUNT: 5,

  // Melee auto-cleave tuning (swept-ellipse forgiveness around the mech).
  PERFECT_Z_TARGET: 3.2,
  PERFECT_Z_TOLERANCE: 0.85,
  CLEAVE_RX: 68,
  CLEAVE_RY: 48,
  CLEAVE_COOLDOWN_SEC: 0.085,

  // Spawn-zone overheat tuning (y <= 0.31H accumulates overheat over ~4.0s).
  OVERHEAT_BUILDUP_SEC: 4.0,
  OVERHEAT_COOL_SEC: 2.2,
  OVERHEAT_DAMAGE_INTERVAL: 0.75,
  OVERHEAT_DAMAGE_AMOUNT: 8,

  // Hull & scoring.
  MAX_HULL: 100,
  BREACH_DAMAGE_SCOUT: 12,
  BREACH_DAMAGE_ARMORED: 18,
  BREACH_DAMAGE_INTERCEPTOR: 10,
  COLLISION_DAMAGE: 10,
  SCORE_BASE_KILL: 100,
  SCORE_PERFECT_BONUS: 150,
  SCORE_MISSILE_KILL: 120,

  // Enemy type IDs (integer enums keep hot loops allocation-free).
  ENEMY_TYPE_SCOUT: 0,
  ENEMY_TYPE_ARMORED: 1,
  ENEMY_TYPE_INTERCEPTOR: 2,

  // Floating text codes (mapped to static strings in renderer).
  TEXT_PERFECT: 0,
  TEXT_BREACH: 1,
  TEXT_OVERHEAT: 2,
  TEXT_MISSILE: 3,
  TEXT_SALVO: 4,
  TEXT_PHASE: 5,

  // SFX event codes (mapped in index.html / future audioEngine.js).
  SFX_NONE: 0,
  SFX_SLASH: 1,
  SFX_PERFECT: 2,
  SFX_BREACH: 3,
  SFX_OVERHEAT_TICK: 4,
  SFX_SALVO: 5,
  SFX_MISSILE_HIT: 6,
  SFX_GAME_OVER: 7,

  // Valkyrie homing missile salvo defaults.
  POOL_MISSILES: 16,
  MISSILE_SALVO_COUNT: 4,
  MISSILE_COOLDOWN_SEC: 3.5,
  MISSILE_SPEED: 620,
  MISSILE_TURN_RATE: 11.5,
  MISSILE_HIT_RADIUS: 28,
  MISSILE_LIFETIME: 2.6,
  MISSILE_DAMAGE: 1,

  // Precomputed 4-phase sawtooth wave pacing (exponential cycle scaling).
  WAVE_PHASES: Object.freeze([
    Object.freeze({
      id: 'scout',
      label: 'SCOUT',
      durationSec: 12,
      spawnIntervalBase: 0.72,
      speedZBase: 2.55,
      color: '#38bdf8',
    }),
    Object.freeze({
      id: 'swarm',
      label: 'SWARM',
      durationSec: 14,
      spawnIntervalBase: 0.44,
      speedZBase: 3.05,
      color: '#fb923c',
    }),
    Object.freeze({
      id: 'boss',
      label: 'BOSS HOOK',
      durationSec: 10,
      spawnIntervalBase: 0.92,
      speedZBase: 2.8,
      color: '#fb7185',
    }),
    Object.freeze({
      id: 'cruise',
      label: 'STARLIGHT CRUISE',
      durationSec: 7,
      spawnIntervalBase: 1.35,
      speedZBase: 2.1,
      color: '#a78bfa',
    }),
  ]),
  WAVE_CYCLE_SPEED_SCALE: 1.12,
  WAVE_CYCLE_SPAWN_SCALE: 0.90,
  WAVE_MIN_SPAWN_INTERVAL: 0.24,

  // Pre-allocated pool sizes (zero runtime allocation in hot loops).
  POOL_ENEMIES: 64,
  POOL_PARTICLES: 120,
  POOL_SLASH_ARCS: 16,
  POOL_RINGS: 16,
  POOL_FLOATING_TEXT: 20,

  // Visual palette.
  COLORS: Object.freeze({
    bgTop: '#050814',
    bgBottom: '#0b1224',
    grid: 'rgba(56, 189, 248, 0.06)',
    highwayFill: 'rgba(15, 23, 42, 0.56)',
    highwayBorder: 'rgba(56, 189, 248, 0.52)',
    laneLine: 'rgba(56, 189, 248, 0.19)',
    laneCenterLine: 'rgba(125, 211, 252, 0.28)',
    horizonLine: 'rgba(148, 163, 184, 0.42)',
    perfectBand: 'rgba(56, 189, 248, 0.14)',
    perfectLine: 'rgba(56, 189, 248, 0.65)',
    breachLine: 'rgba(244, 63, 94, 0.85)',
    overheatFillIdle: 'rgba(249, 115, 22, 0.06)',
    overheatFillActive: 'rgba(239, 68, 68, 0.22)',
    overheatLine: 'rgba(251, 146, 60, 0.42)',
    overheatLineHot: 'rgba(248, 113, 113, 0.92)',
    mechBody: '#e2e8f0',
    mechAccent: '#38bdf8',
    mechHot: '#fb7185',
    droneScout: '#38bdf8',
    droneArmored: '#f59e0b',
    droneInterceptor: '#f43f5e',
    dronePerfectGlow: '#fde047',
    missileCore: '#fef08a',
    missileGlow: '#fb923c',
    slashCore: '#e0f2fe',
    slashGlow: '#38bdf8',
    slashPerfect: '#fde047',
    slashHot: '#fb923c',
  }),
});
