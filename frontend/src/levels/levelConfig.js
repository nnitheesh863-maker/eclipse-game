import { DIFFICULTY_PRESETS, LEVEL_METADATA } from '../utils/Constants.js';
import { level1Data } from './level1.js';
import { level2Data } from './level2.js';
import { level3Data } from './level3.js';
import { level4Data } from './level4.js';
import { level5Data } from './level5.js';

const LEVEL_MAP = {
  1: level1Data,
  2: level2Data,
  3: level3Data,
  4: level4Data,
  5: level5Data,
};

export function getLevelConfig(levelId, difficultyOverride = 'auto') {
  const base = LEVEL_MAP[Number(levelId)] || level1Data;
  const meta = LEVEL_METADATA.find((m) => m.id === base.id) || LEVEL_METADATA[0];
  const effectiveDifficulty =
    difficultyOverride && difficultyOverride !== 'auto' ? difficultyOverride : base.difficulty;
  const preset = DIFFICULTY_PRESETS[effectiveDifficulty] || DIFFICULTY_PRESETS.medium;

  const toleranceDeg =
    difficultyOverride && difficultyOverride !== 'auto'
      ? preset.toleranceDeg
      : Math.max(preset.toleranceDeg, base.baseToleranceDeg);

  return {
    ...base,
    meta,
    effectiveDifficulty,
    preset,
    toleranceDeg,
    dawnCountdownSeconds: Math.round(base.dawnCountdownSeconds * preset.timeMultiplier),
    penumbraSpeedMultiplier: preset.penumbraSpeedMultiplier,
    maxAttempts: preset.maxAttempts,
  };
}
