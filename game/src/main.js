// main.js — game flow for 《余烬棋盘》: selection, turns, AI, animation.
// Wires world.js (rules) + render.js (drawing) + input.js (events) together.
import { COLS, ROWS, BOARD_X, BOARD_Y, TILE, W, H } from './config.js';
import {
  createWorld, unitAt, aliveUnits, moveRange, attackTargets, skillTargets,
  moveUnit, attackUnit, useSkill, startPlayerTurn, endPlayerTurn, endEnemyTurn,
  checkWaves, checkDefeat, rating, planEnemyTurn, manhattan,
} from './world.js';
import { draw, uiHit, END_TURN_RECT, SKILL_RECT } from './render.js';
import { attachInput, tileFromPoint } from './input.js';
import { Sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? Date.now() % 2147483647) || 1;
const sfx = new Sfx();

let world = createWorld(seed);

const ui = {
  phase: 'player',
  selected: null,
  armedSkill: null,
  hover: null,
  moveTiles: null,
  attackTiles: null,
  skillTiles: null,
  aoeTiles: null,
  banner: { text: '第 1 回合', sub: '我方行动', t: 0 },
  floaters: [],
  particles: [],
  projectiles: [],
  shake: 0,
  aiBusy: false,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function tileCenter(x, y) {
  return { x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 };
}

function addFloater(x, y, amount, kind) {
  ui.floaters.push({ x, y, amount, kind, t: 0, life: 1.1 });
}

function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 160;
    ui.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 2 + Math.random() * 3, color, t: 0, life: 0.5 + Math.random() * 0.4,
    });
  }
}

function refreshHighlights() {
  ui.moveTiles = null;
  ui.attackTiles = null;
  ui.skillTiles = null;
  ui.aoeTiles = null;
  const u = ui.selected;
  if (!u || !u.alive || world.phase !== 'player' || ui.aiBusy) return;
  if (ui.armedSkill === u) {
    const st = skillTargets(world, u);
    if (st.kind === 'enemy' || st.kind === 'ally') {
      ui.skillTiles = st.targets.map((t) => ({ x: t.x, y: t.y }));
    } else if (st.kind === 'tile') {
      ui.skillTiles = st.targets;
    }
    return;
  }
  if (!u.moved) ui.moveTiles = moveRange(world, u);
  if (!u.acted) {
    const targets = attackTargets(world, u);
    ui.attackTiles = targets.map((t) => ({ x: t.x, y: t.y }));
  }
}

function select(unit) {
  ui.selected = unit;
  ui.armedSkill = null;
  sfx.ensure();
  sfx.select();
  refreshHighlights();
}

function deselect() {
  ui.selected = null;
  ui.armedSkill = null;
  refreshHighlights();
}

function showBanner(text, sub = '') {
  ui.banner = { text, sub, t: 0 };
}

function spawnProjectile(fromX, fromY, toX, toY, color, radius, onArrive) {
  const a = tileCenter(fromX, fromY);
  const b = tileCenter(toX, toY);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = 620;
  ui.projectiles.push({
    x: a.x, y: a.y,
    vx: (dx / dist) * speed, vy: (dy / dist) * speed,
    r: radius, color, tx: b.x, ty: b.y, dist, travelled: 0, onArrive,
  });
}

function doAttack(attacker, target) {
  const isRanged = manhattan(attacker.x, attacker.y, target.x, target.y) > 1;
  const finish = () => {
    const dealt = attackUnit(world, attacker, target);
    const c = tileCenter(target.x, target.y);
    addFloater(target.x, target.y, dealt, 'hit');
    burst(c.x, c.y, attacker.side === 'player' ? '#93c5fd' : '#fca5a5', target.alive ? 10 : 22);
    sfx.hit();
    if (!target.alive) {
      sfx.kill();
      ui.shake = 7;
      checkWaves(world);
      checkDefeat(world);
    }
    afterAction();
  };
  if (isRanged) {
    const color = attacker.kind === 'mage' || attacker.kind === 'warlock' ? '#fb923c' : '#e2e8f0';
    spawnProjectile(attacker.x, attacker.y, target.x, target.y, color, attacker.kind === 'mage' ? 9 : 5, finish);
  } else {
    // Melee lunge: step toward the target and back.
    const ox = attacker.px;
    const oy = attacker.py;
    attacker.px = attacker.x + (target.x - attacker.x) * 0.35;
    attacker.py = attacker.y + (target.y - attacker.y) * 0.35;
    setTimeout(() => {
      attacker.px = ox;
      attacker.py = oy;
      finish();
    }, 130);
  }
}

function doSkill(unit, target) {
  const kind = unit.kind;
  sfx.ensure();
  if (kind === 'mage') {
    sfx.fire();
    const c = tileCenter(target.x, target.y);
    spawnProjectile(unit.x, unit.y, target.x, target.y, '#fb923c', 10, () => {
      burst(c.x, c.y, '#fb923c', 26);
      burst(c.x, c.y, '#fde68a', 14);
      ui.shake = 6;
      const effects = useSkill(world, unit, target);
      for (const e of effects) addFloater(e.unit.x, e.unit.y, e.amount, e.kind);
      if (effects.some((e) => !e.unit.alive)) sfx.kill();
      checkWaves(world);
      checkDefeat(world);
      afterAction();
    });
    return;
  }
  if (kind === 'knight') {
    const from = { x: unit.x, y: unit.y };
    const effects = useSkill(world, unit, target);
    // Animate the dash: the unit's tile already changed in useSkill.
    unit.px = from.x;
    unit.py = from.y;
    sfx.hit();
    setTimeout(() => {
      const c = tileCenter(target.x, target.y);
      burst(c.x, c.y, '#93c5fd', 18);
      for (const e of effects) addFloater(e.unit.x, e.unit.y, e.amount, e.kind);
      if (!target.alive) {
        sfx.kill();
        ui.shake = 7;
      }
      checkWaves(world);
      checkDefeat(world);
      afterAction();
    }, 260);
    return;
  }
  if (kind === 'archer') {
    const shoot = () => {
      spawnProjectile(unit.x, unit.y, target.x, target.y, '#e2e8f0', 5, () => {
        const c = tileCenter(target.x, target.y);
        burst(c.x, c.y, '#e2e8f0', 8);
        sfx.hit();
      });
    };
    // Resolve the double shot through the rules, then show two arrows.
    const effects = useSkill(world, unit, target);
    shoot();
    setTimeout(shoot, 220);
    setTimeout(() => {
      for (const e of effects) addFloater(e.unit.x, e.unit.y, e.amount, e.kind);
      if (!target.alive) {
        sfx.kill();
        ui.shake = 6;
      }
      checkWaves(world);
      checkDefeat(world);
      afterAction();
    }, 480);
    return;
  }
  if (kind === 'cleric') {
    const effects = useSkill(world, unit, target);
    sfx.heal();
    const c = tileCenter(target.x, target.y);
    burst(c.x, c.y, '#4ade80', 16);
    for (const e of effects) addFloater(e.unit.x, e.unit.y, e.amount, e.kind);
    afterAction();
  }
}

function afterAction() {
  if (world.phase === 'won') {
    ui.phase = 'won';
    sfx.win();
    deselect();
    return;
  }
  if (world.phase === 'lost') {
    ui.phase = 'lost';
    sfx.lose();
    deselect();
    return;
  }
  refreshHighlights();
}

function onTileClick(tile) {
  if (!tile) {
    deselect();
    return;
  }
  const u = ui.selected;
  const clicked = unitAt(world, tile.x, tile.y);
  // Skill targeting first.
  if (u && ui.armedSkill === u && !u.acted) {
    const st = skillTargets(world, u);
    if (u.kind === 'mage' && st.kind === 'tile') {
      const ok = st.targets.some((t) => t.x === tile.x && t.y === tile.y);
      if (ok) {
        ui.armedSkill = null;
        doSkill(u, tile);
        return;
      }
    } else if ((st.kind === 'enemy' || st.kind === 'ally') && clicked) {
      const ok = st.targets.some((t) => t.id === clicked.id);
      if (ok) {
        ui.armedSkill = null;
        doSkill(u, clicked);
        return;
      }
    }
    deselect();
    return;
  }
  // Attack: an enemy inside the highlighted attack tiles.
  if (u && !u.acted && clicked && clicked.side === 'enemy') {
    const inRange = attackTargets(world, u).some((t) => t.id === clicked.id);
    if (inRange) {
      doAttack(u, clicked);
      return;
    }
    select(clicked);
    return;
  }
  // Move: an empty highlighted tile.
  if (u && !u.moved && !clicked && ui.moveTiles) {
    const ok = ui.moveTiles.some((t) => t.x === tile.x && t.y === tile.y);
    if (ok) {
      moveUnit(world, u, tile.x, tile.y);
      sfx.move();
      refreshHighlights();
      return;
    }
  }
  // Otherwise (re)select.
  if (clicked) select(clicked);
  else deselect();
}

async function runEnemyTurn() {
  ui.aiBusy = true;
  ui.phase = 'enemy';
  deselect();
  showBanner('敌方行动', `第 ${world.round} 回合`);
  sfx.turn();
  await sleep(650);
  for (const enemy of aliveUnits(world, 'enemy')) {
    if (world.phase === 'lost' || world.phase === 'won') break;
    const steps = planEnemyTurn(world, enemy);
    for (const step of steps) {
      if (step.type === 'move') {
        moveUnit(world, enemy, step.to.x, step.to.y);
        sfx.move();
        await sleep(480);
      } else if (step.type === 'attack') {
        const target = step.target;
        if (!target.alive) continue;
        const isRanged = manhattan(enemy.x, enemy.y, target.x, target.y) > 1;
        const done = new Promise((resolve) => {
          if (isRanged) {
            const color = enemy.kind === 'warlock' ? '#fb923c' : '#e2e8f0';
            spawnProjectile(enemy.x, enemy.y, target.x, target.y, color, 6, () => {
              const dealt = attackUnit(world, enemy, target);
              const c = tileCenter(target.x, target.y);
              addFloater(target.x, target.y, dealt, 'hit');
              burst(c.x, c.y, '#fca5a5', 10);
              sfx.hit();
              if (!target.alive) sfx.kill();
              resolve();
            });
          } else {
            const ox = enemy.px;
            const oy = enemy.py;
            enemy.px = enemy.x + (target.x - enemy.x) * 0.35;
            enemy.py = enemy.y + (target.y - enemy.y) * 0.35;
            setTimeout(() => {
              enemy.px = ox;
              enemy.py = oy;
              const dealt = attackUnit(world, enemy, target);
              const c = tileCenter(target.x, target.y);
              addFloater(target.x, target.y, dealt, 'hit');
              burst(c.x, c.y, '#fca5a5', 10);
              sfx.hit();
              if (!target.alive) sfx.kill();
              resolve();
            }, 140);
          }
        });
        await done;
        await sleep(320);
        if (checkDefeat(world)) break;
      }
    }
    if (checkDefeat(world)) break;
  }
  ui.aiBusy = false;
  if (world.phase === 'won' || world.phase === 'lost') {
    ui.phase = world.phase;
    if (world.phase === 'won') sfx.win();
    else sfx.lose();
    return;
  }
  endEnemyTurn(world);
  ui.phase = 'player';
  showBanner(`第 ${world.round} 回合`, '我方行动');
  sfx.turn();
}

function endTurn() {
  if (world.phase !== 'player' || ui.aiBusy) return;
  endPlayerTurn(world);
  void runEnemyTurn();
}

function restart() {
  world = createWorld(seed);
  ui.selected = null;
  ui.armedSkill = null;
  ui.hover = null;
  ui.floaters = [];
  ui.particles = [];
  ui.projectiles = [];
  ui.shake = 0;
  ui.aiBusy = false;
  ui.phase = 'player';
  showBanner('第 1 回合', '我方行动');
  refreshHighlights();
}

function onClick(x, y) {
  sfx.ensure();
  if (world.phase === 'won' || world.phase === 'lost') {
    const hit = uiHit(x, y, ui);
    if (hit && hit.kind === 'restart') restart();
    return;
  }
  if (world.phase !== 'player' || ui.aiBusy) return;
  const hit = uiHit(x, y, ui);
  if (hit) {
    if (hit.kind === 'endturn') {
      sfx.click();
      endTurn();
    } else if (hit.kind === 'skill' && ui.selected) {
      const u = ui.selected;
      if (u.skill && u.skill.cdLeft <= 0 && !u.acted) {
        sfx.click();
        ui.armedSkill = ui.armedSkill === u ? null : u;
        refreshHighlights();
      }
    }
    return;
  }
  const tile = tileFromPoint(x, y);
  onTileClick(tile);
}

function onHover(x, y) {
  ui.hover = x === null ? null : { x, y };
  // Fireball AoE preview follows the hovered tile while armed.
  if (ui.selected && ui.armedSkill === ui.selected && ui.selected.kind === 'mage' && ui.hover) {
    const st = skillTargets(world, ui.selected);
    const ok = st.targets.some((t) => t.x === ui.hover.x && t.y === ui.hover.y);
    ui.aoeTiles = ok
      ? Array.from({ length: 9 }, (_, i) => ({ x: ui.hover.x + (i % 3) - 1, y: ui.hover.y + Math.floor(i / 3) - 1 }))
        .filter((t) => t.x >= 0 && t.x < COLS && t.y >= 0 && t.y < ROWS)
      : null;
  } else {
    ui.aoeTiles = null;
  }
}

function onKey(key) {
  sfx.ensure();
  if (key === 'm') {
    sfx.muted = !sfx.muted;
    return;
  }
  if (key === 'r' && (world.phase === 'won' || world.phase === 'lost')) {
    restart();
    return;
  }
  if (key === 'escape') {
    deselect();
    return;
  }
  if (key === 'space') endTurn();
}

attachInput(canvas, { onClick, onHover, onKey });

// ---- test / screenshot hooks (read-only state + pixel geometry) ----
window.__tactics = {
  get world() { return world; },
  get ui() { return ui; },
  tileCenter,
  endTurnRect: END_TURN_RECT,
  skillRect: SKILL_RECT,
  state() {
    const sel = ui.selected;
    return {
      phase: world.phase,
      round: world.round,
      wave: world.wave,
      score: world.score,
      kills: world.kills,
      aiBusy: ui.aiBusy,
      selected: sel ? { id: sel.id, kind: sel.kind, x: sel.x, y: sel.y, acted: sel.acted, moved: sel.moved } : null,
      armedSkill: ui.armedSkill ? ui.armedSkill.kind : null,
      moveTiles: ui.moveTiles,
      attackTiles: ui.attackTiles,
      skillTiles: ui.skillTiles,
      units: world.units.map((u) => ({
        id: u.id, side: u.side, kind: u.kind, x: u.x, y: u.y,
        hp: u.hp, maxHp: u.maxHp, alive: u.alive, acted: u.acted, moved: u.moved,
        skillCd: u.skill ? u.skill.cdLeft : null,
      })),
      log: world.log.slice(-3),
    };
  },
};

// Screenshot presets (?shot=start|range|skill|end) for real renders.
applyShot(world, ui, params.get('shot'), { select, showBanner, refreshHighlights });

// ---- main loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Animate unit positions toward their tiles.
  for (const u of world.units) {
    const k = 1 - Math.pow(0.0001, dt);
    u.px += (u.x - u.px) * k;
    u.py += (u.y - u.py) * k;
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    if (!u.alive && u.dead < 1) u.dead = Math.min(1, u.dead + dt * 1.4);
  }
  if (ui.banner) ui.banner.t += dt;
  if (ui.shake > 0) ui.shake = Math.max(0, ui.shake - dt * 26);
  for (const f of ui.floaters) f.t += dt;
  ui.floaters = ui.floaters.filter((f) => f.t < f.life);
  for (const p of ui.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  ui.particles = ui.particles.filter((p) => p.t < p.life);
  for (const pr of ui.projectiles) {
    const step = Math.hypot(pr.vx, pr.vy) * dt;
    pr.travelled += step;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
  }
  const arrived = ui.projectiles.filter((pr) => pr.travelled >= pr.dist);
  ui.projectiles = ui.projectiles.filter((pr) => pr.travelled < pr.dist);
  for (const pr of arrived) pr.onArrive();
  draw(ctx, world, ui, now, rating(world));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
