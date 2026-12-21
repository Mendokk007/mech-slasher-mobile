// Zero-allocation VFX pools for particles, slash arcs, shockwave rings, and screen shake.
// Invariant: pre-allocate all slots once; never allocate inside spawn/update loops.

import { CONFIG } from '../config.js';

export function createVisualEffects() {
  const particles = new Array(CONFIG.POOL_PARTICLES);
  for (let i = 0; i < CONFIG.POOL_PARTICLES; i++) {
    particles[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      hot: false,
    };
  }

  const slashes = new Array(CONFIG.POOL_SLASH_ARCS);
  for (let i = 0; i < CONFIG.POOL_SLASH_ARCS; i++) {
    slashes[i] = {
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      radius: 56,
      life: 0,
      maxLife: 0.22,
      hot: false,
    };
  }

  const rings = new Array(CONFIG.POOL_RINGS);
  for (let i = 0; i < CONFIG.POOL_RINGS; i++) {
    rings[i] = {
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      growRate: 240,
      life: 0,
      maxLife: 0.35,
      hot: false,
    };
  }

  const shake = {
    power: 0,
    x: 0,
    y: 0,
  };

  let particleCursor = 0;
  let slashCursor = 0;
  let ringCursor = 0;

  function addShake(amount) {
    if (amount > shake.power) shake.power = amount;
  }

  function spawnParticle(x, y, vx, vy, maxLife, size, hot) {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % CONFIG.POOL_PARTICLES;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.size = size;
    p.hot = !!hot;
  }

  function spawnSlash(x, y, dirX, dirY, hot) {
    const s = slashes[slashCursor];
    slashCursor = (slashCursor + 1) % CONFIG.POOL_SLASH_ARCS;
    s.active = true;
    s.x = x;
    s.y = y;
    s.angle = Math.atan2(dirY, dirX);
    s.radius = hot ? 72 : 58;
    s.life = hot ? 0.24 : 0.19;
    s.maxLife = s.life;
    s.hot = !!hot;

    const count = hot ? 18 : 12;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.45;
      const a = s.angle + spread;
      const spd = 110 + Math.random() * (hot ? 270 : 190);
      spawnParticle(
        x + Math.cos(a) * 14,
        y + Math.sin(a) * 14,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.22 + Math.random() * 0.25,
        hot ? 3.2 : 2.3,
        hot
      );
    }

    addShake(hot ? 8.5 : 4.2);
  }

  function spawnRing(x, y, startRadius, growRate, maxLife, hot) {
    const r = rings[ringCursor];
    ringCursor = (ringCursor + 1) % CONFIG.POOL_RINGS;
    r.active = true;
    r.x = x;
    r.y = y;
    r.radius = startRadius;
    r.growRate = growRate;
    r.life = maxLife;
    r.maxLife = maxLife;
    r.hot = !!hot;
    if (hot) addShake(10);
  }

  function update(dt) {
    for (let i = 0; i < CONFIG.POOL_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }

    for (let i = 0; i < CONFIG.POOL_SLASH_ARCS; i++) {
      const s = slashes[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) s.active = false;
    }

    for (let i = 0; i < CONFIG.POOL_RINGS; i++) {
      const r = rings[i];
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        continue;
      }
      r.radius += r.growRate * dt;
    }

    if (shake.power > 0.1) {
      shake.x = (Math.random() - 0.5) * 2 * shake.power;
      shake.y = (Math.random() - 0.5) * 2 * shake.power;
      shake.power *= Math.pow(0.001, dt);
    } else {
      shake.power = 0;
      shake.x = 0;
      shake.y = 0;
    }
  }

  function clear() {
    for (let i = 0; i < CONFIG.POOL_PARTICLES; i++) particles[i].active = false;
    for (let i = 0; i < CONFIG.POOL_SLASH_ARCS; i++) slashes[i].active = false;
    for (let i = 0; i < CONFIG.POOL_RINGS; i++) rings[i].active = false;
    shake.power = 0;
    shake.x = 0;
    shake.y = 0;
  }

  return {
    particles,
    slashes,
    rings,
    shake,
    spawnParticle,
    spawnSlash,
    spawnRing,
    addShake,
    update,
    clear,
  };
}
