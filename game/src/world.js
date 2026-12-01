// The game's rules and state, with no drawing and no browser in it: the lantern, the dew
// and ember blooms, the gloom wisps and their king, waves, combo, lives and score. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns: every pool is filled once, at boot.

import { COMBO, DEW, EMBER, FIELD, KING, LIVES, PLAYER, POOL, WAVE, WISP } from './config.js';

export const KIND_DEW = 0;
export const KIND_EMBER = 1;
export const KIND_WISP = 2;
export const KIND_KING = 3;

export const EVENT_COLLECT = 1;
export const EVENT_EMBER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_SCATTER = 32;
export const EVENT_NEAR = 64;
export const EVENT_DASH = 128;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0,
    radius: PLAYER.radius, invulnerable: 0,
    dashTime: 0, dashCooldown: 0, dashX: 0, dashY: 1, faceX: 0, faceY: -1,
  };
  const dew = [];
  for (let i = 0; i < POOL.dew; i += 1) dew.push({ active: false, x: 0, y: 0, radius: DEW.radius, phase: 0 });
  const embers = [];
  for (let i = 0; i < POOL.ember; i += 1) embers.push({ active: false, x: 0, y: 0, radius: EMBER.radius, ttl: 0, phase: 0 });
  const wisps = [];
  for (let i = 0; i < POOL.wisp; i += 1) {
    wisps.push({
      active: false, kind: KIND_WISP, x: 0, y: 0, vx: 0, vy: 0, radius: WISP.radius,
      speed: WISP.baseSpeed, nearMissed: false, respawn: 0, wander: 0,
    });
  }
  const particles = [];
  for (let i = 0; i < POOL.particle; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, ttl: 0, max: 1, size: 2, color: '#ffffff' });
  }
  const floaters = [];
  for (let i = 0; i < POOL.floater; i += 1) {
    floaters.push({ active: false, x: 0, y: 0, ttl: 0, max: 1, text: '', color: '#ffffff' });
  }

  const state = {
    player, dew, embers, wisps, particles, floaters,
    score: 0, lives: LIVES, wave: 1, dewCollected: 0, dewQuota: WAVE.quotaBase,
    combo: 1, comboTimer: 0, elapsed: 0,
    dewTimer: 0, emberTimer: 0, banner: 0, bannerWave: 0,
    shake: 0, flash: 0, lastCause: '', kingOut: false,
  };

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function countActive(list) {
    let n = 0;
    for (let i = 0; i < list.length; i += 1) if (list[i].active) n += 1;
    return n;
  }

  function randomPoint(margin) {
    return {
      x: margin + random() * (FIELD.width - margin * 2),
      y: margin + random() * (FIELD.height - margin * 2),
    };
  }

  function edgePoint() {
    const side = Math.floor(random() * 4);
    if (side === 0) return { x: random() * FIELD.width, y: -WISP.radius };
    if (side === 1) return { x: random() * FIELD.width, y: FIELD.height + WISP.radius };
    if (side === 2) return { x: -WISP.radius, y: random() * FIELD.height };
    return { x: FIELD.width + WISP.radius, y: random() * FIELD.height };
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (p === null) return;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.max = 0.5 + random() * 0.4;
      p.ttl = p.max;
      p.size = 2 + random() * 3;
      p.color = color;
    }
  }

  function floater(x, y, text, color) {
    const f = free(floaters);
    if (f === null) return;
    f.active = true;
    f.x = x;
    f.y = y;
    f.max = 1.1;
    f.ttl = f.max;
    f.text = text;
    f.color = color;
  }

  function spawnDew() {
    const d = free(dew);
    if (d === null) return;
    const p = randomPoint(48);
    d.active = true;
    d.x = p.x;
    d.y = p.y;
    d.phase = random() * Math.PI * 2;
  }

  function spawnEmber() {
    const e = free(embers);
    if (e === null) return;
    let anchor = null;
    for (let i = 0; i < wisps.length; i += 1) {
      if (wisps[i].active && wisps[i].kind === KIND_WISP) { anchor = wisps[i]; break; }
    }
    if (anchor === null) return;
    const angle = random() * Math.PI * 2;
    e.active = true;
    e.x = Math.min(FIELD.width - 40, Math.max(40, anchor.x + Math.cos(angle) * EMBER.nearWisp));
    e.y = Math.min(FIELD.height - 40, Math.max(40, anchor.y + Math.sin(angle) * EMBER.nearWisp));
    e.ttl = EMBER.lifetime;
    e.phase = random() * Math.PI * 2;
  }

  function wispSpeed() {
    return Math.min(WISP.maxSpeed, WISP.baseSpeed + WISP.speedPerWave * (state.wave - 1));
  }

  function spawnWisp(kind) {
    const w = free(wisps);
    if (w === null) return;
    const p = edgePoint();
    w.active = true;
    w.kind = kind;
    w.x = p.x;
    w.y = p.y;
    w.vx = 0;
    w.vy = 0;
    w.radius = kind === KIND_KING ? KING.radius : WISP.radius;
    w.speed = kind === KIND_KING ? KING.speed : wispSpeed();
    w.nearMissed = false;
    w.respawn = 0;
    w.wander = random() * Math.PI * 2;
  }

  function wispTargetCount() {
    return Math.min(WISP.maxCount, WISP.countBase + WISP.countPerWave * (state.wave - 1));
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.vx = 0;
    player.vy = 0;
    player.invulnerable = 0;
    player.dashTime = 0;
    player.dashCooldown = 0;
    player.faceX = 0;
    player.faceY = -1;
    for (const d of dew) d.active = false;
    for (const e of embers) e.active = false;
    for (const w of wisps) w.active = false;
    for (const p of particles) p.active = false;
    for (const f of floaters) f.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.dewCollected = 0;
    state.dewQuota = WAVE.quotaBase;
    state.combo = 1;
    state.comboTimer = 0;
    state.elapsed = 0;
    state.dewTimer = 0.3;
    state.emberTimer = EMBER.spawnInterval;
    state.banner = 0;
    state.bannerWave = 0;
    state.shake = 0;
    state.flash = 0;
    state.lastCause = '';
    state.kingOut = false;
    for (let i = 0; i < 3; i += 1) spawnDew();
    for (let i = 0; i < wispTargetCount(); i += 1) spawnWisp(KIND_WISP);
  }

  function collect(kind, x, y, base, color, label) {
    if (state.comboTimer > 0) state.combo = Math.min(COMBO.max, state.combo + 1);
    else state.combo = 1;
    state.comboTimer = COMBO.window;
    const points = base * state.combo;
    state.score += points;
    burst(x, y, color, kind === KIND_EMBER ? 16 : 8, 140);
    floater(x, y - 18, `+${points}${state.combo > 1 ? `  x${state.combo}` : ''}`, color);
    if (label !== '') floater(x, y - 40, label, color);
    return points;
  }

  function scatterWisp(w) {
    const isKing = w.kind === KIND_KING;
    w.active = false;
    w.respawn = WISP.respawnDelay;
    burst(w.x, w.y, isKing ? '#b78cff' : '#8a6fb8', isKing ? 26 : 14, 200);
    const points = isKing ? KING.scatterPoints : WISP.scatterPoints;
    state.score += points;
    floater(w.x, w.y - 20, `+${points} SCATTERED`, isKing ? '#d9b8ff' : '#c9b8e8');
    if (isKing) {
      state.kingOut = false;
      for (let i = 0; i < 2; i += 1) {
        const child = free(wisps);
        if (child === null) break;
        child.active = true;
        child.kind = KIND_WISP;
        child.x = Math.min(FIELD.width - 30, Math.max(30, w.x + (i === 0 ? -50 : 50)));
        child.y = Math.min(FIELD.height - 30, Math.max(30, w.y));
        child.vx = 0;
        child.vy = 0;
        child.radius = WISP.radius;
        child.speed = wispSpeed();
        child.nearMissed = false;
        child.respawn = 0;
        child.wander = random() * Math.PI * 2;
      }
    }
    return EVENT_SCATTER;
  }

  function hurtPlayer(w) {
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    player.invulnerable = PLAYER.invulnerable;
    state.shake = 0.35;
    state.flash = 0.3;
    state.lastCause = w.kind === KIND_KING ? 'the Gloom King' : 'a gloom wisp';
    burst(player.x, player.y, '#ff4d5e', 22, 240);
    burst(w.x, w.y, '#8a6fb8', 10, 160);
    floater(player.x, player.y - 30, 'CAUGHT!', '#ff8a9a');
    w.active = false;
    w.respawn = WISP.respawnDelay;
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  /**
   * One fixed step. `input` is {x, y} (each -1..1, the move wish) plus `dash` (true on the
   * frame the dash is pressed). With `harmless` set (the title screen's backdrop) things
   * drift but nothing touches the player and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.banner > 0) state.banner = Math.max(0, state.banner - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);

    // --- the lantern: accelerate toward the wish, coast when let go; dash bursts. ---
    const wishLen = Math.hypot(input.x, input.y);
    if (wishLen > 0.01) {
      player.faceX = input.x / wishLen;
      player.faceY = input.y / wishLen;
    }
    if (input.dash && player.dashCooldown === 0 && player.dashTime === 0 && !harmless) {
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      player.dashX = player.faceX;
      player.dashY = player.faceY;
      events |= EVENT_DASH;
      burst(player.x, player.y, '#ffe9a3', 6, 90);
    }
    if (player.dashTime > 0) {
      player.dashTime = Math.max(0, player.dashTime - dt);
      player.vx = player.dashX * PLAYER.dashSpeed;
      player.vy = player.dashY * PLAYER.dashSpeed;
    } else {
      player.vx += input.x * PLAYER.accel * dt;
      player.vy += input.y * PLAYER.accel * dt;
      const damp = Math.exp(-PLAYER.damping * dt);
      player.vx *= damp;
      player.vy *= damp;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > PLAYER.maxSpeed) {
        player.vx = (player.vx / speed) * PLAYER.maxSpeed;
        player.vy = (player.vy / speed) * PLAYER.maxSpeed;
      }
    }
    player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.height - player.radius, Math.max(player.radius, player.y + player.vy * dt));

    // --- spawns: dew keeps the field fed, embers open beside a wisp, wisps refill. ---
    state.dewTimer -= dt;
    if (state.dewTimer <= 0) {
      if (countActive(dew) < DEW.maxOnField) spawnDew();
      state.dewTimer += DEW.spawnInterval;
    }
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      if (countActive(embers) < EMBER.maxOnField) spawnEmber();
      state.emberTimer += EMBER.spawnInterval + random() * EMBER.spawnJitter;
    }
    let wispsOut = 0;
    for (const w of wisps) {
      if (w.active) wispsOut += 1;
      else if (w.respawn > 0) {
        w.respawn -= dt;
        if (w.respawn <= 0 && !harmless) spawnWisp(KIND_WISP);
      }
    }
    if (!harmless && wispsOut < wispTargetCount()) spawnWisp(KIND_WISP);
    if (!harmless && state.wave % KING.everyWave === 0 && !state.kingOut) {
      state.kingOut = true;
      spawnWisp(KIND_KING);
    }

    // --- dew and embers: drift, fade, get eaten. ---
    for (const d of dew) {
      if (!d.active) continue;
      d.phase += dt * 2;
      if (harmless) continue;
      if (dist2(d.x, d.y, player.x, player.y) < (d.radius + player.radius) ** 2) {
        d.active = false;
        state.dewCollected += 1;
        collect(KIND_DEW, d.x, d.y, DEW.points, '#7fe3ff', '');
        events |= EVENT_COLLECT;
      }
    }
    for (const e of embers) {
      if (!e.active) continue;
      e.phase += dt * 3;
      e.ttl -= dt;
      if (e.ttl <= 0) {
        e.active = false;
        continue;
      }
      if (harmless) continue;
      if (dist2(e.x, e.y, player.x, player.y) < (e.radius + player.radius) ** 2) {
        e.active = false;
        collect(KIND_EMBER, e.x, e.y, EMBER.points, '#ffc94d', 'EMBER BLOOM');
        events |= EVENT_EMBER;
      }
    }

    // --- the wave clears once its dew quota is gathered. ---
    if (!harmless && state.dewCollected >= state.dewQuota) {
      const bonus = WAVE.clearBonusBase + WAVE.clearBonusPerWave * state.wave;
      state.score += bonus;
      floater(player.x, player.y - 44, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffc94d');
      state.wave += 1;
      state.bannerWave = state.wave;
      state.banner = WAVE.bannerTime;
      state.dewCollected = 0;
      state.dewQuota = WAVE.quotaBase + WAVE.quotaPerWave * state.wave;
      events |= EVENT_WAVE;
    }

    // --- wisps: wander, then hunt; a dash scatters them, a touch costs a life. ---
    const dashing = player.dashTime > 0;
    for (const w of wisps) {
      if (!w.active) continue;
      w.wander += dt * 1.7;
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const hunt = harmless ? 0.25 : 1;
      const wx = Math.cos(w.wander) * 0.45;
      const wy = Math.sin(w.wander * 1.3) * 0.45;
      w.vx += ((dx / d) * hunt + wx) * w.speed * dt * 2.2;
      w.vy += ((dy / d) * hunt + wy) * w.speed * dt * 2.2;
      const ws = Math.hypot(w.vx, w.vy);
      if (ws > w.speed) {
        w.vx = (w.vx / ws) * w.speed;
        w.vy = (w.vy / ws) * w.speed;
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      if (w.x < -60 || w.x > FIELD.width + 60 || w.y < -60 || w.y > FIELD.height + 60) {
        const p = edgePoint();
        w.x = p.x;
        w.y = p.y;
      }
      if (harmless) continue;
      const touch = w.radius + player.radius;
      const near = touch + WISP.nearMissBand;
      if (d < touch) {
        if (dashing) {
          events |= scatterWisp(w);
        } else if (player.invulnerable === 0) {
          events |= hurtPlayer(w);
          if (events & EVENT_OVER) break;
        }
      } else if (d < near) {
        if (!w.nearMissed) {
          w.nearMissed = true;
          state.score += WISP.nearMissPoints;
          floater(player.x, player.y - 30, `CLOSE  +${WISP.nearMissPoints}`, '#c9b8e8');
          events |= EVENT_NEAR;
        }
      } else if (d > near + WISP.nearMissReset) {
        w.nearMissed = false;
      }
    }

    // --- particles and floating texts age out. ---
    for (const p of particles) {
      if (!p.active) continue;
      p.ttl -= dt;
      if (p.ttl <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-2 * dt);
      p.vy *= Math.exp(-2 * dt);
    }
    for (const f of floaters) {
      if (!f.active) continue;
      f.ttl -= dt;
      f.y -= 26 * dt;
      if (f.ttl <= 0) f.active = false;
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
