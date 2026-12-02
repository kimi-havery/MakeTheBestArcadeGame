// The screenshot scenes behind ?shot=start|play|end|nova. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (keep clear of bullets and ships, chase the nearest
// ember when it is safe), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { FIELD, PLAYER } from './config.js';
import { STEP } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 32;
const END_LIMIT_SECONDS = 240;
const NOVA_SECONDS = 20;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the pilot looks for danger. */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.18;

/** Would moving in `direction` (-1, 0, 1) run the ship into danger soon? */
function dangerAt(game, direction, horizon) {
  const player = game.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(
      FIELD.width - PLAYER.radius,
      Math.max(PLAYER.radius, player.x + direction * PLAYER.speed * t),
    );
    const y = player.y;
    for (const bullet of game.enemyBullets) {
      const bx = bullet.x + bullet.vx * t;
      const by = bullet.y + bullet.vy * t;
      if (Math.abs(bx - x) < 34 && Math.abs(by - y) < 34) return t;
    }
    for (const enemy of game.enemies) {
      const ey = enemy.y + enemy.vy * t;
      if (Math.abs(enemy.x - x) < enemy.radius + PLAYER.radius + 6 && Math.abs(ey - y) < enemy.radius + PLAYER.radius + 6) {
        return t;
      }
    }
  }
  return Infinity;
}

/** Steer toward the nearest ember when it is close, otherwise line up under
 * the lowest enemy so the auto-fire has something to hit; safety wins over
 * both when a bullet is about to arrive. */
function autopilot(game, horizon) {
  const player = game.player;
  let shard = null;
  let bestDist = Infinity;
  for (const s of game.shards) {
    const d = Math.abs(s.x - player.x) + Math.abs(s.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      shard = s;
    }
  }
  let target;
  if (shard && bestDist < 260) {
    target = shard.x;
  } else {
    // The lowest enemy is the one the ship can shoot soonest.
    let lowest = null;
    for (const enemy of game.enemies) {
      if (!lowest || enemy.y > lowest.y) lowest = enemy;
    }
    target = lowest ? lowest.x : FIELD.width / 2;
  }
  const centre = player.x;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = dangerAt(game, wanted, horizon);
  for (const direction of [0, -1, 1]) {
    if (direction === wanted) continue;
    const time = dangerAt(game, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  // Never fly into a bullet to grab an ember or line up a shot.
  if (bestTime < 0.25) best = 0;
  return { moveX: best, moveY: 0, mouseX: null, mouseY: null, mouseActive: false, nova: false };
}

/** Drive one staged step: the autopilot moves, and the Nova fires the
 * moment the forge fills in the nova scene. */
function pilotStep(game, horizon, allowNova) {
  const input = autopilot(game, horizon);
  if (allowNova && game.forge >= 1) input.nova = true;
  game.step(STEP, input);
}

/**
 * Set `game` to the named scene (start, play, end or nova; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end' && name !== 'nova') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) game.step(STEP, { moveX: 0, moveY: 0, mouseX: null, mouseY: null, mouseActive: false, nova: false });
    game.state = 'title';
    return 'title';
  }
  game.start();
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      pilotStep(game, HORIZON_PLAY, false);
      if (game.state === 'over') break;
    }
    return game.state === 'over' ? 'over' : 'play';
  }
  if (name === 'nova') {
    // Play until the forge fills, fire the Nova, then let the flash settle
    // a few steps so the burst — not a white wash — is what the frame shows.
    for (let i = 0; i < NOVA_SECONDS / STEP; i += 1) {
      pilotStep(game, HORIZON_PLAY, true);
      if (game.flash > 0.5) break;
      if (game.state === 'over') break;
    }
    if (game.flash <= 0.5) {
      // The forge never filled in time: top it up and fire once, so the
      // scene still shows the blast it is named for.
      game.forge = 1;
      game.step(STEP, { moveX: 0, moveY: 0, mouseX: null, mouseY: null, mouseActive: false, nova: true });
    }
    for (let i = 0; i < 18; i += 1) {
      game.step(STEP, { moveX: 0, moveY: 0, mouseX: null, mouseY: null, mouseActive: false, nova: false });
    }
    return game.state === 'over' ? 'over' : 'play';
  }
  // end: a careless pilot with a short horizon for the first stretch, then
  // it stops moving altogether — gunners and collisions finish the job, as
  // they would a player who freezes under pressure.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    if (game.time < 12) {
      pilotStep(game, HORIZON_END, false);
    } else {
      game.step(STEP, { moveX: 0, moveY: 0, mouseX: null, mouseY: null, mouseActive: false, nova: false });
    }
    if (game.state === 'over') break;
  }
  return game.state === 'over' ? 'over' : 'play';
}
