import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  normalizeAngle,
  angularDifference,
  computeLevelScore,
  LEVEL_METADATA,
} from '../src/shared/gameConstants.js';
import { computeAlignmentMetrics, shortestAngleDelta } from '../src/utils/MathUtils.js';
import { StarTriangulation } from '../src/mechanics/StarTriangulation.js';
import { CollapsingTiles } from '../src/mechanics/CollapsingTiles.js';
import { CollisionSystem } from '../src/game/CollisionSystem.js';
import { PhysicsController } from '../src/game/PhysicsController.js';
import { getLevelConfig } from '../src/levels/levelConfig.js';

test('Angle normalization handles 0/360 wraparound accurately', () => {
  assert.equal(normalizeAngle(370), 10);
  assert.equal(normalizeAngle(-15), 345);
  assert.equal(angularDifference(355, 5), 10);
  assert.equal(shortestAngleDelta(355, 5), 10);
  assert.equal(shortestAngleDelta(5, 355), -10);
});

test('Umbra-Penumbra alignment metrics validate exact tolerance', () => {
  const aligned = computeAlignmentMetrics(358, 43, 2, 41, 6);
  assert.equal(aligned.isAligned, true);
  assert.ok(aligned.alignmentPct > 90);
  assert.ok(aligned.shadowOverlap > 70);

  const offTarget = computeAlignmentMetrics(120, 20, 2, 41, 6);
  assert.equal(offTarget.isAligned, false);
  assert.equal(offTarget.shadowOverlap, 0);
});

test('StarTriangulation records 3+ stars and completes deterministically', () => {
  const tri = new StarTriangulation();
  tri.configure(
    [
      { id: 's1', name: 'Polaris', azimuth: 0, elevation: 40 },
      { id: 's2', name: 'Vega', azimuth: 60, elevation: 35 },
      { id: 's3', name: 'Altair', azimuth: 300, elevation: 45 },
    ],
    { azimuth: 20, elevation: 42 }
  );

  assert.equal(tri.solved, false);
  const r1 = tri.identifyStarByLookDirection(null, 5);
  assert.equal(r1.identifiedStar.id, 's1');
  assert.equal(r1.allIdentified, false);

  tri.identifyStarByLookDirection(null, 55);
  const r3 = tri.identifyStarByLookDirection(null, 305);
  assert.equal(r3.allIdentified, true);
  assert.equal(tri.solved, true);
});

test('CollapsingTiles progresses through exact 0.5s, 1.0s, 1.5s, 2.0s stages without duplicate timers', () => {
  const group = new THREE.Group();
  const collision = new CollisionSystem();
  const events = [];
  const tiles = new CollapsingTiles(group, collision, (evt) => events.push(evt));

  const tile = tiles.addTile({ x: 0, y: 0, z: 0, width: 2.4, depth: 2.4 });
  assert.equal(tile.state, 'stable');
  assert.equal(tile.collider.active, true);

  tiles.onPlayerContact(tile.collider);
  tiles.onPlayerContact(tile.collider); // Duplicate contact must not reset timer

  tiles.update(0.55);
  assert.equal(tile.state, 'warning');
  assert.deepEqual(events, ['warning']);

  tiles.update(0.5); // 1.05s
  assert.equal(tile.state, 'cracked');
  assert.deepEqual(events, ['warning', 'crack']);

  tiles.update(0.5); // 1.55s
  assert.equal(tile.state, 'vibrating');

  tiles.update(0.5); // 2.05s -> collapse
  assert.equal(tile.state, 'collapsed');
  assert.equal(tile.collider.active, false);
  assert.deepEqual(events, ['warning', 'crack', 'collapse']);
});

test('PhysicsController supports platform standing, jumping, and fall detection', () => {
  const collision = new CollisionSystem();
  collision.addCollider({ shape: 'box', x: 0, y: 0, z: 0, width: 6, height: 0.8, depth: 6, active: true });
  const physics = new PhysicsController(collision);
  physics.reset(new THREE.Vector3(0, 0.4, 0), 0);

  const idle = physics.update(0.016, { forward: 0, right: 0, sprinting: false, jumpPressed: false }, 0);
  assert.equal(physics.grounded, true);
  assert.equal(idle.fellOutOfWorld, false);

  const jump = physics.update(0.016, { forward: 0, right: 0, sprinting: false, jumpPressed: true }, 0);
  assert.equal(jump.jumpedThisFrame, true);
  assert.equal(physics.grounded, false);

  // Analog mobile joystick movement (normalized diagonal + sprint)
  physics.reset(new THREE.Vector3(0, 0.4, 0), 0);
  const mobileMove = physics.update(
    0.05,
    { forward: 0.72, right: 0.54, sprinting: true, jumpPressed: false },
    0
  );
  assert.ok(mobileMove.speed > 0.5);
  assert.equal(mobileMove.sprinting, true);

  // Move off platform and simulate falling
  physics.position.set(25, -15, 25);
  const fall = physics.update(0.016, { forward: 0, right: 0, sprinting: false, jumpPressed: false }, 0);
  assert.equal(fall.fellOutOfWorld, true);
});

test('All five levels are distinct, complete, and produce valid scores', () => {
  assert.equal(LEVEL_METADATA.length, 5);
  const names = new Set();
  for (let id = 1; id <= 5; id++) {
    const cfg = getLevelConfig(id);
    assert.equal(cfg.id, id);
    assert.ok(!names.has(cfg.name));
    names.add(cfg.name);
    assert.ok(cfg.platforms.length >= 4);
    assert.ok(cfg.collapsingTiles.length >= 4);
    assert.ok(cfg.referenceStars.length >= 3);
    assert.ok(cfg.stations.length >= 1);
    assert.ok(cfg.beacon);
    const score = computeLevelScore({
      levelId: id,
      difficulty: cfg.difficulty,
      remainingSeconds: 60,
      accuracy: 92,
      falls: 0,
    });
    assert.ok(score > 1000);
  }

  const lvl1 = getLevelConfig(1);
  assert.ok(lvl1.spyglasses?.length >= 3);
  assert.ok(lvl1.shards?.length >= 4);
  assert.ok(lvl1.braziers?.length >= 6);
  assert.ok(lvl1.arches?.length >= 2);
  assert.ok(lvl1.compassRose);
  assert.ok(lvl1.conduit);
});
