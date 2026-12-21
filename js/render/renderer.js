// DPR-capped Canvas 2D renderer.
// Invariants: DPR <= CONFIG.MAX_DPR (2), read-only access to state/pools, no per-frame allocations.

import { CONFIG } from '../config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let width = 1;
  let height = 1;
  let dpr = 1;
  let bgGradient = null;

  function resize(cssW, cssH) {
    width = Math.max(1, cssW);
    height = Math.max(1, cssH);
    dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bgGradient = ctx.createLinearGradient(0, 0, 0, height);
    bgGradient.addColorStop(0, CONFIG.COLORS.bgTop);
    bgGradient.addColorStop(1, CONFIG.COLORS.bgBottom);
  }

  function drawGrid() {
    const step = 44;
    ctx.strokeStyle = CONFIG.COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step * 0.5; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = step * 0.5; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  function drawOverheatZone(touch, mech) {
    const zoneY = height * (1 - CONFIG.OVERHEAT_ZONE_RATIO);
    const active = touch.inOverheatZone || mech.overheated;

    ctx.fillStyle = active
      ? CONFIG.COLORS.overheatFillActive
      : CONFIG.COLORS.overheatFillIdle;
    ctx.fillRect(0, zoneY, width, height - zoneY);

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = active ? 2 : 1.25;
    ctx.strokeStyle = active
      ? CONFIG.COLORS.overheatLineHot
      : CONFIG.COLORS.overheatLine;
    ctx.beginPath();
    ctx.moveTo(0, zoneY);
    ctx.lineTo(width, zoneY);
    ctx.stroke();
    ctx.restore();

    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? '#fca5a5' : 'rgba(251, 146, 60, 0.72)';
    ctx.fillText(
      mech.overheated ? 'OVERHEAT VENTING — 0.31H ZONE' : '0.31H OVERHEAT ZONE',
      14,
      zoneY + 18
    );
  }

  function drawMech(mech) {
    ctx.save();
    ctx.translate(mech.x, mech.y);
    ctx.rotate(mech.angle);

    // Subtle thruster aura
    const auraColor = mech.overheated ? CONFIG.COLORS.mechHot : CONFIG.COLORS.mechAccent;
    ctx.fillStyle = auraColor;
    ctx.globalAlpha = mech.overheated ? 0.35 : 0.18;
    ctx.beginPath();
    ctx.arc(0, 0, CONFIG.MECH_RADIUS + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Angular mech chassis triangle
    ctx.fillStyle = CONFIG.COLORS.mechBody;
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CONFIG.MECH_RADIUS + 4, 0);
    ctx.lineTo(-CONFIG.MECH_RADIUS * 0.8, -CONFIG.MECH_RADIUS * 0.78);
    ctx.lineTo(-CONFIG.MECH_RADIUS * 0.42, 0);
    ctx.lineTo(-CONFIG.MECH_RADIUS * 0.8, CONFIG.MECH_RADIUS * 0.78);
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
      ctx.strokeStyle = s.hot ? CONFIG.COLORS.slashHot : CONFIG.COLORS.slashGlow;
      ctx.lineWidth = (s.hot ? 12 : 9) * t;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (1.08 - 0.12 * t), s.angle - 1.0, s.angle + 1.0);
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

    ctx.globalAlpha = 1;
  }

  function drawReticle(touch) {
    if (!touch.active) return;

    ctx.strokeStyle = touch.inOverheatZone
      ? CONFIG.COLORS.overheatLineHot
      : CONFIG.COLORS.reticleOuter;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(touch.originX, touch.originY, CONFIG.DRAG_MAX_RADIUS * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = touch.inOverheatZone
      ? CONFIG.COLORS.mechHot
      : CONFIG.COLORS.reticleInner;
    ctx.beginPath();
    ctx.arc(touch.currentX, touch.currentY, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(touch.originX, touch.originY);
    ctx.lineTo(touch.currentX, touch.currentY);
    ctx.stroke();
  }

  function render(mech, touch, vfx) {
    ctx.fillStyle = bgGradient || CONFIG.COLORS.bgTop;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(vfx.shake.x, vfx.shake.y);

    drawGrid();
    drawOverheatZone(touch, mech);
    drawVfx(vfx);
    drawMech(mech);
    drawReticle(touch);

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
