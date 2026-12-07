// Sunset Strikers — the frame loop and the wiring: input, sound, the match
// and the render, plus a small window.__soccer handle the play-test reads.
import { CANVAS } from './config.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { createWorld, updateWorld } from './match.js';
import { renderWorld } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;

const sounds = createSoundBank();
const input = createInput(canvas);
const world = createWorld(seed);

const shot = params.get('shot');
if (shot) applyShot(world, shot, sounds);

// The play-test (and any curious player) reads the live state here.
window.__soccer = {
  world,
  input,
  get screen() {
    return world.screen;
  },
  get score() {
    return { ...world.score };
  },
  get clock() {
    return world.clock;
  },
  get controlledNum() {
    return world.controlled ? world.controlled.num : null;
  },
  get ballOwner() {
    return world.ball.owner ? `${world.ball.owner.team} #${world.ball.owner.num}` : null;
  },
};

function announce(text) {
  if (status) status.textContent = text;
}

let last = performance.now();
let lastAnnounced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (input.wasPressed('mute')) {
    world.muted = sounds.toggleMute();
  }
  if (world.screen === 'play' || world.screen === 'title' || world.screen === 'fulltime' || world.screen === 'goal') {
    updateWorld(world, input, dt, sounds);
  }
  renderWorld(ctx, world, now / 1000);
  input.endFrame();

  const line = `${world.screen} ${world.score.home}:${world.score.away} ${Math.ceil(world.clock)}s ${world.lastEvent}`;
  if (line !== lastAnnounced) {
    lastAnnounced = line;
    announce(line);
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => sounds.unlock());
window.addEventListener('keydown', () => sounds.unlock(), { once: true });
requestAnimationFrame(frame);
