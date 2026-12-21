// Zero-allocation VFX pools for particles, slash arcs, shockwave rings, floating text, and screen shake.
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
      perfect: false,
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

  const floatingTexts = new Array(CONFIG.POOL_FLOATING_TEXT);
  for (let i = 0; i < CONFIG.POOL_FLOATING_TEXT; i++) {
    floatingTexts[i] = {
      active: false,
      x: 0,
      y: 0,
      vy: -48,
      life: 0,
      maxLife: 0.65,
      textCode: 0,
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
  let textCursor = 0;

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

  function spawnBurst(x, y, count, hot) {
    const n = count > 24 ? 24 : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * (hot ? 240 : 170);
      spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.2 + Math.random() * 0.22,
        hot ? 3.1 : 2.3,
        hot
      );
    }
  }

  function spawnSlash(x, y, dirX, dirY, hot, perfect) {
    const s = slashes[slashCursor];
    slashCursor = (slashCursor + 1) % CONFIG.POOL_SLASH_ARCS;
    s.active = true;
    s.x = x;
    s.y = y;
    s.angle = Math.atan2(dirY, dirX);
    s.radius = perfect ? 76 : (hot ? 70 : 60);
    s.life = perfect ? 0.24 : 0.18;
    s.maxLife = s.life;
    s.hot = !!hot;
    s.perfect = !!perfect;

    const count = perfect ? 16 : (hot ? 14 : 10);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.5;
      const a = s.angle + spread;
      const spd = 120 + Math.random() * (hot || perfect ? 260 : 185);
      spawnParticle(
        x + Math.cos(a) * 14,
        y + Math.sin(a) * 14,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.2 + Math.random() * 0.22,
        perfect ? 3.4 : (hot ? 3.0 : 2.3),
        hot || perfect
      );
    }

    addShake(perfect ? 6.5 : (hot ? 7.5 : 3.6));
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
    if (hot) addShake(7.5);
  }

  function spawnFloatingText(x, y, textCode, hot) {
    const f = floatingTexts[textCursor];
    textCursor = (textCursor + 1) % CONFIG.POOL_FLOATING_TEXT;
    f.active = true;
    f.x = x;
    f.y = y;
    f.vy = textCode === CONFIG.TEXT_PHASE ? -24 : -52;
    f.life = textCode === CONFIG.TEXT_PHASE ? 1.15 : 0.62;
    f.maxLife = f.life;
    f.textCode = textCode;
    f.hot = !!hot;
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

    for (let i = 0; i < CONFIG.POOL_FLOATING_TEXT; i++) {
      const f = floatingTexts[i];
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.active = false;
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.96;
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
    for (let i = 0; i < CONFIG.POOL_FLOATING_TEXT; i++) floatingTexts[i].active = false;
    shake.power = 0;
    shake.x = 0;
    shake.y = 0;
  }

  return {
    particles,
    slashes,
    rings,
    floatingTexts,
    shake,
    spawnParticle,
    spawnBurst,
    spawnSlash,
    spawnRing,
    spawnFloatingText,
    addShake,
    update,
    clear,
  };
}
