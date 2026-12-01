// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn with canvas shapes and gradients: no image or font files.
// The HUD is always on top during play: lantern flames for lives at the top left, the
// score big at the top centre, the wave and its dew quota at the top right.

import { FIELD, FONT, LIVES, PALETTE, POOL } from './config.js';
import { KIND_EMBER, KIND_KING } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, line: 32, bottom: 76 };

function flamePath(context, x, y, size) {
  context.beginPath();
  context.moveTo(x, y - size);
  context.bezierCurveTo(x + size * 0.7, y - size * 0.4, x + size * 0.55, y + size * 0.45, x, y + size * 0.6);
  context.bezierCurveTo(x - size * 0.55, y + size * 0.45, x - size * 0.7, y - size * 0.4, x, y - size);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const stars = [];
  const starRandom = createRandom(20261201);
  for (let i = 0; i < POOL.star; i += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height * 0.75,
      r: 0.6 + starRandom() * 1.6,
      twinkle: starRandom() * Math.PI * 2,
    });
  }
  const grass = [];
  for (let i = 0; i < 46; i += 1) {
    grass.push({ x: starRandom() * FIELD.width, h: 14 + starRandom() * 30, lean: (starRandom() - 0.5) * 18 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawBackground(elapsed) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.backdropTop);
    grad.addColorStop(1, PALETTE.backdropBottom);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(elapsed * 0.7 + s.twinkle));
      context.globalAlpha = a;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // A low moon, watching the garden.
    const moon = context.createRadialGradient(1120, 92, 4, 1120, 92, 60);
    moon.addColorStop(0, 'rgba(240, 236, 210, 0.9)');
    moon.addColorStop(0.35, 'rgba(240, 236, 210, 0.28)');
    moon.addColorStop(1, 'rgba(240, 236, 210, 0)');
    context.fillStyle = moon;
    context.fillRect(1040, 12, 160, 160);
    context.fillStyle = '#f0ecd2';
    context.beginPath();
    context.arc(1120, 92, 26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(180, 175, 150, 0.5)';
    context.beginPath();
    context.arc(1112, 84, 5, 0, Math.PI * 2);
    context.arc(1130, 100, 7, 0, Math.PI * 2);
    context.fill();
    // Grass along the bottom edge.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.height - 26, FIELD.width, 26);
    context.strokeStyle = PALETTE.grassEdge;
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (const g of grass) {
      context.beginPath();
      context.moveTo(g.x, FIELD.height - 24);
      context.quadraticCurveTo(g.x + g.lean, FIELD.height - 24 - g.h * 0.6, g.x + g.lean * 1.4, FIELD.height - 24 - g.h);
      context.stroke();
    }
  }

  function drawDew(d, elapsed) {
    void elapsed;
    const pulse = 0.75 + 0.25 * Math.sin(d.phase);
    const glow = context.createRadialGradient(d.x, d.y, 1, d.x, d.y, 26 * pulse);
    glow.addColorStop(0, 'rgba(127, 227, 255, 0.55)');
    glow.addColorStop(1, 'rgba(127, 227, 255, 0)');
    context.fillStyle = glow;
    context.fillRect(d.x - 28, d.y - 28, 56, 56);
    context.fillStyle = PALETTE.dew;
    context.beginPath();
    context.arc(d.x, d.y, d.radius * pulse, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 255, 255, 0.9)';
    context.beginPath();
    context.arc(d.x - 3, d.y - 3, 2.6, 0, Math.PI * 2);
    context.fill();
  }

  function drawEmber(e, elapsed) {
    const pulse = 0.85 + 0.3 * Math.sin(e.phase);
    const glow = context.createRadialGradient(e.x, e.y, 2, e.x, e.y, 52 * pulse);
    glow.addColorStop(0, 'rgba(255, 154, 61, 0.6)');
    glow.addColorStop(1, 'rgba(255, 154, 61, 0)');
    context.fillStyle = glow;
    context.fillRect(e.x - 56, e.y - 56, 112, 112);
    // Six petals, slowly turning; the bloom blinks when it is about to close.
    const alpha = e.ttl < 1.5 ? (Math.floor(elapsed * 6) % 2 === 0 ? 1 : 0.35) : 1;
    context.globalAlpha = alpha;
    context.fillStyle = PALETTE.ember;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + e.phase * 0.4;
      context.save();
      context.translate(e.x + Math.cos(a) * 11, e.y + Math.sin(a) * 11);
      context.rotate(a);
      context.beginPath();
      context.ellipse(0, 0, 9 * pulse, 5 * pulse, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.fillStyle = '#ffe9a3';
    context.beginPath();
    context.arc(e.x, e.y, 7 * pulse, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  function drawWisp(w, state) {
    const toPlayer = Math.atan2(state.player.y - w.y, state.player.x - w.x);
    const isKing = w.kind === KIND_KING;
    const edge = isKing ? PALETTE.kingEdge : PALETTE.wispEdge;
    const body = isKing ? PALETTE.king : PALETTE.wisp;
    const smoke = context.createRadialGradient(w.x, w.y, w.radius * 0.2, w.x, w.y, w.radius * 1.7);
    smoke.addColorStop(0, body);
    smoke.addColorStop(1, 'rgba(36, 26, 51, 0)');
    context.fillStyle = smoke;
    context.fillRect(w.x - w.radius * 1.8, w.y - w.radius * 1.8, w.radius * 3.6, w.radius * 3.6);
    // A wavy, smoky body.
    context.fillStyle = body;
    context.beginPath();
    const points = isKing ? 14 : 10;
    for (let i = 0; i <= points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const wobble = 1 + 0.12 * Math.sin(a * 3 + w.wander * 2);
      const px = w.x + Math.cos(a) * w.radius * wobble;
      const py = w.y + Math.sin(a) * w.radius * wobble;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    context.strokeStyle = edge;
    context.lineWidth = 2.5;
    context.stroke();
    if (isKing) {
      // Jagged crown spikes.
      context.fillStyle = PALETTE.kingEdge;
      context.beginPath();
      for (let i = -2; i <= 2; i += 1) {
        const bx = w.x + i * 16;
        context.moveTo(bx - 8, w.y - w.radius + 6);
        context.lineTo(bx, w.y - w.radius - 16 + Math.abs(i) * 5);
        context.lineTo(bx + 8, w.y - w.radius + 6);
      }
      context.fill();
    }
    // Eyes that track the lantern.
    const eyeCount = isKing ? 3 : 2;
    for (let i = 0; i < eyeCount; i += 1) {
      const spread = isKing ? (i - 1) * 16 : (i === 0 ? -8 : 8);
      const ex = w.x + Math.cos(toPlayer) * 6 + Math.cos(toPlayer + Math.PI / 2) * spread;
      const ey = w.y + Math.sin(toPlayer) * 6 + Math.sin(toPlayer + Math.PI / 2) * spread - (isKing ? 4 : 0);
      context.fillStyle = PALETTE.wispEye;
      context.beginPath();
      context.arc(ex, ey, isKing ? 5 : 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(ex + 1, ey - 1, 1.4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPlayer(state, elapsed) {
    const p = state.player;
    if (p.invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0) return; // blink while hurt
    const flicker = 0.9 + 0.12 * Math.sin(elapsed * 9) + 0.05 * Math.sin(elapsed * 23);
    const halo = context.createRadialGradient(p.x, p.y, 4, p.x, p.y, 78 * flicker);
    halo.addColorStop(0, 'rgba(255, 233, 163, 0.55)');
    halo.addColorStop(0.5, 'rgba(255, 180, 80, 0.18)');
    halo.addColorStop(1, 'rgba(255, 180, 80, 0)');
    context.fillStyle = halo;
    context.fillRect(p.x - 84, p.y - 84, 168, 168);
    // The lantern body.
    context.fillStyle = PALETTE.playerBody;
    context.beginPath();
    context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9a13b';
    context.lineWidth = 2.5;
    context.stroke();
    // The flame inside.
    context.fillStyle = PALETTE.playerFlame;
    flamePath(context, p.x, p.y + 2, 8 * flicker);
    context.fill();
    context.fillStyle = '#fff3c4';
    flamePath(context, p.x, p.y + 4, 4.5 * flicker);
    context.fill();
    // The handle arc.
    context.strokeStyle = '#c9a13b';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(p.x, p.y - 2, p.radius + 3, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    // Dash readiness: a gold ring when the dash is ready.
    if (p.dashCooldown === 0) {
      context.strokeStyle = 'rgba(255, 201, 77, 0.9)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
      context.stroke();
    } else {
      const frac = 1 - p.dashCooldown / 1.1;
      context.strokeStyle = 'rgba(255, 201, 77, 0.35)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, p.radius + 8, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      context.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.ttl / p.max);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawFloaters(state) {
    context.textBaseline = 'alphabetic';
    for (const f of state.floaters) {
      if (!f.active) continue;
      context.globalAlpha = Math.max(0, Math.min(1, (f.ttl / f.max) * 1.6));
      text(f.text, f.x, f.y, 20, f.color, 'center', '700 ');
    }
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    // Lives: lantern flames in the top-left corner.
    text('LIVES', 24, 16, 15, PALETTE.muted, 'left', '700 ');
    for (let i = 0; i < LIVES; i += 1) {
      const x = 34 + i * 30;
      const y = 48;
      context.fillStyle = i < state.lives ? PALETTE.playerFlame : 'rgba(120, 120, 120, 0.35)';
      flamePath(context, x, y, 10);
      context.fill();
    }
    // Score: big, top centre.
    text(`SCORE ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 12, 30, PALETTE.text, 'center', '800 ');
    if (state.combo > 1) {
      text(`COMBO x${state.combo}`, FIELD.width / 2, 46, 18, PALETTE.gold, 'center', '700 ');
    }
    // Wave and its dew quota: top right.
    text(`WAVE ${state.wave}`, FIELD.width - 24, 12, 26, PALETTE.text, 'right', '800 ');
    text(`DEW ${state.dewCollected}/${state.dewQuota}`, FIELD.width - 24, 44, 17, PALETTE.muted, 'right', '700 ');
    // Dash hint, bottom left, quiet: above the grass line so the blades never cover it.
    text('SPACE / CLICK: dash through a wisp   ·   P: pause   ·   M: mute', 24, FIELD.height - 42, 15, 'rgba(154, 163, 192, 0.75)', 'left');
  }

  function drawBanner(state) {
    if (state.banner <= 0) return;
    const a = Math.min(1, state.banner / 0.5);
    context.globalAlpha = a;
    text(`WAVE ${state.bannerWave}`, FIELD.width / 2, 150, 52, PALETTE.gold, 'center', '800 ');
    text(state.bannerWave % 3 === 0 ? 'the Gloom King stirs…' : 'the garden darkens…', FIELD.width / 2, 210, 22, PALETTE.text, 'center');
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = 150 + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, accent ?? PALETTE.text, 'center', '800 ');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 130 + i * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.gold, 'center', '700 ');
  }

  function drawField(state, elapsed, withPlayer) {
    drawBackground(elapsed);
    for (const d of state.dew) if (d.active) drawDew(d, elapsed);
    for (const e of state.embers) if (e.active) drawEmber(e, elapsed);
    for (const w of state.wisps) if (w.active) drawWisp(w, state);
    if (withPlayer) drawPlayer(state, elapsed);
    drawParticles(state);
    drawFloaters(state);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, cause) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdropTop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 26 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 26 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    const elapsed = state.elapsed;
    if (screen === SCREEN_TITLE) {
      drawField(state, elapsed, false);
      drawPanel('LUMEN', [
        'the last lantern of the hollow garden',
        '',
        'Gather dew. Chain combos. Risk the ember blooms',
        'that open beside the wisps — and dash through a wisp',
        'to scatter it. Lose all three flames and the dark wins.',
        '',
        'Move: WASD / arrows, or hold the mouse · Dash: Space / click',
        `Best score: ${best.toLocaleString('en-US')}`,
      ], 'Press Space or click to light the lantern', PALETTE.gold);
      return;
    }
    drawField(state, elapsed, true);
    drawHud(state);
    drawBanner(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The wisps will wait for you.'], 'Press P to keep playing');
    } else if (screen === SCREEN_OVER) {
      drawPanel('GAME OVER', [
        '',
        `Final score: ${state.score.toLocaleString('en-US')}`,
        `Best score: ${Math.max(best, state.score).toLocaleString('en-US')}`,
        `Wave reached: ${state.wave}`,
        cause !== '' ? `Caught by ${cause}.` : '',
      ], 'Press Space or click to play again', PALETTE.danger);
    }
    if (state.flash > 0) {
      context.fillStyle = `rgba(255, 40, 60, ${state.flash * 0.55})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Convert a pointer's CSS pixels on the canvas into field coordinates. */
    toField(cssX, cssY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (cssX / rect.width) * FIELD.width,
        y: (cssY / rect.height) * FIELD.height,
      };
    },
  };
}
