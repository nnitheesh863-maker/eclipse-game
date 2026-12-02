import {
  GAME_ID,
  GAME_NAME,
  PALETTE,
  TILE_TIMING,
  DIFFICULTY_PRESETS,
  LEVEL_METADATA,
  ACHIEVEMENTS,
} from '../../../shared/gameConstants.js';

export {
  GAME_ID,
  GAME_NAME,
  PALETTE,
  TILE_TIMING,
  DIFFICULTY_PRESETS,
  LEVEL_METADATA,
  ACHIEVEMENTS,
};

export const PHYSICS = Object.freeze({
  gravity: 24,
  moveSpeed: 7.4,
  sprintMultiplier: 1.48,
  acceleration: 34,
  airAcceleration: 14,
  deceleration: 28,
  jumpVelocity: 10.6,
  playerRadius: 0.42,
  playerHeight: 1.75,
  fallThresholdY: -14,
  stepHeight: 0.35,
});

export const CAMERA_CONFIG = Object.freeze({
  defaultDistance: 8.8,
  minDistance: 4.5,
  maxDistance: 15,
  defaultPitch: 0.44,
  minPitch: 0.12,
  maxPitch: 1.15,
  followLerp: 8.5,
  targetOffsetY: 1.45,
});

export const STORAGE_KEYS = Object.freeze({
  token: 'eclipse_astrolabe_token',
  user: 'eclipse_astrolabe_user',
  settings: 'eclipse_astrolabe_settings',
  localProgress: 'eclipse_astrolabe_progress',
});

export const DEFAULT_SETTINGS = Object.freeze({
  musicVolume: 0.55,
  sfxVolume: 0.75,
  graphicsQuality: 'high',
  mouseSensitivity: 1.0,
  cameraSensitivity: 1.0,
  difficultyOverride: 'auto',
  showHints: true,
});
