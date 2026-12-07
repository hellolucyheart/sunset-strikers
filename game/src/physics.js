// Sunset Strikers — the ball: friction, walls, posts, goals, kicks and the
// dribble. Everything here is pure motion; the match rules live in match.js.
import {
  BALL_FRICTION,
  BALL_RADIUS,
  BALL_STOP_SPEED,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  PASS_SPEED,
  PITCH,
  PLAYER_RADIUS,
  SHOT_LIFT,
  SHOT_SPEED,
} from './config.js';

export function pitchCenterY() {
  return PITCH.y + PITCH.height / 2;
}

export function inGoalMouth(y) {
  return Math.abs(y - pitchCenterY()) <= GOAL_MOUTH_HALF;
}

function postPositions() {
  const cy = pitchCenterY();
  return [
    { x: PITCH.x, y: cy - GOAL_MOUTH_HALF },
    { x: PITCH.x, y: cy + GOAL_MOUTH_HALF },
    { x: PITCH.x + PITCH.width, y: cy - GOAL_MOUTH_HALF },
    { x: PITCH.x + PITCH.width, y: cy + GOAL_MOUTH_HALF },
  ];
}

// Moves the ball one step. Returns 'goal-home' | 'goal-away' | 'post' | null:
// a goal when the ball crosses a goal line inside the mouth, a post bounce
// when it clips a post, otherwise it stays inside the pitch.
export function moveBall(ball, dt, sounds) {
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // A shot rises and falls back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < BALL_STOP_SPEED) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Goal mouths: crossing the line inside the mouth is a goal.
  if (ball.x - BALL_RADIUS <= PITCH.x && inGoalMouth(ball.y)) return 'goal-away';
  if (ball.x + BALL_RADIUS >= PITCH.x + PITCH.width && inGoalMouth(ball.y)) return 'goal-home';

  // The posts are hard little circles; the ball pings off them.
  let hitPost = false;
  for (const post of postPositions()) {
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const dist = Math.hypot(dx, dy);
    const min = BALL_RADIUS + 4;
    if (dist > 0 && dist < min) {
      const nx = dx / dist;
      const ny = dy / dist;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 2 * dot * nx;
        ball.vy -= 2 * dot * ny;
        ball.vx *= 0.82;
        ball.vy *= 0.82;
      }
      ball.x = post.x + nx * min;
      ball.y = post.y + ny * min;
      hitPost = true;
    }
  }
  if (hitPost && sounds) sounds.post();

  // The touchlines and the wall behind each goal bounce the ball back,
  // except inside a mouth, where the goal above already claimed it.
  const left = PITCH.x + BALL_RADIUS;
  const right = PITCH.x + PITCH.width - BALL_RADIUS;
  const top = PITCH.y + BALL_RADIUS;
  const bottom = PITCH.y + PITCH.height - BALL_RADIUS;
  if (ball.x < left && !inGoalMouth(ball.y)) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > right && !inGoalMouth(ball.y)) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // A ball that slips into the net's depth stops dead behind the line.
  if (ball.x < PITCH.x - GOAL_DEPTH) ball.x = PITCH.x - GOAL_DEPTH;
  if (ball.x > PITCH.x + PITCH.width + GOAL_DEPTH) ball.x = PITCH.x + PITCH.width + GOAL_DEPTH;
  return hitPost ? 'post' : null;
}

// A kick from (fromX, fromY) towards (toX, toY): a pass stays on the grass,
// a shot rises. Returns nothing; the ball is gone until someone traps it.
export function kickBall(ball, fromX, fromY, toX, toY, kind, sounds) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const speed = kind === 'shot' ? SHOT_SPEED : PASS_SPEED;
  ball.x = fromX + (dx / len) * (PLAYER_RADIUS + BALL_RADIUS + 2);
  ball.y = fromY + (dy / len) * (PLAYER_RADIUS + BALL_RADIUS + 2);
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = kind === 'shot' ? SHOT_LIFT : 0;
  ball.z = 0;
  ball.owner = null;
  ball.loose = true;
  ball.lastTouch = kind;
  if (sounds) {
    if (kind === 'shot') sounds.kick();
    else sounds.pass();
  }
}

// The dribble: a slow ball stays glued just ahead of its owner.
export function dribbleBall(ball, owner) {
  if (!owner) return;
  const speed = Math.hypot(owner.vx, owner.vy);
  const dirX = speed > 20 ? owner.vx / speed : owner.faceX;
  const dirY = speed > 20 ? owner.vy / speed : owner.faceY;
  ball.x = owner.x + dirX * (PLAYER_RADIUS + BALL_RADIUS + 1);
  ball.y = owner.y + dirY * (PLAYER_RADIUS + BALL_RADIUS + 1);
  ball.vx = owner.vx;
  ball.vy = owner.vy;
  ball.z = 0;
  ball.vz = 0;
}

// Can this player trap a loose ball? Only when it is slow enough or close.
export function canTrap(ball, player) {
  const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
  const speed = Math.hypot(ball.vx, ball.vy);
  return dist < PLAYER_RADIUS + BALL_RADIUS + 6 && (speed < 420 || ball.z > 24);
}
