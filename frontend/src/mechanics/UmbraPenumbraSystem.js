import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';
import { degToRad } from '../utils/MathUtils.js';

/**
 * Projects a real-time 3D umbra (dark core) and penumbra (outer twilight ring)
 * relative to the target celestial alignment zone on the observatory floor.
 */
export class UmbraPenumbraSystem {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    this.group.visible = false;
    parentGroup.add(this.group);

    // Target alignment reticle on the floor around the active astrolabe
    this.targetMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 32),
      new THREE.MeshBasicMaterial({
        color: PALETTE.solarAmber,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    this.targetMarker.rotation.x = -Math.PI / 2;
    this.group.add(this.targetMarker);

    // Outer penumbra shadow disc
    this.penumbraDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 36),
      new THREE.MeshBasicMaterial({
        color: PALETTE.penumbraPurple,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
      })
    );
    this.penumbraDisc.rotation.x = -Math.PI / 2;
    this.group.add(this.penumbraDisc);

    // Central dark umbra core
    this.umbraCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 32),
      new THREE.MeshBasicMaterial({
        color: 0x050914,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      })
    );
    this.umbraCore.rotation.x = -Math.PI / 2;
    this.group.add(this.umbraCore);

    // Umbra rim ring (turns Aurora Teal when aligned)
    this.umbraRim = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.59, 32),
      new THREE.MeshBasicMaterial({
        color: PALETTE.celestialCyan,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    this.umbraRim.rotation.x = -Math.PI / 2;
    this.group.add(this.umbraRim);

    // Projected shadow ray from prism down to floor disc
    const rayGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 2.15, 0),
      new THREE.Vector3(0, 0.08, 0),
    ]);
    this.rayLine = new THREE.Line(
      rayGeo,
      new THREE.LineBasicMaterial({ color: 0x9274e8, transparent: true, opacity: 0.75 })
    );
    this.group.add(this.rayLine);
  }

  attachToStation(station) {
    this.group.position.set(station.position.x, station.position.y + 0.06, station.position.z);
    this.group.visible = true;
    this.updateForStation(station);
  }

  hide() {
    this.group.visible = false;
  }

  _bearingToFloorOffset(azimuthDeg, elevationDeg) {
    const azRad = degToRad(azimuthDeg);
    // Higher elevation brings projection closer to pedestal; lower pushes outward
    const radius = 1.6 + ((85 - elevationDeg) / 80) * 2.2;
    return {
      x: Math.sin(azRad) * radius,
      z: -Math.cos(azRad) * radius,
    };
  }

  updateForStation(station) {
    const targetOffset = this._bearingToFloorOffset(station.targetAzimuth, station.targetElevation);
    this.targetMarker.position.set(targetOffset.x, 0.02, targetOffset.z);

    const curOffset = this._bearingToFloorOffset(station.currentAzimuth, station.currentElevation);
    this.penumbraDisc.position.set(curOffset.x, 0.03, curOffset.z);
    this.umbraCore.position.set(curOffset.x, 0.04, curOffset.z);
    this.umbraRim.position.set(curOffset.x, 0.045, curOffset.z);

    const metrics = station.getMetrics();
    this.umbraRim.material.color.setHex(metrics.isAligned ? 0x35d6b4 : 0x54e6ff);
    this.targetMarker.material.color.setHex(metrics.isAligned ? 0x35d6b4 : 0xffb547);

    // Update ray line endpoints
    const posAttr = this.rayLine.geometry.getAttribute('position');
    posAttr.setXYZ(0, 0, 2.15, 0);
    posAttr.setXYZ(1, curOffset.x, 0.05, curOffset.z);
    posAttr.needsUpdate = true;
  }
}
