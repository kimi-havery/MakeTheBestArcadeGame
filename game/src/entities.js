// The things that fly around the field: the player ship, bullets, enemies,
// ember shards, particles and floating score text. Plain objects, created by
// small factory functions, updated by the world — no classes, so the dossier
// outline reads as a list of what each thing is.
import { ENEMIES, PLAYER } from './config.js';
import { pick, range } from './random.js';

export function makePlayer() {
  return {
    x: PLAYER.x,
    y: PLAYER.y,
    radius: PLAYER.radius,
    fireTimer: 0,
    invulnerable: 0,
    alive: true,
    tilt: 0,
    trail: [],
  };
}

export function makeBullet(x, y, vx, vy, friendly, radius) {
  return { x, y, vx, vy, friendly, radius, dead: false };
}

export function makeEnemy(kind, x, y, wave, rng) {
  const spec = ENEMIES[kind];
  const speed = spec.speed + 7 * (wave - 1);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: speed,
    hp: spec.hp,
    score: spec.score,
    radius: spec.radius,
    color: spec.color,
    shards: spec.shards,
    // Weavers and darts drift sideways on a sine; gunners keep a firing clock.
    phase: rng() * Math.PI * 2,
    drift: kind === 'weaver' ? range(rng, 60, 110) : kind === 'dart' ? range(rng, 20, 55) : 0,
    fireTimer: range(rng, 1.2, 2.4),
    flash: 0,
    dead: false,
    // Splitters burst into two darts on death.
    splits: kind === 'splitter',
  };
}

export function makeShard(x, y, rng) {
  return {
    x: x + range(rng, -8, 8),
    y,
    vx: range(rng, -25, 25),
    vy: range(rng, 70, 120),
    life: 5.0,
    radius: 7,
    dead: false,
  };
}

export function makeParticle(x, y, color, speed, life, size) {
  return { x, y, vx: 0, vy: 0, color, speed, life, maxLife: life, size, dead: false };
}

/** A burst of sparks flying out in all directions from (x, y). */
export function burst(particles, x, y, color, count, rng, power = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = range(rng, 60, 260) * power;
    const p = makeParticle(x, y, color, speed, range(rng, 0.3, 0.8), range(rng, 2, 4.5));
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    particles.push(p);
  }
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9, dead: false };
}

/** One of the two bonus drops a carrier leaves behind. */
export function makePowerup(x, y, rng) {
  return {
    kind: pick(rng, ['spread', 'shield', 'rapid']),
    x,
    y,
    vy: 80,
    radius: 13,
    life: 8.0,
    dead: false,
  };
}
