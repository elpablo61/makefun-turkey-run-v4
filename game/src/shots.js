// Screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (chase the
// nearest platform above, jump under it, sidestep a falling knife), so the frame is what
// a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 8;
const END_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;

function knifeAbove(state, x, horizon) {
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_KNIFE) continue;
      const y = item.y + item.speed * t;
      if (y > state.player.y - 160 && y < state.player.y + 40 && Math.abs(item.x + 9 - x) < 34) return true;
    }
  }
  return false;
}

// A knife already close overhead: run away from its line, not toward the target.
function knifeDodge(state) {
  const p = state.player;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE) continue;
    if (item.y < p.y - 220 || item.y > p.y) continue;
    if (Math.abs(item.x + 9 - (p.x + p.width / 2)) < 56) return item.x + 9 < p.x + p.width / 2 ? 1 : -1;
  }
  return 0;
}

function autopilot(state, cautious) {
  const p = state.player;
  // Nearest platform above the turkey's feet that it can reach. A platform whose
  // top is a few pixels below the feet still counts: while falling, that is the
  // next landing, and steering away from it walks the turkey off its edge.
  let target = null;
  for (const plat of state.platforms) {
    const feet = p.y + p.height;
    if (p.onGround && plat.y >= feet - 2 && plat.y <= feet + 2) continue; // standing here
    if (plat.y >= feet + 40 || plat.y < p.y - 280) continue;
    if (!target || plat.y > target.y) target = plat;
  }
  let dir = 0;
  let jump = false;
  if (target) {
    const cx = p.x + p.width / 2;
    const tx = target.x + target.width / 2;
    dir = tx > cx + 10 ? 1 : tx < cx - 10 ? -1 : 0;
    // Jump once lined up under the next platform, even straight above it.
    jump = p.onGround && Math.abs(tx - cx) < 200;
  }
  if (cautious && knifeAbove(state, p.x + p.width / 2 + dir * 30, 0.8)) dir = -dir || 1;
  const dodge = cautious ? knifeDodge(state) : 0;
  if (dodge !== 0) dir = dodge;
  return { dir, jump };
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const cautious = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(world.state, cautious);
    const hide = !cautious && world.state.farmer.seen;
    const events = world.step(STEP, move.dir, hide, move.jump, false);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
