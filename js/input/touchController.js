// 1-thumb relative drag controller with 0.31H overheat zone detection.
// Invariant: imports only js/config.js and avoids per-frame allocations.

import { CONFIG } from '../config.js';

export function createTouchController(canvas, callbacks) {
  const onFirstGesture = callbacks && callbacks.onFirstGesture;
  const onSlashRelease = callbacks && callbacks.onSlashRelease;

  let viewportW = window.innerWidth || 390;
  let viewportH = window.innerHeight || 844;
  let overheatY = viewportH * (1 - CONFIG.OVERHEAT_ZONE_RATIO);

  // Reusable state snapshot read by renderer & main loop.
  const state = {
    active: false,
    pointerId: -1,
    originX: 0,
    originY: 0,
    currentX: 0,
    currentY: 0,
    dirX: 0,
    dirY: 0,
    magnitude: 0,
    inOverheatZone: false,
    hasMovedPastDeadzone: false,
    lastReleaseDirX: 0,
    lastReleaseDirY: -1,
  };

  let gestureUnlocked = false;

  function setViewport(width, height) {
    viewportW = Math.max(1, width);
    viewportH = Math.max(1, height);
    overheatY = viewportH * (1 - CONFIG.OVERHEAT_ZONE_RATIO);
  }

  function reset() {
    state.active = false;
    state.pointerId = -1;
    state.dirX = 0;
    state.dirY = 0;
    state.magnitude = 0;
    state.inOverheatZone = false;
    state.hasMovedPastDeadzone = false;
  }

  function handlePointerDown(e) {
    // Track only the primary thumb to keep 1-thumb controls deterministic.
    if (state.active) return;

    if (!gestureUnlocked) {
      gestureUnlocked = true;
      if (onFirstGesture) onFirstGesture();
    } else if (onFirstGesture) {
      onFirstGesture();
    }

    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignore if pointer capture is unavailable in older mobile webviews.
      }
    }

    const x = e.clientX;
    const y = e.clientY;

    state.active = true;
    state.pointerId = e.pointerId;
    state.originX = x;
    state.originY = y;
    state.currentX = x;
    state.currentY = y;
    state.dirX = 0;
    state.dirY = 0;
    state.magnitude = 0;
    state.hasMovedPastDeadzone = false;
    state.inOverheatZone = y >= overheatY;
  }

  function handlePointerMove(e) {
    if (!state.active || e.pointerId !== state.pointerId) return;

    const x = e.clientX;
    const y = e.clientY;
    state.currentX = x;
    state.currentY = y;
    state.inOverheatZone = y >= overheatY;

    let dx = x - state.originX;
    let dy = y - state.originY;
    const dist = Math.hypot(dx, dy);

    if (dist > CONFIG.DRAG_MAX_RADIUS && CONFIG.DRAG_ANCHOR_FOLLOW) {
      const pull = dist - CONFIG.DRAG_MAX_RADIUS;
      const nx = dx / dist;
      const ny = dy / dist;
      state.originX += nx * pull;
      state.originY += ny * pull;
      dx = x - state.originX;
      dy = y - state.originY;
    }

    const clampedDist = Math.hypot(dx, dy);
    if (clampedDist <= CONFIG.DRAG_DEADZONE) {
      state.dirX = 0;
      state.dirY = 0;
      state.magnitude = 0;
      return;
    }

    state.hasMovedPastDeadzone = true;
    const inv = 1 / clampedDist;
    state.dirX = dx * inv;
    state.dirY = dy * inv;
    const norm = (clampedDist - CONFIG.DRAG_DEADZONE) /
      Math.max(1, CONFIG.DRAG_MAX_RADIUS - CONFIG.DRAG_DEADZONE);
    state.magnitude = norm > 1 ? 1 : norm;
  }

  function handlePointerEnd(e) {
    if (!state.active || e.pointerId !== state.pointerId) return;

    if (state.hasMovedPastDeadzone && state.magnitude > 0.12) {
      state.lastReleaseDirX = state.dirX;
      state.lastReleaseDirY = state.dirY;
      if (onSlashRelease) {
        onSlashRelease(state.dirX, state.dirY, state.magnitude, state.inOverheatZone);
      }
    } else if (onSlashRelease) {
      // Quick tap slashes along last facing vector for crisp mobile feel.
      onSlashRelease(state.lastReleaseDirX, state.lastReleaseDirY, 0.7, state.inOverheatZone);
    }

    if (canvas.releasePointerCapture) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {
        // Ignore if already released.
      }
    }

    reset();
  }

  function attach() {
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerEnd);
    canvas.addEventListener('pointercancel', handlePointerEnd);
    canvas.addEventListener('lostpointercapture', handlePointerEnd);
  }

  function detach() {
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerup', handlePointerEnd);
    canvas.removeEventListener('pointercancel', handlePointerEnd);
    canvas.removeEventListener('lostpointercapture', handlePointerEnd);
    reset();
  }

  attach();

  return {
    state,
    setViewport,
    reset,
    detach,
    getOverheatY: () => overheatY,
  };
}
