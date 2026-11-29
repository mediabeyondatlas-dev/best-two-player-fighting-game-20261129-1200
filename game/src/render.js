// All canvas drawing. One job: turn the match state into a readable frame —
// stage, fighters with distinct silhouettes, health bars, sparks and banners.

import { FLOOR_Y, STATE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, frame, rngGlow) {
  // Foundry sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#1a0e1e');
  sky.addColorStop(0.55, '#2b1220');
  sky.addColorStop(0.8, '#3d1a12');
  sky.addColorStop(1, '#160a10');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Distant furnace glow.
  const glow = ctx.createRadialGradient(640, 470, 20, 640, 470, 420);
  glow.addColorStop(0, 'rgba(255, 110, 30, 0.38)');
  glow.addColorStop(1, 'rgba(255, 110, 30, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Furnace mouths.
  ctx.fillStyle = '#0d0608';
  for (const x of [180, 640, 1100]) {
    ctx.beginPath();
    ctx.arc(x, 470, 90, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(x, 470, 62 + Math.sin(frame * 0.05 + x) * 4, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(x, 470, 30 + Math.sin(frame * 0.09 + x) * 3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#0d0608';
  }

  // Pillars.
  ctx.fillStyle = '#241019';
  ctx.fillRect(60, 180, 70, 420);
  ctx.fillRect(1150, 180, 70, 420);
  ctx.fillStyle = '#3a1a26';
  ctx.fillRect(60, 180, 70, 14);
  ctx.fillRect(1150, 180, 70, 14);
  ctx.fillStyle = '#ff8c2a';
  ctx.fillRect(60, 194, 70, 4);
  ctx.fillRect(1150, 194, 70, 4);

  // Floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_HEIGHT);
  floor.addColorStop(0, '#4a2430');
  floor.addColorStop(0.25, '#33202c');
  floor.addColorStop(1, '#160a10');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, VIEW_HEIGHT - FLOOR_Y);
  ctx.fillStyle = 'rgba(255, 122, 26, 0.25)';
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 3);
  // Lava cracks.
  ctx.strokeStyle = 'rgba(255, 122, 26, 0.5)';
  ctx.lineWidth = 2;
  for (const [x0, x1] of [[220, 330], [560, 700], [940, 1040]]) {
    ctx.beginPath();
    ctx.moveTo(x0, FLOOR_Y + 46);
    ctx.lineTo((x0 + x1) / 2, FLOOR_Y + 62);
    ctx.lineTo(x1, FLOOR_Y + 44);
    ctx.stroke();
  }
  // Drifting embers (deterministic from the frame counter).
  for (let i = 0; i < 26; i += 1) {
    const t = (frame * 0.4 + i * 47) % 720;
    const x = (i * 173 + frame * 0.15) % 1280;
    const y = 700 - t;
    ctx.fillStyle = `rgba(255, ${140 + (i % 3) * 30}, 40, ${0.25 + (i % 4) * 0.12})`;
    ctx.fillRect(x, y, 3, 3);
  }
  void rngGlow;
}

// Draw one fighter, facing right in local space; the caller mirrors with scale().
function drawFighterBody(ctx, f, frame) {
  const def = f.def;
  const t = f.stateTime;
  const bob = f.state === STATE.IDLE ? Math.sin(frame * 0.08 + f.x * 0.01) * 2 : 0;
  const crouch = f.state === STATE.BLOCK || f.state === STATE.CROUCH ? 16 : 0;
  const hitLean = f.state === STATE.HIT ? -14 : 0;
  const ko = f.state === STATE.KO;

  ctx.save();
  ctx.translate(f.x + def.width / 2, FLOOR_Y);
  ctx.scale(f.facing, 1);
  if (ko) {
    // Lying flat, knocked down.
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI / 2 + 0.12);
    ctx.translate(-def.width / 2, 0);
  } else {
    ctx.translate(-def.width / 2, -bob + crouch * 0.4);
  }

  const h = def.height - crouch;
  const w = def.width;
  const hipY = -h * 0.45;
  const shoulderY = -h * 0.82;
  const headY = -h * 0.94;

  // Legs.
  const step = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 12 : 0;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, hipY);
  ctx.lineTo(-10 + step, -6);
  ctx.moveTo(6, hipY);
  ctx.lineTo(12 - step, -6);
  ctx.stroke();

  // Torso (armoured, with belt).
  const torsoGrad = ctx.createLinearGradient(-w / 2, shoulderY, w / 2, hipY);
  torsoGrad.addColorStop(0, def.color);
  torsoGrad.addColorStop(1, def.dark);
  ctx.fillStyle = torsoGrad;
  roundRect(ctx, -w / 2 + 4, shoulderY, w - 8, hipY - shoulderY + 6, 10);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-w / 2 + 4, hipY - 8, w - 8, 5);

  // Head + crest.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(2, headY + 8, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.dark;
  ctx.fillRect(2, headY - 2, 22, 7); // visor
  ctx.fillStyle = def.accent;
  if (def.id === 'pyra') {
    // Flame crest.
    ctx.beginPath();
    ctx.moveTo(-4, headY - 2);
    ctx.quadraticCurveTo(2, headY - 30, 12, headY - 14);
    ctx.quadraticCurveTo(8, headY - 4, 2, headY - 2);
    ctx.fill();
  } else {
    // Lightning horns.
    ctx.beginPath();
    ctx.moveTo(-6, headY - 4);
    ctx.lineTo(-16, headY - 22);
    ctx.lineTo(-8, headY - 6);
    ctx.moveTo(10, headY - 4);
    ctx.lineTo(18, headY - 24);
    ctx.lineTo(14, headY - 4);
    ctx.fill();
  }

  // Arms and weapon. Attack poses extend the striking limb.
  const attacking = [STATE.PUNCH, STATE.KICK, STATE.SPECIAL].includes(f.state);
  const ext = attacking ? Math.min(1, Math.max(0, (t - 4) / 3)) : 0;
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 10;
  // Rear arm.
  ctx.beginPath();
  ctx.moveTo(-8, shoulderY + 8);
  ctx.lineTo(-20, shoulderY + 30);
  ctx.stroke();
  // Front arm / weapon.
  if (f.state === STATE.PUNCH) {
    ctx.beginPath();
    ctx.moveTo(8, shoulderY + 8);
    ctx.lineTo(8 + 34 + ext * 34, shoulderY + 2);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(8 + 34 + ext * 34, shoulderY + 2, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === STATE.KICK) {
    // Extended leg instead of the arm.
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(6, hipY);
    ctx.lineTo(6 + 30 + ext * 62, hipY + 6);
    ctx.stroke();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(8, shoulderY + 8);
    ctx.lineTo(20, shoulderY + 26);
    ctx.stroke();
  } else if (f.state === STATE.SPECIAL) {
    // Both hands forward, charging.
    ctx.beginPath();
    ctx.moveTo(8, shoulderY + 8);
    ctx.lineTo(30 + ext * 8, shoulderY + 4);
    ctx.stroke();
    const charge = 10 + ext * 14 + Math.sin(frame * 0.5) * 3;
    ctx.fillStyle = def.specialColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(38 + ext * 8, shoulderY + 4, charge, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // Guard / idle weapon: sword for Pyra, spear for Volt.
    ctx.beginPath();
    ctx.moveTo(8, shoulderY + 8);
    ctx.lineTo(22, shoulderY + 26);
    ctx.stroke();
    ctx.strokeStyle = '#dfe6ee';
    ctx.lineWidth = 4;
    if (def.id === 'pyra') {
      ctx.beginPath();
      ctx.moveTo(24, shoulderY + 28);
      ctx.lineTo(44, shoulderY - 18 + hitLean * 0.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(24, shoulderY + 30);
      ctx.lineTo(52, shoulderY - 34);
      ctx.stroke();
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(52, shoulderY - 34);
      ctx.lineTo(62, shoulderY - 26);
      ctx.lineTo(50, shoulderY - 22);
      ctx.fill();
    }
  }

  // Block guard shimmer.
  if (f.state === STATE.BLOCK || f.state === STATE.BLOCKSTUN) {
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(26, -h * 0.55, 34, -1.2, 1.2);
    ctx.stroke();
  }

  // Hit flash.
  if (f.state === STATE.HIT && t < 6) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    roundRect(ctx, -w / 2 + 4, shoulderY, w - 8, hipY - shoulderY + 6, 10);
    ctx.fill();
  }

  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = '#101018';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 4);
  ctx.fill();
  const fw = Math.max(0, (w - 4) * frac);
  ctx.fillStyle = color;
  if (flip) roundRect(ctx, x + w - 2 - fw, y + 2, fw, h - 4, 4);
  else roundRect(ctx, x + 2, y + 2, fw, h - 4, 4);
  ctx.fill();
  ctx.strokeStyle = '#dfe6ee';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
}

function drawHud(ctx, p1, p2, match) {
  // Health bars.
  drawBar(ctx, 40, 28, 480, 26, p1.hp / p1.maxHp, '#ff5a2a', false);
  drawBar(ctx, 760, 28, 480, 26, p2.hp / p2.maxHp, '#2aa8ff', true);
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PYRA', 40, 78);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Ember Knight', 120, 78);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('VOLT', 1240, 78);
  ctx.fillStyle = '#7ee7ff';
  ctx.fillText('Storm Duelist', 1160, 78);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : '#3a2a33';
    ctx.beginPath();
    ctx.arc(52 + i * 24, 96, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : '#3a2a33';
    ctx.beginPath();
    ctx.arc(1228 - i * 24, 96, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer / 60)), 640, 62);

  // Round label.
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText(`ROUND ${match.round}`, 640, 108);

  // Meter bars.
  drawBar(ctx, 40, 108, 300, 12, p1.meter / 100, '#ffd23e', false);
  drawBar(ctx, 940, 108, 300, 12, p2.meter / 100, '#7ee7ff', true);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('METER — H / SLASH for special', 40, 136);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7ee7ff';
  ctx.fillText('METER — / for special', 1240, 136);

  // Controls hint.
  ctx.textAlign = 'center';
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special      P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 640, 700);
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const f of match.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 40);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawProjectiles(ctx, match) {
  for (const pr of match.projectiles) {
    const grad = ctx.createLinearGradient(pr.x, pr.y, pr.x + pr.width, pr.y);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, pr.color);
    grad.addColorStop(1, 'rgba(255, 90, 42, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(pr.x + pr.width / 2, pr.y + pr.height / 2, pr.width / 2 + 10, pr.height / 2 + 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pr.x + pr.width / 2, pr.y + pr.height / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 10, 0.55)';
  ctx.fillRect(0, 250, VIEW_WIDTH, 150);
  ctx.font = 'bold 96px Arial, sans-serif';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.fillText(text, 640, 340);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  if (sub) ctx.fillText(sub, 640, 382);
  ctx.restore();
}

function drawTitle(ctx, frame, hover) {
  ctx.fillStyle = 'rgba(10, 6, 10, 0.58)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px Arial, sans-serif';
  const grad = ctx.createLinearGradient(340, 120, 940, 260);
  grad.addColorStop(0, '#ff5a2a');
  grad.addColorStop(0.5, '#ffd23e');
  grad.addColorStop(1, '#2aa8ff');
  ctx.fillStyle = grad;
  ctx.shadowColor = '#ff5a2a';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER CLASH', 640, 220);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PYRA, the Ember Knight  vs  VOLT, the Storm Duelist', 640, 268);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('A two-player fighting game — best of 3 rounds, 60 seconds a round', 640, 300);

  // Buttons.
  const buttons = [
    { id: 'start', label: 'START FIGHT', x: 440, y: 360, w: 400, h: 64 },
    { id: 'howto', label: 'HOW TO PLAY', x: 440, y: 444, w: 400, h: 64 },
  ];
  for (const b of buttons) {
    const isHover = hover && hover.x >= b.x && hover.x <= b.x + b.w && hover.y >= b.y && hover.y <= b.y + b.h;
    ctx.fillStyle = isHover ? '#ffd23e' : '#ff5a2a';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.fillStyle = '#160a10';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(b.label, 640, b.y + 42);
  }
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('or press ENTER to start', 640, 560);
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', 640, 600);
  ctx.fillText('P2: Arrow keys move/jump/block · , punch · . kick · / special', 640, 626);
  return buttons;
}

function drawHowto(ctx) {
  ctx.fillStyle = 'rgba(10, 6, 10, 0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial, sans-serif';
  const lines = [
    'Two fighters, one screen. First to win 2 rounds takes the match.',
    'A round ends by KO, or when the 60-second timer runs out (more health wins).',
    '',
    'PUNCH (F / ,) — fast, short reach, 6 damage.   KICK (G / .) — slower, longer reach, 9 damage.',
    'SPECIAL (H / /) — a fireball / storm lance for 50 meter. Meter builds when you hit or get hit.',
    'BLOCK (hold S / ↓) — blocks punches and kicks for 1 chip damage. Specials still chip 3.',
    'JUMP (W / ↑) — hop over a low special or close the distance.',
    '',
    'Hits freeze the action for a few frames — that is hit-stop. Read your opponent,',
    'punish their recovery, and do not throw specials on an empty meter.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 170 + i * 34));
  ctx.fillStyle = '#ff5a2a';
  roundRect(ctx, 440, 560, 400, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#160a10';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('BACK', 640, 596);
  return [{ id: 'back', label: 'BACK', x: 440, y: 560, w: 400, h: 56 }];
}

export function render(ctx, game) {
  const { p1, p2, match, screen, frame, hover } = game;
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, frame);
  drawProjectiles(ctx, match);
  drawFighterBody(ctx, p1, frame);
  drawFighterBody(ctx, p2, frame);
  drawParticles(ctx, match);

  if (screen === 'fight' || screen === 'round_end' || screen === 'match_end') {
    drawHud(ctx, p1, p2, match);
  }
  if (screen === 'round_end' && match.phaseTime < 110) {
    if (match.roundWinner) banner(ctx, match.timer <= 0 && match.roundWinner ? 'TIME UP' : 'K.O.!', `${match.roundWinner.def.name} takes round ${match.round}`, '#ffd23e');
    else banner(ctx, 'DRAW', 'No one takes the round', '#ffffff');
  }
  if (screen === 'match_end') {
    banner(ctx, `${match.winner.def.name} WINS!`, 'Press R or click to rematch', match.winner.def.color);
  }
  ctx.restore();

  if (screen === 'title') return drawTitle(ctx, frame, hover);
  if (screen === 'howto') return drawHowto(ctx);
  if (screen === 'match_end') {
    ctx.textAlign = 'center';
    return [{ id: 'rematch', label: 'REMATCH', x: 440, y: 440, w: 400, h: 56 }];
  }
  return [];
}
