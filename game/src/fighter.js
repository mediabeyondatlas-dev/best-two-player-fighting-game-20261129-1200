// A fighter: position, physics and the move state machine. One job: given an
// intent each frame, decide what the fighter does and where it ends up.
// Damage and hit resolution live in combat.js, drawing in render.js.

import { FLOOR_Y, GRAVITY, MOVES, STATE, WALK_SPEED } from './config.js';

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FLOOR_Y - def.height,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    state: STATE.IDLE,
    stateTime: 0,
    hp: 100,
    maxHp: 100,
    meter: 0,
    roundsWon: 0,
    onGround: true,
    moveId: null,
    moveHitDone: false,
    walkPhase: 0,
    attackId: 0,
  };
}

function startMove(fighter, moveId) {
  fighter.state = moveId === 'punch' ? STATE.PUNCH : moveId === 'kick' ? STATE.KICK : STATE.SPECIAL;
  fighter.moveId = moveId;
  fighter.stateTime = 0;
  fighter.moveHitDone = false;
  fighter.attackId += 1;
}

function moveDuration(moveId) {
  const m = MOVES[moveId];
  return m.startup + m.active + m.recovery;
}

// Is the fighter in a state that accepts new input?
export function isBusy(fighter) {
  return [STATE.PUNCH, STATE.KICK, STATE.SPECIAL, STATE.HIT, STATE.BLOCKSTUN, STATE.KO].includes(fighter.state);
}

export function isAttacking(fighter) {
  return [STATE.PUNCH, STATE.KICK, STATE.SPECIAL].includes(fighter.state);
}

// Is the current attack in its active (hitting) frames?
export function attackIsActive(fighter) {
  if (!isAttacking(fighter) || !fighter.moveId) return false;
  const m = MOVES[fighter.moveId];
  return fighter.stateTime >= m.startup && fighter.stateTime < m.startup + m.active;
}

export function attackReach(fighter) {
  if (!fighter.moveId) return 0;
  return MOVES[fighter.moveId].range;
}

export function updateFighter(fighter, intent, opponent, audio) {
  fighter.stateTime += 1;
  const busy = isBusy(fighter);
  const facing = opponent.x >= fighter.x ? 1 : -1;
  if (!busy) fighter.facing = facing;

  // --- states that run their course without input ---
  if (fighter.state === STATE.KO) {
    fighter.vx *= 0.9;
    applyPhysics(fighter);
    return;
  }
  if (fighter.state === STATE.HIT || fighter.state === STATE.BLOCKSTUN) {
    fighter.vx *= 0.88;
    applyPhysics(fighter);
    if (fighter.stateTime >= (fighter.stunFrames || 12)) {
      fighter.state = STATE.IDLE;
      fighter.stateTime = 0;
    }
    return;
  }
  if (isAttacking(fighter)) {
    const total = moveDuration(fighter.moveId);
    if (fighter.moveId === 'special' && fighter.stateTime === MOVES.special.startup && !fighter.specialFired) {
      fighter.specialFired = true;
      fighter.wantProjectile = true;
    }
    if (fighter.stateTime >= total) {
      fighter.state = STATE.IDLE;
      fighter.stateTime = 0;
      fighter.moveId = null;
      fighter.specialFired = false;
    }
    fighter.vx *= 0.8;
    applyPhysics(fighter);
    return;
  }

  // --- free states: idle / walk / jump / crouch / block ---
  const wantBlock = intent.block && fighter.onGround;
  if (wantBlock) {
    fighter.state = STATE.BLOCK;
    fighter.vx = 0;
    applyPhysics(fighter);
    return;
  }
  if (intent.punch && fighter.onGround) {
    startMove(fighter, 'punch');
    return;
  }
  if (intent.kick && fighter.onGround) {
    startMove(fighter, 'kick');
    return;
  }
  if (intent.special && fighter.onGround && fighter.meter >= MOVES.special.cost) {
    fighter.meter -= MOVES.special.cost;
    startMove(fighter, 'special');
    if (audio) audio.special();
    return;
  }
  if (intent.jump && fighter.onGround) {
    fighter.vy = -13.5;
    fighter.onGround = false;
    fighter.state = STATE.JUMP;
    if (audio) audio.jump();
  }
  if (intent.move !== 0 && fighter.onGround) {
    fighter.state = STATE.WALK;
    fighter.walkPhase += 0.25;
    fighter.vx = intent.move * (fighter.def.walkSpeed || WALK_SPEED);
  } else if (fighter.onGround) {
    fighter.state = STATE.IDLE;
    fighter.vx = 0;
  }
  applyPhysics(fighter);
}

function applyPhysics(fighter) {
  fighter.vy += GRAVITY;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  const minX = 40;
  const maxX = 1280 - 40 - fighter.def.width;
  if (fighter.x < minX) fighter.x = minX;
  if (fighter.x > maxX) fighter.x = maxX;
  if (fighter.y >= FLOOR_Y - fighter.def.height) {
    fighter.y = FLOOR_Y - fighter.def.height;
    fighter.vy = 0;
    if (!fighter.onGround) {
      fighter.onGround = true;
      if (fighter.state === STATE.JUMP) {
        fighter.state = STATE.IDLE;
        fighter.stateTime = 0;
      }
    }
  } else {
    fighter.onGround = false;
    if (fighter.state !== STATE.JUMP && fighter.state !== STATE.HIT && fighter.state !== STATE.KO) {
      fighter.state = STATE.JUMP;
    }
  }
}

// Put a fighter into hitstun (or blockstun) after a hit lands.
export function applyHit(fighter, moveId, knockback, blocked) {
  fighter.lastMoveTaken = { moveId };
  if (blocked) {
    fighter.state = STATE.BLOCKSTUN;
    fighter.stunFrames = MOVES[moveId].blockstun;
    fighter.vx = knockback * 0.6 * fighter.facing * -1;
  } else {
    fighter.state = STATE.HIT;
    fighter.stunFrames = MOVES[moveId].hitstun;
    fighter.vx = knockback * fighter.facing * -1;
  }
  fighter.stateTime = 0;
  fighter.moveId = null;
}

export function knockOut(fighter) {
  fighter.state = STATE.KO;
  fighter.stateTime = 0;
  fighter.vx = -3 * fighter.facing;
  fighter.vy = -7;
  fighter.onGround = false;
}
