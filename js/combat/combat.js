// Acyclic combat orchestrator: owns run lifecycle, resetRun(), deferred state transitions,
// and downward callback injection into simulation.js.
// Invariant: combat submodules never import combat.js or index.html scripts.

import { CONFIG } from '../config.js';
import { createSimulation } from './simulation.js';

export const RUN_STATE_PLAYING = 0;
export const RUN_STATE_GAME_OVER = 1;

export function createCombat(callbacks) {
  const cb = callbacks || {};

  let runState = RUN_STATE_PLAYING;
  let pendingTransition = -1; // -1 = none, 0 = restart, 1 = gameOver

  const simulation = createSimulation({
    onHullChanged: cb.onHullChanged,
    onScoreChanged: cb.onScoreChanged,
    onWaveChanged: cb.onWaveChanged,
    onSlashVfx: cb.onSlashVfx,
    onRingVfx: cb.onRingVfx,
    onSparkVfx: cb.onSparkVfx,
    onFloatingText: cb.onFloatingText,
    onSfx: cb.onSfx,
    onGameOver() {
      pendingTransition = RUN_STATE_GAME_OVER;
    },
  });

  function applyPendingTransition() {
    if (pendingTransition === -1) return;
    const next = pendingTransition;
    pendingTransition = -1;

    if (next === RUN_STATE_PLAYING) {
      runState = RUN_STATE_PLAYING;
      simulation.reset();
    } else if (next === RUN_STATE_GAME_OVER) {
      runState = RUN_STATE_GAME_OVER;
      if (cb.onFinishRun) {
        cb.onFinishRun(simulation.scoreState, simulation.waveState);
      }
    }
  }

  function resetRun() {
    pendingTransition = -1;
    runState = RUN_STATE_PLAYING;
    simulation.reset();
  }

  function setViewport(width, height) {
    simulation.setViewport(width, height);
  }

  function update(dt, touchState) {
    applyPendingTransition();
    if (runState === RUN_STATE_PLAYING) {
      simulation.update(dt, touchState);
    }
    applyPendingTransition();
  }

  function triggerSalvo() {
    if (runState !== RUN_STATE_PLAYING) return false;
    return simulation.triggerSalvo();
  }

  function getSalvoReadyRatio() {
    const cd = simulation.mech.salvoCooldown;
    if (cd <= 0) return 1;
    const r = 1 - cd / CONFIG.MISSILE_COOLDOWN_SEC;
    return r < 0 ? 0 : (r > 1 ? 1 : r);
  }

  return {
    mech: simulation.mech,
    scoreState: simulation.scoreState,
    waveState: simulation.waveState,
    enemies: simulation.enemies,
    missiles: simulation.missiles,
    resetRun,
    setViewport,
    update,
    triggerSalvo,
    getSalvoReadyRatio,
    getRunState: () => runState,
  };
}
