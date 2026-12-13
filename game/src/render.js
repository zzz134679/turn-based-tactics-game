// render.js — all canvas drawing for 《余烬棋盘》.
// Reads world + ui state; never mutates game rules.
import { TILE, COLS, ROWS, BOARD_X, BOARD_Y, W, H, COLORS, terrainAt } from './config.js';

export const PANEL_X = 748;
export const PANEL_W = 488;
export const END_TURN_RECT = { x: 748, y: 596, w: 488, h: 52 };
export const SKILL_RECT = { x: 748, y: 402, w: 488, h: 44 };
export const RESTART_RECT = { x: 490, y: 560, w: 300, h: 56 };

// Which UI button (if any) sits at a canvas point. UI state decides
// whether the button is currently enabled.
export function uiHit(x, y, ui) {
  if (ui.phase === 'won' || ui.phase === 'lost') {
    if (x >= RESTART_RECT.x && x <= RESTART_RECT.x + RESTART_RECT.w
      && y >= RESTART_RECT.y && y <= RESTART_RECT.y + RESTART_RECT.h) return { kind: 'restart' };
    return null;
  }
  if (ui.phase === 'player' && !ui.aiBusy) {
    if (x >= END_TURN_RECT.x && x <= END_TURN_RECT.x + END_TURN_RECT.w
      && y >= END_TURN_RECT.y && y <= END_TURN_RECT.y + END_TURN_RECT.h) return { kind: 'endturn' };
  }
  if (ui.selected && ui.selected.skill && ui.phase === 'player' && !ui.aiBusy) {
    if (x >= SKILL_RECT.x && x <= SKILL_RECT.x + SKILL_RECT.w
      && y >= SKILL_RECT.y && y <= SKILL_RECT.y + SKILL_RECT.h) return { kind: 'skill' };
  }
  return null;
}

function tileCenter(x, y) {
  return { x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 };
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

function drawTerrainTile(ctx, x, y) {
  const t = terrainAt(x, y);
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  if (t === 'forest') {
    ctx.fillStyle = COLORS.forest;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = COLORS.forestTree;
    for (const [ox, oy, s] of [[18, 46, 16], [46, 30, 20], [56, 58, 13]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s);
      ctx.lineTo(px + ox - s * 0.7, py + oy + s * 0.6);
      ctx.lineTo(px + ox + s * 0.7, py + oy + s * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  } else if (t === 'high') {
    ctx.fillStyle = COLORS.high;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = COLORS.highMark;
    ctx.beginPath();
    ctx.moveTo(px + 42, py + 18);
    ctx.lineTo(px + 16, py + 62);
    ctx.lineTo(px + 68, py + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(px + 42, py + 18);
    ctx.lineTo(px + 30, py + 62);
    ctx.lineTo(px + 54, py + 62);
    ctx.closePath();
    ctx.fill();
  } else if (t === 'water') {
    ctx.fillStyle = COLORS.water;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = COLORS.waterWave;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const oy of [28, 52]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 12 + i * 15;
        const wy = py + oy + (i % 2 === 0 ? -4 : 4);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.tileA : COLORS.tileB;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (const [ox, oy] of [[14, 20], [58, 44], [30, 66]]) {
      ctx.fillRect(px + ox, py + oy, 3, 3);
    }
  }
}

function drawShapeIcon(ctx, shape, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  if (shape === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy - r * 0.4);
    ctx.lineTo(cx + r * 0.7, cy + r * 0.6);
    ctx.quadraticCurveTo(cx, cy + r * 1.05, cx - r * 0.7, cy + r * 0.6);
    ctx.lineTo(cx - r * 0.85, cy - r * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'bow') {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.4, Math.PI * 0.4, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.76, cy - r * 0.9);
    ctx.lineTo(cx + r * 0.76, cy + r * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.2, cy);
    ctx.lineTo(cx + r * 0.95, cy);
    ctx.stroke();
  } else if (shape === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const sx = cx + Math.cos(ang) * rr;
      const sy = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'cross') {
    const w = r * 0.42;
    ctx.fillRect(cx - w, cy - r, w * 2, r * 2);
    ctx.fillRect(cx - r, cy - w, r * 2, w * 2);
  } else if (shape === 'square') {
    ctx.fillRect(cx - r * 0.8, cy - r * 0.8, r * 1.6, r * 1.6);
  } else if (shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'pentagon') {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const sx = cx + Math.cos(ang) * r;
      const sy = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawUnit(ctx, u, ui, now) {
  const c = tileCenter(u.px, u.py);
  const acted = u.acted || !u.alive;
  const alpha = u.alive ? (u.acted ? 0.62 : 1) : Math.max(0, 1 - u.dead);
  ctx.save();
  ctx.globalAlpha = alpha;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 26, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Base disc
  const base = u.side === 'player' ? COLORS.playerDark : COLORS.enemyDark;
  const ring = u.side === 'player' ? COLORS.playerLight : COLORS.enemyLight;
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ring;
  ctx.stroke();
  // Shape icon behind the glyph
  drawShapeIcon(ctx, u.shape, c.x, c.y - 2, 13, 'rgba(255,255,255,0.28)');
  // Glyph
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.glyph, c.x, c.y + 1);
  // Flash on hit
  if (u.flash > 0) {
    ctx.globalAlpha = alpha * u.flash * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
  }
  // HP bar
  const bw = 52;
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, c.x - bw / 2, c.y - 44, bw, 8, 4);
  ctx.fill();
  ctx.fillStyle = frac > 0.35 ? COLORS.hp : COLORS.hpLow;
  if (frac > 0) {
    roundRect(ctx, c.x - bw / 2 + 1, c.y - 43, (bw - 2) * frac, 6, 3);
    ctx.fill();
  }
  // HP numbers
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${u.hp}`, c.x, c.y - 52);
  // Selected ring
  if (ui.selected === u) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 36 + Math.sin(now / 240) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // "acted" tick
  if (u.alive && u.acted) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('✓', c.x + 26, c.y - 24);
  }
  ctx.restore();
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, 0, W, 72);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('余烬棋盘', 24, 38);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '15px sans-serif';
  ctx.fillText('EMBER BOARD · 回合制战术', 190, 40);
  const items = [
    `第 ${world.round} 回合`,
    world.phase === 'player' ? '我方行动' : world.phase === 'enemy' ? '敌方行动' : world.phase === 'won' ? '胜利' : '败北',
    `第 ${world.wave} 波`,
    `得分 ${world.score}`,
    `击倒 ${world.kills}`,
  ];
  ctx.textAlign = 'right';
  ctx.font = 'bold 18px sans-serif';
  let x = 1256;
  for (const item of items) {
    const wdt = ctx.measureText(item).width;
    ctx.fillStyle = '#243247';
    roundRect(ctx, x - wdt - 18, 18, wdt + 36, 36, 18);
    ctx.fill();
    ctx.fillStyle = COLORS.text;
    ctx.fillText(item, x - 18, 37);
    x -= wdt + 52;
  }
}

function drawBoardFrame(ctx) {
  ctx.fillStyle = COLORS.boardEdge;
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10);
  ctx.fill();
}

function drawHighlights(ctx, world, ui, now) {
  const pulse = 0.5 + Math.sin(now / 260) * 0.18;
  if (ui.moveTiles) {
    ctx.fillStyle = `rgba(56,189,248,${0.30 * pulse + 0.12})`;
    for (const t of ui.moveTiles) {
      ctx.fillRect(BOARD_X + t.x * TILE + 2, BOARD_Y + t.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (ui.attackTiles) {
    ctx.strokeStyle = `rgba(248,113,113,${0.65 + pulse * 0.3})`;
    ctx.lineWidth = 3;
    for (const t of ui.attackTiles) {
      const px = BOARD_X + t.x * TILE;
      const py = BOARD_Y + t.y * TILE;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.beginPath();
      ctx.moveTo(px + TILE / 2 - 10, py + TILE / 2);
      ctx.lineTo(px + TILE / 2 + 10, py + TILE / 2);
      ctx.moveTo(px + TILE / 2, py + TILE / 2 - 10);
      ctx.lineTo(px + TILE / 2, py + TILE / 2 + 10);
      ctx.stroke();
    }
  }
  if (ui.skillTiles) {
    ctx.fillStyle = `rgba(192,132,252,${0.28 * pulse + 0.12})`;
    for (const t of ui.skillTiles) {
      ctx.fillRect(BOARD_X + t.x * TILE + 2, BOARD_Y + t.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (ui.aoeTiles) {
    ctx.fillStyle = 'rgba(251,146,60,0.45)';
    for (const t of ui.aoeTiles) {
      ctx.fillRect(BOARD_X + t.x * TILE + 2, BOARD_Y + t.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (ui.hover && ui.phase === 'player') {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + ui.hover.x * TILE + 2, BOARD_Y + ui.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
}

function drawPanel(ctx, world, ui) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, PANEL_X, 96, PANEL_W, 560, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X, 96, PANEL_W, 560, 12);
  ctx.stroke();

  let y = 96;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('行动顺序', PANEL_X + 18, y + 24);
  // Turn order: players first, then enemies; acted units dimmed.
  const order = [...world.units].sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
  let ox = PANEL_X + 18;
  let oy = y + 52;
  for (const u of order) {
    const wdt = 108;
    ctx.fillStyle = u.alive ? (u.side === 'player' ? '#1e3a5f' : '#571b1b') : '#2a3348';
    roundRect(ctx, ox, oy, wdt, 30, 8);
    ctx.fill();
    ctx.fillStyle = u.alive ? COLORS.text : COLORS.muted;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${u.glyph} ${u.name}${u.acted && u.alive ? ' ✓' : ''}`, ox + 10, oy + 16);
    ctx.fillStyle = u.alive ? (u.side === 'player' ? COLORS.playerLight : COLORS.enemyLight) : COLORS.muted;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${u.hp}/${u.maxHp}`, ox + wdt - 8, oy + 16);
    ctx.textAlign = 'left';
    ox += wdt + 8;
    if (ox + wdt > PANEL_X + PANEL_W - 10) {
      ox = PANEL_X + 18;
      oy += 38;
    }
  }

  // Selected unit card
  const cy = 272;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('选中单位', PANEL_X + 18, cy);
  const u = ui.selected;
  if (u && u.alive) {
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = u.side === 'player' ? COLORS.playerLight : COLORS.enemyLight;
    ctx.fillText(`${u.glyph} ${u.name}`, PANEL_X + 18, cy + 30);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '15px sans-serif';
    ctx.fillText(`生命 ${u.hp}/${u.maxHp} · 移动 ${u.move} · 射程 ${u.range} · 伤害 ${u.dmg}`, PANEL_X + 18, cy + 56);
    // HP bar
    const bw = PANEL_W - 36;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, PANEL_X + 18, cy + 70, bw, 10, 5);
    ctx.fill();
    ctx.fillStyle = u.hp / u.maxHp > 0.35 ? COLORS.hp : COLORS.hpLow;
    if (u.hp > 0) {
      roundRect(ctx, PANEL_X + 19, cy + 71, (bw - 2) * (u.hp / u.maxHp), 8, 4);
      ctx.fill();
    }
    ctx.fillStyle = u.acted ? COLORS.muted : COLORS.gold;
    ctx.font = '15px sans-serif';
    ctx.fillText(u.acted ? '本回合已行动' : u.moved ? '已移动 · 还可攻击或使用技能' : '可移动并行动', PANEL_X + 18, cy + 100);
    // Skill button
    if (u.skill) {
      const ready = u.skill.cdLeft <= 0 && !u.acted && u.side === 'player';
      const armed = ui.armedSkill === u;
      ctx.fillStyle = armed ? '#7e22ce' : ready ? '#6d28d9' : '#3b3b4d';
      roundRect(ctx, SKILL_RECT.x, SKILL_RECT.y, SKILL_RECT.w, SKILL_RECT.h, 10);
      ctx.fill();
      ctx.fillStyle = ready || armed ? '#ffffff' : COLORS.muted;
      ctx.font = 'bold 16px sans-serif';
      const label = u.skill.cdLeft > 0
        ? `技能：${u.skill.name}（冷却 ${u.skill.cdLeft} 回合）`
        : `技能：${u.skill.name} — ${u.skill.desc}`;
      ctx.fillText(label, SKILL_RECT.x + 14, SKILL_RECT.y + 23);
    }
  } else {
    ctx.fillStyle = COLORS.muted;
    ctx.font = '15px sans-serif';
    ctx.fillText('点击棋盘上的我方单位查看详情与技能。', PANEL_X + 18, cy + 30);
    ctx.fillText('点击敌方单位查看它的属性。', PANEL_X + 18, cy + 56);
  }

  // Terrain legend
  const ly = 478;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('地形', PANEL_X + 18, ly);
  ctx.font = '14px sans-serif';
  const legends = [
    ['森林', '减伤 2', COLORS.forest],
    ['高地', '射程 +1', COLORS.high],
    ['水面', '不可通行', COLORS.water],
  ];
  let lx = PANEL_X + 18;
  for (const [name, desc, color] of legends) {
    ctx.fillStyle = color;
    ctx.fillRect(lx, ly + 14, 18, 18);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`${name} ${desc}`, lx + 24, ly + 24);
    lx += 150;
  }

  // Combat log
  const logY = 522;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('战报', PANEL_X + 18, logY);
  ctx.font = '13px sans-serif';
  const lines = world.log.slice(-3);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? COLORS.text : COLORS.muted;
    ctx.fillText(line.slice(0, 52), PANEL_X + 18, logY + 22 + i * 18);
  });

  // End turn button
  const canEnd = world.phase === 'player' && !ui.aiBusy;
  ctx.fillStyle = canEnd ? '#b45309' : '#3b3b4d';
  roundRect(ctx, END_TURN_RECT.x, END_TURN_RECT.y, END_TURN_RECT.w, END_TURN_RECT.h, 10);
  ctx.fill();
  ctx.fillStyle = canEnd ? '#ffffff' : COLORS.muted;
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(canEnd ? '结束回合（空格）' : '敌方行动中…', END_TURN_RECT.x + END_TURN_RECT.w / 2, END_TURN_RECT.y + 27);
  ctx.textAlign = 'left';
}

function drawBottomHint(ctx, world, ui) {
  ctx.fillStyle = COLORS.muted;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const hint = world.phase === 'player'
    ? '操作：点击我方单位选中 · 蓝色格可移动 · 红色框可攻击 · 紫色格为技能范围 · Esc 取消 · 空格结束回合 · M 静音'
    : world.phase === 'enemy'
      ? '敌方行动中，请稍候…'
      : '按 R 或点击按钮再战一局';
  ctx.fillText(hint, 44, 692);
  ctx.textAlign = 'right';
  ctx.fillText(`种子 ${world.seed} · 离线可玩`, 1236, 692);
  ctx.textAlign = 'left';
}

function drawFloaters(ctx, ui) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of ui.floaters) {
    const a = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = a;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = f.kind === 'heal' ? '#4ade80' : f.kind === 'fire' ? '#fb923c' : '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 4;
    const c = tileCenter(f.x, f.y);
    const yy = c.y - 20 - f.t * 46;
    ctx.strokeText(`${f.kind === 'heal' ? '+' : '-'}${f.amount}`, c.x, yy);
    ctx.fillText(`${f.kind === 'heal' ? '+' : '-'}${f.amount}`, c.x, yy);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, ui) {
  for (const p of ui.particles) {
    const a = Math.max(0, 1 - p.t / p.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawProjectiles(ctx, ui) {
  for (const pr of ui.projectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pr.x - pr.vx * 0.03, pr.y - pr.vy * 0.03);
    ctx.lineTo(pr.x, pr.y);
    ctx.stroke();
  }
}

function drawBanner(ctx, ui) {
  if (!ui.banner) return;
  const a = Math.min(1, ui.banner.t / 0.25) * Math.max(0, 1 - Math.max(0, ui.banner.t - 1.1) / 0.5);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,14,24,0.72)';
  ctx.fillRect(0, 280, W, 120);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ui.banner.text, W / 2, 326);
  if (ui.banner.sub) {
    ctx.fillStyle = COLORS.text;
    ctx.font = '20px sans-serif';
    ctx.fillText(ui.banner.sub, W / 2, 372);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawEndScreen(ctx, world, ui, ratingText) {
  const won = world.phase === 'won';
  ctx.fillStyle = 'rgba(8,12,22,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 340, 110, 600, 500, 16);
  ctx.fill();
  ctx.strokeStyle = won ? COLORS.gold : COLORS.enemy;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 110, 600, 500, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = won ? COLORS.gold : COLORS.enemyLight;
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(won ? '胜 利' : '败 北', 640, 190);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px sans-serif';
  ctx.fillText(won ? '两波敌军尽数歼灭，棋盘重归寂静。' : '我方全军覆没，余烬熄灭。', 640, 240);
  const survivors = world.units.filter((u) => u.alive && u.side === 'player').length;
  const rows = [
    ['最终得分', `${world.score}`],
    ['用时回合', `${world.round} 回合`],
    ['击倒敌军', `${world.kills} 名`],
    ['幸存队员', `${survivors} / 4 名`],
    ['战绩评级', ratingText],
  ];
  ctx.font = 'bold 22px sans-serif';
  rows.forEach(([k, v], i) => {
    const y = 300 + i * 44;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'right';
    ctx.fillText(k, 610, y);
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'left';
    ctx.fillText(v, 670, y);
  });
  ctx.fillStyle = '#b45309';
  roundRect(ctx, RESTART_RECT.x, RESTART_RECT.y, RESTART_RECT.w, RESTART_RECT.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('再战一局（R）', 640, RESTART_RECT.y + 29);
  ctx.textAlign = 'left';
}

export function draw(ctx, world, ui, now, ratingText) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);
  if (ui.shake > 0) {
    const s = ui.shake;
    ctx.save();
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawTopBar(ctx, world);
  drawBoardFrame(ctx);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, x, y);
  }
  // Grid lines
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= COLS; i++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X + i * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + i * TILE, BOARD_Y + ROWS * TILE);
    ctx.stroke();
  }
  for (let i = 0; i <= ROWS; i++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X, BOARD_Y + i * TILE);
    ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + i * TILE);
    ctx.stroke();
  }
  drawHighlights(ctx, world, ui, now);
  // Units: enemies under players so the selected ring reads on top.
  const sorted = [...world.units].sort((a, b) => (a.side === b.side ? a.py - b.py : a.side === 'enemy' ? -1 : 1));
  for (const u of sorted) {
    if (!u.alive && u.dead >= 1) continue;
    drawUnit(ctx, u, ui, now);
  }
  drawProjectiles(ctx, ui);
  drawParticles(ctx, ui);
  drawFloaters(ctx, ui);
  drawPanel(ctx, world, ui);
  drawBottomHint(ctx, world, ui);
  drawBanner(ctx, ui);
  if (ui.shake > 0) ctx.restore();
  if (world.phase === 'won' || world.phase === 'lost') drawEndScreen(ctx, world, ui, ratingText);
}
