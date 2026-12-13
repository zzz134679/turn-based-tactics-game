// input.js — pointer + keyboard, normalised to canvas coordinates.
// All game decisions live in main.js; this file only reports what happened.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';

export function attachInput(canvas, hooks) {
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };

  canvas.addEventListener('click', (e) => {
    const p = toCanvas(e);
    hooks.onClick(p.x, p.y);
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    const tx = Math.floor((p.x - BOARD_X) / TILE);
    const ty = Math.floor((p.y - BOARD_Y) / TILE);
    if (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS) hooks.onHover(tx, ty);
    else hooks.onHover(null, null);
  });

  canvas.addEventListener('mouseleave', () => hooks.onHover(null, null));

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      hooks.onKey('space');
    } else if (e.code === 'Escape') {
      hooks.onKey('escape');
    } else if (e.code === 'KeyR') {
      hooks.onKey('r');
    } else if (e.code === 'KeyM') {
      hooks.onKey('m');
    }
  });
}

export function tileFromPoint(x, y) {
  const tx = Math.floor((x - BOARD_X) / TILE);
  const ty = Math.floor((y - BOARD_Y) / TILE);
  if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return null;
  return { x: tx, y: ty };
}
