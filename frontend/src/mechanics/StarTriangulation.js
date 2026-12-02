import { normalizeAngle, angularDifference } from '../utils/MathUtils.js';

/**
 * Deterministic Star Triangulation Puzzle System.
 * Players locate 3+ reference stars to lock in their bearings and derive
 * the true target bearing for the astrolabe network.
 */
export class StarTriangulation {
  constructor() {
    this.stars = [];
    this.targetBearing = { azimuth: 0, elevation: 45 };
    this.solved = false;
  }

  configure(starsConfig, targetBearing) {
    this.stars = starsConfig.map((s) => ({
      ...s,
      azimuth: normalizeAngle(s.azimuth),
      identified: Boolean(s.identified),
    }));
    this.targetBearing = {
      azimuth: normalizeAngle(targetBearing.azimuth),
      elevation: targetBearing.elevation,
    };
    this.solved = this.stars.every((s) => s.identified);
  }

  /**
   * Scans the sky in the player's camera look direction or locates the nearest unscanned star.
   */
  identifyStarByLookDirection(cameraForwardXZ, cameraAzimuthDeg = null) {
    const unscanned = this.stars.filter((s) => !s.identified);
    if (unscanned.length === 0) {
      this.solved = true;
      return { identifiedStar: null, allIdentified: true };
    }

    let chosen = unscanned[0];
    if (cameraAzimuthDeg !== null) {
      let bestDiff = Infinity;
      for (const s of unscanned) {
        const diff = angularDifference(s.azimuth, cameraAzimuthDeg);
        if (diff < bestDiff) {
          bestDiff = diff;
          chosen = s;
        }
      }
    }

    chosen.identified = true;
    const allIdentified = this.stars.every((s) => s.identified);
    this.solved = allIdentified;

    return {
      identifiedStar: chosen,
      allIdentified,
      identifiedCount: this.stars.filter((s) => s.identified).length,
      totalStars: this.stars.length,
    };
  }

  getSummary() {
    const identifiedCount = this.stars.filter((s) => s.identified).length;
    return {
      stars: this.stars,
      identifiedCount,
      totalStars: this.stars.length,
      solved: this.solved,
      targetBearing: this.targetBearing,
    };
  }
}
