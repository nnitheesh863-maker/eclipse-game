import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';
import { clamp } from '../utils/MathUtils.js';

/**
 * Creeping Solar Penumbra Controller.
 * Moves predictable, telegraphed eclipse shadow zones across observatory platforms.
 */
export class EclipseController {
  constructor(parentGroup) {
    this.parentGroup = parentGroup;
    this.zones = [];
    this.time = 0;
    this.speedMultiplier = 1.0;
    this.inDangerHysteresis = false;
  }

  loadZones(zoneConfigs = [], speedMultiplier = 1.0) {
    this.clear();
    this.speedMultiplier = speedMultiplier;
    this.time = 0;

    for (const cfg of zoneConfigs) {
      const group = new THREE.Group();
      const radius = cfg.radius ?? 3.2;

      // Dark violet penumbra floor shadow
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 36),
        new THREE.MeshBasicMaterial({
          color: PALETTE.eclipseViolet,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      fill.rotation.x = -Math.PI / 2;
      group.add(fill);

      // Telegraphed danger boundary ring
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.14, radius, 36),
        new THREE.MeshBasicMaterial({
          color: PALETTE.penumbraPurple,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.02;
      group.add(rim);

      // Travel path guide line so players can predict movement cleanly
      if (cfg.endX !== undefined && cfg.endZ !== undefined) {
        const pathGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(cfg.startX, (cfg.y ?? 0) + 0.46, cfg.startZ),
          new THREE.Vector3(cfg.endX, (cfg.y ?? 0) + 0.46, cfg.endZ),
        ]);
        const pathLine = new THREE.Line(
          pathGeo,
          new THREE.LineBasicMaterial({
            color: 0x9274e8,
            transparent: true,
            opacity: 0.35,
          })
        );
        this.parentGroup.add(pathLine);
      }

      const startPos = new THREE.Vector3(cfg.startX ?? 0, (cfg.y ?? 0) + 0.47, cfg.startZ ?? 0);
      const endPos = new THREE.Vector3(
        cfg.endX ?? cfg.startX ?? 0,
        (cfg.y ?? 0) + 0.47,
        cfg.endZ ?? cfg.startZ ?? 0
      );

      group.position.copy(startPos);
      this.parentGroup.add(group);

      this.zones.push({
        group,
        fill,
        rim,
        radius,
        startPos,
        endPos,
        speed: cfg.speed ?? 0.45,
        phase: cfg.phase ?? 0,
      });
    }
  }

  update(dt, playerPos) {
    this.time += dt * this.speedMultiplier;
    let maxExposureRatio = 0;

    for (const z of this.zones) {
      const t = 0.5 + 0.5 * Math.sin(this.time * z.speed + z.phase);
      z.group.position.lerpVectors(z.startPos, z.endPos, t);

      // Check 2D distance + vertical proximity
      const dx = playerPos.x - z.group.position.x;
      const dz = playerPos.z - z.group.position.z;
      const dy = Math.abs(playerPos.y - z.group.position.y);
      const dist = Math.hypot(dx, dz);

      if (dy < 2.2 && dist <= z.radius) {
        const depth = clamp(1 - dist / z.radius, 0.2, 1);
        maxExposureRatio = Math.max(maxExposureRatio, depth);
        z.rim.material.color.setHex(0xff4e5b);
      } else {
        z.rim.material.color.setHex(0x9274e8);
      }
    }

    // Hysteresis prevents rapid UI flicker on zone borders
    if (maxExposureRatio > 0.15) {
      this.inDangerHysteresis = true;
    } else if (maxExposureRatio === 0) {
      this.inDangerHysteresis = false;
    }

    return {
      inPenumbra: this.inDangerHysteresis,
      intensity: maxExposureRatio,
    };
  }

  clear() {
    this.zones = [];
    this.inDangerHysteresis = false;
  }
}
