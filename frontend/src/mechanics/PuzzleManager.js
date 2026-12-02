import { DIFFICULTY_PRESETS } from '../utils/Constants.js';
import { shortestAngleDelta } from '../utils/MathUtils.js';

/**
 * Deterministic Puzzle & Adaptive Assistance Manager.
 * Evaluates puzzle state and player telemetry to deliver non-spoiling hints
 * and tune hint cadence without auto-solving puzzles.
 */
export class PuzzleManager {
  constructor() {
    this.timeSinceLastProgress = 0;
    this.failedConfirmCount = 0;
    this.currentHint = '';
  }

  reset() {
    this.timeSinceLastProgress = 0;
    this.failedConfirmCount = 0;
    this.currentHint = '';
  }

  recordProgress() {
    this.timeSinceLastProgress = 0;
    this.failedConfirmCount = 0;
  }

  recordFailedConfirm() {
    this.failedConfirmCount += 1;
  }

  computeDynamicHint({
    levelConfig,
    difficulty,
    triangulation,
    astrolabeController,
    beaconReady,
    playerPos,
    dt,
    hintsEnabled = true,
  }) {
    if (!hintsEnabled) return '';

    this.timeSinceLastProgress += dt;
    const preset = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium;
    const needExtraHelp =
      this.timeSinceLastProgress > preset.hintDelaySeconds || this.failedConfirmCount >= 2;

    if (beaconReady && levelConfig.beacon) {
      const dist = playerPos.distanceTo(levelConfig.beacon.position);
      return dist < 3.5
        ? 'Press E at the Celestial Beacon to complete the alignment!'
        : `All astrolabes aligned — head to the Celestial Beacon (${Math.round(dist)}m away).`;
    }

    const triSummary = triangulation.getSummary();
    if (!triSummary.solved) {
      if (needExtraHelp) {
        const nextStar = triSummary.stars.find((s) => !s.identified);
        if (nextStar) {
          return `Look toward Azimuth ${Math.round(nextStar.azimuth)}° and press F (or Scan Star) to record ${nextStar.name}.`;
        }
      }
      return `Locate reference stars (${triSummary.identifiedCount}/${triSummary.totalStars}) — press F or click Scan Star.`;
    }

    if (astrolabeController.isAdjusting && astrolabeController.activeStation) {
      const st = astrolabeController.activeStation;
      const metrics = st.getMetrics();
      if (metrics.isAligned) {
        return 'Umbra centered! Press Enter or click Confirm Alignment.';
      }
      if (needExtraHelp || this.failedConfirmCount > 0) {
        const azDelta = Math.round(shortestAngleDelta(st.currentAzimuth, st.targetAzimuth));
        const elDelta = Math.round(st.targetElevation - st.currentElevation);
        const azDir = azDelta >= 0 ? `right (+${azDelta}°)` : `left (${azDelta}°)`;
        const elDir = elDelta >= 0 ? `up (+${elDelta}°)` : `down (${elDelta}°)`;
        return `Hint: Turn Azimuth ${azDir}, Elevation ${elDir} to align ${st.label}.`;
      }
      return `Align ${st.label}: overlap the dark Umbra onto the golden reticle (${Math.round(metrics.shadowOverlap)}%).`;
    }

    const nextStation = astrolabeController.stations.find((s) => !s.aligned);
    if (nextStation) {
      const dist = Math.round(playerPos.distanceTo(nextStation.position));
      return `Reach ${nextStation.label} (${dist}m) and press E to adjust its rings.`;
    }

    return '';
  }
}
