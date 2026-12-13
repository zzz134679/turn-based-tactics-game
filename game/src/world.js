// world.js — the battle rules: units, terrain, ranges, combat, skills, AI.
// Pure logic on a plain state object; rendering and input live elsewhere.
import { COLS, ROWS, UNIT_TYPES, PLAYER_SQUAD, ENEMY_WAVE_1, ENEMY_WAVE_2, terrainAt, TERRAIN } from './config.js';

let nextId = 1;

export function makeUnit(side, kind, x, y) {
  const t = UNIT_TYPES[kind];
  return {
    id: nextId++,
    side, kind,
    name: t.name, glyph: t.glyph, shape: t.shape,
    x, y,
    hp: t.hp, maxHp: t.hp,
    move: t.move, range: t.range, dmg: t.dmg,
    skill: t.skill ? { ...t.skill, cdLeft: 0 } : null,
    moved: false, acted: false, alive: true,
    // animation state (render reads these)
    px: x, py: y, flash: 0, dead: 0,
  };
}

export function createWorld(seed) {
  nextId = 1;
  const units = [];
  for (const s of PLAYER_SQUAD) units.push(makeUnit('player', s.kind, s.x, s.y));
  for (const s of ENEMY_WAVE_1) units.push(makeUnit('enemy', s.kind, s.x, s.y));
  return {
    seed,
    round: 1,
    wave: 1,
    phase: 'player', // 'player' | 'enemy' | 'won' | 'lost'
    units,
    score: 0,
    kills: 0,
    damageDealt: 0,
    log: ['第 1 回合：我方行动。点击我方单位查看移动与攻击范围。'],
  };
}

export function unitAt(world, x, y) {
  return world.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
}

export function aliveUnits(world, side) {
  return world.units.filter((u) => u.alive && u.side === side);
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

// Defence from the tile the defender stands on.
export function defenceOf(x, y) {
  return TERRAIN[terrainAt(x, y)].def;
}

// Attack range from the tile the attacker stands on (high ground +1).
export function rangeOf(unit) {
  return unit.range + TERRAIN[terrainAt(unit.x, unit.y)].rangeBonus;
}

// BFS move range: passable, unoccupied tiles within `move` steps.
// Water is impassable; units block movement.
export function moveRange(world, unit) {
  const seen = new Map();
  const key = (x, y) => `${x},${y}`;
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  seen.set(key(unit.x, unit.y), 0);
  const out = [];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.d > 0) out.push({ x: cur.x, y: cur.y, d: cur.d });
    if (cur.d >= unit.move) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (!TERRAIN[terrainAt(nx, ny)].pass) continue;
      if (unitAt(world, nx, ny)) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.set(k, cur.d + 1);
      queue.push({ x: nx, y: ny, d: cur.d + 1 });
    }
  }
  return out;
}

// Enemy tiles this unit could attack from where it stands now.
export function attackTargets(world, unit) {
  const r = rangeOf(unit);
  return aliveUnits(world, unit.side === 'player' ? 'enemy' : 'player')
    .filter((e) => manhattan(unit.x, unit.y, e.x, e.y) <= r);
}

// Tiles this unit could attack from a hypothetical position (used to
// decide whether a move tile puts an enemy in range).
export function targetsFrom(world, unit, x, y) {
  const r = unit.range + TERRAIN[terrainAt(x, y)].rangeBonus;
  return aliveUnits(world, unit.side === 'player' ? 'enemy' : 'player')
    .filter((e) => manhattan(x, y, e.x, e.y) <= r);
}

export function canAct(unit) {
  return unit.alive && !unit.acted;
}

export function moveUnit(world, unit, x, y) {
  unit.x = x;
  unit.y = y;
  unit.px = x;
  unit.py = y;
  unit.moved = true;
}

// Damage after terrain defence; returns the damage actually dealt.
export function damageUnit(world, target, raw) {
  const dealt = Math.max(1, raw - defenceOf(target.x, target.y));
  target.hp -= dealt;
  target.flash = 1;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    target.dead = 1;
  }
  return dealt;
}

export function attackUnit(world, attacker, target) {
  const dealt = damageUnit(world, target, attacker.dmg);
  attacker.acted = true;
  world.damageDealt += dealt;
  world.score += dealt;
  if (!target.alive) {
    world.kills += 1;
    world.score += 50;
    world.log.push(`${attacker.name} 击倒了 ${target.name}！(+50)`);
  } else {
    world.log.push(`${attacker.name} 攻击 ${target.name}，造成 ${dealt} 点伤害`);
  }
  return dealt;
}

// Skill targeting: returns { kind: 'enemy'|'ally'|'tile', targets: [...] }
// for the unit's skill from its current tile.
export function skillTargets(world, unit) {
  if (!unit.skill || unit.skill.cdLeft > 0) return { kind: 'none', targets: [] };
  const r = unit.skill.range;
  if (unit.kind === 'knight') {
    // Charge: an enemy within 4 tiles.
    return {
      kind: 'enemy',
      targets: aliveUnits(world, 'enemy').filter((e) => manhattan(unit.x, unit.y, e.x, e.y) <= r && manhattan(unit.x, unit.y, e.x, e.y) > 1),
    };
  }
  if (unit.kind === 'archer') {
    return { kind: 'enemy', targets: attackTargets(world, unit) };
  }
  if (unit.kind === 'mage') {
    // Fireball: any tile within 3.
    const tiles = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (manhattan(unit.x, unit.y, x, y) <= r && TERRAIN[terrainAt(x, y)].pass) tiles.push({ x, y });
      }
    }
    return { kind: 'tile', targets: tiles };
  }
  if (unit.kind === 'cleric') {
    return {
      kind: 'ally',
      targets: aliveUnits(world, 'player').filter((a) => a !== unit && a.hp < a.maxHp && manhattan(unit.x, unit.y, a.x, a.y) <= r),
    };
  }
  return { kind: 'none', targets: [] };
}

// Resolve a skill. `target` is a unit (knight/archer/cleric) or a tile
// {x,y} (mage). Returns a list of {unit, amount, kind} effects for the
// renderer (floaters / particles).
export function useSkill(world, unit, target) {
  const effects = [];
  unit.skill.cdLeft = unit.skill.cd;
  unit.acted = true;
  if (unit.kind === 'knight') {
    // Dash to a free tile adjacent to the target, then strike for +4.
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }))
      .filter((t) => t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS
        && TERRAIN[terrainAt(t.x, t.y)].pass && !unitAt(world, t.x, t.y));
    spots.sort((a, b) => manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y));
    if (spots[0]) {
      unit.x = spots[0].x;
      unit.y = spots[0].y;
      unit.px = spots[0].x;
      unit.py = spots[0].y;
    }
    unit.moved = true;
    const dealt = damageUnit(world, target, unit.dmg + 4);
    effects.push({ unit: target, amount: dealt, kind: 'hit' });
    world.damageDealt += dealt;
    world.score += dealt;
    if (!target.alive) {
      world.kills += 1;
      world.score += 50;
      world.log.push(`骑士冲锋，击倒了 ${target.name}！(+50)`);
    } else {
      world.log.push(`骑士冲锋命中 ${target.name}，造成 ${dealt} 点伤害`);
    }
  } else if (unit.kind === 'archer') {
    for (let i = 0; i < 2; i++) {
      if (!target.alive) break;
      const dealt = damageUnit(world, target, unit.dmg);
      effects.push({ unit: target, amount: dealt, kind: 'hit' });
      world.damageDealt += dealt;
      world.score += dealt;
    }
    if (!target.alive) {
      world.kills += 1;
      world.score += 50;
      world.log.push(`弓手连珠射倒了 ${target.name}！(+50)`);
    } else {
      world.log.push(`弓手连珠两箭命中 ${target.name}`);
    }
  } else if (unit.kind === 'mage') {
    const victims = aliveUnits(world, 'enemy')
      .filter((e) => Math.abs(e.x - target.x) <= 1 && Math.abs(e.y - target.y) <= 1);
    for (const v of victims) {
      const dealt = damageUnit(world, v, 7);
      effects.push({ unit: v, amount: dealt, kind: 'fire' });
      world.damageDealt += dealt;
      world.score += dealt;
      if (!v.alive) {
        world.kills += 1;
        world.score += 50;
      }
    }
    world.log.push(victims.length
      ? `法师火球轰中 ${victims.length} 名敌军`
      : '法师火球落空');
  } else if (unit.kind === 'cleric') {
    const healed = Math.min(14, target.maxHp - target.hp);
    target.hp += healed;
    effects.push({ unit: target, amount: healed, kind: 'heal' });
    world.log.push(`牧师为 ${target.name} 恢复 ${healed} 点生命`);
  }
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
  return effects;
}

export function startPlayerTurn(world) {
  world.phase = 'player';
  for (const u of aliveUnits(world, 'player')) {
    u.moved = false;
    u.acted = false;
    if (u.skill && u.skill.cdLeft > 0) u.skill.cdLeft -= 1;
  }
  world.log.push(`第 ${world.round} 回合：我方行动`);
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

export function startEnemyTurn(world) {
  world.phase = 'enemy';
  for (const u of aliveUnits(world, 'enemy')) {
    u.moved = false;
    u.acted = false;
  }
  world.log.push(`第 ${world.round} 回合：敌方行动`);
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

// After any kill, check waves / victory. Returns 'wave2' | 'won' | null.
export function checkWaves(world) {
  if (aliveUnits(world, 'enemy').length > 0) return null;
  if (world.wave === 1) {
    world.wave = 2;
    for (const s of ENEMY_WAVE_2) world.units.push(makeUnit('enemy', s.kind, s.x, s.y));
    world.log.push('敌方援军从北侧赶到！第二波来袭');
    return 'wave2';
  }
  world.phase = 'won';
  const survivors = aliveUnits(world, 'player').length;
  world.score += 200 + survivors * 25;
  world.log.push(`胜利！剩余 ${survivors} 名队员，奖励 +${200 + survivors * 25}`);
  return 'won';
}

export function checkDefeat(world) {
  if (aliveUnits(world, 'player').length === 0) {
    world.phase = 'lost';
    world.log.push('我方全军覆没……');
    return true;
  }
  return false;
}

export function endPlayerTurn(world) {
  startEnemyTurn(world);
}

export function endEnemyTurn(world) {
  world.round += 1;
  startPlayerTurn(world);
}

// Rating from rounds used and survivors: S needs a fast clean win.
export function rating(world) {
  const survivors = aliveUnits(world, 'player').length;
  if (world.round <= 6 && survivors === 4) return 'S';
  if (world.round <= 8 && survivors >= 3) return 'A';
  if (survivors >= 2) return 'B';
  return 'C';
}

// ---- AI: one enemy's turn, as a list of steps the renderer plays out.
// Each step: { type: 'move', to } | { type: 'attack', target } | { type: 'wait' }
export function planEnemyTurn(world, unit) {
  const steps = [];
  if (!unit.alive) return steps;
  const foes = aliveUnits(world, 'player');
  if (!foes.length) return steps;
  // In range already? Attack the weakest foe in range.
  let targets = attackTargets(world, unit);
  if (targets.length) {
    targets.sort((a, b) => a.hp - b.hp);
    steps.push({ type: 'attack', target: targets[0] });
    return steps;
  }
  // Walk toward the nearest foe: BFS from the unit, pick the reachable
  // tile that minimises distance to any foe (and lets it attack).
  const reach = moveRange(world, unit);
  if (!reach.length) {
    steps.push({ type: 'wait' });
    return steps;
  }
  let best = null;
  let bestScore = Infinity;
  for (const tile of reach) {
    const d = Math.min(...foes.map((f) => manhattan(tile.x, tile.y, f.x, f.y)));
    const canHit = targetsFrom(world, unit, tile.x, tile.y).length > 0;
    const score = d * 10 - (canHit ? 5 : 0) + tile.d;
    if (score < bestScore) {
      bestScore = score;
      best = tile;
    }
  }
  if (best) {
    steps.push({ type: 'move', to: best });
    const after = targetsFrom(world, unit, best.x, best.y);
    if (after.length) {
      after.sort((a, b) => a.hp - b.hp);
      steps.push({ type: 'attack', target: after[0], from: best });
    }
  }
  return steps;
}
