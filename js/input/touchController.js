// Direct finger-follow touch controller (no D-pad, no dash mechanic).
// Invariant: imports only js/config.js and avoids per-frame allocations.

import { CONFIG } from '../config.js';

export function createTouchController(canvas, callbacks) {
  const onFirstGesture = callbacks && callbacks.onFirstGesture;

  let viewportW = window.innerWidth || 390;
  let viewportH = window.innerHeight || 844;
  let overheatTopY = viewportH * CONFIG.OVERHEAT_ZONE_RATIO;

  // Reusable state snapshot read by simulation & renderer.
  const state = {
    active: false,
    pointerId: -1,
    hasTarget: false,
    targetX: viewportW * 0.5,
    targetY: viewportH * 0.72,
    inSpawnOverheatZone: false,
  };

  let gestureUnlocked = false;

  function setViewport(width, height) {
    viewportW = Math.max(1, width);
    viewportH = Math.max(1, height);
    overheatTopY = viewportH * CONFIG.OVERHEAT_ZONE_RATIO;
    if (!state.hasTarget) {
      state.targetX = viewportW * 0.5;
      state.targetY = viewportH * CONFIG.HIGHWAY_GEOMETRY.pathBottomYRatio - 24;
    } else {
      if (state.targetX > viewportW) state.targetX = viewportW;
      if (state.targetY > viewportH) state.targetY = viewportH;
    }
    state.inSpawnOverheatZone = state.targetY <= overheatTopY;
  }

  function reset() {
    state.active = false;
    state.pointerId = -1;
    state.inSpawnOverheatZone = false;
  }

  function resetTarget(x, y) {
    state.hasTarget = true;
    state.targetX = x;
    state.targetY = y;
    state.inSpawnOverheatZone = y <= overheatTopY;
  }

  function updateTarget(x, y) {
    state.hasTarget = true;
    state.targetX = x < 0 ? 0 : (x > viewportW ? viewportW : x);
    state.targetY = y < 0 ? 0 : (y > viewportH ? viewportH : y);
    state.inSpawnOverheatZone = state.targetY <= overheatTopY;
  }

  function handlePointerDown(e) {
    if (!gestureUnlocked) {
      gestureUnlocked = true;
      if (onFirstGesture) onFirstGesture();
    } else if (onFirstGesture) {
      onFirstGesture();
    }

    // Track only the primary finger so steering stays rock-solid.
    if (state.active) return;

    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignore if pointer capture is unavailable in older mobile webviews.
      }
    }

    state.active = true;
    state.pointerId = e.pointerId;
    updateTarget(e.clientX, e.clientY);
  }

  function handlePointerMove(e) {
    if (!state.active || e.pointerId !== state.pointerId) return;
    updateTarget(e.clientX, e.clientY);
  }

  function handlePointerEnd(e) {
    if (!state.active || e.pointerId !== state.pointerId) return;

    if (canvas.releasePointerCapture) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {
        // Ignore if already released.
      }
    }

    state.active = false;
    state.pointerId = -1;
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
    resetTarget,
    detach,
    getOverheatTopY: () => overheatTopY,
  };
}
