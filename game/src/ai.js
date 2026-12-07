// Sunset Strikers — the brains off the ball: teammates hold a shape that
// shifts with the ball, opponents press the carrier, goalkeepers guard their
// line, and control passes to the Fox nearest the ball.
import { CARRIER_SPEED, PITCH, PLAYER_RADIUS, SPRINT_SPEED, WALK_SPEED } from './config.js';
import { pitchCenterY } from './physics.js';

function clampToPitch(player) {
  player.x = Math.max(PITCH.x + PLAYER_RADIUS, Math.min(PITCH.x + PITCH.width - PLAYER_RADIUS, player.x));
  player.y = Math.max(PITCH.y + PLAYER_RADIUS, Math.min(PITCH.y + PITCH.height - PLAYER_RADIUS, player.y));
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.faceX = dx / dist;
  player.faceY = dy / dist;
}

// Where this outfield player wants to stand: their formation spot, dragged
// towards the ball so the shape follows play instead of standing still.
export function formationSpot(player, ball) {
  const home = player.team === 'home';
  const attackSign = home ? 1 : -1;
  const baseX = PITCH.x + player.homeX * PITCH.width;
  const baseY = PITCH.y + player.homeY * PITCH.height;
  const pull = player.role === 'striker' ? 0.34 : 0.22;
  const tx = baseX + (ball.x - baseX) * pull * attackSign * 0.4 + (ball.x - (PITCH.x + PITCH.width / 2)) * pull * 0.25;
  const ty = baseY + (ball.y - baseY) * pull;
  return { x: tx, y: ty };
}

function goalkeeperSpot(player, ball) {
  const ownGoalX = player.team === 'home' ? PITCH.x + 14 : PITCH.x + PITCH.width - 14;
  const cy = pitchCenterY();
  const ty = cy + (ball.y - cy) * 0.32;
  const tx = ownGoalX + (player.team === 'home' ? 1 : -1) * Math.min(46, Math.abs(ball.x - ownGoalX) * 0.08);
  return { x: tx, y: ty };
}

// One AI step for a single player. The controlled Fox and the ball's owner
// are driven by the human, never here.
export function stepAiPlayer(player, world, dt) {
  const { ball } = world;
  if (player.role === 'goalkeeper') {
    // A keeper rushes a slow ball that comes into the box; otherwise he
    // shuffles along his line, tracking the ball's height on it.
    const boxX = player.team === 'home' ? PITCH.x + 150 : PITCH.x + PITCH.width - 150;
    const inBox =
      player.team === 'home' ? ball.x < boxX : ball.x > boxX;
    const ballSpeed = Math.hypot(ball.vx, ball.vy);
    if (inBox && ballSpeed < 260 && !ball.owner) {
      moveToward(player, ball.x, ball.y, SPRINT_SPEED * 0.9, dt);
    } else {
      const spot = goalkeeperSpot(player, ball);
      moveToward(player, spot.x, spot.y, WALK_SPEED * 0.9, dt);
    }
    clampToPitch(player);
    return;
  }

  const isHome = player.team === 'home';
  const ballOwnedByUs = ball.owner && ball.owner.team === player.team;
  const weHaveBall = ball.owner && ball.owner.team === player.team;
  const carrier = ball.owner;

  if (carrier && carrier.team !== player.team) {
    // Pressing: the nearest two opponents close on the carrier, the rest
    // fall back to the goal side of the ball.
    const opponents = world.players.filter((p) => p.team === player.team && p.role !== 'goalkeeper');
    const sorted = [...opponents].sort(
      (a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y),
    );
    const pressRank = sorted.indexOf(player);
    if (pressRank === 0) {
      moveToward(player, carrier.x, carrier.y, SPRINT_SPEED * 0.92, dt);
    } else if (pressRank === 1) {
      const midX = (carrier.x + (isHome ? PITCH.x : PITCH.x + PITCH.width)) / 2;
      moveToward(player, midX, carrier.y, WALK_SPEED, dt);
    } else {
      const spot = formationSpot(player, ball);
      moveToward(player, spot.x, spot.y, WALK_SPEED, dt);
    }
  } else if (weHaveBall && ballOwnedByUs) {
    // Off the ball, teammates make runs: the striker pushes up, the rest
    // spread wide so a pass always has somewhere to go.
    const spot = formationSpot(player, ball);
    const spread = player.role === 'striker' ? 60 : 26;
    const tx = spot.x + (player.team === 'home' ? spread : -spread);
    moveToward(player, tx, spot.y, WALK_SPEED * 1.05, dt);
  } else {
    // A loose ball: the nearest outfield player on each side chases it.
    const mates = world.players.filter((p) => p.team === player.team && p.role !== 'goalkeeper');
    const sorted = [...mates].sort(
      (a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y),
    );
    if (sorted[0] === player) {
      moveToward(player, ball.x, ball.y, SPRINT_SPEED * 0.95, dt);
    } else {
      const spot = formationSpot(player, ball);
      moveToward(player, spot.x, spot.y, WALK_SPEED, dt);
    }
  }
  clampToPitch(player);
}

// Control follows the Fox nearest the ball whenever the ball changes feet.
export function pickControlled(world) {
  const foxes = world.players.filter((p) => p.team === 'home' && p.role !== 'goalkeeper');
  if (world.ball.owner && world.ball.owner.team === 'home') return world.ball.owner;
  let best = foxes[0];
  let bestDist = Infinity;
  for (const fox of foxes) {
    const d = Math.hypot(fox.x - world.ball.x, fox.y - world.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = fox;
    }
  }
  return best;
}

// The human's Fox runs at the input vector; sprinting burns stamina and
// fades as the tank empties.
export function stepControlledPlayer(player, input, dt) {
  const move = input.moveVector();
  const wantsSprint = input.held('sprint') && (move.x !== 0 || move.y !== 0);
  const hasBall = player.hasBall === true;
  let speed = hasBall ? CARRIER_SPEED : WALK_SPEED;
  if (wantsSprint && player.stamina > 1) {
    speed = SPRINT_SPEED;
    player.stamina = Math.max(0, player.stamina - 34 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 14 * dt);
  }
  if (player.stamina < 20) speed *= 0.72;
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (move.x !== 0 || move.y !== 0) {
    player.faceX = move.x;
    player.faceY = move.y;
  }
  clampToPitch(player);
}
