// EMBER CLASH — game loop and screen flow. One job: wire input, fighters,
// combat and rendering together, and run the title → fight → rematch flow.

import { SCREEN, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createInput, P1_KEYS, P2_KEYS, readIntent } from './input.js';
import { createAudio } from './audio.js';
import { updateFighter } from './fighter.js';
import { awardRound, createMatch, resetFighters, stepMatch } from './combat.js';
import { render } from './render.js';
import { freshGame, stageShot } from './shots.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

const input = createInput();
input.attach(canvas);
const audio = createAudio();

const game = {
  ...freshGame(seed),
  screen: SCREEN.TITLE,
  frame: 0,
  hover: null,
  buttons: [],
  rng: makeRng(seed),
  shotMode: Boolean(shotName),
};

function toGameCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

canvas.addEventListener('mousemove', (event) => {
  game.hover = toGameCoords(event.clientX, event.clientY);
});

function startFight() {
  resetFighters(game.p1, game.p2);
  game.match = createMatch();
  game.screen = SCREEN.FIGHT;
  game.frame = 0;
  audio.unlock();
  audio.round();
}

function startRound() {
  resetFighters(game.p1, game.p2);
  game.match.timer = 60 * 60;
  game.match.phase = 'fight';
  game.match.phaseTime = 0;
  game.match.roundWinner = null;
  game.match.projectiles.length = 0;
  game.screen = SCREEN.FIGHT;
  audio.round();
}

function backToTitle() {
  game.screen = SCREEN.TITLE;
  resetFighters(game.p1, game.p2);
  game.match = createMatch();
}

function handleClicks() {
  for (const click of input.takeClicks()) {
    const point = toGameCoords(click.x, click.y);
    for (const b of game.buttons) {
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        audio.unlock();
        audio.select();
        if (b.id === 'start') startFight();
        else if (b.id === 'howto') game.screen = SCREEN.HOWTO;
        else if (b.id === 'back') game.screen = SCREEN.TITLE;
        else if (b.id === 'rematch') backToTitle(), startFight();
        return;
      }
    }
  }
}

function stepFight() {
  const { p1, p2, match } = game;
  if (match.hitstop > 0) {
    stepMatch(match, p1, p2, audio, game.rng);
    return;
  }
  const i1 = readIntent(input, P1_KEYS);
  const i2 = readIntent(input, P2_KEYS);
  updateFighter(p1, i1, p2, audio);
  updateFighter(p2, i2, p1, audio);
  stepMatch(match, p1, p2, audio, game.rng);
}

function loop() {
  game.frame += 1;

  if (input.wasPressed('Enter')) {
    if (game.screen === SCREEN.TITLE) startFight();
    else if (game.screen === SCREEN.HOWTO) game.screen = SCREEN.TITLE;
    else if (game.screen === SCREEN.MATCH_END) backToTitle(), startFight();
  }
  if (input.wasPressed('KeyR')) {
    if (game.screen === SCREEN.FIGHT || game.screen === SCREEN.ROUND_END || game.screen === SCREEN.MATCH_END) {
      backToTitle();
      startFight();
    }
  }
  if (input.wasPressed('KeyH') && game.screen === SCREEN.TITLE) game.screen = SCREEN.HOWTO;
  if (input.wasPressed('Escape') && game.screen === SCREEN.HOWTO) game.screen = SCREEN.TITLE;

  handleClicks();

  if (game.screen === SCREEN.FIGHT) {
    stepFight();
    if (game.match.phase === 'roundEnd') {
      game.screen = SCREEN.ROUND_END;
      game.match.phaseTime = 0;
    }
  } else if (game.screen === SCREEN.ROUND_END) {
    game.match.phaseTime += 1;
    // Fighters settle while the banner shows.
    if (game.match.phaseTime > 130) {
      if (awardRound(game.match, game.p1, game.p2)) startRound();
      else game.screen = SCREEN.MATCH_END;
    }
  }

  game.buttons = render(ctx, game) || [];
  input.endFrame();
  requestAnimationFrame(loop);
}

// Screenshot mode: stage one fixed scene, draw it once, stop.
if (shotName) {
  const staged = stageShot(shotName, game);
  game.screen = staged.screen;
  game.frame = staged.frame;
  game.buttons = render(ctx, game) || [];
  document.title = `EMBER CLASH — shot ${shotName}`;
} else {
  requestAnimationFrame(loop);
}

// Announce state for screen readers.
const status = document.getElementById('status');
if (status) {
  status.textContent = 'Ember Clash: a two-player fighting game. Player 1 uses A, D, W, S, F, G, H. Player 2 uses the arrow keys, comma, period and slash.';
}
