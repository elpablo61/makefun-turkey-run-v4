// Keyboard + mouse input: arrows or A/D to run, Space/W/Up to jump, S/Down to duck
// under a pot lid, P to pause, R to restart after the run ends.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let jumpQueued = false;

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') {
      jumpQueued = true;
      actions |= ACTION_CONFIRM;
    }
    if (event.key === 'Enter') actions |= ACTION_CONFIRM;
    if (event.key.toLowerCase() === 'p') actions |= ACTION_PAUSE;
    if (event.key.toLowerCase() === 'r') actions |= ACTION_RESTART;
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onPointer(event) {
    actions |= ACTION_CONFIRM;
    if (event.pointerType === 'mouse') jumpQueued = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function direction() {
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }
  function hiding() {
    return keys.has('arrowdown') || keys.has('s');
  }
  function takeJump() {
    const j = jumpQueued;
    jumpQueued = false;
    return j;
  }
  function takeActions() {
    const a = actions;
    actions = 0;
    return a;
  }
  return { direction, hiding, takeJump, takeActions };
}
