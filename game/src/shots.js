// Screenshot scenes behind ?shot=start|fight|special|ko&seed=N. Each scene plays
// the real rules forward from a fresh match for a fixed number of frames, driven
// by a small scripted autopilot, so the frame is what a real game looks like
// and the same seed always gives the same frame.

import { SCREEN } from './config.js';
import { createFighter } from './fighter.js';
import { FIGHTER_DEFS } from './config.js';
import { createMatch, resetFighters, stepMatch } from './combat.js';
import { updateFighter } from './fighter.js';
import { makeRng } from './rng.js';

function freshGame(seed) {
  const rng = makeRng(seed);
  const p1 = createFighter(FIGHTER_DEFS.pyra, 300, 1);
  const p2 = createFighter(FIGHTER_DEFS.volt, 1280 - 300 - 64, -1);
  const match = createMatch();
  return { p1, p2, match, rng };
}

// A simple autopilot: walk into range, then trade punches and kicks, with the
// occasional jump and special when the meter is full. The cycle windows are
// spaced so each move finishes before the next one starts.
function autopilot(fighter, opponent, frame, seedOffset) {
  const dist = Math.abs(opponent.x - fighter.x);
  const toward = opponent.x > fighter.x ? 1 : -1;
  const intent = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
  const cycle = (frame + seedOffset) % 120;
  if (dist > 130) {
    intent.move = toward;
    if (cycle === 100) intent.jump = true;
    return intent;
  }
  if (cycle === 0) intent.punch = true;
  else if (cycle === 20) intent.kick = true;
  else if (cycle === 50 && fighter.meter >= 50) intent.special = true;
  else if (cycle >= 70 && cycle < 88) {
    intent.block = cycle % 3 === 0;
    intent.move = -toward;
  } else {
    intent.move = toward;
  }
  return intent;
}

function stepWorld(game, frame) {
  const { p1, p2, match, rng } = game;
  const i1 = autopilot(p1, p2, frame, 0);
  const i2 = autopilot(p2, p1, frame, 31);
  updateFighter(p1, i1, p2, null);
  updateFighter(p2, i2, p1, null);
  stepMatch(match, p1, p2, null, rng);
}

// Stage a scene and return the screen to draw. The game object is mutated in place.
export function stageShot(name, game) {
  const { p1, p2, match } = game;
  resetFighters(p1, p2);
  match.round = 1;
  match.timer = 60 * 60;
  match.phase = 'fight';
  match.phaseTime = 0;
  match.roundWinner = null;
  match.winner = null;
  match.projectiles.length = 0;
  match.particles.length = 0;
  match.floaters.length = 0;

  if (name === 'start') {
    // Title screen: fighters idle-posing on the stage.
    for (let f = 0; f < 120; f += 1) {
      p1.walkPhase += 0.05;
      p2.walkPhase += 0.05;
    }
    return { screen: SCREEN.TITLE, frame: 120 };
  }

  if (name === 'special') {
    // Stage the special directly: full meter on both sides, Pyra fires the
    // Ember Wave through the game's own move code, and the frame is taken
    // with the projectile mid-flight. No organic brawl runs first, so the
    // scene can never end in a KO before the shot.
    p1.x = 420;
    p2.x = 860;
    p1.meter = 100;
    p2.meter = 100;
    const cast = { move: 0, jump: false, block: false, punch: false, kick: false, special: true };
    const idle = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
    let frame = 0;
    updateFighter(p1, cast, p2, null);
    for (; frame < 60; frame += 1) {
      updateFighter(p1, idle, p2, null);
      updateFighter(p2, idle, p1, null);
      stepMatch(match, p1, p2, null, game.rng);
      if (match.projectiles.length > 0 && match.projectiles[0].x > 560) break;
      if (match.phase !== 'fight') break;
    }
    return { screen: SCREEN.FIGHT, frame };
  }

  if (name === 'ko') {
    // Volt stands still while Pyra beats him down until the K.O. banner shows.
    // Re-centre the pair whenever the beating drifts them to the edge, so the
    // KO lands mid-stage where the camera reads it.
    const idle = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
    let frame = 0;
    for (; frame < 60 * 60; frame += 1) {
      if (p2.x > 880) {
        p2.x = 720;
        p1.x = 560;
      }
      const i1 = autopilot(p1, p2, frame, 0);
      updateFighter(p1, i1, p2, null);
      updateFighter(p2, idle, p1, null);
      stepMatch(match, p1, p2, null, game.rng);
      if (match.phase === 'roundEnd') break;
    }
    // Let the KO banner and slow-mo settle for a beat.
    for (let extra = 0; extra < 24 && match.slowmo > 0; extra += 1) stepMatch(match, p1, p2, null, game.rng);
    return { screen: SCREEN.ROUND_END, frame };
  }

  // Default: fight — a mid-exchange with a hit landing. Capture a few frames
  // after the hit-stop so knockback has separated the fighters and the sparks
  // are still flying.
  let frame = 0;
  let captured = null;
  for (; frame < 60 * 12; frame += 1) {
    stepWorld(game, frame);
    if (match.hitstop > 0 && !captured) captured = frame;
    if (captured !== null && frame - captured >= 8) break;
    if (match.phase !== 'fight') break;
  }
  return { screen: SCREEN.FIGHT, frame };
}

export { freshGame };
