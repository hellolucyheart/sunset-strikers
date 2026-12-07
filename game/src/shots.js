// Sunset Strikers — staged scenes for the screenshots, driven by ?shot=.
// Each scene sets the world to one honest moment of the game itself: the
// title, open play, a goal going in, and the final whistle. The seed keeps
// the crowd and the confetti the same every run.
import { PITCH, TEAMS } from './config.js';
import { dribbleBall, pitchCenterY } from './physics.js';
import { burstConfetti, resetPositions } from './match.js';

export function applyShot(world, name, sounds) {
  const cy = pitchCenterY();
  world.staged = true;
  if (name === 'title') {
    world.screen = 'title';
    world.clock = 120;
    world.score = { home: 0, away: 0 };
    resetPositions(world, 'home');
    return;
  }
  if (name === 'play') {
    world.screen = 'play';
    world.clock = 87;
    world.score = { home: 1, away: 0 };
    resetPositions(world, 'home');
    // A Fox dribbles up the right wing, a Heron closing in.
    const striker = world.players.find((p) => p.team === 'home' && p.role === 'striker');
    striker.x = PITCH.x + PITCH.width * 0.66;
    striker.y = cy - 110;
    striker.faceX = 1;
    striker.faceY = 0;
    const chaser = world.players.find((p) => p.team === 'away' && p.role === 'midfielder');
    chaser.x = striker.x - 70;
    chaser.y = striker.y + 46;
    world.ball.owner = striker;
    striker.hasBall = true;
    dribbleBall(world.ball, striker);
    world.controlled = striker;
    world.crowd = 0.6;
    world.lastEvent = 'Ember Foxes #6 carries it up the wing';
    return;
  }
  if (name === 'goal') {
    world.screen = 'goal';
    world.goalTimer = 3;
    world.goalScorer = 'home';
    world.clock = 41;
    world.score = { home: 2, away: 1 };
    resetPositions(world, 'home');
    // The ball is a foot over the line, the keeper beaten, the crowd up.
    world.ball.owner = null;
    world.ball.loose = true;
    world.ball.x = PITCH.x + PITCH.width - 6;
    world.ball.y = cy + 12;
    world.ball.vx = 240;
    world.ball.vy = 0;
    world.ball.z = 26;
    world.ball.vz = 40;
    const keeper = world.players.find((p) => p.team === 'away' && p.role === 'goalkeeper');
    keeper.x = PITCH.x + PITCH.width - 60;
    keeper.y = cy - 84;
    world.banner = { text: `GOAL! ${TEAMS.home.name} score!`, t: 3 };
    world.crowd = 1;
    burstConfetti(world, PITCH.x + PITCH.width, cy, [TEAMS.home.kit, TEAMS.home.trim, '#ffffff', '#ffd94d']);
    world.lastEvent = 'Ember Foxes score — 2 : 1';
    if (sounds) sounds.goalCheer();
    return;
  }
  if (name === 'fulltime') {
    world.screen = 'fulltime';
    world.clock = 0;
    world.score = { home: 2, away: 1 };
    world.shotCount = { home: 9, away: 6 };
    world.passCount = { home: 31, away: 24 };
    resetPositions(world, 'home');
    world.lastEvent = 'Full time';
    return;
  }
}
