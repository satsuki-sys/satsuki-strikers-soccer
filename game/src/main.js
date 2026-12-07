// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps, and the renderer paints what is there. Screens: title, play,
// goal celebration, paused and full time.
//
// ?seed=N fixes the match shape. ?shot=kickoff|goal|fulltime (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BALL, GOAL_Y, PITCH, SPEEDS } from './config.js';
import { createRandom } from './random.js';
import {
  PHASE_OVER,
  PHASE_PLAY,
  PHASE_TITLE,
  createMatch,
  startMatch,
  stepMatch,
  switchControl,
} from './match.js';
import { ACTION_KICK, ACTION_PAUSE, ACTION_RESTART, ACTION_START, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAi, keeperSave, stepAi } from './ai.js';
import { movePlayerBy, nearestOutfield, goalXFor, teamOf } from './players.js';
import { passBall, shootBall } from './ball.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch(seed);
const renderer = createRenderer(canvas);
const ai = createAi();
const audio = createAudio();
let excitement = 0;
let paused = false;

function announce(message) {
  status.textContent = message;
}

// The human's kick: pass to the teammate best placed toward the aim, or shoot
// when the aim is the goal or the carrier is close to it.
function humanKick() {
  const carrier = match.ball.owner;
  if (!carrier || carrier.team !== 'strikers') return;
  const input = window.__input;
  const aim = input.mouse;
  const goalX = PITCH.x + PITCH.width;
  const aimIsGoal = aim.x > goalX - 140 && Math.abs(aim.y - GOAL_Y) < 120;
  const closeToGoal = carrier.x > PITCH.x + PITCH.width - 340;
  if (aimIsGoal || closeToGoal) {
    const targetY = aim.inside ? aim.y : GOAL_Y + (carrier.y > GOAL_Y ? 26 : -26);
    shootBall(match.ball, carrier, goalX + 10, targetY);
    audio.kick();
    announce('Shot on goal!');
    return;
  }
  // Pick the teammate whose position best matches the aim direction.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of match.players.strikers) {
    if (mate === carrier || mate.role === 'keeper') continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const aimDx = aim.x - carrier.x;
    const aimDy = aim.y - carrier.y;
    const aimDist = Math.sqrt(aimDx * aimDx + aimDy * aimDy) || 1;
    const alignment = (dx * aimDx + dy * aimDy) / (dist * aimDist);
    const score = alignment * 100 - dist * 0.08 + (mate.role === 'forward' ? 12 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (best) {
    passBall(match.ball, carrier, best);
    audio.pass();
    announce(`Pass to number ${best.number}.`);
  }
}

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, { x: 0, y: 0, inside: false }, scene.excitement, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  window.__input = input;
  let screen = PHASE_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_START) audio.unlock();
    if (screen === PHASE_TITLE && (actions & ACTION_START)) {
      startMatch(match);
      screen = PHASE_PLAY;
      audio.whistle(1);
      announce('Kick off! Satsuki Strikers against Harbor Rovers.');
      return;
    }
    if (screen === PHASE_OVER && (actions & ACTION_RESTART)) {
      startMatch(match);
      screen = PHASE_PLAY;
      audio.whistle(1);
      announce('Kick off! A new match.');
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === PHASE_PLAY) {
        paused = !paused;
        announce(paused ? 'Paused.' : 'Playing.');
      }
    }
    if (screen === PHASE_PLAY && !paused && (actions & ACTION_KICK)) {
      humanKick();
    }
  }

  function step() {
    if (screen !== PHASE_PLAY || paused) return;
    // The human moves the controlled Striker; stamina shapes how long a sprint lasts.
    const controlled = match.controlled;
    if (controlled) {
      const dir = input.direction();
      const hasBall = match.ball.owner === controlled;
      movePlayerBy(controlled, dir.x, dir.y, STEP, hasBall ? SPEEDS.dribble : SPEEDS.jog, input.sprinting());
    }
    stepAi(ai, STEP, match, match.ball);
    const event = stepMatch(match, STEP);
    if (event === 'goal') {
      excitement = 1;
      if (match.lastScorer === 'strikers') {
        audio.cheer();
        announce(match.message);
      } else {
        audio.groan();
        announce(match.message);
      }
    } else if (event === 'fulltime') {
      screen = PHASE_OVER;
      audio.whistle(3);
      announce(`Full time. Satsuki Strikers ${match.score.strikers}, Harbor Rovers ${match.score.rovers}.`);
    }
    // Keepers dive at shots.
    for (const keeper of [...match.players.strikers, ...match.players.rovers]) {
      if (keeper.role !== 'keeper') continue;
      if (keeperSave(match.ball, keeper)) {
        audio.kick();
        announce('Saved by the keeper!');
      }
    }
    // Control follows the ball when the other side wins it back.
    if (match.ball.owner && match.ball.owner.team === 'rovers' && match.controlled) {
      const next = nearestOutfield(match.players.strikers, match.ball.x, match.ball.y);
      if (next && next !== match.controlled) switchControl(match);
    }
    excitement = Math.max(0, excitement - 0.004);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === PHASE_TITLE || screen === PHASE_PLAY) {
      while (accumulator >= STEP && (screen === PHASE_TITLE || screen === PHASE_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(match, screen, input.mouse, excitement, paused);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === PHASE_PLAY && !paused) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Satsuki Strikers. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { BALL, GOAL_Y, PITCH, SPEEDS, createRandom, goalXFor, teamOf };
