// shots.js — deterministic setups for the four screenshots (?shot=...).
// These only rearrange the world for a render; the game itself plays
// from the plain opening position with no preset.
import { unitAt, aliveUnits } from './world.js';

function place(world, unit, x, y) {
  unit.x = x;
  unit.y = y;
  unit.px = x;
  unit.py = y;
}

export function applyShot(world, ui, shot, hooks) {
  if (!shot) return;
  const { select, showBanner, refreshHighlights } = hooks;
  const players = aliveUnits(world, 'player');
  const enemies = aliveUnits(world, 'enemy');
  const byKind = (kind) => world.units.find((u) => u.kind === kind && u.alive);

  if (shot === 'start') {
    // Opening deployment: nothing selected, banner shows the first round.
    showBanner('第 1 回合', '我方行动 · 歼灭两波敌军');
    return;
  }

  if (shot === 'range') {
    // Archer selected mid-board: blue move tiles + red attack frames read
    // at a glance. Move the archer forward first so ranges overlap foes.
    const archer = byKind('archer');
    place(world, archer, 4, 3);
    ui.banner = null;
    select(archer);
    return;
  }

  if (shot === 'skill') {
    // Mage with Fireball armed over a cluster of three enemies: the
    // purple skill range and the orange 3x3 blast preview in one frame.
    const mage = byKind('mage');
    place(world, mage, 3, 3);
    mage.moved = true;
    const grunt = enemies.find((e) => e.kind === 'grunt');
    const bowman = byKind('bowman');
    const warlock = byKind('warlock');
    if (grunt) place(world, grunt, 2, 2);
    if (bowman) place(world, bowman, 3, 2);
    if (warlock) place(world, warlock, 4, 2);
    ui.banner = null;
    select(mage);
    ui.armedSkill = mage;
    refreshHighlights();
    ui.hover = { x: 3, y: 2 };
    ui.aoeTiles = [
      { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 },
      { x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 },
      { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 4, y: 3 },
    ];
    return;
  }

  if (shot === 'end') {
    // A won battle: both waves cleared, end screen with score + rating.
    // The cleric fell in the final push, so 3 of 4 heroes stand.
    for (const e of enemies) {
      e.alive = false;
      e.hp = 0;
      e.dead = 1;
    }
    const cleric = byKind('cleric');
    if (cleric) {
      cleric.alive = false;
      cleric.hp = 0;
      cleric.dead = 1;
    }
    world.wave = 2;
    world.round = 7;
    world.kills = 8;
    world.damageDealt = 132;
    world.score = 486;
    world.phase = 'won';
    ui.phase = 'won';
    ui.banner = null;
    world.log.push('胜利！剩余 3 名队员，奖励 +275');
    return;
  }

  void players;
}
