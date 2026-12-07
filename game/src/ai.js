// The Harbor Rovers' brain, plus the Strikers' off-ball teammates. Each side
// rethinks a few times a second: chase the ball, press the carrier, pass into
// space, shoot when the goal is in range. Keepers guard their line and dive
// at shots that come near.
import { AI, BALL, GOAL_Y, PITCH, SPEEDS } from './config.js';
import { movePlayerToward, formationSpot, goalXFor, nearestOutfield } from './players.js';
import { distance } from './random.js';
import { passBall, shootBall } from './ball.js';

export function createAi() {
  return { timer: 0 };
}

// Where a defender should stand: between their own goal and the ball.
function guardSpot(player, ball) {
  const goalX = player.team === 'strikers' ? PITCH.x : PITCH.x + PITCH.width;
  const t = 0.35;
  return {
    x: goalX + (ball.x - goalX) * t,
    y: GOAL_Y + (ball.y - GOAL_Y) * t,
  };
}

function bestPassTarget(carrier, teammates) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === carrier || mate.role === 'keeper') continue;
    const progress = carrier.team === 'strikers' ? mate.x - carrier.x : carrier.x - mate.x;
    const score = progress * 1.2 + (mate.role === 'forward' ? 60 : 0) - distance(carrier.x, carrier.y, mate.x, mate.y) * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function aiAct(carrier, teammates, opponents, ball) {
  const goalX = goalXFor(carrier.team === 'strikers' ? { attackRight: true } : { attackRight: false });
  const goalDist = distance(ball.x, ball.y, goalX, GOAL_Y);
  const nearPost = GOAL_Y + (ball.y > GOAL_Y ? 30 : -30);
  if (goalDist < AI.shootRange) {
    shootBall(ball, carrier, goalX, nearPost);
    return 'shoot';
  }
  const target = bestPassTarget(carrier, teammates);
  if (target) {
    passBall(ball, carrier, target);
    return 'pass';
  }
  return null;
}

// One AI decision tick for the Rovers; teammates drift to formation spots.
export function stepAi(ai, dt, match, ball) {
  ai.timer -= dt;
  const rovers = match.players.rovers;
  const strikers = match.players.strikers;

  if (ai.timer <= 0) {
    ai.timer = AI.thinkEvery;
    if (ball.owner && ball.owner.team === 'rovers' && ball.owner.role !== 'keeper') {
      aiAct(ball.owner, rovers, strikers, ball);
    }
  }

  for (const player of rovers) {
    if (ball.owner === player) continue;
    if (player.role === 'keeper') {
      const targetY = GOAL_Y + (ball.y - GOAL_Y) * 0.3;
      const goalX = PITCH.x + PITCH.width;
      movePlayerToward(player, goalX - 26, targetY, dt, SPEEDS.keeper, false);
      continue;
    }
    if (!ball.owner || ball.owner.team === 'rovers') {
      // Attacking shape: push up and offer a passing lane.
      const spot = formationSpot({ attackRight: false }, player.index, ball.x);
      movePlayerToward(player, spot.x, spot.y, dt, SPEEDS.aiJog, false);
    } else if (nearestOutfield(rovers, ball.x, ball.y) === player) {
      // The closest Rover presses the carrier.
      const press = distance(player.x, player.y, ball.x, ball.y) < AI.pressRadius;
      movePlayerToward(player, ball.x, ball.y, dt, press ? SPEEDS.aiSprint : SPEEDS.aiJog, press);
    } else {
      const spot = guardSpot(player, ball);
      movePlayerToward(player, spot.x, spot.y, dt, SPEEDS.aiJog, false);
    }
  }

  // Strikers without the ball hold their shape; the controlled player is moved
  // by the human, and the keeper guards the line.
  for (const player of strikers) {
    if (player.controlled || ball.owner === player) continue;
    if (player.role === 'keeper') {
      const targetY = GOAL_Y + (ball.y - GOAL_Y) * 0.3;
      movePlayerToward(player, PITCH.x + 26, targetY, dt, SPEEDS.keeper, false);
      continue;
    }
    const spot = formationSpot({ attackRight: true }, player.index, ball.x);
    const drift = ball.owner && ball.owner.team === 'strikers' ? 0.6 : 1;
    movePlayerToward(player, spot.x, spot.y, dt, SPEEDS.aiJog * drift, false);
  }
}

// A Rover keeper dives at a fast ball heading for goal; returns true if saved.
export function keeperSave(ball, keeper) {
  if (ball.owner || ball.z > 26) return false;
  const goalX = keeper.team === 'strikers' ? PITCH.x : PITCH.x + PITCH.width;
  const closing = keeper.team === 'strikers' ? ball.vx < -260 : ball.vx > 260;
  const nearLine = Math.abs(ball.x - goalX) < 90;
  if (!closing || !nearLine) return false;
  if (distance(keeper.x, keeper.y, ball.x, ball.y) > 64) return false;
  ball.vx = -ball.vx * 0.45;
  ball.vy = (ball.y - keeper.y) * 4;
  ball.vz = 18;
  return true;
}

export { BALL };
