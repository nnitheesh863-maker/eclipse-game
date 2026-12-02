export const level2Data = {
  id: 2,
  name: 'Shadows of the Moon',
  difficulty: 'easy',
  dawnCountdownSeconds: 210,
  baseToleranceDeg: 8,
  spawn: { x: 0, y: 0.9, z: 17 },
  introCameraFrom: { x: 18, y: 14, z: 22 },
  tutorialSteps: [
    'Locate the 3 lunar reference stars with F before adjusting the twin lunar rings.',
    'Time your crossing around the sweeping violet penumbra shadows.',
    'Align both the West and East Lunar Astrolabes, then activate the Lunar Shadow Mechanism.',
  ],
  platforms: [
    { type: 'circle', x: 0, y: 0, z: 16.5, radius: 5.5, trim: 'brass' },
    { type: 'box', x: 0, y: 0, z: 8.5, width: 3.4, depth: 5.0, trim: 'brass', isBridge: true },
    { type: 'circle', x: -10.5, y: 0.4, z: 2.0, radius: 4.6, trim: 'cyan' },
    { type: 'circle', x: 10.5, y: 0.4, z: 2.0, radius: 4.6, trim: 'cyan' },
    { type: 'circle', x: 0, y: 0.8, z: -10.5, radius: 4.8, trim: 'brass' },
  ],
  collapsingTiles: [
    // West lunar bridge
    { x: -3.2, y: 0.25, z: 6.2, width: 2.4, depth: 2.4 },
    { x: -5.8, y: 0.3, z: 4.4, width: 2.4, depth: 2.4 },
    // East lunar bridge
    { x: 3.2, y: 0.25, z: 6.2, width: 2.4, depth: 2.4 },
    { x: 5.8, y: 0.3, z: 4.4, width: 2.4, depth: 2.4 },
    // Converging paths to lunar chamber
    { x: -7.0, y: 0.55, z: -3.6, width: 2.5, depth: 2.5 },
    { x: -4.2, y: 0.7, z: -6.4, width: 2.5, depth: 2.5 },
    { x: 7.0, y: 0.55, z: -3.6, width: 2.5, depth: 2.5 },
    { x: 4.2, y: 0.7, z: -6.4, width: 2.5, depth: 2.5 },
  ],
  referenceStars: [
    { id: 'selene', name: 'Selene Arc', azimuth: 295, elevation: 40 },
    { id: 'sirius', name: 'Sirius Beacon', azimuth: 112, elevation: 32 },
    { id: 'capella', name: 'Capella Crown', azimuth: 12, elevation: 54 },
  ],
  targetBearing: { azimuth: 310, elevation: 48 },
  stations: [
    {
      id: 'st-2a',
      label: 'West Lunar Astrolabe',
      x: -10.5,
      y: 0.85,
      z: 2.0,
      initialAzimuth: 220,
      initialElevation: 24,
      targetAzimuth: 310,
      targetElevation: 48,
    },
    {
      id: 'st-2b',
      label: 'East Lunar Astrolabe',
      x: 10.5,
      y: 0.85,
      z: 2.0,
      initialAzimuth: 185,
      initialElevation: 65,
      targetAzimuth: 130,
      targetElevation: 36,
    },
  ],
  penumbraZones: [
    { startX: -12, endX: -8, startZ: -1, endZ: 5, y: 0.45, radius: 2.7, speed: 0.55, phase: 0 },
    { startX: 8, endX: 12, startZ: 5, endZ: -1, y: 0.45, radius: 2.7, speed: 0.55, phase: 1.5 },
  ],
  beacon: { x: 0, y: 1.25, z: -10.5, label: 'Lunar Shadow Mechanism' },
};
