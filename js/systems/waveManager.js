// Precomputed 4-phase sawtooth wave manager (Scout -> Swarm -> Boss Hook -> Starlight Cruise).
// Invariants: imports only js/config.js; zero runtime array/object allocations in update().

import { CONFIG } from '../config.js';

const T_SCOUT = CONFIG.ENEMY_TYPE_SCOUT;
const T_ARMORED = CONFIG.ENEMY_TYPE_ARMORED;
const T_INTER = CONFIG.ENEMY_TYPE_INTERCEPTOR;

// Flat precomputed pattern tables: pairs of [laneIndex, enemyType].
// Using -1 for laneIndex represents a clean beat/pause inside the sequence.
const SCOUT_LANES = Object.freeze([
  2, T_SCOUT,
  1, T_SCOUT,
  3, T_SCOUT,
  2, T_SCOUT,
  0, T_SCOUT,
  4, T_SCOUT,
  1, T_SCOUT,
  2, T_SCOUT,
  3, T_SCOUT,
  4, T_SCOUT,
  3, T_SCOUT,
  2, T_SCOUT,
  1, T_SCOUT,
  0, T_SCOUT,
]);

const SWARM_LANES = Object.freeze([
  0, T_SCOUT,
  4, T_SCOUT,
  1, T_INTER,
  3, T_INTER,
  2, T_ARMORED,
  0, T_INTER,
  1, T_SCOUT,
  2, T_SCOUT,
  3, T_SCOUT,
  4, T_INTER,
  2, T_ARMORED,
  3, T_SCOUT,
  1, T_SCOUT,
  4, T_SCOUT,
  0, T_SCOUT,
  2, T_INTER,
]);

// Boss phase placeholder escort pattern while Phase 3 boss gate is pending.
const BOSS_ESCORT_LANES = Object.freeze([
  0, T_ARMORED,
  4, T_ARMORED,
  2, T_INTER,
  1, T_SCOUT,
  3, T_SCOUT,
  2, T_ARMORED,
]);

// Starlight Cruise breather: wide, gentle pacing before the next exponential cycle.
const CRUISE_LANES = Object.freeze([
  2, T_SCOUT,
  -1, T_SCOUT,
  1, T_SCOUT,
  -1, T_SCOUT,
  3, T_SCOUT,
  2, T_SCOUT,
]);

const PHASE_TABLES = Object.freeze([
  SCOUT_LANES,
  SWARM_LANES,
  BOSS_ESCORT_LANES,
  CRUISE_LANES,
]);

export function createWaveManager() {
  const phaseCount = CONFIG.WAVE_PHASES.length;

  // Reusable state snapshot exposed to HUD & renderer.
  const state = {
    cycle: 1,
    phaseIndex: 0,
    phaseId: CONFIG.WAVE_PHASES[0].id,
    phaseLabel: CONFIG.WAVE_PHASES[0].label,
    phaseTimer: 0,
    phaseDuration: CONFIG.WAVE_PHASES[0].durationSec,
    phaseProgress: 0,
    phaseRemaining: CONFIG.WAVE_PHASES[0].durationSec,
    bossHookActive: false,
    speedScale: 1,
    spawnInterval: CONFIG.WAVE_PHASES[0].spawnIntervalBase,
    spawnTimer: 0.35,
    patternCursor: 0,
  };

  function applyPhaseConfig(phaseIndex, cycle) {
    const def = CONFIG.WAVE_PHASES[phaseIndex];
    const exp = cycle - 1;
    const speedScale = Math.pow(CONFIG.WAVE_CYCLE_SPEED_SCALE, exp);
    const intervalScaled = def.spawnIntervalBase * Math.pow(CONFIG.WAVE_CYCLE_SPAWN_SCALE, exp);

    state.phaseIndex = phaseIndex;
    state.phaseId = def.id;
    state.phaseLabel = def.label;
    state.phaseTimer = 0;
    state.phaseDuration = def.durationSec;
    state.phaseProgress = 0;
    state.phaseRemaining = def.durationSec;
    state.bossHookActive = phaseIndex === 2;
    state.speedScale = speedScale;
    state.spawnInterval = intervalScaled < CONFIG.WAVE_MIN_SPAWN_INTERVAL
      ? CONFIG.WAVE_MIN_SPAWN_INTERVAL
      : intervalScaled;
    state.patternCursor = 0;
  }

  function reset() {
    state.cycle = 1;
    applyPhaseConfig(0, 1);
    state.spawnTimer = 0.45;
  }

  function update(dt, onSpawn, onPhaseChanged) {
    state.phaseTimer += dt;
    if (state.phaseTimer >= state.phaseDuration) {
      state.phaseTimer -= state.phaseDuration;
      let nextPhase = state.phaseIndex + 1;
      if (nextPhase >= phaseCount) {
        nextPhase = 0;
        state.cycle += 1;
      }
      applyPhaseConfig(nextPhase, state.cycle);
      if (onPhaseChanged) {
        onPhaseChanged(state.phaseIndex, state.phaseId, state.cycle);
      }
    }

    const invDur = 1 / state.phaseDuration;
    const prog = state.phaseTimer * invDur;
    state.phaseProgress = prog > 1 ? 1 : prog;
    state.phaseRemaining = state.phaseDuration - state.phaseTimer;
    if (state.phaseRemaining < 0) state.phaseRemaining = 0;

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer += state.spawnInterval;

      const table = PHASE_TABLES[state.phaseIndex];
      const idx = state.patternCursor;
      state.patternCursor += 2;
      if (state.patternCursor >= table.length) {
        state.patternCursor = 0;
      }

      const laneIndex = table[idx];
      const enemyType = table[idx + 1];

      if (laneIndex >= 0 && onSpawn) {
        const def = CONFIG.WAVE_PHASES[state.phaseIndex];
        let typeSpeedMul = 1.0;
        if (enemyType === T_ARMORED) typeSpeedMul = 0.78;
        else if (enemyType === T_INTER) typeSpeedMul = 1.24;

        // Slight cycle offset keeps repeating lane sweeps feeling fresh without randomness spikes.
        const shiftedLane = (laneIndex + (state.cycle - 1)) % CONFIG.LANE_COUNT;
        const speedZ = def.speedZBase * state.speedScale * typeSpeedMul;
        onSpawn(shiftedLane, enemyType, speedZ, state.cycle);
      }
    }
  }

  return {
    state,
    reset,
    update,
  };
}
