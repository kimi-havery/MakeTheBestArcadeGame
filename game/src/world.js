// STARFORGE itself: the game state and the one-step update that moves it.
// A step is 1/60 of a second of play — the main loop feeds it fixed steps,
// and the screenshot stager feeds it the same steps from an autopilot, so a
// staged scene is a real game played forward, never a posed picture.
import {
  COLORS, COMBO, ENEMIES, FIELD, FORGE, GRAZE, PLAYER, SHARD, WAVES,
} from './config.js';
import {
  burst, makeBullet, makeEnemy, makeParticle, makePlayer, makePopup,
  makePowerup, makeShard,
} from './entities.js';
import { WaveDirector } from './waves.js';
import { int, range } from './random.js';

export const STEP = 1 / 60;
const TAU = Math.PI * 2;

/** A sound object with the same methods as Sfx that does nothing (shot mode). */
export const silentSfx = {
  shoot() {}, explosion() {}, pickup() {}, graze() {}, nova() {},
  hit() {}, waveClear() {},
};

export class Game {
  constructor(rng, sfx) {
    this.rng = rng;
    this.sfx = sfx ?? silentSfx;
    this.director = new WaveDirector(rng);
    this.reset();
  }

  reset() {
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    this.lives = PLAYER.startLives;
    this.wave = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.forge = 0;
    this.novaReady = false;
    this.time = 0;
    this.shake = 0;
    this.flash = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.wavePause = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.shards = [];
    this.particles = [];
    this.popups = [];
    this.powerups = [];
    this.power = { kind: null, time: 0 };
    this.shield = false;
    this.kills = 0;
    this.director.reset();
  }

  start() {
    this.reset();
    this.state = 'play';
    this.wave = this.director.startNextWave();
    this.banner = `WAVE ${this.wave}`;
    this.bannerTimer = 1.6;
  }

  get playing() {
    return this.state === 'play';
  }

  /** One fixed step of play. `input` is { moveX, moveY, mouseX, mouseY, mouseActive, nova }. */
  step(dt, input) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    // The title screen idles: drift the starfield and wait for a start.
    if (this.state === 'title') {
      this._updateParticles(dt);
      return;
    }
    if (this.state === 'over') {
      this._updateParticles(dt);
      this._updatePopups(dt);
      return;
    }

    const player = this.player;
    if (this.wavePause > 0) {
      this.wavePause -= dt;
      if (this.wavePause <= 0) {
        this.wave = this.director.startNextWave();
        this.banner = `WAVE ${this.wave}`;
        this.bannerTimer = 1.6;
      }
    }

    // --- player movement: keys move, the mouse steers when it is in play ---
    let tx = player.x;
    let ty = player.y;
    if (input.mouseActive && input.mouseX !== null) {
      tx = input.mouseX;
      ty = Math.min(input.mouseY, FIELD.height - 40);
    } else {
      tx = player.x + input.moveX * PLAYER.speed * dt;
      ty = player.y + input.moveY * PLAYER.speed * dt;
    }
    const nx = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, tx));
    const ny = Math.max(FIELD.height * 0.35, Math.min(FIELD.height - PLAYER.radius - 8, ty));
    player.tilt = (nx - player.x) * 0.045;
    player.x = nx;
    player.y = ny;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (this.power.time > 0) {
      this.power.time -= dt;
      if (this.power.time <= 0) this.power.kind = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Engine trail: a fading spark behind the ship.
    if (this.rng() < 0.6) {
      const p = makeParticle(player.x - player.tilt * 40, player.y + 16, COLORS.player, 0, 0.35, 2.5);
      p.vy = range(this.rng, 90, 150);
      p.vx = range(this.rng, -12, 12);
      this.particles.push(p);
    }

    // --- auto-fire ---
    player.fireTimer -= dt;
    if (player.fireTimer <= 0) {
      player.fireTimer = this.power.kind === 'rapid' ? PLAYER.fireInterval * 0.55 : PLAYER.fireInterval;
      const spread = this.power.kind === 'spread';
      const angles = spread ? [-0.16, 0, 0.16] : [0];
      for (const angle of angles) {
        this.bullets.push(makeBullet(
          player.x + Math.sin(angle) * 10,
          player.y - 16,
          Math.sin(angle) * PLAYER.bulletSpeed,
          -Math.cos(angle) * PLAYER.bulletSpeed,
          true,
          PLAYER.bulletRadius,
        ));
      }
      this.sfx.shoot();
    }

    // --- Nova Blast: a full forge meter clears the sky ---
    if (input.nova && this.forge >= 1 && !this.novaReady) {
      this.novaReady = true;
    }
    if (this.novaReady) {
      this.novaReady = false;
      this.forge = 0;
      this.flash = 1;
      this.shake = 1;
      this.sfx.nova();
      for (const bullet of this.enemyBullets) {
        burst(this.particles, bullet.x, bullet.y, COLORS.enemyBullet, 3, this.rng, 0.6);
        bullet.dead = true;
      }
      for (const enemy of this.enemies) {
        enemy.hp -= FORGE.novaDamage;
        enemy.flash = 0.2;
        if (enemy.hp <= 0) this._killEnemy(enemy, 0.5);
      }
      burst(this.particles, player.x, player.y, COLORS.nova, 60, this.rng, 1.6);
      this.popups.push(makePopup(player.x, player.y - 60, 'NOVA BLAST!', COLORS.nova));
    }

    this.director.update(dt, this.enemies);
    this._updateEnemies(dt);
    this._updateBullets(dt);
    this._updateShards(dt);
    this._updatePowerups(dt);
    this._updateParticles(dt);
    this._updatePopups(dt);
    this._collide();

    // --- wave clear: the field is empty and the queue is spent ---
    if (this.director.waveDone && this.enemies.length === 0 && this.wavePause <= 0) {
      const bonus = WAVES.clearBonus(this.wave);
      this.score += bonus;
      this.popups.push(makePopup(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE CLEAR  +${bonus}`, COLORS.nova));
      this.sfx.waveClear();
      this.director.active = false;
      this.wavePause = 1.8;
    }
  }

  _updateEnemies(dt) {
    const player = this.player;
    for (const enemy of this.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt);
      enemy.phase += dt * 2.2;
      if (enemy.kind === 'weaver' || enemy.kind === 'dart') {
        enemy.x += Math.cos(enemy.phase) * enemy.drift * dt;
      }
      enemy.y += enemy.vy * dt;
      // Gunners hold their line and shoot at the player.
      if (enemy.kind === 'gunner') {
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0 && enemy.y > 0 && enemy.y < FIELD.height * 0.55) {
          enemy.fireTimer = range(this.rng, 1.6, 2.6);
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const len = Math.hypot(dx, dy) || 1;
          this.enemyBullets.push(makeBullet(
            enemy.x, enemy.y + enemy.radius,
            (dx / len) * 250, (dy / len) * 250,
            false, 5,
          ));
        }
      }
      if (enemy.y > FIELD.height + 60) enemy.dead = true;
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  _updateBullets(dt) {
    for (const bullet of this.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y < -20 || bullet.x < -20 || bullet.x > FIELD.width + 20) bullet.dead = true;
    }
    for (const bullet of this.enemyBullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y > FIELD.height + 20 || bullet.x < -20 || bullet.x > FIELD.width + 20) bullet.dead = true;
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
  }

  _updateShards(dt) {
    const player = this.player;
    for (const shard of this.shards) {
      shard.life -= dt;
      if (shard.life <= 0) {
        shard.dead = true;
        continue;
      }
      // Shards drift down, but lean toward the ship when it comes close:
      // the risk of diving for them is the game's central bargain.
      const dx = player.x - shard.x;
      const dy = player.y - shard.y;
      const dist = Math.hypot(dx, dy);
      if (dist < PLAYER.magnetRadius && this.playing) {
        shard.vx += (dx / dist) * SHARD.magnetSpeed * dt * 3;
        shard.vy += (dy / dist) * SHARD.magnetSpeed * dt * 3;
      } else {
        shard.vy += (SHARD.fallSpeed - shard.vy) * dt * 0.5;
      }
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
    }
    this.shards = this.shards.filter((s) => !s.dead);
  }

  _updatePowerups(dt) {
    for (const powerup of this.powerups) {
      powerup.life -= dt;
      powerup.y += powerup.vy * dt;
      if (powerup.life <= 0 || powerup.y > FIELD.height + 30) powerup.dead = true;
    }
    this.powerups = this.powerups.filter((p) => !p.dead);
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (p.life <= 0) p.dead = true;
    }
    this.particles = this.particles.filter((p) => !p.dead);
  }

  _updatePopups(dt) {
    for (const popup of this.popups) {
      popup.life -= dt;
      popup.y -= 34 * dt;
      if (popup.life <= 0) popup.dead = true;
    }
    this.popups = this.popups.filter((p) => !p.dead);
  }

  _killEnemy(enemy, scoreScale = 1) {
    if (enemy.dead) return;
    enemy.dead = true;
    this.kills += 1;
    const comboBonus = 1 + COMBO.perLevelBonus * this.combo;
    const gained = Math.round(enemy.score * comboBonus * scoreScale);
    this.score += gained;
    this.popups.push(makePopup(enemy.x, enemy.y, `+${gained}`, enemy.color));
    burst(this.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'carrier' ? 40 : 18, this.rng, enemy.kind === 'carrier' ? 1.4 : 1);
    this.sfx.explosion(enemy.kind === 'carrier');
    for (let i = 0; i < enemy.shards; i += 1) {
      this.shards.push(makeShard(enemy.x, enemy.y, this.rng));
    }
    if (enemy.kind === 'carrier') {
      this.powerups.push(makePowerup(enemy.x, enemy.y, this.rng));
    }
    if (enemy.splits) {
      for (const side of [-1, 1]) {
        const dart = makeEnemy('dart', enemy.x + side * 20, enemy.y, this.wave, this.rng);
        dart.vx = side * 120;
        dart.vy = ENEMIES.dart.speed * 0.8;
        this.enemies.push(dart);
      }
    }
    // A kill feeds the combo: chain kills and pickups without taking a hit
    // and every kill pays more.
    this.combo = Math.min(COMBO.maxLevel, this.combo + 1);
    this.comboTimer = COMBO.windowSeconds;
  }

  _collide() {
    const player = this.player;

    // Player bullets against enemies.
    for (const bullet of this.bullets) {
      if (bullet.dead) continue;
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        const reach = bullet.radius + enemy.radius;
        if (dx * dx + dy * dy < reach * reach) {
          bullet.dead = true;
          enemy.hp -= 1;
          enemy.flash = 0.12;
          burst(this.particles, bullet.x, bullet.y, COLORS.bullet, 3, this.rng, 0.5);
          if (enemy.hp <= 0) this._killEnemy(enemy);
          break;
        }
      }
    }

    // Enemy bullets and ships against the player; a graze pays for the risk.
    if (player.invulnerable <= 0) {
      for (const bullet of this.enemyBullets) {
        if (bullet.dead) continue;
        const dx = bullet.x - player.x;
        const dy = bullet.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bullet.radius + player.radius) {
          bullet.dead = true;
          this._playerHit();
          break;
        }
        if (!bullet.grazed && dist < GRAZE.radius + player.radius) {
          bullet.grazed = true;
          this.score += GRAZE.score;
          this.forge = Math.min(1, this.forge + FORGE.grazeFill);
          this.popups.push(makePopup(player.x + 24, player.y - 10, `GRAZE +${GRAZE.score}`, COLORS.dimText));
          this.sfx.graze();
        }
      }
      if (this.playing) {
        for (const enemy of this.enemies) {
          if (enemy.dead) continue;
          const dx = enemy.x - player.x;
          const dy = enemy.y - player.y;
          const reach = enemy.radius + player.radius - 2;
          if (dx * dx + dy * dy < reach * reach) {
            this._killEnemy(enemy, 0.5);
            this._playerHit();
            break;
          }
        }
      }
    }

    // Ember shards: collect, charge the forge, grow the combo.
    for (const shard of this.shards) {
      if (shard.dead) continue;
      const dx = shard.x - player.x;
      const dy = shard.y - player.y;
      const reach = shard.radius + PLAYER.collectRadius;
      if (dx * dx + dy * dy < reach * reach) {
        shard.dead = true;
        this.score += SHARD.score;
        this.forge = Math.min(1, this.forge + FORGE.shardFill);
        this.combo = Math.min(COMBO.maxLevel, this.combo + 1);
        this.comboTimer = COMBO.windowSeconds;
        burst(this.particles, shard.x, shard.y, COLORS.shard, 5, this.rng, 0.6);
        this.sfx.pickup();
      }
    }

    // Power-ups: a carrier's gift.
    for (const powerup of this.powerups) {
      if (powerup.dead) continue;
      const dx = powerup.x - player.x;
      const dy = powerup.y - player.y;
      const reach = powerup.radius + player.radius;
      if (dx * dx + dy * dy < reach * reach) {
        powerup.dead = true;
        if (powerup.kind === 'shield') {
          this.shield = true;
          this.popups.push(makePopup(player.x, player.y - 44, 'SHIELD UP', '#8ef7ff'));
        } else {
          this.power = { kind: powerup.kind, time: 10 };
          this.popups.push(makePopup(
            player.x, player.y - 44,
            powerup.kind === 'spread' ? 'SPREAD SHOT!' : 'RAPID FIRE!',
            COLORS.shard,
          ));
        }
        this.sfx.pickup();
      }
    }
  }

  _playerHit() {
    const player = this.player;
    if (this.shield) {
      // The shield eats the hit and pops.
      this.shield = false;
      player.invulnerable = 1.2;
      burst(this.particles, player.x, player.y, '#8ef7ff', 26, this.rng, 1.2);
      this.popups.push(makePopup(player.x, player.y - 44, 'SHIELD DOWN', '#8ef7ff'));
      this.sfx.hit();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.forge = Math.max(0, this.forge - 0.25);
    this.shake = 1;
    burst(this.particles, player.x, player.y, COLORS.player, 42, this.rng, 1.5);
    burst(this.particles, player.x, player.y, '#ffffff', 14, this.rng, 1);
    this.sfx.hit();
    if (this.lives <= 0) {
      player.alive = false;
      this.state = 'over';
      if (this.score > this.best) this.best = this.score;
    } else {
      player.invulnerable = PLAYER.invulnerableSeconds;
      // Clear the bullets crowding the ship so the next second is survivable.
      for (const bullet of this.enemyBullets) {
        const dx = bullet.x - player.x;
        const dy = bullet.y - player.y;
        if (dx * dx + dy * dy < 130 * 130) bullet.dead = true;
      }
    }
  }
}
