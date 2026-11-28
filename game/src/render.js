// Canvas painter for The Great Gravy Escape: warm autumn kitchen, hand-drawn shapes
// only (no image files). Screens: title, play, paused, over (escaped or caught).
import { VIEW_W, VIEW_H, FLOOR_NAMES, WORLD_HEIGHT, FLOOR_HEIGHT, WIN_Y } from './config.js';
import { KIND_CORN, KIND_GRAVY, KIND_KNIFE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SKY = ['#f7c873', '#f2a65a', '#e07b39'];
const WOOD = '#8a5a2b';
const WOOD_DARK = '#6b421e';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let lastDraw = null;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
    // Setting canvas.width clears it: repaint the last scene right away so a
    // resize after the shot's paint (or a late window size) never leaves a blank.
    if (lastDraw) draw(lastDraw.state, lastDraw.screen, lastDraw.best);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawBackground(camY, floor) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, SKY[0]);
    g.addColorStop(0.6, SKY[1]);
    g.addColorStop(1, SKY[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Wallpaper stripes drift past as the camera climbs.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = -((camY / 3) % 96); x < VIEW_W; x += 96) ctx.fillRect(x, 0, 34, VIEW_H);
    // The open window waits at the top of the climb.
    const winY = WIN_Y - camY;
    if (winY > -120 && winY < VIEW_H + 40) {
      ctx.fillStyle = '#fff6d8';
      ctx.fillRect(VIEW_W / 2 - 100, winY - 8, 200, 120);
      ctx.fillStyle = '#7ec8f7';
      ctx.fillRect(VIEW_W / 2 - 88, winY + 4, 176, 96);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(VIEW_W / 2 - 40, winY + 30, 16, 0, 6.29);
      ctx.arc(VIEW_W / 2 + 30, winY + 60, 20, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREEDOM', VIEW_W / 2, winY + 132);
    }
    // Floor band labels on the left edge.
    ctx.fillStyle = 'rgba(60,30,5,0.55)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    for (let f = 1; f <= 3; f += 1) {
      const y = WORLD_HEIGHT - (f - 1) * FLOOR_HEIGHT - camY - 24;
      if (y > 0 && y < VIEW_H) ctx.fillText(FLOOR_NAMES[f - 1], 14, y);
    }
    void floor;
  }

  function drawPlatform(p, camY) {
    const y = p.y - camY;
    if (y < -30 || y > VIEW_H + 30) return;
    ctx.fillStyle = p.kind === 'shelf' ? '#a06a35' : WOOD;
    ctx.fillRect(p.x, y, p.width, p.height);
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(p.x, y + p.height - 4, p.width, 4);
    if (p.kind === 'counter') {
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(p.x + 4, y - 6, p.width - 8, 6);
    }
    if (p.hide) {
      // A pot lid to duck under.
      ctx.fillStyle = '#c0c8d0';
      ctx.beginPath();
      ctx.arc(p.x + p.width / 2, y - 2, 26, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#8a939e';
      ctx.fillRect(p.x + p.width / 2 - 3, y - 30, 6, 8);
    }
  }

  function drawTurkey(p, camY) {
    const x = p.x + p.width / 2;
    const y = p.y + p.height - camY;
    if (y < -60 || y > VIEW_H + 60) return;
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) return; // hit blink
    ctx.save();
    ctx.translate(x, y);
    if (p.hidden) {
      // Only the tail feathers poke out from under the lid.
      ctx.fillStyle = '#b06a2a';
      for (let i = -2; i <= 2; i += 1) {
        ctx.save();
        ctx.rotate(i * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, -14, 7, 16, 0, 0, 6.29);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    // Tail fan.
    ctx.fillStyle = '#c07a2e';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.ellipse(0, -34, 9, 24, 0, 0, 6.29);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5a24';
    ctx.beginPath();
    ctx.ellipse(0, -16, 17, 19, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#a86f30';
    ctx.beginPath();
    ctx.ellipse(0, -12, 11, 12, 0, 0, 6.29);
    ctx.fill();
    // Head, beak, wattle.
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath();
    ctx.arc(6 * p.facing, -38, 10, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#e8a020';
    ctx.beginPath();
    ctx.moveTo(6 * p.facing + 8 * p.facing, -40);
    ctx.lineTo(6 * p.facing + 18 * p.facing, -36);
    ctx.lineTo(6 * p.facing + 8 * p.facing, -33);
    ctx.fill();
    ctx.fillStyle = '#d23c2a';
    ctx.beginPath();
    ctx.ellipse(6 * p.facing + 4, -30, 3, 6, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(6 * p.facing + 3, -41, 2, 0, 6.29);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#e8a020';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-5, 4);
    ctx.moveTo(5, 0);
    ctx.lineTo(5, 4);
    ctx.stroke();
    if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(255,215,80,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -18, 30, 0, 6.29);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarmer(f, camY) {
    const x = f.x + f.width / 2;
    const y = f.y - camY;
    if (y < -90 || y > VIEW_H + 90) return;
    ctx.save();
    ctx.translate(x, y);
    // Overalls and shirt.
    ctx.fillStyle = '#3a6db0';
    ctx.fillRect(-20, -58, 40, 58);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-20, -58, 40, 16);
    // Arms reaching up.
    ctx.strokeStyle = '#e8b88a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-16, -48);
    ctx.lineTo(-26, -78);
    ctx.moveTo(16, -48);
    ctx.lineTo(26, -78);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(0, -70, 15, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#e8c832';
    ctx.beginPath();
    ctx.ellipse(0, -80, 24, 7, 0, 0, 6.29);
    ctx.fill();
    ctx.fillRect(-13, -96, 26, 16);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-5, -72, 2, 0, 6.29);
    ctx.arc(5, -72, 2, 0, 6.29);
    ctx.fill();
    ctx.restore();
    if (f.seen) {
      ctx.fillStyle = '#d23c2a';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED!', x, y - 108);
    }
  }

  function drawItems(state, camY) {
    for (const item of state.items) {
      if (!item.active) continue;
      const y = item.y - camY;
      if (y < -70 || y > VIEW_H + 70) continue;
      if (item.kind === KIND_CORN) {
        ctx.fillStyle = '#f7c948';
        ctx.beginPath();
        ctx.ellipse(item.x + 10, y + 10, 8, 11, 0, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = '#3f7a2a';
        ctx.fillRect(item.x + 8, y + 18, 4, 6);
      } else if (item.kind === KIND_GRAVY) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(item.x + 11, y + 11, 12, 8, 0, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = '#b06a2a';
        ctx.fillRect(item.x + 9, y + 2, 4, 6);
      } else if (item.kind === KIND_KNIFE) {
        ctx.save();
        ctx.translate(item.x + 9, y + 26);
        ctx.rotate(Math.sin(item.sway) * 0.12);
        ctx.fillStyle = '#dfe6ec';
        ctx.beginPath();
        ctx.moveTo(-6, -26);
        ctx.lineTo(6, -26);
        ctx.lineTo(0, 8);
        ctx.fill();
        ctx.fillStyle = '#5a3a1a';
        ctx.fillRect(-5, 8, 10, 16);
        ctx.restore();
      }
    }
    for (const jet of state.jets) {
      const y = jet.y - camY;
      if (y < -90 || y > VIEW_H + 30) continue;
      ctx.fillStyle = '#7a7f85';
      ctx.fillRect(jet.x - 4, y, jet.width + 8, 10);
      if (jet.telegraph) {
        ctx.fillStyle = 'rgba(255,120,40,0.5)';
        ctx.fillRect(jet.x - 6, y - 30, jet.width + 12, 30);
      }
      if (jet.active) {
        ctx.fillStyle = '#ff7a1a';
        ctx.beginPath();
        ctx.moveTo(jet.x - 6, y);
        ctx.lineTo(jet.x + jet.width / 2, y - 64);
        ctx.lineTo(jet.x + jet.width + 6, y);
        ctx.fill();
        ctx.fillStyle = '#ffd23c';
        ctx.beginPath();
        ctx.moveTo(jet.x + 2, y);
        ctx.lineTo(jet.x + jet.width / 2, y - 40);
        ctx.lineTo(jet.x + jet.width - 2, y);
        ctx.fill();
      }
    }
  }

  function drawHud(state) {
    ctx.fillStyle = 'rgba(30,16,4,0.72)';
    ctx.fillRect(0, 0, VIEW_W, 46);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'left';
    const feet = Math.max(0, Math.round((WORLD_HEIGHT - state.bestHeight) / 10));
    ctx.fillText(`SCORE ${state.score}`, 14, 30);
    ctx.fillText(`${feet} FT UP`, 220, 30);
    ctx.fillText(FLOOR_NAMES[state.floor - 1], 400, 30);
    ctx.textAlign = 'right';
    let hearts = '';
    for (let i = 0; i < state.lives; i += 1) hearts += '♥ ';
    ctx.fillStyle = '#ff6a5a';
    ctx.fillText(hearts || '—', VIEW_W - 14, 30);
    // Farmer closeness bar: fills as Bram closes in (within 300 px), red when near.
    const dist = state.farmer.y - state.player.y;
    const closeness = 1 - Math.max(0, Math.min(1, dist / 300));
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(VIEW_W - 214, 52, 200, 10);
    ctx.fillStyle = closeness > 0.65 ? '#ff3b2a' : '#ffb02a';
    ctx.fillRect(VIEW_W - 214, 52, 200 * closeness, 10);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('FARMER BRAM', VIEW_W - 14, 78);
    if (state.spottedFlash > 0) {
      ctx.fillStyle = `rgba(210,60,42,${Math.min(0.5, state.spottedFlash)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (state.player.hidden) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN — hold still under the lid', VIEW_W / 2, 100);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(42,20,4,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('THE GREAT', VIEW_W / 2, 170);
    ctx.fillText('GRAVY ESCAPE', VIEW_W / 2, 232);
    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Climb the kitchen. Duck the knives.', VIEW_W / 2, 286);
    ctx.fillText('Hide under a pot lid. Reach the window.', VIEW_W / 2, 318);
    ctx.font = '19px sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Arrows / A D to run · Space to jump · Down to hide · P to pause', VIEW_W / 2, 372);
    ctx.fillText('Corn is 100 points. Gravy shields you for 5 seconds.', VIEW_W / 2, 400);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press SPACE or click to start', VIEW_W / 2, 470);
    if (best > 0) {
      ctx.font = '20px sans-serif';
      ctx.fillStyle = '#ffd23c';
      ctx.fillText(`Best score: ${best}`, VIEW_W / 2, 512);
    }
    void state;
  }

  function drawOver(state, best) {
    ctx.fillStyle = state.won ? 'rgba(20,60,10,0.62)' : 'rgba(60,8,4,0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.won ? '#b8ff7a' : '#ff8a7a';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(state.won ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 220);
    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    ctx.fillText(
      state.won
        ? 'You made it out the window. Dinner is cancelled.'
        : 'Farmer Bram got you. Dinner is served, and you are the main course.',
      VIEW_W / 2, 272,
    );
    ctx.font = '22px sans-serif';
    ctx.fillText(`Score ${state.score}   ·   Best ${Math.max(best, state.score)}`, VIEW_W / 2, 330);
    const feet = Math.max(0, Math.round((WORLD_HEIGHT - state.bestHeight) / 10));
    ctx.fillText(`${feet} feet climbed · Floor ${state.floor} of 3`, VIEW_W / 2, 364);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press SPACE or R to run again', VIEW_W / 2, 440);
  }

  function draw(state, screen, best) {
    lastDraw = { state, screen, best };
    const camY = state.cameraY;
    drawBackground(camY, state.floor);
    for (const p of state.platforms) drawPlatform(p, camY);
    drawItems(state, camY);
    drawFarmer(state.farmer, camY);
    drawTurkey(state.player, camY);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(20,10,0,0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
      ctx.font = '20px sans-serif';
      ctx.fillText('Press P to keep running', VIEW_W / 2, VIEW_H / 2 + 40);
    }
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize };
}
