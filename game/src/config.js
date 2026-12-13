// 《余烬棋盘》 Ember Board — configuration: board, terrain, unit types.
// Plain ES module, no dependencies, no network.
export const TILE = 84;
export const COLS = 8;
export const ROWS = 6;
export const BOARD_X = 44;
export const BOARD_Y = 100;
export const W = 1280;
export const H = 720;

// Terrain ids: plain, forest (+2 defence for the unit standing on it),
// high (attacks from here reach +1 range), water (impassable).
export const TERRAIN = {
  plain: { name: '平原', def: 0, rangeBonus: 0, pass: true },
  forest: { name: '森林', def: 2, rangeBonus: 0, pass: true },
  high: { name: '高地', def: 0, rangeBonus: 1, pass: true },
  water: { name: '水面', def: 0, rangeBonus: 0, pass: false },
};

// Hand-designed 8x6 map, rows top (enemy side) to bottom (player side).
// p = plain, f = forest, h = high ground, w = water. Exactly 8 per row.
export const MAP_ROWS = [
  'pfphfppp',
  'ppwwpppf',
  'phppfpwp',
  'ppfpphpp',
  'fppwwppf',
  'ppphppfp',
];

const TERRAIN_LETTER = { p: 'plain', f: 'forest', h: 'high', w: 'water' };
export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return 'water';
  return TERRAIN_LETTER[MAP_ROWS[y][x]] ?? 'plain';
}

// Unit types. shape is drawn as a glyph + silhouette so units are
// distinguishable by shape and colour, not colour alone.
export const UNIT_TYPES = {
  knight: {
    name: '骑士', glyph: '剑', shape: 'shield',
    hp: 38, move: 3, range: 1, dmg: 9,
    skill: { name: '冲锋', desc: '冲向 4 格内敌军，相邻并造成 +4 伤害', cd: 2, range: 4 },
  },
  archer: {
    name: '弓手', glyph: '弓', shape: 'bow',
    hp: 26, move: 3, range: 3, dmg: 6,
    skill: { name: '连珠', desc: '对射程内敌军连续射击两次', cd: 2, range: 3 },
  },
  mage: {
    name: '法师', glyph: '法', shape: 'star',
    hp: 22, move: 2, range: 2, dmg: 9,
    skill: { name: '火球', desc: '轰击 3 格内一点，3x3 内敌军受 7 伤害', cd: 3, range: 3 },
  },
  cleric: {
    name: '牧师', glyph: '治', shape: 'cross',
    hp: 24, move: 3, range: 2, dmg: 4,
    skill: { name: '治疗', desc: '为 3 格内友军恢复 14 生命', cd: 2, range: 3 },
  },
  grunt: {
    name: '兵卒', glyph: '兵', shape: 'square',
    hp: 24, move: 3, range: 1, dmg: 5,
    skill: null,
  },
  bowman: {
    name: '射手', glyph: '射', shape: 'diamond',
    hp: 17, move: 2, range: 3, dmg: 4,
    skill: null,
  },
  warlock: {
    name: '术士', glyph: '术', shape: 'pentagon',
    hp: 19, move: 2, range: 2, dmg: 7,
    skill: null,
  },
};

export const PLAYER_SQUAD = [
  { kind: 'knight', x: 1, y: 5 },
  { kind: 'cleric', x: 2, y: 5 },
  { kind: 'archer', x: 4, y: 5 },
  { kind: 'mage', x: 6, y: 5 },
];

export const ENEMY_WAVE_1 = [
  { kind: 'grunt', x: 1, y: 0 },
  { kind: 'grunt', x: 4, y: 0 },
  { kind: 'grunt', x: 6, y: 0 },
  { kind: 'bowman', x: 2, y: 1 },
  { kind: 'warlock', x: 5, y: 1 },
];

export const ENEMY_WAVE_2 = [
  { kind: 'grunt', x: 0, y: 0 },
  { kind: 'grunt', x: 7, y: 0 },
  { kind: 'bowman', x: 3, y: 0 },
];

export const COLORS = {
  bg: '#171e2e',
  panel: '#202a40',
  panelEdge: '#33415e',
  boardEdge: '#0f1524',
  tileA: '#5d7046',
  tileB: '#54663f',
  forest: '#2c6b35',
  forestTree: '#1d4d24',
  high: '#c9a35f',
  highMark: '#8a6d2f',
  water: '#2b6cb0',
  waterWave: '#63a4dd',
  player: '#3b82f6',
  playerLight: '#93c5fd',
  playerDark: '#1d4ed8',
  enemy: '#ef4444',
  enemyLight: '#fca5a5',
  enemyDark: '#b91c1c',
  move: '#38bdf8',
  attack: '#f87171',
  skill: '#c084fc',
  gold: '#fbbf24',
  text: '#f1f5f9',
  muted: '#94a3b8',
  hp: '#4ade80',
  hpLow: '#f87171',
};
