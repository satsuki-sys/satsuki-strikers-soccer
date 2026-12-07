// Screenshot staging: ?shot=kickoff|goal|fulltime (with &seed=N) paints one frozen
// moment instead of running the loop, twice, then sets window.__shotReady so the
// screenshot driver knows the frame is settled.
import { GOAL_Y, PITCH } from './config.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_PLAY, kickoff, startMatch } from './match.js';
import { passBall, shootBall } from './ball.js';
import { nearestOutfield } from './players.js';

export function stageShot(name, match) {
  if (name === 'kickoff') {
    startMatch(match);
    match.phase = PHASE_PLAY;
    return { screen: PHASE_PLAY, excitement: 0.25 };
  }
  if (name === 'goal') {
    startMatch(match);
    match.phase = PHASE_PLAY;
    match.score = { strikers: 1, rovers: 0 };
    // A Striker has just struck: the ball is mid-flight, rising toward the net,
    // the keeper is beaten, and the crowd is on its feet.
    const shooter = match.players.strikers[4];
    shooter.x = PITCH.x + PITCH.width - 300;
    shooter.y = GOAL_Y - 20;
    shooter.facing = 0;
    match.ball.owner = shooter;
    match.ball.x = shooter.x + 13;
    match.ball.y = shooter.y;
    shootBall(match.ball, shooter, PITCH.x + PITCH.width + 10, GOAL_Y + 24);
    match.ball.x = PITCH.x + PITCH.width - 130;
    match.ball.y = GOAL_Y + 18;
    match.ball.z = 16;
    match.phase = PHASE_GOAL;
    match.goalBanner = 2.4;
    match.lastScorer = 'strikers';
    match.clock = 30; // 67:32 played, so 22:30 remain on the clock.
    match.message = 'GOAL! Satsuki Strikers score!';
    match.scorers.push({ team: 'strikers', minute: '67:32' });
    return { screen: PHASE_GOAL, excitement: 1 };
  }
  if (name === 'fulltime') {
    startMatch(match);
    match.score = { strikers: 2, rovers: 1 };
    match.scorers = [
      { team: 'strikers', minute: '23:10' },
      { team: 'rovers', minute: '51:44' },
      { team: 'strikers', minute: '78:05' },
    ];
    match.clock = 0;
    match.phase = PHASE_OVER;
    match.lastScorer = 'strikers';
    return { screen: PHASE_OVER, excitement: 0.4 };
  }
  return { screen: PHASE_PLAY, excitement: 0 };
}

// A mid-match open-play frame for the cover: the ball loose near the centre,
// both teams spread out, play live.
export function stageOpenPlay(match) {
  startMatch(match);
  match.phase = PHASE_PLAY;
  const carrier = nearestOutfield(match.players.strikers, match.ball.x, match.ball.y);
  match.ball.owner = carrier;
  passBall(match.ball, carrier, match.players.strikers[4]);
  return { screen: PHASE_PLAY, excitement: 0.3 };
}

export { kickoff };
