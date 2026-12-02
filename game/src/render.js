// Everything the eye sees: the starfield, the ships, the neon glow, the HUD
// and the title and game-over screens. One canvas, one font stack, no
// images — every sprite is drawn from shapes, so the game loads nothing.
import { COLORS, FIELD, PLAYER } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

// A fixed starfield, seeded once so every run — and every screenshot —
// shows the same sky.
const starRng = makeRng(20261201);
const STARS = [];
for (let layer = 0; layer < 3; layer += 1) {
  for (let i = 0; i < 46 + layer * 22; i += 1) {
    STARS.push({
      x: starRng() * FIELD.width,
      y: starRng() * FIELD.height,
      r: 0.6 + starRng() * (0.7 + layer * 0.7),
      speed: 12 + layer * 22,
      twinkle: starRng() * TAU,
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Two slow nebulae, drawn as soft radial blobs.
  for (const [x, y, radius, color] of [
    [240, 210, 340, 'rgba(88, 40, 180, 0.20)'],
    [1020, 560, 380, 'rgba(20, 90, 140, 0.18)'],
    [900, 130, 260, 'rgba(180, 40, 110, 0.12)'],
  ]) {
    const neb = ctx.createRadialGradient(x, y, 0, x, y, radius);
    neb.addColorStop(0, color);
    neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Parallax stars drifting down at three speeds.
  for (const star of STARS) {
    const y = (star.y + time * star.speed) % FIELD.height;
    const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.6 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(star.x, y, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, tilt, scale, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemyShape(ctx, enemy) {
  const { x, y, radius: r, kind, color } = enemy;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (kind === 'dart') {
    ctx.rotate(Math.sin(enemy.phase * 0.5) * 0.2);
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.lineTo(r * 0.8, -r * 0.5);
    ctx.lineTo(0, -r * 0.2);
    ctx.lineTo(-r * 0.8, -r * 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'weaver') {
    ctx.rotate(enemy.phase * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      const rr = i % 2 === 0 ? r : r * 0.45;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'gunner') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.18, 0, TAU);
    ctx.fill();
  } else if (kind === 'splitter') {
    ctx.rotate(enemy.phase * 0.3);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.5);
    ctx.lineTo(0, r * 0.5);
    ctx.stroke();
  } else {
    // carrier: a heavy hexagon with a bright core.
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + Math.PI / 6;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, game) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Score, dead centre at the top, big enough to read at a glance.
  ctx.save();
  ctx.shadowColor = '#5df2ff';
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), FIELD.width / 2, 52);
  ctx.restore();
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 74);

  // Lives, top left, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < game.lives; i += 1) {
    drawShip(ctx, 44 + i * 30, 52, 0, 0.62, COLORS.player, COLORS.player);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, game.wave)}`, FIELD.width - 24, 40);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`BEST ${String(game.best).padStart(6, '0')}`, FIELD.width - 24, 62);

  // Combo, under the score, only while it is alive.
  if (game.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc94d';
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${game.combo}`, FIELD.width / 2, 104);
  }

  // Forge meter, bottom centre: fill it with embers, then fire the Nova.
  const meterW = 320;
  const meterX = (FIELD.width - meterW) / 2;
  const meterY = FIELD.height - 30;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FORGE', meterX, meterY - 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  roundRect(ctx, meterX + 58, meterY - 20, meterW - 58, 12, 6);
  ctx.fill();
  const fillW = (meterW - 58) * game.forge;
  const forgeGrad = ctx.createLinearGradient(meterX + 58, 0, meterX + meterW, 0);
  forgeGrad.addColorStop(0, '#ff9d2e');
  forgeGrad.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = forgeGrad;
  if (fillW > 0) {
    roundRect(ctx, meterX + 58, meterY - 20, Math.max(6, fillW), 12, 6);
    ctx.fill();
  }
  if (game.forge >= 1) {
    ctx.save();
    ctx.shadowColor = '#ffe9a8';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    const pulse = 0.7 + 0.3 * Math.sin(game.time * 6);
    ctx.globalAlpha = pulse;
    ctx.fillText('NOVA READY — press X / click', FIELD.width - 24, meterY - 6);
    ctx.restore();
  }
  if (game.shield) {
    ctx.fillStyle = '#8ef7ff';
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SHIELD', 24, FIELD.height - 14);
  }
  if (game.power.kind) {
    ctx.fillStyle = COLORS.shard;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `${game.power.kind === 'spread' ? 'SPREAD SHOT' : 'RAPID FIRE'} ${Math.ceil(game.power.time)}s`,
      24, FIELD.height - 34,
    );
  }
}

function drawTitle(ctx, game) {
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#5df2ff';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#eafcff';
  ctx.font = '800 92px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STARFORGE', FIELD.width / 2, 300);
  ctx.restore();
  ctx.fillStyle = '#ffc94d';
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('NEON SALVAGE RUN', FIELD.width / 2, 344);
  ctx.fillStyle = COLORS.text;
  ctx.font = '400 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Blast the swarm. Catch the embers. Fill the forge — then unleash the Nova.', FIELD.width / 2, 420);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '400 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Move: arrows / WASD / mouse      Fire: automatic      Nova: X or click (when the forge is full)', FIELD.width / 2, 462);
  ctx.fillText('Graze enemy fire for bonus forge. Chain kills to raise your combo.', FIELD.width / 2, 492);
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#eafcff';
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 570);
  ctx.globalAlpha = 1;
  if (game.best > 0) {
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, FIELD.width / 2, 620);
  }
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(5, 2, 16, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#ff5d73';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ff8ba0';
  ctx.font = '800 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 300);
  ctx.restore();
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 372);
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), FIELD.width / 2, 448);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '400 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Reached wave ${Math.max(1, game.wave)}  ·  ${game.kills} ships destroyed`, FIELD.width / 2, 496);
  ctx.fillText(`Best score  ${String(game.best).padStart(6, '0')}`, FIELD.width / 2, 530);
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#eafcff';
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY AGAIN', FIELD.width / 2, 610);
  ctx.globalAlpha = 1;
}

/** Draw one frame. `screen` is the overlay: title, play, over or paused. */
export function render(ctx, game, screen) {
  ctx.save();
  // Screen shake: a deterministic wobble from the clock, scaled by impact.
  if (game.shake > 0.01) {
    const mag = game.shake * 9;
    const ox = Math.sin(game.time * 91.7) * mag;
    const oy = Math.cos(game.time * 113.3) * mag;
    ctx.translate(ox, oy);
  }
  drawBackground(ctx, game.time);

  // Ember shards, glowing diamonds.
  for (const shard of game.shards) {
    const blink = shard.life < 1.2 ? 0.4 + 0.6 * Math.abs(Math.sin(game.time * 10)) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(shard.x, shard.y);
    ctx.rotate(game.time * 2 + shard.x);
    ctx.shadowColor = COLORS.shard;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.shard;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Power-ups: a ringed capsule with a letter.
  for (const powerup of game.powerups) {
    ctx.save();
    ctx.translate(powerup.x, powerup.y);
    ctx.shadowColor = '#8ef7ff';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#8ef7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, powerup.radius, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(142, 247, 255, 0.2)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafcff';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(powerup.kind === 'spread' ? 'S' : powerup.kind === 'shield' ? 'H' : 'R', 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  // Enemies.
  for (const enemy of game.enemies) drawEnemyShape(ctx, enemy);

  // Bullets: yours cyan, theirs pink.
  for (const bullet of game.bullets) {
    ctx.save();
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const bullet of game.enemyBullets) {
    ctx.save();
    ctx.shadowColor = COLORS.enemyBullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.enemyBullet;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // The player ship, blinking while invulnerable.
  if (game.player.alive && (game.player.invulnerable <= 0 || Math.floor(game.time * 12) % 2 === 0)) {
    drawShip(ctx, game.player.x, game.player.y, game.player.tilt, 1, COLORS.player, COLORS.player);
    if (game.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(142, 247, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(game.player.x, game.player.y, 26 + Math.sin(game.time * 4) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Particles and floating score text.
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const popup of game.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.fillStyle = popup.color;
    ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  }

  // The wave banner, fading in and out over the action.
  if (game.bannerTimer > 0 && screen === 'play') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.bannerTimer * 1.4);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#5df2ff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#eafcff';
    ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(game.banner, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.restore();
  }

  ctx.restore();

  // HUD and screens sit above the shake.
  if (screen === 'title') drawTitle(ctx, game);
  if (screen === 'over') drawGameOver(ctx, game);
  if (screen === 'play' || screen === 'paused') drawHud(ctx, game);
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(5, 2, 16, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '400 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 44);
  }

  // Nova flash washes the whole frame white for a beat.
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${game.flash * 0.55})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}
