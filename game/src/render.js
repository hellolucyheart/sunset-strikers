// Sunset Strikers — everything the eye sees: the striped pitch and its
// markings, both goals, the two kits, a ball that reads at speed, the crowd,
// the scoreboard and the screens before kickoff and after full time.
import { CANVAS, GOAL_DEPTH, GOAL_MOUTH_HALF, PITCH, PLAYER_RADIUS, BALL_RADIUS, TEAMS } from './config.js';
import { pitchCenterY } from './physics.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, world, time) {
  const strips = [
    { y: 6, height: 52 },
    { y: CANVAS.height - 58, height: 52 },
  ];
  for (const strip of strips) {
    ctx.fillStyle = '#12291d';
    ctx.fillRect(0, strip.y - 6, CANVAS.width, strip.height + 12);
    for (let x = 12; x < CANVAS.width - 8; x += 17) {
      for (let row = 0; row < 2; row++) {
        const y = strip.y + 10 + row * 22;
        const wave = Math.sin(time * 2 + x * 0.05 + row) * 0.5 + 0.5;
        const excited = world.crowd;
        const bounce = excited > 0.55 ? Math.abs(Math.sin(time * 9 + x * 0.11)) * 7 * excited : 0;
        const hue = (x * 7 + row * 130) % 360;
        ctx.fillStyle = `hsl(${hue} 55% ${38 + wave * 22}%)`;
        ctx.beginPath();
        ctx.arc(x, y - bounce, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  // Mown stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(x + (width / stripes) * i, y, width / stripes + 1, height);
  }
  // Touchlines and markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  const cy = pitchCenterY();
  ctx.beginPath();
  ctx.arc(x + width / 2, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + width / 2, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), cy - 130, 150, 260);
    ctx.strokeRect(Math.min(gx, gx + dir * 62), cy - 78, 62, 156);
    ctx.beginPath();
    ctx.arc(gx + dir * 108, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(gx, y, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, y + height, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = pitchCenterY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), cy - GOAL_MOUTH_HALF, GOAL_DEPTH, GOAL_MOUTH_HALF * 2);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const ny = cy - GOAL_MOUTH_HALF + (GOAL_MOUTH_HALF * 2 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + dir * GOAL_DEPTH, ny);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL_MOUTH_HALF);
    ctx.lineTo(gx, cy + GOAL_MOUTH_HALF);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, cy - GOAL_MOUTH_HALF, 5, 0, Math.PI * 2);
    ctx.arc(gx, cy + GOAL_MOUTH_HALF, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

function drawPlayer(ctx, player, world, time) {
  const team = TEAMS[player.team];
  const isControlled = world.controlled === player && world.screen === 'play';
  // Control ring under the human's Fox.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow, then the kit: a circle with a trim ring and a big number.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + 5, PLAYER_RADIUS, PLAYER_RADIUS * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.flash > 0 ? '#ffffff' : team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  if (player.role === 'goalkeeper') {
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x - 8, player.y);
    ctx.lineTo(player.x + 8, player.y);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.num), player.x, player.y + 0.5);
}

function drawBall(ctx, ball, world) {
  // Trail: the faster the ball, the longer the tail it leaves behind.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 140) {
    const steps = 6;
    for (let i = steps; i >= 1; i--) {
      const t = i / steps;
      const alpha = 0.16 * (1 - t);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(ball.x - ball.vx * 0.012 * i, ball.y - ball.vy * 0.012 * i, BALL_RADIUS * (1 - t * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const lift = ball.z;
  const drawX = ball.x;
  const drawY = ball.y - lift;
  // Shadow stays on the grass and shrinks as the ball rises.
  const shadowScale = Math.max(0.45, 1 - lift / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 4, BALL_RADIUS * shadowScale, BALL_RADIUS * 0.55 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with black pentagons, so it reads even at full speed.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(drawX, drawY, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(drawX, drawY, BALL_RADIUS - 0.75, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(drawX, drawY, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(drawX + Math.cos(a) * 5.5, drawY + Math.sin(a) * 5.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  void world;
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const cx = CANVAS.width / 2;
  const w = 470;
  const h = 46;
  const x = cx - w / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(8,20,14,0.92)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillText('FOX', x + 52, y + h / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${world.score.home}  :  ${world.score.away}`, cx, y + h / 2 + 1);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('HER', x + w - 52, y + h / 2 + 1);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(formatClock(world.clock), cx, y + h + 16);
}

function drawHud(ctx, world) {
  // Stamina bar for the controlled Fox, bottom left.
  const controlled = world.controlled;
  if (controlled && world.screen === 'play') {
    const x = 24;
    const y = CANVAS.height - 44;
    ctx.fillStyle = 'rgba(8,20,14,0.85)';
    roundRect(ctx, x - 8, y - 8, 220, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`FOX #${controlled.num}  STAMINA`, x, y + 7);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, x + 108, y + 1, 92, 12, 6);
    ctx.fill();
    const staminaColor = controlled.stamina > 35 ? '#ffd94d' : '#ff5a4d';
    ctx.fillStyle = staminaColor;
    roundRect(ctx, x + 108, y + 1, Math.max(4, 92 * (controlled.stamina / 100)), 12, 6);
    ctx.fill();
  }
  // Controls hint, bottom right; last event line, bottom centre.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · X pass · Space shoot · Shift sprint · Click pass · M mute', CANVAS.width - 24, CANVAS.height - 22);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText(world.lastEvent, CANVAS.width / 2, CANVAS.height - 22);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const cx = CANVAS.width / 2;
  const cy = 190;
  const pulse = 1 + Math.sin(performance.now() / 90) * 0.03;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(world.banner.text, 0, 0);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(world.banner.text, 0, 0);
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(6,18,12,0.62)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.fillText('SUNSET STRIKERS', CANVAS.width / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Azure Herons', CANVAS.width / 2, 282);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('A two-minute match. Pass, press, sprint — and put the ball in their net.', CANVAS.width / 2, 330);
  ctx.fillText('WASD / arrows to move · X to pass · Space to shoot · Shift to sprint · Click to pass', CANVAS.width / 2, 360);
  const blink = 0.55 + Math.sin(time * 3.2) * 0.45;
  ctx.fillStyle = `rgba(255,217,77,${blink})`;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to kick off', CANVAS.width / 2, 440);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('6 v 6 · first to the final whistle wins · an original game, drawn and scored by its maker', CANVAS.width / 2, 500);
  void world;
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(6,18,12,0.68)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const { home, away } = world.score;
  let result = 'FULL TIME — IT IS A DRAW';
  if (home > away) result = 'FULL TIME — EMBER FOXES WIN!';
  if (away > home) result = 'FULL TIME — AZURE HERONS WIN!';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(result, CANVAS.width / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`Ember Foxes  ${home}  :  ${away}  Azure Herons`, CANVAS.width / 2, 330);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(
    `Shots ${world.shotCount.home} – ${world.shotCount.away}   ·   Passes ${world.passCount.home} – ${world.passCount.away}`,
    CANVAS.width / 2,
    392,
  );
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', CANVAS.width / 2, 460);
}

export function renderWorld(ctx, world, time) {
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = '#0b1f16';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  drawCrowd(ctx, world, time);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players sort by y so the lower ones draw over the higher ones.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, player, world, time);
  drawBall(ctx, world.ball, world);
  for (const p of world.particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  drawScoreboard(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world, time);
  if (world.screen === 'fulltime') drawFullTime(ctx, world);
}
