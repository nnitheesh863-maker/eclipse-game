import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';
import { degToRad } from '../utils/MathUtils.js';

export class CelestialBodies {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.referenceStarMeshes = [];
    this.time = 0;
    this._buildSunAndMoon();
  }

  _buildSunAndMoon() {
    // Solar body positioned high in the sky
    this.solarAnchor = new THREE.Group();
    this.solarAnchor.position.set(0, 56, -88);
    this.group.add(this.solarAnchor);

    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffb547 });
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(6.5, 24, 24), sunMat);
    this.solarAnchor.add(this.sunMesh);

    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    this.coronaRing = new THREE.Mesh(new THREE.RingGeometry(6.7, 10.6, 48), coronaMat);
    this.solarAnchor.add(this.coronaRing);

    // Lunar occultation body — slides across the sun based on eclipse totality
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0x0c1322,
      roughness: 0.85,
      metalness: 0.1,
      emissive: 0x1a1433,
      emissiveIntensity: 0.4,
    });
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.65, 24, 24), moonMat);
    this.moonMesh.position.set(-8.5, 0, 2.2);
    this.solarAnchor.add(this.moonMesh);

    // Purple diamond-ring aura during high totality
    const eclipseHaloMat = new THREE.MeshBasicMaterial({
      color: PALETTE.penumbraPurple,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    });
    this.eclipseHalo = new THREE.Mesh(new THREE.RingGeometry(6.8, 12.2, 48), eclipseHaloMat);
    this.solarAnchor.add(this.eclipseHalo);
  }

  /**
   * Places level-specific celestial reference stars in the sky dome
   * at exact azimuth & elevation coordinates so triangulation calculations match 3D space.
   */
  setReferenceStars(stars = []) {
    for (const entry of this.referenceStarMeshes) {
      this.group.remove(entry.group);
      entry.group.traverse((n) => {
        n.geometry?.dispose();
        n.material?.dispose();
      });
    }
    this.referenceStarMeshes = [];

    const radius = 78;
    for (const star of stars) {
      const az = degToRad(star.azimuth);
      const el = degToRad(star.elevation);
      const x = Math.sin(az) * Math.cos(el) * radius;
      const y = Math.sin(el) * radius + 4;
      const z = -Math.cos(az) * Math.cos(el) * radius;

      const starGroup = new THREE.Group();
      starGroup.position.set(x, y, z);

      const coreMat = new THREE.MeshBasicMaterial({
        color: star.identified ? 0x35d6b4 : 0x54e6ff,
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), coreMat);
      starGroup.add(core);

      const haloMat = new THREE.MeshBasicMaterial({
        color: star.identified ? 0x35d6b4 : 0xf3f6ff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.65, 24), haloMat);
      starGroup.add(halo);

      this.group.add(starGroup);
      this.referenceStarMeshes.push({
        starId: star.id,
        data: star,
        group: starGroup,
        core,
        halo,
        worldPos: new THREE.Vector3(x, y, z),
      });
    }
  }

  markStarIdentified(starId) {
    const entry = this.referenceStarMeshes.find((s) => s.starId === starId);
    if (!entry) return;
    entry.core.material.color.setHex(0x35d6b4);
    entry.halo.material.color.setHex(0x35d6b4);
    entry.halo.material.opacity = 0.8;
  }

  getReferenceStarMeshes() {
    return this.referenceStarMeshes;
  }

  update(dt, camera, totality = 0.35) {
    this.time += dt;
    // Slide moon towards solar center as totality increases (0..1)
    const offset = (1 - totality) * 11.5;
    this.moonMesh.position.x = -offset;
    this.moonMesh.position.y = offset * 0.14;

    this.eclipseHalo.material.opacity = Math.max(0, (totality - 0.55) * 1.45);
    this.coronaRing.scale.setScalar(1 + Math.sin(this.time * 2.2) * 0.03);
    if (camera) {
      this.coronaRing.lookAt(camera.position);
      this.eclipseHalo.lookAt(camera.position);
    }

    for (const entry of this.referenceStarMeshes) {
      entry.core.rotation.y += dt * 1.2;
      entry.core.rotation.x += dt * 0.6;
      if (camera) {
        entry.halo.lookAt(camera.position);
      }
      const pulse = 1 + Math.sin(this.time * 3 + entry.worldPos.x) * 0.12;
      entry.halo.scale.setScalar(pulse);
    }
  }
}
