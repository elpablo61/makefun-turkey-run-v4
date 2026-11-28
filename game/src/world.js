// World state for The Great Gravy Escape: the turkey climbs three floors of platforms
// toward the pantry window while Farmer Bram climbs after it from below. Knives fall,
// oven jets fire on a timer, corn scores, a gravy boat shields, and a pot lid hides.
import {
  VIEW_W, WORLD_HEIGHT, FLOOR_HEIGHT, WIN_Y, GRAVITY, MOVE_SPEED, JUMP_SPEED,
  LIVES, FARMER_BASE_CLIMB, FARMER_SEEN_BOOST, FARMER_HIDDEN_SLOW,
  KNIFE_FALL_MIN, KNIFE_FALL_MAX,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;
export const EVENT_SPOTTED = 8;
export const EVENT_PICKUP = 16;
export const KIND_CORN = 'corn';
export const KIND_KNIFE = 'knife';
export const KIND_GRAVY = 'gravy';

const PLATFORM_GAP = 95;

export function createWorld(random) {
  const state = freshState();
  let time = 0;
  let knifeTimer = 1.2;
  let jetPhase = 0;

  function freshState() {
    return {
      player: { x: VIEW_W / 2 - 17, y: WORLD_HEIGHT - 46, width: 34, height: 40, vx: 0, vy: 0, onGround: true, facing: 1, hidden: false, shield: 0, invuln: 0 },
      farmer: { x: VIEW_W / 2 - 24, y: WORLD_HEIGHT + 200, width: 48, height: 64, seen: false },
      platforms: [],
      items: [],
      jets: [],
      score: 0,
      bestHeight: WORLD_HEIGHT,
      lives: LIVES,
      floor: 1,
      won: false,
      over: false,
      caught: false,
      spottedFlash: 0,
      cameraY: WORLD_HEIGHT - 640,
    };
  }

  function buildKitchen() {
    const plats = [];
    // Ground floor (porch) and the top window sill are solid.
    plats.push({ x: 0, y: WORLD_HEIGHT - 6, width: VIEW_W, height: 12, kind: 'floor' });
    plats.push({ x: VIEW_W / 2 - 90, y: WIN_Y + 46, width: 180, height: 14, kind: 'sill' });
    let y = WORLD_HEIGHT - PLATFORM_GAP;
    let floor = 1;
    let prevCentre = VIEW_W / 2;
    while (y > WIN_Y + 140) {
      floor = Math.floor((WORLD_HEIGHT - y) / FLOOR_HEIGHT) + 1;
      const w = random.range(100, 175);
      // Chain the climb: each platform's centre stays within one jump of the last,
      // so the way up is always reachable and never a blind leap across the room.
      const centre = Math.max(w / 2 + 20, Math.min(VIEW_W - w / 2 - 20, prevCentre + random.range(-230, 230)));
      const x = centre - w / 2;
      prevCentre = centre;
      const kind = random.next() < 0.22 ? 'shelf' : 'counter';
      const p = { x, y, width: w, height: 14, kind, hide: false, corn: false };
      if (random.next() < 0.3) p.hide = true;
      if (random.next() < 0.55) p.corn = true;
      plats.push(p);
      y -= PLATFORM_GAP + random.range(-14, 18);
    }
    state.platforms = plats;
    state.items = [];
    for (const p of plats) {
      if (p.corn) state.items.push({ kind: KIND_CORN, x: p.x + p.width / 2 - 10, y: p.y - 22, width: 20, height: 20, active: true, speed: 0 });
      if (random.next() < 0.06) state.items.push({ kind: KIND_GRAVY, x: p.x + p.width / 2 - 11, y: p.y - 24, width: 22, height: 22, active: true, speed: 0 });
    }
    // Oven jets live on kitchen and pantry floors, bolted under a platform edge.
    state.jets = [];
    for (const p of plats) {
      if (p.kind === 'counter' && p.y < WORLD_HEIGHT - FLOOR_HEIGHT && random.next() < 0.4) {
        state.jets.push({ x: p.x + p.width / 2 - 14, y: p.y - 4, width: 28, height: 10, offset: random.range(0, 2.4), active: false, telegraph: false });
      }
    }
  }

  function reset() {
    const keep = state;
    Object.assign(state, freshState());
    state.platforms = keep.platforms;
    time = 0;
    knifeTimer = 1.2;
    buildKitchen();
  }

  function floorOf(y) {
    return Math.min(3, Math.max(1, Math.floor((WORLD_HEIGHT - y) / FLOOR_HEIGHT) + 1));
  }

  function farmerSeesTurkey() {
    const p = state.player;
    const f = state.farmer;
    if (p.hidden) return false;
    const dy = p.y - f.y;
    return dy < -40 && dy > -460 && Math.abs(p.x + p.width / 2 - (f.x + f.width / 2)) < 300;
  }

  function spawnKnife() {
    const camTop = state.cameraY;
    state.items.push({
      kind: KIND_KNIFE,
      x: random.range(30, VIEW_W - 50),
      y: camTop - 30,
      width: 18,
      height: 52,
      active: true,
      speed: random.range(KNIFE_FALL_MIN, KNIFE_FALL_MAX) + (state.floor - 1) * 40,
      sway: random.range(0, 6.28),
    });
  }

  function overlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function step(dt, direction, hideHeld, jump, attract, eventsOut) {
    let events = 0;
    time += dt;
    const p = state.player;
    if (state.over) return 0;

    // --- turkey movement ---
    const speed = MOVE_SPEED * (p.shield > 0 ? 1.15 : 1);
    p.vx = direction * speed;
    if (direction !== 0) p.facing = direction;
    if (jump && p.onGround) {
      p.vy = -JUMP_SPEED;
      p.onGround = false;
      p.hidden = false;
    }
    p.vy += GRAVITY * dt;
    if (p.vy > 900) p.vy = 900;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 0) p.x = 0;
    if (p.x + p.width > VIEW_W) p.x = VIEW_W - p.width;

    // Land on platforms (only when falling onto their top).
    p.onGround = false;
    for (const plat of state.platforms) {
      if (p.vy >= 0 && p.x + p.width > plat.x + 4 && p.x < plat.x + plat.width - 4) {
        const prevBottom = p.y + p.height - p.vy * dt;
        if (prevBottom <= plat.y + 8 && p.y + p.height >= plat.y && p.y + p.height <= plat.y + 26) {
          p.y = plat.y - p.height;
          p.vy = 0;
          p.onGround = true;
        }
      }
    }
    if (p.y + p.height >= WORLD_HEIGHT) {
      p.y = WORLD_HEIGHT - p.height;
      p.vy = 0;
      p.onGround = true;
    }

    // --- hiding under a pot lid ---
    let onHideSpot = false;
    if (p.onGround) {
      for (const plat of state.platforms) {
        if (plat.hide && p.y + p.height >= plat.y - 2 && p.y + p.height <= plat.y + 26 && p.x + p.width > plat.x && p.x < plat.x + plat.width) onHideSpot = true;
      }
    }
    const wasHidden = p.hidden;
    p.hidden = Boolean(hideHeld && onHideSpot && p.onGround);
    if (p.hidden && !wasHidden) events |= EVENT_SPOTTED;

    // --- farmer climbs; faster when he sees the turkey, slower when it hides ---
    const seen = farmerSeesTurkey();
    if (seen && !state.farmer.seen) events |= EVENT_SPOTTED;
    state.farmer.seen = seen;
    if (seen) state.spottedFlash = 0.9;
    else if (state.spottedFlash > 0) state.spottedFlash -= dt;
    let climb = FARMER_BASE_CLIMB + (state.floor - 1) * 7;
    if (seen) climb += FARMER_SEEN_BOOST;
    if (p.hidden) climb *= FARMER_HIDDEN_SLOW;
    state.farmer.y -= climb * dt;
    state.farmer.x += (p.x - state.farmer.x) * 0.35 * dt;
    if (!attract && p.y + p.height >= state.farmer.y - 6) {
      state.over = true;
      state.caught = true;
      return EVENT_OVER;
    }

    // --- height, score, floor ---
    if (p.y < state.bestHeight) {
      state.score += Math.round((state.bestHeight - p.y) / 10);
      state.bestHeight = p.y;
    }
    state.floor = floorOf(p.y);
    if (p.y <= WIN_Y + 40) {
      state.over = true;
      state.won = true;
      state.score += 500;
      return EVENT_OVER | EVENT_WIN;
    }

    // --- knives ---
    knifeTimer -= dt;
    if (knifeTimer <= 0) {
      spawnKnife();
      knifeTimer = Math.max(0.9, 2.2 - (state.floor - 1) * 0.3 - time * 0.0015);
    }
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_KNIFE) continue;
      item.y += item.speed * dt;
      item.sway += dt * 3;
      item.x += Math.sin(item.sway) * 14 * dt;
      if (item.y > state.cameraY + 700) item.active = false;
    }

    // --- oven jets: telegraph, then flame ---
    jetPhase += dt;
    for (const jet of state.jets) {
      const cyc = (jetPhase + jet.offset) % 2.4;
      jet.telegraph = cyc > 1.4 && cyc <= 1.9;
      jet.active = cyc > 1.9;
    }

    // --- timers ---
    if (p.invuln > 0) p.invuln -= dt;
    if (p.shield > 0) p.shield -= dt;

    // --- hits ---
    function takeHit() {
      if (p.invuln > 0 || p.shield > 0) {
        if (p.shield > 0) p.shield = 0;
        p.invuln = 1.2;
        return EVENT_HIT;
      }
      state.lives -= 1;
      p.invuln = 1.4;
      p.vy = -420;
      if (state.lives <= 0) {
        state.over = true;
        state.caught = true;
        return EVENT_OVER | EVENT_HIT;
      }
      return EVENT_HIT;
    }
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE && overlap(p, item) && !p.hidden) {
        item.active = false;
        events |= takeHit();
        if (state.over) return events;
      }
      if (item.kind === KIND_CORN && overlap(p, item)) {
        item.active = false;
        state.score += 100;
        events |= EVENT_PICKUP;
      }
      if (item.kind === KIND_GRAVY && overlap(p, item)) {
        item.active = false;
        p.shield = 5;
        state.score += 50;
        events |= EVENT_PICKUP;
      }
    }
    for (const jet of state.jets) {
      if (jet.active) {
        const flame = { x: jet.x - 6, y: jet.y - 64, width: jet.width + 12, height: 64 };
        if (overlap(p, flame) && !p.hidden) {
          events |= takeHit();
          if (state.over) return events;
        }
      }
    }

    // --- camera follows the climb ---
    const targetCam = Math.max(0, Math.min(WORLD_HEIGHT - 640, p.y - 380));
    state.cameraY += (targetCam - state.cameraY) * Math.min(1, dt * 6);
    if (attract) state.cameraY = targetCam;
    return events;
  }

  buildKitchen();
  return { state, reset, step };
}
