import * as THREE from 'three';
import { TILE_TIMING } from '../utils/Constants.js';

/**
 * Dark Volcanic Basalt Collapsing Floor Tile System.
 * Strictly follows exact timing stages:
 * 0.0s stable -> 0.5s first warning -> 1.0s visible cracks -> 1.5s strong vibration -> 2.0s collapse.
 */
export class CollapsingTiles {
  constructor(parentGroup, collisionSystem, onEvent = null) {
    this.parentGroup = parentGroup;
    this.collisionSystem = collisionSystem;
    this.onEvent = onEvent;
    this.tiles = [];
    this.colliderToTile = new Map();
  }

  addTile({ x, y, z, width = 2.4, depth = 2.4, height = 0.45, restorable = true }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x131926,
      roughness: 0.68,
      metalness: 0.28,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, height, depth - 0.08), mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);

    // Subtle dark bronze bevel border so unstable tiles read cleanly against dark balconies
    const rimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.02, 0.08, depth - 0.02),
      new THREE.MeshStandardMaterial({ color: 0x5c4727, roughness: 0.35, metalness: 0.85 })
    );
    rimMesh.position.y = height * 0.5 - 0.05;
    group.add(rimMesh);

    const crackMat = new THREE.MeshBasicMaterial({
      color: 0xffb547,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const crackFrame = new THREE.Mesh(
      new THREE.RingGeometry(width * 0.24, width * 0.42, 4),
      crackMat
    );
    crackFrame.rotation.x = -Math.PI / 2;
    crackFrame.rotation.z = Math.PI / 4;
    crackFrame.position.y = height * 0.5 + 0.015;
    group.add(crackFrame);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-width * 0.36, height * 0.5 + 0.02, -depth * 0.32),
      new THREE.Vector3(0.08, height * 0.5 + 0.02, 0.04),
      new THREE.Vector3(width * 0.34, height * 0.5 + 0.02, depth * 0.35),
    ]);
    const crackLineMat = new THREE.LineBasicMaterial({
      color: 0xff4e5b,
      transparent: true,
      opacity: 0,
    });
    const crackLine = new THREE.Line(lineGeo, crackLineMat);
    group.add(crackLine);

    this.parentGroup.add(group);

    const collider = {
      shape: 'box',
      x,
      y,
      z,
      width: width - 0.06,
      height,
      depth: depth - 0.06,
      active: true,
      isCollapsingTile: true,
    };
    this.collisionSystem.addCollider(collider);

    const tile = {
      basePos: new THREE.Vector3(x, y, z),
      group,
      mesh,
      mat,
      crackFrame,
      crackMat,
      crackLineMat,
      collider,
      restorable,
      state: 'stable',
      triggered: false,
      timer: 0,
      fallVelocity: 0,
      width,
      depth,
    };

    this.tiles.push(tile);
    this.colliderToTile.set(collider, tile);
    return tile;
  }

  onPlayerContact(stoodOnCollider) {
    if (!stoodOnCollider) return;
    const tile = this.colliderToTile.get(stoodOnCollider);
    if (!tile || tile.triggered || tile.state === 'collapsed') return;

    tile.triggered = true;
    tile.timer = 0;
  }

  restoreAll() {
    for (const tile of this.tiles) {
      if (!tile.restorable && tile.state === 'collapsed') continue;
      tile.triggered = false;
      tile.timer = 0;
      tile.state = 'stable';
      tile.fallVelocity = 0;
      tile.group.position.copy(tile.basePos);
      tile.group.rotation.set(0, 0, 0);
      tile.group.visible = true;
      tile.collider.active = true;
      tile.mat.color.setHex(0x131926);
      tile.mat.emissive.setHex(0x000000);
      tile.mat.emissiveIntensity = 0;
      tile.crackMat.opacity = 0;
      tile.crackLineMat.opacity = 0;
    }
  }

  update(dt) {
    for (const tile of this.tiles) {
      if (!tile.triggered) continue;

      if (tile.state !== 'collapsed') {
        tile.timer += dt;

        if (tile.timer >= TILE_TIMING.collapse) {
          tile.state = 'collapsed';
          tile.collider.active = false;
          tile.fallVelocity = 0;
          this.onEvent?.('collapse', tile.basePos);
        } else if (tile.timer >= TILE_TIMING.strongVibration) {
          if (tile.state !== 'vibrating') {
            tile.state = 'vibrating';
            tile.mat.emissive.setHex(0xff3848);
            tile.mat.emissiveIntensity = 0.88;
            tile.crackMat.color.setHex(0xff4e5b);
            tile.crackMat.opacity = 0.95;
            tile.crackLineMat.opacity = 1;
          }
          const shake = 0.065;
          tile.group.position.set(
            tile.basePos.x + (Math.random() - 0.5) * shake,
            tile.basePos.y + (Math.random() - 0.5) * shake * 0.6,
            tile.basePos.z + (Math.random() - 0.5) * shake
          );
        } else if (tile.timer >= TILE_TIMING.visibleCracks) {
          if (tile.state !== 'cracked') {
            tile.state = 'cracked';
            tile.mat.emissive.setHex(0xff9e3d);
            tile.mat.emissiveIntensity = 0.55;
            tile.crackMat.opacity = 0.72;
            tile.crackLineMat.opacity = 0.92;
            this.onEvent?.('crack', tile.basePos);
          }
          const subtleShake = 0.025;
          tile.group.position.set(
            tile.basePos.x + (Math.random() - 0.5) * subtleShake,
            tile.basePos.y,
            tile.basePos.z + (Math.random() - 0.5) * subtleShake
          );
        } else if (tile.timer >= TILE_TIMING.firstWarning) {
          if (tile.state !== 'warning') {
            tile.state = 'warning';
            tile.mat.emissive.setHex(0xffb547);
            tile.mat.emissiveIntensity = 0.28;
            tile.crackMat.opacity = 0.4;
            this.onEvent?.('warning', tile.basePos);
          }
        }
      } else {
        tile.fallVelocity += 22 * dt;
        tile.group.position.y -= tile.fallVelocity * dt;
        tile.group.rotation.x += dt * 1.4;
        tile.group.rotation.z += dt * 0.9;
        if (tile.group.position.y < -18) {
          tile.group.visible = false;
        }
      }
    }
  }

  clear() {
    this.tiles = [];
    this.colliderToTile.clear();
  }
}
