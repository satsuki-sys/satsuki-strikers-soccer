// Keyboard and mouse, read as one input state each frame. The player moves with
// WASD or the arrow keys, sprints with Shift, and kicks with Space or a mouse
// click; the mouse position is the aim point for a pass or a shot.
import { VIEW } from './config.js';

export const ACTION_KICK = 1;
export const ACTION_START = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    mouse.inside = true;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ') actions |= ACTION_KICK | ACTION_START | ACTION_RESTART;
    if (event.key.toLowerCase() === 'p' || event.key === 'Escape') actions |= ACTION_PAUSE;
    if (event.key.toLowerCase() === 'r') actions |= ACTION_RESTART;
    if (event.key === 'Enter') actions |= ACTION_START | ACTION_RESTART;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', toGameCoords);
  canvas.addEventListener('mousedown', (event) => {
    toGameCoords(event);
    actions |= ACTION_KICK | ACTION_START | ACTION_RESTART;
  });
  window.addEventListener('blur', () => keys.clear());

  return {
    mouse,
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        const len = Math.sqrt(2);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    sprinting() {
      return keys.has('shift');
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
