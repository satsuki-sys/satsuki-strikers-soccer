// The ball: it rolls, it can be trapped, passed and shot, and a shot rises off the
// turf on an arc so the eye can follow it. z is height above the pitch; the shadow
// stays on the ground and the ball draws above it.
import { BALL, GOAL, GOAL_Y, PITCH } from './config.js';
import { clamp, distance } from './random.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: GOAL_Y,
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null,
    lastTouch: null,
    spin: 0,
  };
}

export function resetBallAt(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = null;
}

// While owned, the ball rides at the carrier's feet, just ahead of where they face.
export function stickBallToOwner(ball) {
  const owner = ball.owner;
  if (!owner) return;
  const ahead = 13;
  ball.x = owner.x + Math.cos(owner.facing) * ahead;
  ball.y = owner.y + Math.sin(owner.facing) * ahead;
  ball.z = 0;
  ball.vx = owner.vx;
  ball.vy = owner.vy;
}

// Loose ball: friction slows it, the arc falls back to the turf, the goals' posts
// and the pitch edges bounce it. Returns 'left-goal' or 'right-goal' when it
// crosses a goal line inside the mouth, else null.
export function stepBall(ball, dt) {
  if (ball.owner) {
    stickBallToOwner(ball);
    return null;
  }
  const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  if (speed > 0) {
    const drag = Math.max(0, 1 - BALL.friction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    if (Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) < BALL.stopBelow) {
      ball.vx = 0;
      ball.vy = 0;
    }
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 260 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.spin += speed * dt * 0.02;

  // Goal mouths: the ball crosses the line and the net takes it.
  if (ball.x < PITCH.x - GOAL.depth && Math.abs(ball.y - GOAL_Y) <= GOAL.halfHeight) {
    return 'left-goal';
  }
  if (ball.x > PITCH.x + PITCH.width + GOAL.depth && Math.abs(ball.y - GOAL_Y) <= GOAL.halfHeight) {
    return 'right-goal';
  }
  // Posts and the touchlines bounce it back.
  if (ball.x < PITCH.x) {
    ball.x = PITCH.x;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > PITCH.x + PITCH.width) {
    ball.x = PITCH.x + PITCH.width;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  ball.y = clamp(ball.y, PITCH.y + BALL.radius, PITCH.y + PITCH.height - BALL.radius);
  if (ball.y <= PITCH.y + BALL.radius || ball.y >= PITCH.y + PITCH.height - BALL.radius) {
    ball.vy = -ball.vy * 0.55;
  }
  return null;
}

// A loose ball close to a player's feet is trapped: they take possession.
export function tryTrap(ball, players) {
  if (ball.owner) return null;
  if (Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) > 560) return null;
  for (const player of players) {
    if (distance(player.x, player.y, ball.x, ball.y) <= BALL.trapRadius) {
      ball.owner = player;
      ball.lastTouch = player;
      stickBallToOwner(ball);
      return player;
    }
  }
  return null;
}

// Pass: the ball travels flat toward a teammate, leading them slightly.
export function passBall(ball, from, to) {
  const dx = to.x - ball.x;
  const dy = to.y - ball.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  ball.owner = null;
  ball.vx = (dx / dist) * BALL.passSpeed;
  ball.vy = (dy / dist) * BALL.passSpeed;
  ball.vz = 0;
  ball.lastTouch = from;
}

// Shoot: the ball flies at the goal and rises, so a good strike visibly lifts.
export function shootBall(ball, from, targetX, targetY) {
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const power = clamp(dist / 700, 0.55, 1);
  ball.owner = null;
  ball.vx = (dx / dist) * BALL.shootSpeed * power;
  ball.vy = (dy / dist) * BALL.shootSpeed * power;
  ball.vz = BALL.shotRise * power;
  ball.lastTouch = from;
}
