import * as THREE from 'three';
import { createBrassTexture, createCarvedStoneTextures } from './ProceduralTextures.js';

export class Observatory {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.planetaryRings = [];
    this.shutterLeaves = [];
    this.domeOpenProgress = 0;
    this.targetDomeOpen = 0;

    this._buildDomeArchitecture();
    this._buildPlanetaryOrrery();
  }

  _buildDomeArchitecture() {
    const stoneTex = createCarvedStoneTextures();
    stoneTex.map.repeat.set(6, 3);
    stoneTex.bumpMap.repeat.set(6, 3);
    stoneTex.roughnessMap.repeat.set(6, 3);
    const brassTex = createBrassTexture();
    brassTex.repeat.set(8, 1);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.045,
      roughnessMap: stoneTex.roughnessMap,
      roughness: 0.8,
      metalness: 0.16,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      map: brassTex,
      color: 0xa68346,
      roughness: 0.3,
      metalness: 0.88,
    });

    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x54e6ff,
      emissive: 0x54e6ff,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    const colCount = 16;
    const colonnadeRadius = 38;
    for (let i = 0; i < colCount; i++) {
      const angle = (i / colCount) * Math.PI * 2;
      const x = Math.cos(angle) * colonnadeRadius;
      const z = Math.sin(angle) * colonnadeRadius;

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 18, 12), stoneMat);
      pillar.position.set(x, 2, z);
      pillar.receiveShadow = true;
      this.group.add(pillar);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.0, 1.1, 12), brassMat);
      cap.position.set(x, 11.2, z);
      this.group.add(cap);

      // Luminous crystal prism crown atop every colonnade pillar
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0x54e6ff : 0x9274e8,
          emissive: i % 2 === 0 ? 0x54e6ff : 0x9274e8,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        })
      );
      crystal.position.set(x, 12.2, z);
      this.group.add(crystal);

      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(colonnadeRadius, 0.32, 8, 28, Math.PI * 0.42),
        brassMat
      );
      rib.position.y = 11;
      rib.rotation.y = -angle;
      this.group.add(rib);
    }

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(colonnadeRadius, 0.72, 12, 64),
      brassMat
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 11.4;
    this.group.add(outerRing);

    const lowerRing = new THREE.Mesh(
      new THREE.TorusGeometry(colonnadeRadius + 0.5, 0.45, 10, 64),
      glowMat
    );
    lowerRing.rotation.x = Math.PI / 2;
    lowerRing.position.y = -6.5;
    this.group.add(lowerRing);

    // Outer rotating Ecliptic Zodiac Ring with golden degree nodes
    this.zodiacRing = new THREE.Group();
    this.zodiacRing.position.y = 14.5;
    const zTrack = new THREE.Mesh(
      new THREE.TorusGeometry(colonnadeRadius + 4.5, 0.22, 8, 72),
      brassMat
    );
    zTrack.rotation.x = Math.PI / 2;
    this.zodiacRing.add(zTrack);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), glowMat);
      node.position.set(Math.cos(a) * (colonnadeRadius + 4.5), 0, Math.sin(a) * (colonnadeRadius + 4.5));
      this.zodiacRing.add(node);
    }
    this.group.add(this.zodiacRing);

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(angle) * 14, 34, Math.sin(angle) * 14);
      pivot.rotation.y = -angle;

      const leaf = new THREE.Mesh(
        new THREE.CylinderGeometry(14, 14, 0.4, 8, 1, false, -0.5, 1.0),
        new THREE.MeshStandardMaterial({
          color: 0x070c17,
          roughness: 0.55,
          metalness: 0.58,
          side: THREE.DoubleSide,
        })
      );
      leaf.position.set(-14, 0, 0);
      pivot.add(leaf);
      this.shutterLeaves.push(pivot);
      this.group.add(pivot);
    }
  }

  _buildPlanetaryOrrery() {
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xa68346,
      roughness: 0.28,
      metalness: 0.9,
    });

    const ringSpecs = [
      { radius: 22, tube: 0.22, tiltX: 0.35, tiltZ: 0.12, speed: 0.14, planetColor: 0x54e6ff },
      { radius: 28, tube: 0.26, tiltX: -0.28, tiltZ: 0.22, speed: -0.09, planetColor: 0x9274e8 },
      { radius: 34, tube: 0.2, tiltX: 0.18, tiltZ: -0.32, speed: 0.06, planetColor: 0xffb547 },
    ];

    for (const spec of ringSpecs) {
      const holder = new THREE.Group();
      holder.position.set(0, 22, 0);
      holder.rotation.x = spec.tiltX;
      holder.rotation.z = spec.tiltZ;

      const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, spec.tube, 10, 72), brassMat);
      ring.rotation.x = Math.PI / 2;
      holder.add(ring);

      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 16, 16),
        new THREE.MeshStandardMaterial({
          color: spec.planetColor,
          emissive: spec.planetColor,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        })
      );
      planet.position.set(spec.radius, 0, 0);
      holder.add(planet);

      // Add a tilted planetary ring system to the middle violet planet
      if (spec.planetColor === 0x9274e8) {
        const saturnRing = new THREE.Mesh(
          new THREE.RingGeometry(1.35, 2.05, 32),
          new THREE.MeshBasicMaterial({
            color: 0xd7b56d,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
          })
        );
        saturnRing.rotation.x = 1.1;
        saturnRing.rotation.y = 0.4;
        planet.add(saturnRing);
      }

      this.planetaryRings.push({ holder, speed: spec.speed });
      this.group.add(holder);
    }
  }

  setDomeOpen(openProgress) {
    this.targetDomeOpen = openProgress;
  }

  update(dt, networkBoost = 1) {
    if (this.zodiacRing) {
      this.zodiacRing.rotation.y += dt * 0.035 * networkBoost;
    }
    for (const r of this.planetaryRings) {
      r.holder.rotation.y += dt * r.speed * networkBoost;
    }

    this.domeOpenProgress += (this.targetDomeOpen - this.domeOpenProgress) * Math.min(1, dt * 2.2);
    for (const pivot of this.shutterLeaves) {
      pivot.rotation.z = this.domeOpenProgress * 0.72;
    }
  }
}
