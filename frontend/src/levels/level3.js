export const level3Data = {
  id: 3,
  name: 'The Triangulation Chamber',
  difficulty: 'medium',
  dawnCountdownSeconds: 240,
  baseToleranceDeg: 6,
  spawn: { x: 0, y: 0.9, z: 20 },
  introCameraFrom: { x: -20, y: 18, z: 20 },
  tutorialSteps: [
    'Scan all 4 reference stars to unlock the Triangulation Chamber bearings.',
    'Align both the Meridian Ring and Zenith Ring across the elevated terraces.',
    'Watch the dual collapsing stone bridges before entering the Central Star Map.',
  ],
  platforms: [
    { type: 'circle', x: 0, y: 0, z: 19.5, radius: 5.0, trim: 'brass' },
    { type: 'box', x: 0, y: 0.8, z: 6.5, width: 6.2, depth: 5.5, trim: 'brass' },
    { type: 'circle', x: -12, y: 1.4, z: -2.0, radius: 4.5, trim: 'cyan' },
    { type: 'circle', x: 12, y: 1.4, z: -2.0, radius: 4.5, trim: 'cyan' },
    { type: 'circle', x: 0, y: 2.2, z: -13.5, radius: 5.4, trim: 'cyan' },
  ],
  collapsingTiles: [
    // Entry step-up
    { x: 0, y: 0.35, z: 13.0, width: 2.6, depth: 2.6 },
    { x: 0, y: 0.65, z: 10.4, width: 2.6, depth: 2.6 },
    // Left terrace chain
    { x: -5.0, y: 1.05, z: 3.5, width: 2.4, depth: 2.4 },
    { x: -7.8, y: 1.25, z: 1.2, width: 2.4, depth: 2.4 },
    // Right terrace chain
    { x: 5.0, y: 1.05, z: 3.5, width: 2.4, depth: 2.4 },
    { x: 7.8, y: 1.25, z: 1.2, width: 2.4, depth: 2.4 },
    // Center high climb to Star Map
    { x: 0, y: 1.4, z: 1.2, width: 2.5, depth: 2.5 },
    { x: 0, y: 1.7, z: -1.8, width: 2.5, depth: 2.5 },
    { x: 0, y: 2.0, z: -4.8, width: 2.5, depth: 2.5 },
    { x: 0, y: 2.15, z: -7.6, width: 2.5, depth: 2.5 },
  ],
  referenceStars: [
    { id: 'rigel', name: 'Rigel Axis', azimuth: 215, elevation: 30 },
    { id: 'deneb', name: 'Deneb Spire', azimuth: 42, elevation: 58 },
    { id: 'arcturus', name: 'Arcturus Arc', azimuth: 145, elevation: 44 },
    { id: 'aldebaran', name: 'Aldebaran Eye', azimuth: 328, elevation: 35 },
  ],
  targetBearing: { azimuth: 84, elevation: 52 },
  stations: [
    {
      id: 'st-3a',
      label: 'Meridian Triangulator',
      x: -12,
      y: 1.85,
      z: -2.0,
      initialAzimuth: 180,
      initialElevation: 20,
      targetAzimuth: 84,
      targetElevation: 52,
    },
    {
      id: 'st-3b',
      label: 'Zenith Triangulator',
      x: 12,
      y: 1.85,
      z: -2.0,
      initialAzimuth: 30,
      initialElevation: 72,
      targetAzimuth: 242,
      targetElevation: 38,
    },
  ],
  penumbraZones: [
    { startX: -3.2, endX: 3.2, startZ: 6.5, endZ: 6.5, y: 0.85, radius: 2.6, speed: 0.72, phase: 0 },
    { startX: -12, endX: -12, startZ: -5.5, endZ: 1.5, y: 1.45, radius: 2.5, speed: 0.78, phase: 1.0 },
    { startX: 12, endX: 12, startZ: 1.5, endZ: -5.5, y: 1.45, radius: 2.5, speed: 0.78, phase: 2.2 },
  ],
  beacon: { x: 0, y: 2.65, z: -13.5, label: 'Central Star Map Altar' },
};
