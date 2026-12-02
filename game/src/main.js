// STARFORGE bootstrap: wire the canvas, the input, the sound and the game
// together, then run it. In normal play the loop steps the world at a fixed
// 1/60 s and draws every animation frame. With ?shot=start|play|end|nova
// the game instead stages one deterministic scene from the seed and draws
// that single frame, so a screenshot is a real game, frozen mid-flight.
import { FIELD } from './config.js';
import { makeRng } from './random.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { Game, STEP, silentSfx } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const rng = makeRng(seed);

// The best score lives in the browser; screenshot scenes show 0 unless a
// best was already saved there.
let savedBest = 0;
try {
  savedBest = Number(window.localStorage.getItem('starforge-best') ?? 0) || 0;
} catch {
  savedBest = 0;
}

const sfx = shotName ? silentSfx : new Sfx();
const game = new Game(rng, sfx);
game.best = savedBest;
const input = new Input(canvas);

function readInput() {
  return {
    moveX: input.moveX,
    moveY: input.moveY,
    mouseX: input.mouseX,
    mouseY: input.mouseY,
    mouseActive: input.mouseActive,
    nova: input.consumeNova(),
  };
}

if (shotName) {
  // One staged frame, then stop: the screenshot must not catch the game
  // mid-animation at a random moment. The hint line hides so the canvas
  // fills the frame exactly.
  document.body.classList.add('shot');
  const screen = stageShot(shotName, game);
  game.best = Math.max(game.best, game.score);
  render(ctx, game, screen);
  document.title = `STARFORGE — ${shotName}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  let screen = 'title';

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    if (input.consumeMute()) {
      const muted = sfx.toggleMute();
      void muted;
    }
    if (input.consumePause() && game.state === 'play') screen = screen === 'paused' ? 'play' : 'paused';

    if (input.anyGesture) sfx.unlock();

    if (screen !== 'paused') {
      while (accumulator >= STEP) {
        accumulator -= STEP;
        if (game.state === 'title' && input.consumeRestart()) {
          game.start();
          screen = 'play';
        } else if (game.state === 'over' && input.consumeRestart()) {
          game.start();
          screen = 'play';
        } else {
          game.step(STEP, readInput());
        }
        if (game.state === 'over' && screen === 'play') {
          screen = 'over';
          try {
            window.localStorage.setItem('starforge-best', String(game.best));
          } catch {
            // A private window forgets the best; the game plays on.
          }
        }
        if (game.state === 'play') screen = 'play';
      }
    }
    render(ctx, game, screen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
