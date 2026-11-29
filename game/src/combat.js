// Combat resolution: hitboxes, damage, projectiles, hit-stop, rounds and the
// timer. One job: decide when an attack lands and what a round's outcome is.

import { MOVES, PROJECTILE_HEIGHT, PROJECTILE_SPEED, PROJECTILE_WIDTH, ROUNDS_TO_WIN, ROUND_TIME, STATE } from './config.js';
import { applyHit, attackIsActive, attackReach, isAttacking, knockOut } from './fighter.js';

export function createMatch() {
  return {
    timer: ROUND_TIME * 60,
    round: 1,
    phase: 'fight', // fight | roundEnd | matchEnd
    phaseTime: 0,
    winner: null,
    roundWinner: null,
    hitstop: 0,
    shake: 0,
    projectiles: [],
    particles: [],
    floaters: [],
    slowmo: 0,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function fighterBox(fighter) {
  return {
    x: fighter.x,
    y: fighter.y,
    width: fighter.def.width,
    height: fighter.def.height,
  };
}

// The attack box of a fighter's active strike, reaching forward from its body.
export function attackBox(fighter) {
  const reach = attackReach(fighter);
  const width = reach;
  const y = fighter.y + 52;
  const height = 44;
  return {
    x: fighter.facing === 1 ? fighter.x + fighter.def.width - 14 : fighter.x + 14 - width,
    y,
    width,
    height,
  };
}

function spawnSparks(match, x, y, color, count, rng) {
  for (let i = 0; i < count; i += 1) {
    match.particles.push({
      x,
      y,
      vx: (rng() - 0.5) * 14,
      vy: (rng() - 0.7) * 12,
      life: 14 + Math.floor(rng() * 12),
      maxLife: 26,
      size: 2 + rng() * 5,
      color,
    });
  }
}

function spawnFloater(match, x, y, text, color) {
  match.floaters.push({ x, y, text, color, life: 40 });
}

function resolveStrike(match, attacker, defender, moveId, audio, rng) {
  const move = MOVES[moveId];
  const blocked = defender.state === STATE.BLOCK && defender.onGround;
  const damage = blocked ? (moveId === 'special' ? 3 : 1) : move.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + (blocked ? 3 : 4));
  applyHit(defender, moveId, move.knockback, blocked);
  const hx = defender.facing === 1 ? defender.x + 6 : defender.x + defender.def.width - 6;
  const hy = defender.y + 70;
  spawnSparks(match, hx, hy, blocked ? '#9fd8ff' : '#ffd23e', blocked ? 6 : 14, rng);
  spawnFloater(match, hx, hy - 26, blocked ? 'BLOCK' : `-${damage}`, blocked ? '#9fd8ff' : '#ffffff');
  match.hitstop = blocked ? 3 : 5;
  match.shake = moveId === 'kick' ? 6 : 4;
  if (audio) {
    if (blocked) audio.block();
    else if (moveId === 'kick') audio.kick();
    else audio.punch();
  }
  if (defender.hp <= 0) {
    knockOut(defender);
    match.roundWinner = attacker;
    match.phase = 'roundEnd';
    match.phaseTime = 0;
    match.slowmo = 30;
    if (audio) audio.ko();
  }
}

export function fireProjectile(match, fighter) {
  const x = fighter.facing === 1 ? fighter.x + fighter.def.width : fighter.x - PROJECTILE_WIDTH;
  match.projectiles.push({
    x,
    y: fighter.y + 58,
    vx: PROJECTILE_SPEED * fighter.facing,
    width: PROJECTILE_WIDTH,
    height: PROJECTILE_HEIGHT,
    owner: fighter,
    color: fighter.def.specialColor,
    life: 240,
  });
}

function updateProjectiles(match, p1, p2, audio, rng) {
  const fighters = [p1, p2];
  for (let i = match.projectiles.length - 1; i >= 0; i -= 1) {
    const pr = match.projectiles[i];
    pr.x += pr.vx;
    pr.life -= 1;
    const target = pr.owner === p1 ? p2 : p1;
    const box = { x: pr.x, y: pr.y, width: pr.width, height: pr.height };
    if (target.state !== STATE.KO && overlaps(box, fighterBox(target))) {
      resolveStrike(match, pr.owner, target, 'special', audio, rng);
      match.projectiles.splice(i, 1);
      continue;
    }
    if (pr.life <= 0 || pr.x < -80 || pr.x > 1360) match.projectiles.splice(i, 1);
  }
  return fighters;
}

function updateParticles(match) {
  for (let i = match.particles.length - 1; i >= 0; i -= 1) {
    const p = match.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.5;
    p.life -= 1;
    if (p.life <= 0) match.particles.splice(i, 1);
  }
  for (let i = match.floaters.length - 1; i >= 0; i -= 1) {
    const f = match.floaters[i];
    f.y -= 1.2;
    f.life -= 1;
    if (f.life <= 0) match.floaters.splice(i, 1);
  }
}

// One fixed step of the fight. Returns events the main loop reacts to.
export function stepMatch(match, p1, p2, audio, rng) {
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return;
  }
  if (match.slowmo > 0) {
    match.slowmo -= 1;
    updateParticles(match);
    return;
  }

  // Fire any projectile a special just launched.
  for (const f of [p1, p2]) {
    if (f.wantProjectile) {
      f.wantProjectile = false;
      fireProjectile(match, f);
    }
  }

  // Melee hits: an active attack box overlapping the other fighter's body.
  for (const [attacker, defender] of [[p1, p2], [p2, p1]]) {
    if (isAttacking(attacker) && attackIsActive(attacker) && !attacker.moveHitDone && defender.state !== STATE.KO) {
      if (overlaps(attackBox(attacker), fighterBox(defender))) {
        attacker.moveHitDone = true;
        resolveStrike(match, attacker, defender, attacker.moveId, audio, rng);
      }
    }
  }

  updateProjectiles(match, p1, p2, audio, rng);
  updateParticles(match);
  if (match.shake > 0) match.shake -= 0.5;

  // Keep the fighters from walking through each other.
  const a = fighterBox(p1);
  const b = fighterBox(p2);
  if (overlaps(a, b) && p1.onGround && p2.onGround) {
    const push = (a.x + a.width / 2 < b.x + b.width / 2 ? -1 : 1) * 1.5;
    p1.x += push;
    p2.x -= push;
  }

  if (match.phase === 'fight') {
    match.timer -= 1;
    if (match.timer <= 0) {
      match.timer = 0;
      const winner = p1.hp === p2.hp ? null : p1.hp > p2.hp ? p1 : p2;
      match.roundWinner = winner;
      if (winner) {
        const loser = winner === p1 ? p2 : p1;
        knockOut(loser);
      }
      match.phase = 'roundEnd';
      match.phaseTime = 0;
      if (audio) audio.ko();
    }
  }
}

// Award the round and reset for the next one (or end the match).
export function awardRound(match, p1, p2) {
  const winner = match.roundWinner;
  if (winner) winner.roundsWon += 1;
  if (winner && winner.roundsWon >= ROUNDS_TO_WIN) {
    match.phase = 'matchEnd';
    match.winner = winner;
    match.phaseTime = 0;
    return false;
  }
  match.round += 1;
  match.timer = ROUND_TIME * 60;
  match.phase = 'fight';
  match.phaseTime = 0;
  match.roundWinner = null;
  match.projectiles.length = 0;
  return true;
}

export function resetFighters(p1, p2) {
  const spots = [
    [300, 1],
    [1280 - 300 - 64, -1],
  ];
  for (const [fighter, [x, facing]] of [[p1, spots[0]], [p2, spots[1]]]) {
    fighter.x = x;
    fighter.y = 600 - fighter.def.height;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = facing;
    fighter.state = STATE.IDLE;
    fighter.stateTime = 0;
    fighter.hp = 100;
    fighter.meter = 0;
    fighter.onGround = true;
    fighter.moveId = null;
    fighter.moveHitDone = false;
    fighter.specialFired = false;
    fighter.wantProjectile = false;
  }
}
