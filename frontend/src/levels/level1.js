export const level1Data = {
  id: 1,
  name: 'The First Alignment',
  difficulty: 'easy',
  dawnCountdownSeconds: 180,
  baseToleranceDeg: 10,
  spawn: { x: 0, y: 0.9, z: 14 },
  introCameraFrom: { x: -18, y: 14, z: 26 },
  tutorialSteps: [
    'Explore the Entrance Balcony & inspect the 3 brass Spyglass pedestals. Collect glowing Starlight Shards for bonus points!',
    'Press F (or tap Scan) to triangulate the 3 reference stars in the sky dome.',
    'Cross the unstable basalt tiles quickly — they crumble 2.0 seconds after contact!',
    'Align the Entrance Astrolabe (E), then cross to ignite the First Celestial Beacon.',
  ],
  platforms: [
    // Main Entrance Balcony with inlaid Compass Rose
    { type: 'circle', x: 0, y: 0, z: 14, radius: 6.8, trim: 'brass' },
    // East Observation Wing (stable bridge + terrace)
    { type: 'box', x: 8.6, y: 0.15, z: 14, width: 4.4, depth: 2.8, trim: 'brass', isBridge: true },
    { type: 'circle', x: 13.8, y: 0.3, z: 14, radius: 3.6, trim: 'cyan' },
    // West Starlight Alcove (reached across collapsing tiles)
    { type: 'circle', x: -13.2, y: 0.35, z: 14, radius: 3.4, trim: 'cyan' },
    // Central Bridge & Astrolabe Chamber
    { type: 'box', x: 0, y: 0, z: 5.5, width: 3.6, depth: 3.8, trim: 'brass', isBridge: true },
    { type: 'circle', x: 0, y: 0.2, z: -5.5, radius: 5.6, trim: 'cyan' },
    // Final Beacon Sanctuary
    { type: 'circle', x: 0, y: 0.6, z: -15.5, radius: 4.4, trim: 'brass' },
  ],
  collapsingTiles: [
    // Main path collapsing tiles
    { x: 0, y: 0.15, z: 9.2, width: 2.5, depth: 2.5 },
    { x: 0, y: 0.2, z: 1.8, width: 2.5, depth: 2.5 },
    { x: 0, y: 0.25, z: -0.9, width: 2.5, depth: 2.5 },
    { x: 0, y: 0.45, z: -11.4, width: 2.6, depth: 2.6 },
    // West Starlight Alcove collapsing bridge
    { x: -7.8, y: 0.2, z: 14, width: 2.4, depth: 2.4 },
    { x: -10.3, y: 0.28, z: 14, width: 2.4, depth: 2.4 },
  ],
  referenceStars: [
    { id: 'polaris', name: 'Polaris Prime', azimuth: 0, elevation: 42 },
    { id: 'vega', name: 'Vega Meridian', azimuth: 48, elevation: 34 },
    { id: 'altair', name: 'Altair Zenith', azimuth: 318, elevation: 38 },
  ],
  targetBearing: { azimuth: 25, elevation: 42 },
  stations: [
    {
      id: 'st-1',
      label: 'Entrance Astrolabe',
      x: 0,
      y: 0.65,
      z: -5.5,
      initialAzimuth: 335,
      initialElevation: 22,
      targetAzimuth: 25,
      targetElevation: 42,
    },
  ],
  penumbraZones: [
    { startX: -4.5, endX: 4.5, startZ: -5.5, endZ: -5.5, y: 0.25, radius: 2.4, speed: 0.38, phase: 0 },
  ],
  // Additional Level 1 architectural & interactive features
  compassRose: { x: 0, y: 0.47, z: 14, radius: 3.8 },
  spyglasses: [
    { x: 0, y: 0.45, z: 10.6, starId: 'polaris', azimuth: 0, elevation: 42 },
    { x: 4.2, y: 0.45, z: 12.2, starId: 'vega', azimuth: 48, elevation: 34 },
    { x: -4.2, y: 0.45, z: 12.2, starId: 'altair', azimuth: 318, elevation: 38 },
  ],
  braziers: [
    { x: -2.4, y: 0.45, z: 18.2, color: 0xffb547 },
    { x: 2.4, y: 0.45, z: 18.2, color: 0xffb547 },
    { x: 13.8, y: 0.75, z: 11.4, color: 0x54e6ff },
    { x: -13.2, y: 0.8, z: 11.6, color: 0x54e6ff },
    { x: -3.2, y: 0.65, z: -8.6, color: 0xffb547 },
    { x: 3.2, y: 0.65, z: -8.6, color: 0xffb547 },
    { x: -2.5, y: 1.05, z: -17.6, color: 0x35d6b4 },
    { x: 2.5, y: 1.05, z: -17.6, color: 0x35d6b4 },
  ],
  arches: [
    { x: 0, y: 0.4, z: 3.7, width: 3.9, height: 4.1, rotationY: 0 },
    { x: 6.8, y: 0.55, z: 14, width: 3.2, height: 3.8, rotationY: Math.PI / 2 },
  ],
  shards: [
    { id: 'shard-1', x: 13.8, y: 1.55, z: 14, label: 'East Terrace Shard' },
    { id: 'shard-2', x: -13.2, y: 1.6, z: 14, label: 'West Alcove Shard' },
    { id: 'shard-3', x: 0, y: 1.45, z: 5.5, label: 'Bridge Meridian Shard' },
    { id: 'shard-4', x: 0, y: 1.85, z: -12.6, label: 'Sanctuary Shard' },
  ],
  conduit: { from: { x: 0, y: 0.72, z: -5.5 }, to: { x: 0, y: 1.12, z: -15.5 } },
  beacon: { x: 0, y: 1.05, z: -15.5, label: 'First Celestial Beacon' },
};
