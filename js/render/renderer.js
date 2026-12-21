// DPR-capped Canvas 2D renderer with offscreen cached backdrop & perspective highway.
// Invariants: DPR <= CONFIG.MAX_DPR (2), read-only access to state/pools, zero per-frame allocations.

import { CONFIG } from '../config.js';

// Static frozen text lookup avoids allocating strings inside render().
const FLOATING_TEXT_LABELS = Object.freeze([
  'PERFECT!',
  'BREACH!',
  'OVERHEAT',
  'LOCK!',
  'SALVO!',
  'NEXT WAVE',
]);

const FLOATING_TEXT_COLORS = Object.freeze([
  '#fde047',
  '#fb7185',
  '#fb923c',
  '#fed7aa',
  '#7dd3fc',
  '#e2e8f0',
]);

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdropCanvas = document.createElement('canvas');
  const backdropCtx = backdropCanvas.getContext('2d', { alpha: false });

  const geo = CONFIG.HIGHWAY_GEOMETRY;
  const perspK = geo.perspectiveK;
  const minRaw = 1 / (1 + perspK * geo.zSpawn);
  const invSpan = 1 / (1 - minRaw);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let scrollPhase = 0;

  let horizonY = 1;
  let pathBottomY = 1;
  let breachY = 1;
  let overheatTopY = 1;
  let topHalfW = 1;
  let bottomHalfW = 1;
  let centerX = 1;
  let perfectMinY = 1;
  let perfectMaxY = 1;

  function zToP(z) {
    const raw = 1 / (1 + perspK * z);
    let p = (raw - minRaw) * invSpan;
    if (p < 0) p = 0;
    else if (p > 1) p = 1;
    return p;
  }

  function buildStaticBackdrop() {
    backdropCanvas.width = Math.round(width * dpr);
    backdropCanvas.height = Math.round(height * dpr);
    backdropCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grad = backdropCtx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, CONFIG.COLORS.bgTop);
    grad.addColorStop(0.45, '#070f22');
    grad.addColorStop(1, CONFIG.COLORS.bgBottom);
    backdropCtx.fillStyle = grad;
    backdropCtx.fillRect(0, 0, width, height);

    // Subtle deep-space starfield baked once into the offscreen buffer.
    backdropCtx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 73.137) % 1) * width;
      const sy = ((i * 41.913) % 1) * horizonY * 1.15;
      const sr = (i % 3 === 0) ? 1.5 : 0.9;
      backdropCtx.fillRect(sx, sy, sr, sr);
    }

    // Highway trapezoid deck.
    backdropCtx.fillStyle = CONFIG.COLORS.highwayFill;
    backdropCtx.beginPath();
    backdropCtx.moveTo(centerX - topHalfW, horizonY);
    backdropCtx.lineTo(centerX + topHalfW, horizonY);
    backdropCtx.lineTo(centerX + bottomHalfW, breachY);
    backdropCtx.lineTo(centerX - bottomHalfW, breachY);
    backdropCtx.closePath();
    backdropCtx.fill();

    // PERFECT! Z timing band baked onto the highway surface.
    const pNear = zToP(CONFIG.PERFECT_Z_TARGET - CONFIG.PERFECT_Z_TOLERANCE);
    const pFar = zToP(CONFIG.PERFECT_Z_TARGET + CONFIG.PERFECT_Z_TOLERANCE);
    const hwNear = topHalfW + (bottomHalfW - topHalfW) * pNear;
    const hwFar = topHalfW + (bottomHalfW - topHalfW) * pFar;

    backdropCtx.fillStyle = CONFIG.COLORS.perfectBand;
    backdropCtx.beginPath();
    backdropCtx.moveTo(centerX - hwFar, perfectMinY);
    backdropCtx.lineTo(centerX + hwFar, perfectMinY);
    backdropCtx.lineTo(centerX + hwNear, perfectMaxY);
    backdropCtx.lineTo(centerX - hwNear, perfectMaxY);
    backdropCtx.closePath();
    backdropCtx.fill();

    // 5-lane perspective dividers (between lanes + outer rails).
    for (let i = 0; i <= CONFIG.LANE_COUNT; i++) {
      const frac = -1 + (i / CONFIG.LANE_COUNT) * 2;
      const isOuter = i === 0 || i === CONFIG.LANE_COUNT;
      backdropCtx.strokeStyle = isOuter
        ? CONFIG.COLORS.highwayBorder
        : CONFIG.COLORS.laneLine;
      backdropCtx.lineWidth = isOuter ? 2 : 1;
      backdropCtx.beginPath();
      backdropCtx.moveTo(centerX + frac * topHalfW, horizonY);
      backdropCtx.lineTo(centerX + frac * bottomHalfW, breachY);
      backdropCtx.stroke();
    }

    // Subtle center guide rail for each of the 5 lanes.
    backdropCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    backdropCtx.lineWidth = 1;
    for (let i = 0; i < CONFIG.LANE_COUNT; i++) {
      const laneOffset = CONFIG.DEEMO_LANES[i];
      backdropCtx.beginPath();
      backdropCtx.moveTo(centerX + laneOffset * topHalfW, horizonY);
      backdropCtx.lineTo(centerX + laneOffset * bottomHalfW, breachY);
      backdropCtx.stroke();
    }

    // Spawn horizon (0.18H).
    backdropCtx.strokeStyle = CONFIG.COLORS.horizonLine;
    backdropCtx.lineWidth = 1.25;
    backdropCtx.beginPath();
    backdropCtx.moveTo(centerX - topHalfW, horizonY);
    backdropCtx.lineTo(centerX + topHalfW, horizonY);
    backdropCtx.stroke();

    // Bottom breach horizon (0.965H).
    backdropCtx.strokeStyle = CONFIG.COLORS.breachLine;
    backdropCtx.lineWidth = 2.5;
    backdropCtx.beginPath();
    backdropCtx.moveTo(centerX - bottomHalfW, breachY);
    backdropCtx.lineTo(centerX + bottomHalfW, breachY);
    backdropCtx.stroke();

    // Perfect target center line (Z = 3.2).
    const pMid = zToP(CONFIG.PERFECT_Z_TARGET);
    const yMid = horizonY + (breachY - horizonY) * pMid;
    const hwMid = topHalfW + (bottomHalfW - topHalfW) * pMid;
    backdropCtx.strokeStyle = CONFIG.COLORS.perfectLine;
    backdropCtx.lineWidth = 1.2;
    backdropCtx.setLineDash([6, 6]);
    backdropCtx.beginPath();
    backdropCtx.moveTo(centerX - hwMid, yMid);
    backdropCtx.lineTo(centerX + hwMid, yMid);
    backdropCtx.stroke();
    backdropCtx.setLineDash([]);

    // Reference 0.78H foreground combat guide tick.
    backdropCtx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    backdropCtx.lineWidth = 1;
    backdropCtx.beginPath();
    backdropCtx.moveTo(0, pathBottomY);
    backdropCtx.lineTo(width, pathBottomY);
    backdropCtx.stroke();

    // Labels baked quietly so hot loop never calls fillText unnecessarily.
    backdropCtx.font = '600 9px system-ui, -apple-system, sans-serif';
    backdropCtx.textAlign = 'right';
    backdropCtx.fillStyle = 'rgba(125, 211, 252, 0.6)';
    backdropCtx.fillText('PERFECT Z', centerX + hwMid - 4, yMid - 4);
    backdropCtx.fillStyle = 'rgba(251, 113, 133, 0.75)';
    backdropCtx.fillText('BREACH 0.965H', centerX + bottomHalfW - 4, breachY - 5);
  }

  function resize(cssW, cssH) {
    width = Math.max(1, cssW);
    height = Math.max(1, cssH);
    dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    horizonY = height * geo.horizonYRatio;
    pathBottomY = height * geo.pathBottomYRatio;
    breachY = height * geo.breachYRatio;
    overheatTopY = height * CONFIG.OVERHEAT_ZONE_RATIO;
    topHalfW = width * geo.topWidthRatio * 0.5;
    bottomHalfW = width * geo.bottomWidthRatio * 0.5;
    centerX = width * 0.5;

    const pNear = zToP(CONFIG.PERFECT_Z_TARGET - CONFIG.PERFECT_Z_TOLERANCE);
    const pFar = zToP(CONFIG.PERFECT_Z_TARGET + CONFIG.PERFECT_Z_TOLERANCE);
    perfectMinY = horizonY + (breachY - horizonY) * pFar;
    perfectMaxY = horizonY + (breachY - horizonY) * pNear;

    buildStaticBackdrop();
  }

  function drawHighwayMotion(dt, waveState) {
    const speed = waveState ? 0.55 + waveState.phaseIndex * 0.14 : 0.65;
    scrollPhase = (scrollPhase + dt * speed) % 1;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const z = ((geo.zSpawn - scrollPhase * (geo.zSpawn / 6) - i * (geo.zSpawn / 6)) + geo.zSpawn) % geo.zSpawn;
      const p = zToP(z);
      const y = horizonY + (breachY - horizonY) * p;
      const hw = topHalfW + (bottomHalfW - topHalfW) * p;
      ctx.beginPath();
      ctx.moveTo(centerX - hw, y);
      ctx.lineTo(centerX + hw, y);
      ctx.stroke();
    }
  }

  function drawSpawnOverheatZone(mech) {
    const active = mech.inSpawnZone || mech.overheat > 0.02;
    if (active) {
      const alpha = mech.inSpawnZone
        ? 0.08 + mech.overheat * 0.22
        : mech.overheat * 0.14;
      ctx.fillStyle = mech.overheatSaturated
        ? 'rgba(239, 68, 68, 0.28)'
        : 'rgba(249, 115, 22, ' + alpha.toFixed(2) + ')';
      ctx.fillRect(0, 0, width, overheatTopY);
    }

    ctx.strokeStyle = mech.overheatSaturated
      ? CONFIG.COLORS.overheatLineHot
      : (mech.inSpawnZone ? 'rgba(251, 146, 60, 0.78)' : 'rgba(251, 146, 60, 0.24)');
    ctx.lineWidth = mech.inSpawnZone ? 2 : 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, overheatTopY);
    ctx.lineTo(width, overheatTopY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (mech.inSpawnZone || mech.overheat > 0.1) {
      ctx.font = '700 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = mech.overheatSaturated ? '#fca5a5' : 'rgba(251, 146, 60, 0.85)';
      ctx.fillText(
        mech.overheatSaturated ? 'OVERHEAT CRITICAL — RETREAT BELOW 0.31H' : 'SPAWN ZONE HEAT 0.31H',
        12,
        overheatTopY - 6
      );
    }
  }

  function drawEnemies(enemySystem) {
    const pool = enemySystem.pool;
    const cap = enemySystem.capacity;

    for (let i = 0; i < cap; i++) {
      const e = pool[i];
      if (!e.active) continue;

      const s = e.scale;
      const r = e.radius * s;

      // Perfect timing ring cue when drone sits in the Z = 3.2 ± 0.85 sweet spot.
      if (e.inPerfectWindow) {
        ctx.strokeStyle = CONFIG.COLORS.dronePerfectGlow;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      let color = CONFIG.COLORS.droneScout;
      if (e.enemyType === CONFIG.ENEMY_TYPE_ARMORED) color = CONFIG.COLORS.droneArmored;
      else if (e.enemyType === CONFIG.ENEMY_TYPE_INTERCEPTOR) color = CONFIG.COLORS.droneInterceptor;
      if (e.hitFlash > 0) color = '#ffffff';

      ctx.fillStyle = color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;

      if (e.enemyType === CONFIG.ENEMY_TYPE_ARMORED) {
        // Heavy hexagonal armored drone.
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - r);
        ctx.lineTo(e.x + r * 0.95, e.y - r * 0.35);
        ctx.lineTo(e.x + r * 0.75, e.y + r * 0.85);
        ctx.lineTo(e.x - r * 0.75, e.y + r * 0.85);
        ctx.lineTo(e.x - r * 0.95, e.y - r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.enemyType === CONFIG.ENEMY_TYPE_INTERCEPTOR) {
        // Fast chevron dart.
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + r * 1.1);
        ctx.lineTo(e.x + r * 0.95, e.y - r * 0.75);
        ctx.lineTo(e.x, e.y - r * 0.25);
        ctx.lineTo(e.x - r * 0.95, e.y - r * 0.75);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Standard scout diamond.
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + r);
        ctx.lineTo(e.x + r * 0.88, e.y);
        ctx.lineTo(e.x, e.y - r);
        ctx.lineTo(e.x - r * 0.88, e.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Bright core eye.
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(1.8, r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMissiles(missiles) {
    const cap = missiles.length;
    for (let i = 0; i < cap; i++) {
      const m = missiles[i];
      if (!m.active) continue;

      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);

      // Flame trail
      ctx.fillStyle = CONFIG.COLORS.missileGlow;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(-16, 0);
      ctx.lineTo(-4, 3);
      ctx.closePath();
      ctx.fill();

      // Warhead body
      ctx.globalAlpha = 1;
      ctx.fillStyle = CONFIG.COLORS.missileCore;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-5, -3.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-5, 3.5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawMech(mech) {
    // Subtle auto-cleave forgiveness ellipse hint around the mech.
    ctx.strokeStyle = mech.overheatSaturated
      ? 'rgba(251, 113, 133, 0.34)'
      : 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(mech.x, mech.y, CONFIG.CLEAVE_RX, CONFIG.CLEAVE_RY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(mech.x, mech.y);
    ctx.rotate(mech.angle);

    const auraColor = mech.hitFlash > 0
      ? '#ffffff'
      : (mech.overheatSaturated ? CONFIG.COLORS.mechHot : CONFIG.COLORS.mechAccent);

    // Thruster aura
    ctx.fillStyle = auraColor;
    ctx.globalAlpha = mech.overheatSaturated ? 0.36 : 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, CONFIG.MECH_RADIUS + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Angular mech chassis triangle
    ctx.fillStyle = mech.hitFlash > 0 ? '#fecdd3' : CONFIG.COLORS.mechBody;
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CONFIG.MECH_RADIUS + 5, 0);
    ctx.lineTo(-CONFIG.MECH_RADIUS * 0.78, -CONFIG.MECH_RADIUS * 0.85);
    ctx.lineTo(-CONFIG.MECH_RADIUS * 0.4, 0);
    ctx.lineTo(-CONFIG.MECH_RADIUS * 0.78, CONFIG.MECH_RADIUS * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Blade visor core
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(4, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawVfx(vfx) {
    // Rings
    for (let i = 0; i < CONFIG.POOL_RINGS; i++) {
      const r = vfx.rings[i];
      if (!r.active) continue;
      const alpha = r.life / r.maxLife;
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = r.hot ? CONFIG.COLORS.slashHot : CONFIG.COLORS.slashGlow;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Slash arcs
    for (let i = 0; i < CONFIG.POOL_SLASH_ARCS; i++) {
      const s = vfx.slashes[i];
      if (!s.active) continue;
      const t = s.life / s.maxLife;
      ctx.globalAlpha = t;
      ctx.strokeStyle = s.perfect
        ? CONFIG.COLORS.slashPerfect
        : (s.hot ? CONFIG.COLORS.slashHot : CONFIG.COLORS.slashGlow);
      ctx.lineWidth = (s.perfect ? 13 : (s.hot ? 11 : 9)) * t;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (1.08 - 0.12 * t), s.angle - 1.05, s.angle + 1.05);
      ctx.stroke();

      ctx.strokeStyle = CONFIG.COLORS.slashCore;
      ctx.lineWidth = 3 * t;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (1.08 - 0.12 * t), s.angle - 0.85, s.angle + 0.85);
      ctx.stroke();
    }

    // Sparks
    for (let i = 0; i < CONFIG.POOL_PARTICLES; i++) {
      const p = vfx.particles[i];
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = p.hot ? CONFIG.COLORS.slashHot : CONFIG.COLORS.slashCore;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating feedback labels (zero string allocation).
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < CONFIG.POOL_FLOATING_TEXT; i++) {
      const f = vfx.floatingTexts[i];
      if (!f.active) continue;
      const t = f.life / f.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = FLOATING_TEXT_COLORS[f.textCode] || '#e2e8f0';
      ctx.fillText(FLOATING_TEXT_LABELS[f.textCode] || '', f.x, f.y);
    }

    ctx.globalAlpha = 1;
  }

  function render(combat, vfx, dt) {
    // Blit pre-rendered static starfield + 5-lane highway deck in one GPU copy.
    ctx.drawImage(backdropCanvas, 0, 0, width, height);

    ctx.save();
    ctx.translate(vfx.shake.x, vfx.shake.y);

    drawHighwayMotion(dt, combat.waveState);
    drawSpawnOverheatZone(combat.mech);
    drawEnemies(combat.enemies);
    drawMissiles(combat.missiles);
    drawVfx(vfx);
    drawMech(combat.mech);

    ctx.restore();
  }

  return {
    resize,
    render,
    getWidth: () => width,
    getHeight: () => height,
    getDpr: () => dpr,
  };
}
