// Players: who they are, where they stand, how they move and tire. One player per
// team carries the ball; the rest hold their formation and shift with the ball.
import { BALL, FORMATION, GOAL_Y, PITCH, SPEEDS, STAMINA, TEAM_SIZE, TEAMS } from './config.js';
import { clamp, distance } from './random.js';

export function formationSpot(team, index, ballX) {
  const slot = FORMATION[index];
  const baseX = team.attackRight
    ? PITCH.x + slot.x * PITCH.width
    : PITCH.x + (1 - slot.x) * PITCH.width;
  const baseY = PITCH.y + slot.y * PITCH.height;
  // The whole shape leans toward the ball, so the team plays as a unit.
  const lean = clamp((ballX - (PITCH.x + PITCH.width / 2)) / PITCH.width, -1, 1);
  const shift = team.attackRight ? lean : -lean;
  return { x: baseX + shift * 90, y: baseY };
}

export function createTeam(teamDef, random) {
  const players = [];
  for (let i = 0; i < TEAM_SIZE; i += 1) {
    const spot = formationSpot(teamDef, i, PITCH.x + PITCH.width / 2);
    players.push({
      team: teamDef.key,
      index: i,
      number: i === 0 ? 1 : i + 1,
      role: FORMATION[i].role,
      x: spot.x + random.range(-8, 8),
      y: spot.y + random.range(-8, 8),
      vx: 0,
      vy: 0,
      facing: teamDef.attackRight ? 0 : Math.PI,
      stamina: STAMINA.max,
      sprinting: false,
      controlled: false,
      speedBoost: 1,
    });
  }
  return players;
}

export function createPlayers(random) {
  return {
    strikers: createTeam(TEAMS.strikers, random),
    rovers: createTeam(TEAMS.rovers, random),
  };
}

// Move a player toward a target point at a capped speed, spending stamina on sprints.
export function movePlayerToward(player, tx, ty, dt, topSpeed, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 2) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const tired = player.stamina < STAMINA.tiredBelow;
  let speed = topSpeed * (tired ? 0.82 : 1);
  player.sprinting = false;
  if (sprint && player.stamina > 0 && !tired) {
    speed = SPEEDS.sprint;
    player.sprinting = true;
    player.stamina = Math.max(0, player.stamina - STAMINA.sprintCost * dt);
  } else {
    player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recover * dt);
  }
  const step = Math.min(dist, speed * dt);
  player.vx = (dx / dist) * step / dt;
  player.vy = (dy / dist) * step / dt;
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.facing = Math.atan2(dy, dx);
  clampPlayerToPitch(player);
}

export function movePlayerBy(player, dx, dy, dt, topSpeed, sprint) {
  if (dx === 0 && dy === 0) {
    player.vx = 0;
    player.vy = 0;
    player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recover * dt);
    return;
  }
  const tired = player.stamina < STAMINA.tiredBelow;
  let speed = topSpeed * (tired ? 0.82 : 1);
  player.sprinting = false;
  if (sprint && player.stamina > 0 && !tired) {
    speed = SPEEDS.sprint;
    player.sprinting = true;
    player.stamina = Math.max(0, player.stamina - STAMINA.sprintCost * dt);
  } else {
    player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recover * dt);
  }
  player.x += dx * speed * dt;
  player.y += dy * speed * dt;
  player.vx = dx * speed;
  player.vy = dy * speed;
  player.facing = Math.atan2(dy, dx);
  clampPlayerToPitch(player);
}

function clampPlayerToPitch(player) {
  player.x = clamp(player.x, PITCH.x + 8, PITCH.x + PITCH.width - 8);
  player.y = clamp(player.y, PITCH.y + 8, PITCH.y + PITCH.height - 8);
}

// The closest outfield player of a team to a point, used for switching control.
export function nearestOutfield(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    if (player.role === 'keeper') continue;
    const d = distance(player.x, player.y, x, y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

export function teamOf(player) {
  return player.team === 'strikers' ? TEAMS.strikers : TEAMS.rovers;
}

export function goalXFor(teamDef) {
  return teamDef.attackRight ? PITCH.x + PITCH.width : PITCH.x;
}

export function ownGoalXFor(teamDef) {
  return teamDef.attackRight ? PITCH.x : PITCH.x + PITCH.width;
}

export function inGoalMouth(y) {
  return Math.abs(y - GOAL_Y) <= 46;
}

export { BALL };
