// Keyboard, mouse and touch input, reduced to one small state object the
// world reads each step: a move vector, whether the Nova button is pressed,
// and edge-triggered actions (restart, pause, mute) the main loop consumes.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.mouseX = null;
    this.mouseY = null;
    this.mouseActive = false;
    this.novaPressed = false;
    this.restartQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.anyGesture = false;

    window.addEventListener('keydown', (event) => {
      this.anyGesture = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(event.key.toLowerCase());
      if (event.key === ' ' || event.key.toLowerCase() === 'x') this.novaPressed = true;
      if (event.key === 'Enter') this.restartQueued = true;
      if (event.key.toLowerCase() === 'p') this.pauseQueued = true;
      if (event.key.toLowerCase() === 'm') this.muteQueued = true;
      this._recomputeMove();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
      this._recomputeMove();
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseActive = true;
      this.anyGesture = true;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.anyGesture = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseActive = true;
      // A click is also a Nova trigger; a click on the title or game-over
      // screen is a restart.
      this.novaPressed = true;
      this.restartQueued = true;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this._recomputeMove();
    });
  }

  _recomputeMove() {
    const left = this.keys.has('arrowleft') || this.keys.has('a') ? -1 : 0;
    const right = this.keys.has('arrowright') || this.keys.has('d') ? 1 : 0;
    const up = this.keys.has('arrowup') || this.keys.has('w') ? -1 : 0;
    const down = this.keys.has('arrowdown') || this.keys.has('s') ? 1 : 0;
    this.moveX = left + right;
    this.moveY = up + down;
  }

  /** Edge-triggered flags are consumed once per frame by the main loop. */
  consumeRestart() {
    const value = this.restartQueued;
    this.restartQueued = false;
    return value;
  }

  consumePause() {
    const value = this.pauseQueued;
    this.pauseQueued = false;
    return value;
  }

  consumeMute() {
    const value = this.muteQueued;
    this.muteQueued = false;
    return value;
  }

  consumeNova() {
    const value = this.novaPressed;
    this.novaPressed = false;
    return value;
  }
}
