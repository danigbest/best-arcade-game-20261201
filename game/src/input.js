// Keyboard + pointer, reduced to one steering frame per simulation step.
// A frame is { mx, my, dash } — a desired move direction and a dash request.
// The world never reads the DOM, so staged screenshots can drive it with
// a synthetic frame built by the same shape.
export function createInput(canvas) {
  const keys = new Set();
  const pointer = { x: null, y: null, active: false, down: false };
  let dashQueued = false;
  let pauseQueued = false;
  let muteQueued = false;
  let confirmQueued = false;
  let anyKeyQueued = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const k = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(k);
    anyKeyQueued = true;
    if (k === ' ' || k === 'Shift') dashQueued = true;
    if (k === 'p' || k === 'Escape') pauseQueued = true;
    if (k === 'm') muteQueued = true;
    if (k === 'Enter' || k === 'r') confirmQueued = true;
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onPointerMove(event) {
    const p = canvasPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
  }

  function onPointerDown(event) {
    const p = canvasPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    anyKeyQueued = true;
    confirmQueued = true;
  }

  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  // Build one steering frame for the ship at (sx, sy).
  function steeringFrame(sx, sy) {
    let mx = 0;
    let my = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('w') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) my += 1;
    if (mx === 0 && my === 0 && pointer.active && pointer.x !== null) {
      const dx = pointer.x - sx;
      const dy = pointer.y - sy;
      const d = Math.hypot(dx, dy);
      if (d > 14) {
        mx = dx / d;
        my = dy / d;
      }
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    const dash = dashQueued || pointer.down;
    dashQueued = false;
    return { mx, my, dash };
  }

  // One-shot actions, consumed by whoever reads them.
  function takeActions() {
    const out = {
      pause: pauseQueued,
      mute: muteQueued,
      confirm: confirmQueued,
      anyKey: anyKeyQueued,
    };
    pauseQueued = false;
    muteQueued = false;
    confirmQueued = false;
    anyKeyQueued = false;
    return out;
  }

  return { steeringFrame, takeActions };
}

// A synthetic frame for scripted play: used by the staged screenshots.
export function syntheticFrame(mx, my, dash) {
  return { mx, my, dash: Boolean(dash) };
}
