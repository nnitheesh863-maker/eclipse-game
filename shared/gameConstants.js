export const GAME_ID = 'G1721';
export const GAME_NAME = 'Eclipse Astrolabe';

export const PALETTE = Object.freeze({
  midnightNavy: '#071426',
  deepCosmicBlue: '#102D50',
  eclipseViolet: '#6037A6',
  celestialCyan: '#54E6FF',
  auroraTeal: '#35D6B4',
  solarAmber: '#FFB547',
  warmGold: '#D7B56D',
  starlightWhite: '#F3F6FF',
  penumbraPurple: '#9274E8',
  criticalRed: '#FF4E5B',
});

export const TILE_TIMING = Object.freeze({
  stable: 0.0,
  firstWarning: 0.5,
  visibleCracks: 1.0,
  strongVibration: 1.5,
  collapse: 2.0,
});

export const DIFFICULTY_PRESETS = Object.freeze({
  easy: {
    id: 'easy',
    label: 'Easy',
    toleranceDeg: 10,
    penumbraSpeedMultiplier: 0.72,
    timeMultiplier: 1.25,
    maxAttempts: 4,
    scoreMultiplier: 1.0,
    hintDelaySeconds: 15,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    toleranceDeg: 6,
    penumbraSpeedMultiplier: 1.0,
    timeMultiplier: 1.0,
    maxAttempts: 3,
    scoreMultiplier: 1.35,
    hintDelaySeconds: 25,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    toleranceDeg: 3.5,
    penumbraSpeedMultiplier: 1.32,
    timeMultiplier: 0.85,
    maxAttempts: 2,
    scoreMultiplier: 1.75,
    hintDelaySeconds: 35,
  },
});

export const LEVEL_METADATA = Object.freeze([
  {
    id: 1,
    slug: 'the-first-alignment',
    name: 'The First Alignment',
    difficulty: 'easy',
    dawnCountdownSeconds: 180,
    baseToleranceDeg: 10,
    requiredStations: 1,
    referenceStarsCount: 3,
    parTimeSeconds: 95,
    baseScore: 1200,
    subtitle: 'Entrance Observatory Balcony',
    summary: 'Locate three celestial reference stars, triangulate the bearing, and ignite the first celestial beacon before dawn.',
  },
  {
    id: 2,
    slug: 'shadows-of-the-moon',
    name: 'Shadows of the Moon',
    difficulty: 'easy',
    dawnCountdownSeconds: 210,
    baseToleranceDeg: 8,
    requiredStations: 2,
    referenceStarsCount: 3,
    parTimeSeconds: 125,
    baseScore: 1600,
    subtitle: 'Outer Lunar Balcony',
    summary: 'Steer both lunar elevation and azimuth rings to align the central umbra while crossing unstable stone tiles.',
  },
  {
    id: 3,
    slug: 'the-triangulation-chamber',
    name: 'The Triangulation Chamber',
    difficulty: 'medium',
    dawnCountdownSeconds: 240,
    baseToleranceDeg: 6,
    requiredStations: 2,
    referenceStarsCount: 4,
    parTimeSeconds: 150,
    baseScore: 2200,
    subtitle: 'Central Astronomical Chamber',
    summary: 'Read four reference beacons across the dome, solve multi-ring triangulation, and activate the central star map.',
  },
  {
    id: 4,
    slug: 'the-fractured-orbit',
    name: 'The Fractured Orbit',
    difficulty: 'medium',
    dawnCountdownSeconds: 270,
    baseToleranceDeg: 5,
    requiredStations: 3,
    referenceStarsCount: 4,
    parTimeSeconds: 175,
    baseScore: 2800,
    subtitle: 'Fractured Sky Bridges',
    summary: 'Traverse shattered balconies and restore three disconnected orbital astrolabes around creeping solar penumbras.',
  },
  {
    id: 5,
    slug: 'the-final-eclipse',
    name: 'The Final Eclipse',
    difficulty: 'hard',
    dawnCountdownSeconds: 300,
    baseToleranceDeg: 3.5,
    requiredStations: 3,
    referenceStarsCount: 5,
    parTimeSeconds: 205,
    baseScore: 3600,
    subtitle: 'Apex Observatory Dome',
    summary: 'Synchronize the entire umbra-penumbra network across collapsing upper walkways to achieve totality before sunrise.',
  },
]);

export const ACHIEVEMENTS = Object.freeze({
  FIRST_BEACON: {
    id: 'FIRST_BEACON',
    name: 'First Light',
    description: 'Ignited the entrance celestial beacon in Level 1.',
  },
  UMBRA_ADEPT: {
    id: 'UMBRA_ADEPT',
    name: 'Umbra Adept',
    description: 'Aligned a station with over 95% astronomical accuracy.',
  },
  FLEET_FOOTED: {
    id: 'FLEET_FOOTED',
    name: 'Fleet Footed',
    description: 'Completed any level without falling once.',
  },
  ECLIPSE_MASTER: {
    id: 'ECLIPSE_MASTER',
    name: 'Eclipse Master',
    description: 'Achieved totality and completed Level 5: The Final Eclipse.',
  },
});

export function normalizeAngle(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function angularDifference(a, b) {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > 180 ? 360 - diff : diff;
}

export function computeLevelScore({
  levelId,
  difficulty = 'medium',
  remainingSeconds = 0,
  accuracy = 0,
  falls = 0,
}) {
  const level = LEVEL_METADATA.find((l) => l.id === Number(levelId));
  if (!level) return 0;
  const preset = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium;
  const clampedAccuracy = Math.max(0, Math.min(100, Number(accuracy) || 0));
  const clampedRemaining = Math.max(0, Math.min(level.dawnCountdownSeconds * 1.5, Number(remainingSeconds) || 0));
  const timeBonus = Math.round(clampedRemaining * 8);
  const accuracyBonus = Math.round((clampedAccuracy / 100) * 800);
  const survivalBonus = falls === 0 ? 400 : Math.max(0, 250 - falls * 100);
  return Math.round((level.baseScore + timeBonus + accuracyBonus + survivalBonus) * preset.scoreMultiplier);
}
