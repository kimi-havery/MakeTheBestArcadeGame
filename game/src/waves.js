// The wave director: each wave is a queue of enemy kinds dealt out on a
// timer, so a wave reads as a formation rather than a random drizzle. The
// mix shifts with the wave number — darts first, then weavers, gunners,
// splitters, and carriers once the player has found their feet.
import { FIELD, WAVES } from './config.js';
import { pick, range } from './random.js';
import { makeEnemy } from './entities.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.betweenWaves = 0;
    this.active = false;
  }

  reset() {
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.betweenWaves = 0;
    this.active = false;
  }

  startNextWave() {
    this.wave += 1;
    this.queue = this._buildQueue(this.wave);
    this.spawnTimer = 0.4;
    this.active = true;
    return this.wave;
  }

  _buildQueue(wave) {
    const kinds = WAVES.kinds(wave);
    const count = WAVES.count(wave);
    const queue = [];
    // Carriers ride in the middle of the wave, never first: the player sees
    // the escorts before the prize ship.
    for (let i = 0; i < count; i += 1) {
      let kind = pick(this.rng, kinds);
      if (kind === 'carrier' && (i < 3 || i > count - 3)) kind = 'dart';
      queue.push(kind);
    }
    return queue;
  }

  /** Deal out the queue; returns the enemies spawned this step. */
  update(dt, enemies) {
    if (!this.active) return;
    if (this.queue.length === 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = WAVES.gap(this.wave);
    const kind = this.queue.shift();
    const margin = 40;
    const x = range(this.rng, margin, FIELD.width - margin);
    enemies.push(makeEnemy(kind, x, -30, this.wave, this.rng));
  }

  get waveDone() {
    return this.active && this.queue.length === 0;
  }
}
