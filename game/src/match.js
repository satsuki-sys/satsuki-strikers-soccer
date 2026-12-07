// The match itself: kickoff, the clock, goals, full time and the result. The
// match owns the score and the phase; the loop asks it what to do each frame.
import { GOAL_Y, MATCH_MINUTES, MATCH_SECONDS, PITCH, TEAMS } from './config.js';
import { createBall, resetBallAt, stepBall, tryTrap } from './ball.js';
import { createPlayers, formationSpot, nearestOutfield } from './players.js';
import { createRandom } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

export function createMatch(seed) {
  const random = createRandom(seed);
  const match = {
    random,
    phase: PHASE_TITLE,
    players: createPlayers(random),
    ball: createBall(),
    score: { strikers: 0, rovers: 0 },
    clock: MATCH_SECONDS,
    goalBanner: 0,
    lastScorer: null,
    scorers: [],
    controlled: null,
    message: '',
  };
  resetPositions(match);
  match.controlled = nearestOutfield(match.players.strikers, match.ball.x, match.ball.y);
  match.controlled.controlled = true;
  return match;
}

export function resetPositions(match) {
  for (const key of ['strikers', 'rovers']) {
    const teamDef = TEAMS[key];
    match.players[key].forEach((player, i) => {
      const spot = formationSpot(teamDef, i, PITCH.x + PITCH.width / 2);
      player.x = spot.x + match.random.range(-6, 6);
      player.y = spot.y + match.random.range(-6, 6);
      player.vx = 0;
      player.vy = 0;
      player.stamina = 100;
      player.facing = teamDef.attackRight ? 0 : Math.PI;
    });
  }
  resetBallAt(match.ball, PITCH.x + PITCH.width / 2, GOAL_Y);
}

export function kickoff(match, scorerTeam) {
  resetPositions(match);
  match.phase = PHASE_PLAY;
  match.goalBanner = 0;
  // The team that conceded kicks off.
  const kickoffTeam = scorerTeam === 'strikers' ? match.players.rovers : match.players.strikers;
  const taker = nearestOutfield(kickoffTeam, match.ball.x, match.ball.y);
  match.ball.owner = taker;
  match.ball.lastTouch = taker;
  switchControl(match);
}

export function startMatch(match) {
  match.score = { strikers: 0, rovers: 0 };
  match.scorers = [];
  match.clock = MATCH_SECONDS;
  match.lastScorer = null;
  kickoff(match, 'rovers');
  match.message = 'Kick off!';
}

export function switchControl(match) {
  const current = match.controlled;
  const next = nearestOutfield(match.players.strikers, match.ball.x, match.ball.y);
  if (current) current.controlled = false;
  match.controlled = next;
  if (next) next.controlled = true;
}

// The clock counts down from 90:00 to full time: each real second is 45 match seconds.
export function clockText(match) {
  const remaining = Math.ceil((match.clock / MATCH_SECONDS) * MATCH_MINUTES * 60);
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// The minute a goal was scored in, counting up from kickoff.
export function elapsedMinuteText(match) {
  const played = MATCH_SECONDS - match.clock;
  const shown = Math.min(MATCH_MINUTES * 60, Math.floor(played * (MATCH_MINUTES * 60) / MATCH_SECONDS));
  const minutes = Math.floor(shown / 60);
  const seconds = shown % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function resultText(match) {
  if (match.score.strikers > match.score.rovers) return 'STRIKERS WIN';
  if (match.score.strikers < match.score.rovers) return 'ROVERS WIN';
  return 'DRAW';
}

// Advance the match one fixed step. Returns 'goal' when a goal was scored.
export function stepMatch(match, dt) {
  if (match.phase !== PHASE_PLAY && match.phase !== PHASE_GOAL) return null;
  if (match.phase === PHASE_GOAL) {
    match.goalBanner -= dt;
    if (match.goalBanner <= 0) kickoff(match, match.lastScorer);
    return null;
  }
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = PHASE_OVER;
    return 'fulltime';
  }
  const goalSide = stepBall(match.ball, dt);
  if (goalSide) {
    const scorerTeam = goalSide === 'right-goal' ? 'strikers' : 'rovers';
    match.score[scorerTeam] += 1;
    match.lastScorer = scorerTeam;
    match.scorers.push({ team: scorerTeam, minute: elapsedMinuteText(match) });
    match.phase = PHASE_GOAL;
    match.goalBanner = 2.4;
    match.message = scorerTeam === 'strikers' ? 'GOAL! Satsuki Strikers score!' : 'Goal for Harbor Rovers.';
    return 'goal';
  }
  const all = [...match.players.strikers, ...match.players.rovers];
  const trapped = tryTrap(match.ball, all);
  if (trapped && trapped.team === 'strikers' && match.controlled !== trapped) {
    switchControl(match);
  }
  if (match.ball.owner && match.ball.owner.team === 'strikers' && match.controlled !== match.ball.owner) {
    switchControl(match);
  }
  return null;
}
