// Fixed-timestep core combat simulation:
// - Direct snappy finger-follow mech steering
// - Swept-ellipse auto-cleave melee with PERFECT! Z timing (3.2 ± 0.85)
// - Spawn-zone overheat (y <= 0.31H, ~4.0s buildup, periodic damage ticks when saturated)
// - Pooled Valkyrie homing missile salvos
// Invariants: never imports combat.js, render/*, or DOM; zero allocations in update().

import { CONFIG } from '../config.js';
import { createWaveManager } from '../systems/waveManager.js';
import { createEnemySystem } from './enemySystem.js';

export function createSimulation(callbacks) {
  const cb = callbacks || {};
  const waveManager = createWaveManager();
  const enemySystem = createEnemySystem();

  let viewportW = 390;
  let viewportH = 844;
  let overheatTopY = viewportH * CONFIG.OVERHEAT_ZONE_RATIO;
  let accumulator = 0;

  const mech = {
    x: 195,
    y: 590,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    bank: 0,
    hull: CONFIG.MAX_HULL,
    maxHull: CONFIG.MAX_HULL,
    overheat: 0,
    overheatSaturated: false,
    overheatDmgTimer: 0,
    inSpawnZone: false,
    cleaveCooldown: 0,
    salvoCooldown: 0,
    hitFlash: 0,
  };

  const scoreState = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    kills: 0,
    perfects: 0,
    breaches: 0,
    waveCycle: 1,
  };

  const missileCap = CONFIG.POOL_MISSILES;
  const missiles = new Array(missileCap);
  for (let i = 0; i < missileCap; i++) {
    missiles[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      targetIndex: -1,
      life: 0,
      maxLife: CONFIG.MISSILE_LIFETIME,
      damage: CONFIG.MISSILE_DAMAGE,
    };
  }
  let missileCursor = 0;
  let runActive = false;

  // Pre-bound callbacks to avoid allocating closures inside update().
  function handleWaveSpawn(laneIndex, enemyType, speedZ, cycle) {
    enemySystem.spawn(laneIndex, enemyType, speedZ, cycle);
  }

  function handleWavePhaseChanged(phaseIndex, phaseId, cycle) {
    scoreState.waveCycle = cycle;
    if (cb.onWaveChanged) cb.onWaveChanged(phaseIndex, phaseId, cycle);
    if (cb.onFloatingText) cb.onFloatingText(viewportW * 0.5, viewportH * 0.28, CONFIG.TEXT_PHASE, false);
  }

  function handleEnemyBreach(enemy) {
    if (!runActive) return;
    scoreState.breaches += 1;
    scoreState.combo = 0;
    if (cb.onFloatingText) cb.onFloatingText(enemy.x, enemySystem.getBreachY() - 28, CONFIG.TEXT_BREACH, true);
    if (cb.onRingVfx) cb.onRingVfx(enemy.x, enemySystem.getBreachY() - 4, 10, 170, 0.28, true);
    if (cb.onSfx) cb.onSfx(CONFIG.SFX_BREACH);
    if (cb.onScoreChanged) cb.onScoreChanged(scoreState.score, scoreState.combo, false);
    applyHullDamage(enemy.breachDamage, 1);
  }

  function applyHullDamage(amount, reasonCode) {
    if (!runActive || amount <= 0) return;
    const prev = mech.hull;
    mech.hull -= amount;
    if (mech.hull < 0) mech.hull = 0;
    mech.hitFlash = 0.16;

    if (cb.onHullChanged) {
      cb.onHullChanged(mech.hull, mech.maxHull, mech.hull - prev, reasonCode);
    }

    if (mech.hull <= 0) {
      runActive = false;
      if (cb.onSfx) cb.onSfx(CONFIG.SFX_GAME_OVER);
      if (cb.onGameOver) cb.onGameOver();
    }
  }

  function awardKill(x, y, isPerfect, isMissile) {
    scoreState.kills += 1;
    scoreState.combo += 1;
    if (scoreState.combo > scoreState.maxCombo) {
      scoreState.maxCombo = scoreState.combo;
    }

    let pts = isMissile ? CONFIG.SCORE_MISSILE_KILL : CONFIG.SCORE_BASE_KILL;
    if (isPerfect) {
      pts += CONFIG.SCORE_PERFECT_BONUS;
      scoreState.perfects += 1;
    }
    const comboMul = 1 + Math.min(scoreState.combo, 25) * 0.04;
    scoreState.score += Math.round(pts * comboMul);

    if (cb.onScoreChanged) cb.onScoreChanged(scoreState.score, scoreState.combo, isPerfect);

    if (isPerfect) {
      if (cb.onFloatingText) cb.onFloatingText(x, y - 16, CONFIG.TEXT_PERFECT, false);
    } else if (isMissile) {
      if (cb.onFloatingText) cb.onFloatingText(x, y - 14, CONFIG.TEXT_MISSILE, false);
    }
  }

  function setViewport(width, height) {
    viewportW = Math.max(1, width);
    viewportH = Math.max(1, height);
    overheatTopY = viewportH * CONFIG.OVERHEAT_ZONE_RATIO;
    enemySystem.setViewport(viewportW, viewportH);

    const minX = CONFIG.MECH_PAD_X;
    const maxX = viewportW - CONFIG.MECH_PAD_X;
    const minY = CONFIG.MECH_PAD_TOP;
    const maxY = viewportH - CONFIG.MECH_PAD_BOTTOM;
    if (mech.x < minX) mech.x = minX;
    else if (mech.x > maxX) mech.x = maxX;
    if (mech.y < minY) mech.y = minY;
    else if (mech.y > maxY) mech.y = maxY;
  }

  function reset() {
    accumulator = 0;
    waveManager.reset();
    enemySystem.reset();

    for (let i = 0; i < missileCap; i++) {
      missiles[i].active = false;
      missiles[i].targetIndex = -1;
    }
    missileCursor = 0;

    mech.x = viewportW * 0.5;
    mech.y = viewportH * (CONFIG.HIGHWAY_GEOMETRY.pathBottomYRatio - 0.04);
    mech.vx = 0;
    mech.vy = 0;
    mech.angle = -Math.PI / 2;
    mech.bank = 0;
    mech.hull = CONFIG.MAX_HULL;
    mech.maxHull = CONFIG.MAX_HULL;
    mech.overheat = 0;
    mech.overheatSaturated = false;
    mech.overheatDmgTimer = 0;
    mech.inSpawnZone = false;
    mech.cleaveCooldown = 0;
    mech.salvoCooldown = 0;
    mech.hitFlash = 0;

    scoreState.score = 0;
    scoreState.combo = 0;
    scoreState.maxCombo = 0;
    scoreState.kills = 0;
    scoreState.perfects = 0;
    scoreState.breaches = 0;
    scoreState.waveCycle = 1;
    runActive = true;

    if (cb.onHullChanged) cb.onHullChanged(mech.hull, mech.maxHull, 0, 0);
    if (cb.onScoreChanged) cb.onScoreChanged(scoreState.score, scoreState.combo, false);
    if (cb.onWaveChanged) cb.onWaveChanged(waveManager.state.phaseIndex, waveManager.state.phaseId, waveManager.state.cycle);
  }

  function spawnSingleMissile(offsetX, targetIndex, launchAngle) {
    let slot = -1;
    for (let n = 0; n < missileCap; n++) {
      const idx = (missileCursor + n) % missileCap;
      if (!missiles[idx].active) {
        slot = idx;
        missileCursor = (idx + 1) % missileCap;
        break;
      }
    }
    if (slot === -1) return;

    const m = missiles[slot];
    m.active = true;
    m.x = mech.x + offsetX;
    m.y = mech.y - 8;
    m.angle = launchAngle;
    m.vx = Math.cos(launchAngle) * CONFIG.MISSILE_SPEED;
    m.vy = Math.sin(launchAngle) * CONFIG.MISSILE_SPEED;
    m.targetIndex = targetIndex;
    m.life = CONFIG.MISSILE_LIFETIME;
    m.maxLife = CONFIG.MISSILE_LIFETIME;
    m.damage = CONFIG.MISSILE_DAMAGE;
  }

  function triggerSalvo() {
    if (!runActive || mech.salvoCooldown > 0) return false;

    mech.salvoCooldown = CONFIG.MISSILE_COOLDOWN_SEC;
    const count = CONFIG.MISSILE_SALVO_COUNT;

    // Fan missiles across active drones without allocating temporary target lists.
    let searchStart = 0;
    const pool = enemySystem.pool;
    const cap = enemySystem.capacity;

    for (let i = 0; i < count; i++) {
      let targetIdx = -1;
      for (let n = 0; n < cap; n++) {
        const idx = (searchStart + n) % cap;
        if (pool[idx].active) {
          targetIdx = idx;
          searchStart = (idx + 1) % cap;
          break;
        }
      }

      const side = i % 2 === 0 ? -1 : 1;
      const spreadIdx = i < 2 ? 1 : 2;
      const offsetX = side * (12 + spreadIdx * 8);
      const launchAngle = -Math.PI / 2 + side * (0.28 + spreadIdx * 0.14);
      spawnSingleMissile(offsetX, targetIdx, launchAngle);
    }

    if (cb.onRingVfx) cb.onRingVfx(mech.x, mech.y, 12, 220, 0.28, false);
    if (cb.onFloatingText) cb.onFloatingText(mech.x, mech.y - 26, CONFIG.TEXT_SALVO, false);
    if (cb.onSfx) cb.onSfx(CONFIG.SFX_SALVO);
    return true;
  }

  function updateMechFollow(dt, touchState) {
    const prevX = mech.x;
    const prevY = mech.y;

    if (touchState && touchState.hasTarget) {
      const alpha = 1 - Math.exp(-CONFIG.MECH_FOLLOW_RATE * dt);
      mech.x += (touchState.targetX - mech.x) * alpha;
      mech.y += (touchState.targetY - mech.y) * alpha;
    }

    const minX = CONFIG.MECH_PAD_X;
    const maxX = viewportW - CONFIG.MECH_PAD_X;
    const minY = CONFIG.MECH_PAD_TOP;
    const maxY = viewportH - CONFIG.MECH_PAD_BOTTOM;
    if (mech.x < minX) mech.x = minX;
    else if (mech.x > maxX) mech.x = maxX;
    if (mech.y < minY) mech.y = minY;
    else if (mech.y > maxY) mech.y = maxY;

    const invDt = dt > 0 ? 1 / dt : 60;
    mech.vx = (mech.x - prevX) * invDt;
    mech.vy = (mech.y - prevY) * invDt;

    // Subtle visual bank angle while staying aimed up the perspective highway.
    const targetBank = Math.max(-0.42, Math.min(0.42, mech.vx * 0.0007));
    mech.bank += (targetBank - mech.bank) * (1 - Math.exp(-16 * dt));
    mech.angle = -Math.PI / 2 + mech.bank * 0.55;
  }

  function updateSpawnZoneOverheat(dt) {
    mech.inSpawnZone = mech.y <= overheatTopY;
    if (mech.inSpawnZone) {
      mech.overheat += dt / CONFIG.OVERHEAT_BUILDUP_SEC;
      if (mech.overheat >= 1) {
        mech.overheat = 1;
        mech.overheatSaturated = true;
      }

      if (mech.overheatSaturated) {
        mech.overheatDmgTimer += dt;
        if (mech.overheatDmgTimer >= CONFIG.OVERHEAT_DAMAGE_INTERVAL) {
          mech.overheatDmgTimer -= CONFIG.OVERHEAT_DAMAGE_INTERVAL;
          if (cb.onFloatingText) cb.onFloatingText(mech.x, mech.y - 24, CONFIG.TEXT_OVERHEAT, true);
          if (cb.onRingVfx) cb.onRingVfx(mech.x, mech.y, 14, 150, 0.28, true);
          if (cb.onSfx) cb.onSfx(CONFIG.SFX_OVERHEAT_TICK);
          applyHullDamage(CONFIG.OVERHEAT_DAMAGE_AMOUNT, 2);
        }
      }
    } else {
      mech.overheatDmgTimer = 0;
      if (mech.overheat > 0) {
        mech.overheat -= dt / CONFIG.OVERHEAT_COOL_SEC;
        if (mech.overheat <= 0) {
          mech.overheat = 0;
          mech.overheatSaturated = false;
        } else if (mech.overheat < 0.92) {
          mech.overheatSaturated = false;
        }
      }
    }
  }

  function updateAutoCleaveAndCollisions(dt) {
    if (mech.cleaveCooldown > 0) {
      mech.cleaveCooldown -= dt;
      if (mech.cleaveCooldown < 0) mech.cleaveCooldown = 0;
    }

    const pool = enemySystem.pool;
    const cap = enemySystem.capacity;
    const invRxSq = 1 / (CONFIG.CLEAVE_RX * CONFIG.CLEAVE_RX);
    const invRySq = 1 / (CONFIG.CLEAVE_RY * CONFIG.CLEAVE_RY);
    const hitRadSum = CONFIG.MECH_HIT_RADIUS + 12;
    const hitRadSq = hitRadSum * hitRadSum;

    let cleavedThisStep = false;
    let bestDirX = 0;
    let bestDirY = -1;
    let anyPerfect = false;

    for (let i = 0; i < cap; i++) {
      const e = pool[i];
      if (!e.active) continue;

      const dx = e.x - mech.x;
      const dy = e.y - mech.y;
      const ellipseDist = dx * dx * invRxSq + dy * dy * invRySq;

      if (mech.cleaveCooldown <= 0 && ellipseDist <= 1.0) {
        const isPerfect = e.inPerfectWindow;
        const killed = enemySystem.damage(i, 1);

        const len = Math.hypot(dx, dy);
        if (len > 0.01) {
          bestDirX = dx / len;
          bestDirY = dy / len;
        }

        if (killed) {
          awardKill(e.x, e.y, isPerfect, false);
          if (cb.onSparkVfx) cb.onSparkVfx(e.x, e.y, isPerfect ? 14 : 9, isPerfect || mech.overheatSaturated);
        } else if (cb.onSparkVfx) {
          cb.onSparkVfx(e.x, e.y, 6, true);
        }

        if (isPerfect) anyPerfect = true;
        cleavedThisStep = true;
        continue;
      }

      // Direct hull collision fallback if a drone rams the mech core while cleave is on cooldown.
      if (dx * dx + dy * dy <= hitRadSq) {
        enemySystem.deactivate(i);
        scoreState.combo = 0;
        if (cb.onScoreChanged) cb.onScoreChanged(scoreState.score, scoreState.combo, false);
        if (cb.onSparkVfx) cb.onSparkVfx(e.x, e.y, 12, true);
        if (cb.onSfx) cb.onSfx(CONFIG.SFX_BREACH);
        applyHullDamage(CONFIG.COLLISION_DAMAGE, 3);
      }
    }

    if (cleavedThisStep) {
      mech.cleaveCooldown = CONFIG.CLEAVE_COOLDOWN_SEC;
      if (cb.onSlashVfx) cb.onSlashVfx(mech.x, mech.y, bestDirX, bestDirY, anyPerfect, mech.overheatSaturated);
      if (cb.onSfx) cb.onSfx(anyPerfect ? CONFIG.SFX_PERFECT : CONFIG.SFX_SLASH);
    }
  }

  function updateMissiles(dt) {
    const pool = enemySystem.pool;
    const hitRadSq = CONFIG.MISSILE_HIT_RADIUS * CONFIG.MISSILE_HIT_RADIUS;
    const turnRate = CONFIG.MISSILE_TURN_RATE;

    for (let i = 0; i < missileCap; i++) {
      const m = missiles[i];
      if (!m.active) continue;

      m.life -= dt;
      if (m.life <= 0) {
        m.active = false;
        continue;
      }

      let tIdx = m.targetIndex;
      if (tIdx < 0 || !pool[tIdx].active) {
        tIdx = enemySystem.findNearestActive(m.x, m.y);
        m.targetIndex = tIdx;
      }

      if (tIdx >= 0) {
        const target = pool[tIdx];
        const dx = target.x - m.x;
        const dy = target.y - m.y;
        const desiredAngle = Math.atan2(dy, dx);
        let diff = desiredAngle - m.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = turnRate * dt;
        if (diff > maxTurn) diff = maxTurn;
        else if (diff < -maxTurn) diff = -maxTurn;
        m.angle += diff;
      }

      m.vx = Math.cos(m.angle) * CONFIG.MISSILE_SPEED;
      m.vy = Math.sin(m.angle) * CONFIG.MISSILE_SPEED;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (m.x < -40 || m.x > viewportW + 40 || m.y < -40 || m.y > viewportH + 40) {
        m.active = false;
        continue;
      }

      // Check impact against target or any drone inside blast radius.
      let hit = false;
      const checkCap = enemySystem.capacity;
      for (let j = 0; j < checkCap; j++) {
        const e = pool[j];
        if (!e.active) continue;
        const dx = e.x - m.x;
        const dy = e.y - m.y;
        if (dx * dx + dy * dy <= hitRadSq) {
          const killed = enemySystem.damage(j, m.damage);
          if (killed) {
            awardKill(e.x, e.y, e.inPerfectWindow, true);
          }
          if (cb.onSparkVfx) cb.onSparkVfx(e.x, e.y, 12, true);
          if (cb.onRingVfx) cb.onRingVfx(e.x, e.y, 8, 190, 0.24, true);
          if (cb.onSfx) cb.onSfx(CONFIG.SFX_MISSILE_HIT);
          m.active = false;
          hit = true;
          break;
        }
      }
      if (hit) continue;
    }
  }

  function stepFixed(dt, touchState) {
    if (!runActive) return;

    if (mech.hitFlash > 0) {
      mech.hitFlash -= dt;
      if (mech.hitFlash < 0) mech.hitFlash = 0;
    }
    if (mech.salvoCooldown > 0) {
      mech.salvoCooldown -= dt;
      if (mech.salvoCooldown < 0) mech.salvoCooldown = 0;
    }

    updateMechFollow(dt, touchState);
    waveManager.update(dt, handleWaveSpawn, handleWavePhaseChanged);
    enemySystem.update(dt, handleEnemyBreach);
    updateAutoCleaveAndCollisions(dt);
    updateMissiles(dt);
    updateSpawnZoneOverheat(dt);
  }

  function update(rawDt, touchState) {
    if (!runActive) return;
    const clampedDt = rawDt > CONFIG.MAX_DT ? CONFIG.MAX_DT : (rawDt < 0 ? 0 : rawDt);
    accumulator += clampedDt;

    const fixedDt = CONFIG.FIXED_DT;
    let steps = 0;
    while (accumulator >= fixedDt && steps < CONFIG.MAX_SUBSTEPS) {
      stepFixed(fixedDt, touchState);
      accumulator -= fixedDt;
      steps += 1;
      if (!runActive) {
        accumulator = 0;
        break;
      }
    }
  }

  return {
    mech,
    scoreState,
    missiles,
    waveState: waveManager.state,
    enemies: enemySystem,
    setViewport,
    reset,
    update,
    triggerSalvo,
    isRunning: () => runActive,
  };
}
