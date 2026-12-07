// Sunset Strikers — every number that tunes the game lives here, so the
// pitch, the teams and the feel can be read in one place.
export const CANVAS = { width: 1280, height: 720 };

// The pitch itself (the crowd strips sit above and below it).
export const PITCH = { x: 40, y: 72, width: 1200, height: 576 };
export const GOAL_MOUTH_HALF = 55; // half the height of each goal mouth
export const GOAL_DEPTH = 26;

export const MATCH_SECONDS = 120; // a two-minute match
export const GOAL_CELEBRATION_SECONDS = 3;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const WALK_SPEED = 235;
export const SPRINT_SPEED = 335;
export const CARRIER_SPEED = 205; // the ball carrier is a touch slower
export const SPRINT_DRAIN_PER_SECOND = 34;
export const STAMINA_REGEN_PER_SECOND = 14;
export const LOW_STAMINA_SPEED_FACTOR = 0.72;

export const PASS_SPEED = 540;
export const SHOT_SPEED = 800;
export const SHOT_LIFT = 150; // shots rise: the ball's height velocity
export const BALL_FRICTION = 0.55; // per second, exponential damping
export const BALL_STOP_SPEED = 12;

export const TACKLE_RADIUS = 26;
export const TACKLE_CHANCE_PER_SECOND = 1.6;
export const INTERCEPT_RADIUS = 20;

export const TEAMS = {
  home: {
    name: 'Ember Foxes',
    short: 'FOX',
    kit: '#e8622a',
    kitDark: '#a83c12',
    trim: '#ffd9a0',
    attacksRight: true,
  },
  away: {
    name: 'Azure Herons',
    short: 'HER',
    kit: '#2a6fd6',
    kitDark: '#174a94',
    trim: '#bcd8ff',
    attacksRight: false,
  },
};

// Kickoff formation for each side, as fractions of the pitch: [x, y, role].
// The home side is listed attacking right; the away side mirrors it.
export const FORMATION = [
  [0.04, 0.5, 'goalkeeper'],
  [0.24, 0.3, 'defender'],
  [0.24, 0.7, 'defender'],
  [0.42, 0.34, 'midfielder'],
  [0.42, 0.66, 'midfielder'],
  [0.58, 0.5, 'striker'],
];
export const TEAM_SIZE = 6; // 1 goalkeeper + 5 outfield players, 6v6

export const CROWD_ROWS = 2;
export const CROWD_DOT_GAP = 17;
