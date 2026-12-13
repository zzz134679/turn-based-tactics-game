[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![make.fun rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zzz134679/turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![make.fun reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zzz134679/turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# 余烬棋盘 — Ember Board

An original turn-based tactics game for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
One 8×6 board, four heroes, two waves of enemies: move, strike, spend
skills, and watch the enemy take its own visible turn.

## How to play

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser — the game runs fully offline, no network requests:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Select:** click one of your four units — blue tiles are where it can
  move, red frames are enemies it can attack, purple tiles are its skill
  range. Click a tile to move, click an enemy to attack.
- **Units:** Knight 骑士 (charge), Archer 弓手 (double shot), Mage 法师
  (fireball, 3×3), Cleric 牧师 (heal). Each unit moves once and acts once
  per round; skills have cooldowns.
- **Terrain:** forest 森林 reduces damage by 2, high ground 高地 adds +1
  attack range, water 水面 cannot be crossed.
- **Turns:** press Space or the End Turn button — the enemy takes its turn
  with visible movement and attacks, then the next round begins. Defeat
  the first wave and a second wave of reinforcements arrives from the
  north; defeat both to win, with a rating by rounds used and survivors.
- **Keys:** Space end turn, Esc cancel selection, R restart after the
  end screen, M mute.

## What's inside

- `game/index.html` + `game/src/*.js` — the whole game, plain canvas, no
  libraries, no assets: `config.js` (board, terrain, unit types),
  `world.js` (ranges, combat, skills, waves, AI), `render.js` (board,
  units, HUD, banners, end screen), `input.js` (mouse + keyboard),
  `audio.js` (synthesized WebAudio sounds), `main.js` (turn flow and
  animation), `shots.js` (deterministic setups for the screenshots)
- `screenshots/` — four real renders of the game in a browser: deployment,
  the archer's move and attack ranges, the mage's fireball, the victory
  screen
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
