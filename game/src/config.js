// EMBER CLASH — game constants, fighter definitions and the move table.
// One clear job: every number the rest of the game tunes lives here.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FLOOR_Y = 600;
export const GRAVITY = 0.8;
export const WALK_SPEED = 3.4;
export const JUMP_SPEED = 13.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

export const FIGHTER_DEFS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'Ember Knight',
    color: '#ff5a2a',
    dark: '#b3270e',
    glow: '#ffb347',
    accent: '#ffd23e',
    width: 64,
    height: 148,
    walkSpeed: 3.4,
    specialName: 'Ember Wave',
    specialColor: '#ff7a1a',
  },
  volt: {
    id: 'volt',
    name: 'VOLT',
    title: 'Storm Duelist',
    color: '#2aa8ff',
    dark: '#0e4db3',
    glow: '#7ee7ff',
    accent: '#c9f7ff',
    width: 58,
    height: 152,
    walkSpeed: 3.7,
    specialName: 'Storm Lance',
    specialColor: '#4dd2ff',
  },
};

// Move table: startup/active/recovery in frames, range in px, damage, stun, knockback.
export const MOVES = {
  punch: { startup: 5, active: 3, recovery: 8, range: 82, damage: 6, hitstun: 12, blockstun: 8, knockback: 2.5, meter: 6 },
  kick: { startup: 9, active: 4, recovery: 14, range: 116, damage: 9, hitstun: 16, blockstun: 11, knockback: 4.5, meter: 8 },
  special: { startup: 12, active: 1, recovery: 18, range: 0, damage: 12, hitstun: 18, blockstun: 12, knockback: 6, meter: 0, cost: 50 },
};

export const PROJECTILE_SPEED = 9;
export const PROJECTILE_WIDTH = 46;
export const PROJECTILE_HEIGHT = 26;

// Fighter states.
export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  PUNCH: 'punch',
  KICK: 'kick',
  SPECIAL: 'special',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

export const SCREEN = {
  TITLE: 'title',
  HOWTO: 'howto',
  FIGHT: 'fight',
  ROUND_END: 'round_end',
  MATCH_END: 'match_end',
};
