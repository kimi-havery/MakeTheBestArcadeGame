// STARFORGE tuning: every number the game balances on lives here, so a
// single file says how fast, how hard and how generous the game is.
export const FIELD = { width: 1280, height: 800 };

export const PLAYER = {
  x: FIELD.width / 2,
  y: FIELD.height - 80,
  radius: 14,
  speed: 430,
  fireInterval: 0.14,
  bulletSpeed: 660,
  bulletRadius: 4,
  startLives: 3,
  invulnerableSeconds: 2.0,
  magnetRadius: 110,
  collectRadius: 28,
};

export const FORGE = {
  // One ember shard fills this much of the meter; a full meter arms the Nova.
  shardFill: 0.09,
  grazeFill: 0.02,
  novaDamage: 6,
  novaScorePerKill: 100,
};

export const COMBO = {
  windowSeconds: 3.0,
  maxLevel: 10,
  // Each combo level adds this much to a kill's score (level 5 = +50%).
  perLevelBonus: 0.1,
};

// Enemy kinds: speed, hit points, score, radius, colour and behaviour.
export const ENEMIES = {
  dart: { speed: 205, hp: 1, score: 100, radius: 13, color: '#ff5d73', shards: 1 },
  weaver: { speed: 155, hp: 2, score: 150, radius: 15, color: '#ffb02e', shards: 1 },
  gunner: { speed: 105, hp: 3, score: 250, radius: 17, color: '#c86bff', shards: 2 },
  splitter: { speed: 145, hp: 2, score: 200, radius: 16, color: '#3ee6c4', shards: 1 },
  carrier: { speed: 62, hp: 9, score: 500, radius: 26, color: '#ff8ad8', shards: 4 },
};

export const WAVES = {
  // Wave n fields this many ships; the spawn gap shrinks as waves rise.
  count: (n) => 8 + 3 * n,
  gap: (n) => Math.max(0.28, 0.85 - 0.05 * n),
  speedBonus: (n) => 7 * (n - 1),
  clearBonus: (n) => 250 * n,
  // Which kinds may appear, by wave: darts first, then weavers, gunners,
  // splitters, and carriers from wave 4 on.
  kinds: (n) => {
    const kinds = ['dart'];
    if (n >= 2) kinds.push('weaver');
    if (n >= 3) kinds.push('gunner');
    if (n >= 4) kinds.push('splitter');
    if (n >= 5) kinds.push('carrier');
    return kinds;
  },
};

export const SHARD = {
  fallSpeed: 95,
  lifeSeconds: 5.0,
  magnetSpeed: 420,
  score: 50,
};

export const GRAZE = { radius: 46, score: 25 };

export const COLORS = {
  bgTop: '#070312',
  bgBottom: '#12082e',
  player: '#5df2ff',
  playerCore: '#eafcff',
  bullet: '#8ef7ff',
  enemyBullet: '#ff7ab8',
  shard: '#ffc94d',
  text: '#f2f6ff',
  dimText: '#9aa7c7',
  nova: '#ffe9a8',
};
