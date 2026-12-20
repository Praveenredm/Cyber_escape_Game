export const LANES = [-3, 0, 3];
export const LANE_WIDTH = 3;
export const TRACK_WIDTH = 10.6;
export const SEGMENT_LENGTH = 24;

export const GAME_STATES = Object.freeze({
  LOADING: 'LOADING',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER'
});

export const POWERUP_TYPES = Object.freeze({
  SHIELD: 'SHIELD',
  MAGNET: 'MAGNET',
  SLOW_MO: 'SLOW_MO',
  MULTIPLIER: 'MULTIPLIER'
});

export const POWERUP_CONFIG = {
  [POWERUP_TYPES.SHIELD]: {
    label: 'ENERGY SHIELD',
    shortLabel: 'SHIELD',
    duration: 12,
    color: 0x38bdf8,
    hex: '#38bdf8'
  },
  [POWERUP_TYPES.MAGNET]: {
    label: 'CORE MAGNET',
    shortLabel: 'MAGNET',
    duration: 10,
    color: 0xa855f7,
    hex: '#a855f7'
  },
  [POWERUP_TYPES.SLOW_MO]: {
    label: 'TIME DILATION',
    shortLabel: 'SLOW-MO',
    duration: 6,
    color: 0x22d3ee,
    hex: '#22d3ee'
  },
  [POWERUP_TYPES.MULTIPLIER]: {
    label: '2X MULTIPLIER',
    shortLabel: '2X SCORE',
    duration: 10,
    color: 0xfca311,
    hex: '#fca311'
  }
};

export const DISTRICTS = [
  {
    id: 'neon',
    name: 'NEON DISTRICT',
    startDist: 0,
    fogColor: 0x0a0e1a,
    skyTop: 0x070a14,
    skyBottom: 0x19122e,
    ambientColor: 0x2d3561,
    dirColor: 0xffd194,
    accentPrimary: 0xfca311,
    accentSecondary: 0xa855f7,
    accentTertiary: 0x00f5d4,
    roofColor: 0x14213d,
    roofTrim: 0x1f2f54,
    buildingColors: [0x0f172a, 0x131d36, 0x1a1533, 0x111827]
  },
  {
    id: 'industrial',
    name: 'INDUSTRIAL SECTOR',
    startDist: 650,
    fogColor: 0x130d12,
    skyTop: 0x0d090e,
    skyBottom: 0x2c1712,
    ambientColor: 0x42302b,
    dirColor: 0xff9f43,
    accentPrimary: 0xff6b2b,
    accentSecondary: 0xfca311,
    accentTertiary: 0xff3b5c,
    roofColor: 0x1e1d24,
    roofTrim: 0x2f2b33,
    buildingColors: [0x1b191f, 0x241d1c, 0x181b21, 0x262129]
  },
  {
    id: 'skytower',
    name: 'SKY TOWER DISTRICT',
    startDist: 1450,
    fogColor: 0x091124,
    skyTop: 0x060b18,
    skyBottom: 0x16294d,
    ambientColor: 0x2a4570,
    dirColor: 0xe0f2fe,
    accentPrimary: 0x38bdf8,
    accentSecondary: 0xc084fc,
    accentTertiary: 0xfca311,
    roofColor: 0x11203d,
    roofTrim: 0x1e3a66,
    buildingColors: [0x0d1b33, 0x122647, 0x151e3d, 0x0e1a2b]
  }
];

export const PLAYER_SKINS = [
  {
    id: 'phantom',
    name: 'PHANTOM-01',
    desc: 'Stealth cyber-jacket with amber data core',
    cost: 0,
    suitColor: 0x14213d,
    accentColor: 0xfca311,
    glowColor: 0xa855f7,
    visorColor: 0xfca311
  },
  {
    id: 'valkyrie',
    name: 'VALKYRIE',
    desc: 'High-contrast pearl chassis with neon violet visor',
    cost: 150,
    suitColor: 0xd8dee9,
    accentColor: 0xa855f7,
    glowColor: 0x38bdf8,
    visorColor: 0xa855f7
  },
  {
    id: 'solar',
    name: 'SOLAR OPS',
    desc: 'Corporate interceptor alloy with magma thrusters',
    cost: 350,
    suitColor: 0x24191b,
    accentColor: 0xff5a1f,
    glowColor: 0xfca311,
    visorColor: 0xffd166
  },
  {
    id: 'ghost',
    name: 'ZERO TRACE',
    desc: 'Midnight carbon weave with cyan optical rig',
    cost: 600,
    suitColor: 0x0b1020,
    accentColor: 0x00f5d4,
    glowColor: 0x38bdf8,
    visorColor: 0x00f5d4
  }
];

export const MISSIONS_POOL = [
  { id: 'dist_300', title: 'Sprint 300m in a single run', type: 'runDistance', target: 300, reward: 100 },
  { id: 'cores_25', title: 'Collect 25 energy cores in one run', type: 'runCores', target: 25, reward: 100 },
  { id: 'slides_8', title: 'Slide under 8 barriers in one run', type: 'runSlides', target: 8, reward: 100 },
  { id: 'jumps_15', title: 'Execute 15 jumps in one run', type: 'runJumps', target: 15, reward: 100 },
  { id: 'powerup_2', title: 'Grab 2 power-ups in one run', type: 'runPowerUps', target: 2, reward: 100 },
  { id: 'dist_750', title: 'Reach 750m in a single run', type: 'runDistance', target: 750, reward: 150 }
];

export const MILESTONES = [500, 1000, 2000, 3000, 5000];

export const ACHIEVEMENTS = [
  { id: 'first_escape', title: 'FIRST ESCAPE', desc: 'Complete your first run', req: (s) => s.totalRuns >= 1 },
  { id: 'coin_collector', title: 'COIN COLLECTOR', desc: 'Collect 100 total energy cores', req: (s) => s.totalCores >= 100 },
  { id: 'speed_demon', title: 'SPEED DEMON', desc: 'Reach the maximum speed tier (3000m+)', req: (s) => s.reachedExtreme || s.bestDistance >= 3000 },
  { id: 'rooftop_runner', title: 'ROOFTOP RUNNER', desc: 'Travel 1,000 metres in a run', req: (s) => s.bestDistance >= 1000 },
  { id: 'survivor', title: 'SURVIVOR', desc: 'Survive 3,000 metres in a run', req: (s) => s.bestDistance >= 3000 },
  { id: 'record_breaker', title: 'RECORD BREAKER', desc: 'Beat your personal high score', req: (s) => s.recordsBroken >= 1 },
  { id: 'energy_master', title: 'ENERGY MASTER', desc: 'Activate all 4 power-up types', req: (s) => (s.powerUpsUsed?.length || 0) >= 4 }
];
