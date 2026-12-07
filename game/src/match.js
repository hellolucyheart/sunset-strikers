// Sunset Strikers — the match itself: kickoff, the clock, goals, tackles and
// what the human's buttons do with the ball. Render reads this, never rules.
import {
  FORMATION,
  GOAL_CELEBRATION_SECONDS,
  MATCH_SECONDS,
  PITCH,
  PLAYER_RADIUS,
  TACKLE_CHANCE_PER_SECOND,
  TACKLE_RADIUS,
  TEAMS,
} from './config.js';
import { makeRng } from './random.js';
import { canTrap, dribbleBall, kickBall, moveBall, pitchCenterY } from './physics.js';
import { pickControlled, stepAiPlayer, stepControlledPlayer } from './ai.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    screen: 'title', // title | play | goal | fulltime
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, loose: true, lastTouch: null },
    controlled: null,
    kickoffTeam: 'home',
    goalTimer: 0,
    goalScorer: null,
    tackleGrace: 0, // seconds after a kickoff during which nobody may tackle
    crowd: 0.25,
    particles: [],
    banner: null,
    staged: false, // a ?shot= scene holds its pose: no clock, no AI, no tackles
    lastEvent: 'Welcome to Sunset Strikers',
    muted: false,
    shotCount: { home: 0, away: 0 },
    passCount: { home: 0, away: 0 },
  };
  resetPositions(world, 'home');
  world.controlled = pickControlled(world);
  return world;
}

export function makePlayer(team, index, fx, fy, role) {
  const home = team === 'home';
  return {
    team,
    num: index + 1,
    role,
    homeX: home ? fx : 1 - fx,
    homeY: fy,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    faceX: home ? 1 : -1,
    faceY: 0,
    stamina: 100,
    hasBall: false,
    flash: 0,
  };
}

// Every player back to their formation spot; the kickoff team takes the ball.
export function resetPositions(world, kickoffTeam) {
  world.players = [];
  for (const team of ['home', 'away']) {
    FORMATION.forEach(([fx, fy, role], i) => {
      const player = makePlayer(team, i, fx, fy, role);
      player.x = PITCH.x + player.homeX * PITCH.width;
      player.y = PITCH.y + player.homeY * PITCH.height;
      player.stamina = 100;
      world.players.push(player);
    });
  }
  const cx = PITCH.x + PITCH.width / 2;
  const cy = pitchCenterY();
  world.ball.x = cx;
  world.ball.y = cy;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.ball.loose = false;
  const taker = world.players.find((p) => p.team === kickoffTeam && p.role === 'striker');
  world.ball.owner = taker;
  taker.hasBall = true;
  world.kickoffTeam = kickoffTeam;
  // Nobody may tackle straight off the kickoff: the taker gets a second to
  // settle, or the press would steal the ball before the human can react.
  world.tackleGrace = 1.5;
}

export function burstConfetti(world, x, y, colors) {
  for (let i = 0; i < 90; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = 120 + world.rng() * 320;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 140,
      life: 0.9 + world.rng() * 0.9,
      age: 0,
      color: colors[Math.floor(world.rng() * colors.length)],
      size: 3 + world.rng() * 4,
    });
  }
}

function onGoal(world, team, sounds) {
  world.score[team] += 1;
  world.screen = 'goal';
  world.goalTimer = GOAL_CELEBRATION_SECONDS;
  world.goalScorer = team;
  world.crowd = 1;
  const teamDef = TEAMS[team];
  world.banner = { text: `GOAL! ${teamDef.name} score!`, t: GOAL_CELEBRATION_SECONDS };
  world.lastEvent = `${teamDef.name} score — ${world.score.home} : ${world.score.away}`;
  const goalX = team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
  burstConfetti(world, goalX, pitchCenterY(), [teamDef.kit, teamDef.trim, '#ffffff', '#ffd94d']);
  if (sounds) sounds.goalCheer();
}

// The human's pass: to the teammate best placed in the direction the Fox
// is moving, or towards the mouse click when the click is nearer a teammate.
export function doPass(world, input, sounds) {
  const carrier = world.ball.owner;
  if (!carrier || carrier.team !== 'home') return;
  const mates = world.players.filter((p) => p.team === 'home' && p !== carrier && p.role !== 'goalkeeper');
  const move = input.moveVector();
  let target = null;
  let bestScore = -Infinity;
  const click = input.mousePosition();
  const clickedMate = input.mouseClicked()
    ? mates.reduce((best, mate) => {
        const d = Math.hypot(mate.x - click.x, mate.y - click.y);
        return !best || d < best.d ? { mate, d } : best;
      }, null)
    : null;
  if (clickedMate && clickedMate.d < 130) {
    target = clickedMate.mate;
  } else {
    for (const mate of mates) {
      const dx = mate.x - carrier.x;
      const dy = mate.y - carrier.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = move.x !== 0 || move.y !== 0 ? move.x : carrier.faceX;
      const dirY = move.x !== 0 || move.y !== 0 ? move.y : carrier.faceY;
      const alignment = (dx * dirX + dy * dirY) / dist;
      const score = alignment * 2 - dist / 900;
      if (score > bestScore) {
        bestScore = score;
        target = mate;
      }
    }
  }
  if (!target) return;
  world.passCount.home += 1;
  kickBall(world.ball, carrier.x, carrier.y, target.x, target.y, 'pass', sounds);
  carrier.hasBall = false;
  world.lastEvent = `${TEAMS.home.name} pass to #${target.num}`;
}

// The human's shot: at the far corner of the Herons' goal, rising.
export function doShoot(world, sounds) {
  const carrier = world.ball.owner;
  if (!carrier || carrier.team !== 'home') return;
  const goalX = PITCH.x + PITCH.width;
  const cy = pitchCenterY();
  const aimY = carrier.y < cy ? cy + 38 : cy - 38;
  world.shotCount.home += 1;
  kickBall(world.ball, carrier.x, carrier.y, goalX, aimY, 'shot', sounds);
  carrier.hasBall = false;
  world.lastEvent = `${TEAMS.home.name} shoot!`;
}

// A defender's tackle: close to the carrier, a real chance per second to
// win the ball clean. The seeded RNG keeps a staged scene deterministic.
function tryTackles(world, dt) {
  const carrier = world.ball.owner;
  if (!carrier || world.tackleGrace > 0) return;
  for (const defender of world.players) {
    if (defender.team === carrier.team || defender === world.controlled) continue;
    const dist = Math.hypot(defender.x - carrier.x, defender.y - carrier.y);
    if (dist < TACKLE_RADIUS + PLAYER_RADIUS) {
      const chance = TACKLE_CHANCE_PER_SECOND * dt;
      if (world.rng() < chance) {
        carrier.hasBall = false;
        world.ball.owner = defender;
        defender.hasBall = true;
        defender.flash = 0.4;
        world.ball.loose = false;
        world.lastEvent = `${TEAMS[defender.team].name} #${defender.num} wins it back`;
        break;
      }
    }
  }
}

// Trapping: a loose ball that reaches a player at a catchable pace is theirs.
function tryTraps(world) {
  const ball = world.ball;
  if (ball.owner) return;
  for (const player of world.players) {
    if (canTrap(ball, player)) {
      ball.owner = player;
      ball.loose = false;
      ball.vx = 0;
      ball.vy = 0;
      ball.z = 0;
      ball.vz = 0;
      player.hasBall = true;
      world.lastEvent = `${TEAMS[player.team].name} #${player.num} takes the ball`;
      return;
    }
  }
}

// The AI takes its shots and passes when the shape of play says so.
function aiDecisions(world, sounds) {
  const carrier = world.ball.owner;
  if (!carrier || carrier.team === 'home') return;
  const goalX = PITCH.x;
  const cy = pitchCenterY();
  const distToGoal = Math.hypot(carrier.x - goalX, carrier.y - cy);
  if (distToGoal < 330 && world.rng() < 0.02) {
    const aimY = carrier.y < cy ? cy + 36 : cy - 36;
    world.shotCount.away += 1;
    kickBall(world.ball, carrier.x, carrier.y, goalX, aimY, 'shot', sounds);
    carrier.hasBall = false;
    world.lastEvent = `${TEAMS.away.name} shoot!`;
    return;
  }
  if (world.rng() < 0.004) {
    const mates = world.players.filter((p) => p.team === 'away' && p !== carrier && p.role !== 'goalkeeper');
    const target = mates[Math.floor(world.rng() * mates.length)];
    if (target) {
      world.passCount.away += 1;
      kickBall(world.ball, carrier.x, carrier.y, target.x, target.y, 'pass', sounds);
      carrier.hasBall = false;
    }
  }
}

export function startMatch(world, sounds) {
  world.screen = 'play';
  world.clock = MATCH_SECONDS;
  world.score = { home: 0, away: 0 };
  world.shotCount = { home: 0, away: 0 };
  world.passCount = { home: 0, away: 0 };
  world.crowd = 0.35;
  world.particles = [];
  world.banner = null;
  resetPositions(world, 'home');
  world.controlled = pickControlled(world);
  world.lastEvent = 'Kick off — Ember Foxes start';
  if (sounds) sounds.whistle(1);
}

export function updateWorld(world, input, dt, sounds) {
  // Confetti and banners tick on every screen.
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  if (world.banner) {
    world.banner.t -= dt;
    if (world.banner.t <= 0) world.banner = null;
  }
  for (const p of world.players) {
    if (p.flash > 0) p.flash -= dt;
  }

  // A staged screenshot scene holds its pose; only its confetti and banner move.
  if (world.staged) return;

  if (world.screen === 'title') {
    if (input.wasPressed('confirm') || input.mouseClicked() || input.wasPressed('shoot') || input.wasPressed('pass')) {
      startMatch(world, sounds);
    }
    return;
  }

  if (world.screen === 'fulltime') {
    if (input.wasPressed('restart') || input.wasPressed('confirm') || input.mouseClicked()) {
      startMatch(world, sounds);
    }
    return;
  }

  if (world.screen === 'goal') {
    world.goalTimer -= dt;
    if (world.goalTimer <= 0) {
      const nextTeam = world.goalScorer === 'home' ? 'away' : 'home';
      resetPositions(world, nextTeam);
      world.screen = 'play';
      world.controlled = pickControlled(world);
      world.lastEvent = 'Kick off';
      if (sounds) sounds.whistle(1);
    }
    return;
  }

  // Screen 'play': the clock runs, the players run, the ball runs.
  world.clock -= dt;
  if (world.tackleGrace > 0) world.tackleGrace -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.screen = 'fulltime';
    world.banner = null;
    world.lastEvent = 'Full time';
    if (sounds) sounds.whistle(3);
    return;
  }

  // Keep control on the Fox nearest the ball when the ball changes feet.
  if (!world.ball.owner || world.ball.owner.team !== 'home') {
    const next = pickControlled(world);
    if (next !== world.controlled) world.controlled = next;
  }

  const controlled = world.controlled;
  for (const player of world.players) {
    if (player === controlled) {
      stepControlledPlayer(player, input, dt);
    } else {
      stepAiPlayer(player, world, dt);
    }
  }

  // The human's actions, only with the ball at a Fox's feet.
  if (world.ball.owner === controlled) {
    if (input.wasPressed('pass')) doPass(world, input, sounds);
    else if (input.wasPressed('shoot')) doShoot(world, sounds);
    else if (input.mouseClicked()) doPass(world, input, sounds);
  }

  aiDecisions(world, sounds);
  tryTackles(world, dt);

  const ball = world.ball;
  if (ball.owner) {
    dribbleBall(ball, ball.owner);
  } else {
    const result = moveBall(ball, dt, sounds);
    if (result === 'goal-home') onGoal(world, 'home', sounds);
    else if (result === 'goal-away') onGoal(world, 'away', sounds);
    tryTraps(world);
  }

  // Crowd excitement breathes with the play: it swells near either goal.
  const nearGoal = Math.min(
    Math.abs(ball.x - PITCH.x),
    Math.abs(ball.x - (PITCH.x + PITCH.width)),
  );
  const target = nearGoal < 260 ? 0.75 : 0.3;
  world.crowd += (target - world.crowd) * dt * 0.8;
}
