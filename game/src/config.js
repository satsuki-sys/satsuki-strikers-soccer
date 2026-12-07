// Satsuki Strikers: every fixed number that shapes the match lives here, so tuning
// the game means editing this one file and nothing else.
export const VIEW = { width: 1280, height: 480 };

// The pitch sits between two stands. Goals stand on the left and right touchlines.
export const PITCH = { x: 40, y: 56, width: 1200, height: 368 };
export const GOAL = { halfHeight: 46, depth: 14 };
export const GOAL_Y = PITCH.y + PITCH.height / 2;

// A full match is 120 real seconds, shown on the clock as a 90-minute match.
export const MATCH_SECONDS = 120;
export const MATCH_MINUTES = 90;

// Six a side: a keeper and five outfield players.
export const TEAM_SIZE = 6;

export const TEAMS = {
  strikers: {
    key: 'strikers',
    name: 'Satsuki Strikers',
    short: 'SAT',
    shirt: '#d92638',
    shorts: '#ffffff',
    socks: '#d92638',
    attackRight: true,
  },
  rovers: {
    key: 'rovers',
    name: 'Harbor Rovers',
    short: 'HAR',
    shirt: '#1f4fa3',
    shorts: '#ffd23f',
    socks: '#1f4fa3',
    attackRight: false,
  },
};

// Formation slots as fractions of the pitch, from each team's own goal outwards.
// Index 0 is the keeper; the rest are outfield players.
export const FORMATION = [
  { x: 0.04, y: 0.50, role: 'keeper' },
  { x: 0.22, y: 0.22, role: 'defender' },
  { x: 0.22, y: 0.78, role: 'defender' },
  { x: 0.45, y: 0.50, role: 'midfield' },
  { x: 0.62, y: 0.28, role: 'forward' },
  { x: 0.62, y: 0.72, role: 'forward' },
];

// Movement, in pitch units per second.
export const SPEEDS = {
  jog: 150,
  sprint: 235,
  dribble: 165,
  aiJog: 132,
  aiSprint: 205,
  keeper: 175,
};

// Stamina: sprinting spends it, jogging and standing give it back.
export const STAMINA = { max: 100, sprintCost: 26, recover: 15, tiredBelow: 25 };

// The ball: how it rolls, how hard a pass and a shot travel, how high a shot rises.
export const BALL = {
  radius: 7,
  friction: 0.62,
  stopBelow: 12,
  passSpeed: 430,
  shootSpeed: 640,
  shotRise: 34,
  trapRadius: 16,
  controlRadius: 20,
};

// How often the AI rethinks, and how close it must be to shoot.
export const AI = { thinkEvery: 0.28, shootRange: 320, pressRadius: 260 };

// Crowd excitement after a goal, 0 to 1, fading over seconds.
export const CROWD = { goalBurst: 1, decay: 0.25, rows: 2, dotsPerRow: 96 };
