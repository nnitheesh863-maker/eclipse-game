import { normalizeAngle, angularDifference } from '../../../shared/gameConstants.js';

export { normalizeAngle, angularDifference };

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(a, b, lambda, dt) {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

export function shortestAngleDelta(fromDeg, toDeg) {
  const diff = normalizeAngle(toDeg) - normalizeAngle(fromDeg);
  if (diff > 180) return diff - 360;
  if (diff < -180) return diff + 360;
  return diff;
}

export function computeStarBearingFromPositions(origin, starPos) {
  const dx = starPos.x - origin.x;
  const dz = starPos.z - origin.z;
  const dy = starPos.y - origin.y;
  const horizontalDist = Math.hypot(dx, dz);
  // Azimuth 0 = North (-Z), clockwise towards East (+X)
  const azimuth = normalizeAngle(radToDeg(Math.atan2(dx, -dz)));
  const elevation = clamp(radToDeg(Math.atan2(dy, Math.max(0.001, horizontalDist))), 5, 85);
  return { azimuth, elevation };
}

export function computeAlignmentMetrics(currentAzimuth, currentElevation, targetAzimuth, targetElevation, toleranceDeg) {
  const azDiff = angularDifference(currentAzimuth, targetAzimuth);
  const elDiff = Math.abs(currentElevation - targetElevation);
  const combinedError = Math.hypot(azDiff, elDiff);
  const maxReferenceError = 90;
  const alignmentPct = clamp(100 * (1 - combinedError / maxReferenceError), 0, 100);
  const isAligned = azDiff <= toleranceDeg && elDiff <= toleranceDeg;

  // Shadow overlap grows smoothly as alignment narrows inside 3x tolerance
  const overlapWindow = Math.max(toleranceDeg * 3.2, 18);
  const shadowOverlap = clamp(1 - combinedError / overlapWindow, 0, 1) * 100;

  return {
    azDiff,
    elDiff,
    combinedError,
    alignmentPct,
    shadowOverlap,
    isAligned,
  };
}
