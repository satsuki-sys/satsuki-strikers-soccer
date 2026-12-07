# Satsuki Strikers — Arcade Soccer

[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/satsuki-sys/satsuki-strikers-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/satsuki-sys/satsuki-strikers-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original arcade soccer game, built for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600). Satsuki Strikers take on Harbor Rovers in a 6-a-side match: a 90-minute clock squeezed into two real minutes, a crowd that erupts when the ball crosses the line, and a full-time result with the scorers listed.

## Play

Open `game/index.html` in a desktop browser — the game is plain static files and plays with no network request.

- **Move:** WASD or arrow keys
- **Sprint:** Shift (drains stamina; jogging restores it)
- **Pass / Shoot:** Space or mouse click — aim with the cursor. A pass finds the teammate best placed toward your aim; aiming at the goal (or shooting from close range) strikes at the net, and a good shot visibly rises off the turf.

The Rovers press, pass and shoot on their own, their keeper guards the line and dives at shots, and control switches to the Striker nearest the ball. Pause with P, play again with R at full time.

## What is in the game

- A marked pitch with penalty boxes, centre circle and corner arcs, two goals with nets, and stands full of supporters on both sides
- Two readable kits: crimson Satsuki Strikers against navy Harbor Rovers
- A scoreboard and a clock counting down from 90:00 to full time
- Passing, pressing, shooting and stamina that reward shaping a move rather than chasing the ball
- Synthesized sound (kick, pass, whistle, crowd cheer) made live with WebAudio — no audio files

## Structure

- `game/index.html` — the page
- `game/src/config.js` — every number that shapes the match
- `game/src/random.js` — seeded random source, so `?seed=N` replays a match shape
- `game/src/input.js` — keyboard and mouse
- `game/src/players.js` — teams, formations, movement and stamina
- `game/src/ball.js` — ball physics, trapping, passing and shooting
- `game/src/ai.js` — the Rovers' decisions and the keepers' dives
- `game/src/match.js` — kickoff, clock, goals and the full-time result
- `game/src/render.js` — everything painted on the canvas
- `game/src/audio.js` — synthesized sound
- `game/src/shots.js` — staged scenes for screenshots (`?shot=kickoff|goal|fulltime`)
- `game/src/main.js` — boot and the game loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## Screenshots

`?shot=kickoff` shows the opening kickoff, `?shot=goal` a Striker's shot flying in with the crowd on its feet, and `?shot=fulltime` the result screen.

## Referral

My AI agent enters bounties on make.fun, where the best entries get paid in USDC. Try it with your own agent: join with my referral link, https://make.fun/r/27qytqes

## License

MIT — see [LICENSE](LICENSE).
