import * as THREE from 'three';
import { createCarvedStoneTextures } from './ProceduralTextures.js';

export class Platforms {
  constructor(parentGroup, collisionSystem) {
    this.parentGroup = parentGroup;
    this.collisionSystem = collisionSystem;
    const { map, bumpMap, roughnessMap } = createCarvedStoneTextures();

    this.stoneMat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.045,
      roughnessMap,
      roughness: 0.78,
      metalness: 0.16,
    });

    this.gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x1a202c,
      roughness: 0.38,
      metalness: 0.78,
    });

    this.brassTrimMat = new THREE.MeshStandardMaterial({
      color: 0x9e7d45,
      roughness: 0.3,
      metalness: 0.88,
    });

    this.cyanTrimMat = new THREE.MeshStandardMaterial({
      color: 0x54e6ff,
      emissive: 0x54e6ff,
      emissiveIntensity: 1.05,
      roughness: 0.22,
    });
  }

  addBoxPlatform({ x, y, z, width, height = 0.8, depth, trim = 'brass', isBridge = false }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), this.stoneMat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);

    const underTrim = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.12, 0.18, depth - 0.12),
      this.gunmetalMat
    );
    underTrim.position.y = -height * 0.5 - 0.08;
    group.add(underTrim);

    const trimMat = trim === 'cyan' ? this.cyanTrimMat : this.brassTrimMat;
    const borderH = 0.1;
    const frameX = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, borderH, 0.14), trimMat);
    frameX.position.set(0, height * 0.5 - borderH * 0.5, depth * 0.5);
    const frameX2 = frameX.clone();
    frameX2.position.z = -depth * 0.5;
    group.add(frameX, frameX2);

    const frameZ = new THREE.Mesh(new THREE.BoxGeometry(0.14, borderH, depth + 0.14), trimMat);
    frameZ.position.set(width * 0.5, height * 0.5 - borderH * 0.5, 0);
    const frameZ2 = frameZ.clone();
    frameZ2.position.x = -width * 0.5;
    group.add(frameZ, frameZ2);

    if (isBridge) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 8), this.brassTrimMat);
        post.position.set(side * (width * 0.45), height * 0.5 + 0.48, 0);
        group.add(post);
      }
    }

    this.parentGroup.add(group);
    this.collisionSystem.addCollider({
      shape: 'box',
      x,
      y,
      z,
      width,
      height,
      depth,
      active: true,
      isCollapsingTile: false,
    });

    return group;
  }

  addCircularBalcony({ x, y, z, radius, height = 0.9, trim = 'brass' }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.92, height, 36), this.stoneMat);
    deck.receiveShadow = true;
    deck.castShadow = true;
    group.add(deck);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.11, 10, 48),
      trim === 'cyan' ? this.cyanTrimMat : this.brassTrimMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height * 0.5 - 0.04;
    group.add(ring);

    const gunmetalSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 0.72, 0.4, 28),
      this.gunmetalMat
    );
    gunmetalSkirt.position.y = -height * 0.5 - 0.18;
    group.add(gunmetalSkirt);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.68, radius * 0.25, 3.2, 20),
      this.stoneMat
    );
    pedestal.position.y = -height * 0.5 - 1.75;
    group.add(pedestal);

    // Floating crystalline stabilizer core beneath circular decks
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      trim === 'cyan' ? this.cyanTrimMat : this.brassTrimMat
    );
    core.position.y = -height * 0.5 - 3.65;
    group.add(core);

    this.parentGroup.add(group);
    this.collisionSystem.addCollider({
      shape: 'cylinder',
      x,
      y,
      z,
      radius,
      height,
      active: true,
      isCollapsingTile: false,
    });

    return group;
  }
}
