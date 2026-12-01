// The screenshot scenes behind ?shot=play|ember|king|over. Each one plays the real rules
// forward from a fresh world for a fixed plan, steered by a simple autopilot (chase the
// nearest dew or a live ember bloom, keep clear of wisps, dash through one when it closes
// in), so the frame is what a real game looks like and the same seed always gives the same
// frame. The over scene's pilot never dashes and never dodges, so the dark catches it, as
// a hurried player is caught.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const PLAY_SECONDS = 34;
const EMBER_SECONDS = 90;
const EMBER_MIN_SCORE = 150;
const KING_SECONDS = 420;
const END_LIMIT_SECONDS = 600;

/**
 * The autopilot's move wish for this frame: toward the nearest dew (or an ember bloom when
 * one is live and close), away from any wisp nearer than the flee radius, and a dash when a
 * wisp is close ahead. `careless` plays the end scene: it chases dew and ignores wisps.
 */
function autopilot(state, careless) {
  const player = state.player;
  let target = null;
  for (let i = 0; i < state.embers.length; i += 1) {
    const e = state.embers[i];
    if (!e.active) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < 260 && (target === null || d < Math.hypot(target.x - player.x, target.y - player.y))) {
      target = e;
    }
  }
  if (target === null) {
    let best = Infinity;
    for (let i = 0; i < state.dew.length; i += 1) {
      const d = state.dew[i];
      if (!d.active) continue;
      const dist = Math.hypot(d.x - player.x, d.y - player.y);
      if (dist < best) {
        best = dist;
        target = d;
      }
    }
  }
  let x = 0;
  let y = 0;
  if (target !== null) {
    const d = Math.hypot(target.x - player.x, target.y - player.y) || 1;
    x = (target.x - player.x) / d;
    y = (target.y - player.y) / d;
  }
  let dash = false;
  if (!careless) {
    for (let i = 0; i < state.wisps.length; i += 1) {
      const w = state.wisps[i];
      if (!w.active) continue;
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 170) {
        // Flee, and dash straight through it when it is nearly on top of us.
        x += (dx / d) * 1.6;
        y += (dy / d) * 1.6;
        if (d < 64 && player.dashCooldown === 0) dash = true;
      }
    }
  }
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, dash };
}

/**
 * Set `world` to the named scene (play, ember, king or over; any other name is play) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'ember') {
    for (let i = 0; i < EMBER_SECONDS / STEP; i += 1) {
      const wish = autopilot(state, false);
      world.step(STEP, wish, false);
      const liveEmber = state.embers.some((e) => e.active);
      const wispNear = state.wisps.some((w) => w.active && Math.hypot(w.x - state.player.x, w.y - state.player.y) < 200);
      if (liveEmber && wispNear && state.score >= EMBER_MIN_SCORE) break;
      if (state.lives === 0) break;
    }
    return { screen: state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  if (name === 'king') {
    for (let i = 0; i < KING_SECONDS / STEP; i += 1) {
      const wish = autopilot(state, false);
      if (world.step(STEP, wish, false) & EVENT_OVER) break;
      if (state.wave >= 6 && state.kingOut) break;
    }
    return { screen: state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  if (name === 'over') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(state, true), false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: state.score };
  }
  for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
    if (world.step(STEP, autopilot(state, false), false) & EVENT_OVER) break;
  }
  return { screen: state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
