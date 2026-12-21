// Pooled 5-lane perspective drone system with zero-lag bottom breach horizon (0.965H).
// Invariants: imports only js/config.js; zero runtime allocations; strictly straight lane paths.

import { CONFIG } from '../config.js';

export function createEnemySystem() {
  const geo = CONFIG.HIGHWAY_GEOMETRY;
  const lanes = CONFIG.DEEMO_LANES;
  const capacity = CONFIG.POOL_ENEMIES;

  // Pre-allocated pool of drone slots.
  const pool = new Array(capacity);
  for (let i = 0; i < capacity; i++) {
    pool[i] = {
      active: false,
      laneIndex: 0,
      enemyType: CONFIG.ENEMY_TYPE_SCOUT,
      worldZ: geo.zSpawn,
      speedZ: 2.5,
      hp: 1,
      maxHp: 1,
      breachDamage: CONFIG.BREACH_DAMAGE_SCOUT,
      radius: 16,
      x: 0,
      y: 0,
      scale: 0.4,
      hitFlash: 0,
      inPerfectWindow: false,
    };
  }

  let cursor = 0;
  let activeCount = 0;
  let viewportW = 390;
  let viewportH = 844;
  let horizonY = viewportH * geo.horizonYRatio;
  let breachY = viewportH * geo.breachYRatio;
  let topHalfW = viewportW * geo.topWidthRatio * 0.5;
  let bottomHalfW = viewportW * geo.bottomWidthRatio * 0.5;
  let centerX = viewportW * 0.5;

  // Precomputed perspective normalization factor so zSpawn -> 0 and zBreach -> 1.
  const perspK = geo.perspectiveK;
  const invSpan = 1 / (1 - 1 / (1 + perspK * geo.zSpawn));

  function setViewport(width, height) {
    viewportW = Math.max(1, width);
    viewportH = Math.max(1, height);
    horizonY = viewportH * geo.horizonYRatio;
    breachY = viewportH * geo.breachYRatio;
    topHalfW = viewportW * geo.topWidthRatio * 0.5;
    bottomHalfW = viewportW * geo.bottomWidthRatio * 0.5;
    centerX = viewportW * 0.5;

    for (let i = 0; i < capacity; i++) {
      const e = pool[i];
      if (e.active) projectEnemy(e);
    }
  }

  function projectEnemy(e) {
    const z = e.worldZ > 0 ? e.worldZ : 0;
    const raw = 1 / (1 + perspK * z);
    const minRaw = 1 / (1 + perspK * geo.zSpawn);
    let p = (raw - minRaw) * invSpan;
    if (p < 0) p = 0;
    else if (p > 1.05) p = 1.05;

    const halfW = topHalfW + (bottomHalfW - topHalfW) * p;
    e.x = centerX + lanes[e.laneIndex] * halfW;
    e.y = horizonY + (breachY - horizonY) * p;
    e.scale = 0.34 + 0.86 * p;
    const zDiff = e.worldZ - CONFIG.PERFECT_Z_TARGET;
    e.inPerfectWindow = (zDiff < 0 ? -zDiff : zDiff) <= CONFIG.PERFECT_Z_TOLERANCE;
  }

  function spawn(laneIndex, enemyType, speedZ, cycle) {
    let slot = -1;
    for (let n = 0; n < capacity; n++) {
      const idx = (cursor + n) % capacity;
      if (!pool[idx].active) {
        slot = idx;
        cursor = (idx + 1) % capacity;
        break;
      }
    }
    if (slot === -1) return -1;

    const e = pool[slot];
    e.active = true;
    e.laneIndex = laneIndex >= 0 && laneIndex < CONFIG.LANE_COUNT ? laneIndex : 2;
    e.enemyType = enemyType;
    e.worldZ = geo.zSpawn;
    e.speedZ = speedZ;
    e.hitFlash = 0;

    if (enemyType === CONFIG.ENEMY_TYPE_ARMORED) {
      e.maxHp = cycle >= 3 ? 2 : 1;
      e.breachDamage = CONFIG.BREACH_DAMAGE_ARMORED;
      e.radius = 20;
    } else if (enemyType === CONFIG.ENEMY_TYPE_INTERCEPTOR) {
      e.maxHp = 1;
      e.breachDamage = CONFIG.BREACH_DAMAGE_INTERCEPTOR;
      e.radius = 15;
    } else {
      e.maxHp = 1;
      e.breachDamage = CONFIG.BREACH_DAMAGE_SCOUT;
      e.radius = 16;
    }
    e.hp = e.maxHp;

    projectEnemy(e);
    activeCount += 1;
    return slot;
  }

  function deactivate(index) {
    const e = pool[index];
    if (!e || !e.active) return;
    e.active = false;
    activeCount -= 1;
    if (activeCount < 0) activeCount = 0;
  }

  function damage(index, amount) {
    const e = pool[index];
    if (!e || !e.active) return false;
    e.hp -= amount;
    e.hitFlash = 0.1;
    if (e.hp <= 0) {
      deactivate(index);
      return true;
    }
    return false;
  }

  function update(dt, onBreach) {
    let count = 0;
    for (let i = 0; i < capacity; i++) {
      const e = pool[i];
      if (!e.active) continue;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash < 0) e.hitFlash = 0;
      }

      e.worldZ -= e.speedZ * dt;
      projectEnemy(e);

      // Zero-lag breach check when crossing the 0.965H bottom horizon.
      if (e.worldZ <= geo.zBreach || e.y >= breachY) {
        e.active = false;
        if (onBreach) onBreach(e);
        continue;
      }
      count += 1;
    }
    activeCount = count;
  }

  function findNearestActive(x, y) {
    let bestIdx = -1;
    let bestDistSq = Infinity;
    for (let i = 0; i < capacity; i++) {
      const e = pool[i];
      if (!e.active) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function reset() {
    for (let i = 0; i < capacity; i++) {
      pool[i].active = false;
      pool[i].hitFlash = 0;
    }
    cursor = 0;
    activeCount = 0;
  }

  return {
    pool,
    capacity,
    setViewport,
    spawn,
    deactivate,
    damage,
    update,
    findNearestActive,
    reset,
    getActiveCount: () => activeCount,
    getHorizonY: () => horizonY,
    getBreachY: () => breachY,
  };
}
