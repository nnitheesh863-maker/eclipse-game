import * as THREE from 'three';
import { degToRad } from '../utils/MathUtils.js';

export class CelestialBodies {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.referenceStarMeshes = [];
    this.constellationLine = null;
    this.time = 0;
    this._buildSunAndMoon();
  }

  _buildSunAndMoon() {
    this.solarAnchor = new THREE.Group();
    this.solarAnchor.position.set(0, 56, -88);
    this.group.add(this.solarAnchor);

    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffb547 });
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(6.5, 28, 28), sunMat);
    this.solarAnchor.add(this.sunMesh);

    // Realistic glowing solar corona shader disc
    const coronaGeo = new THREE.PlaneGeometry(34, 34);
    const coronaShader = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uTotality: { value: 0.35 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uTotality;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          float angle = atan(vUv.y, vUv.x);
          float rays = 0.85 + 0.15 * sin(angle * 12.0 + uTime * 1.4) * cos(angle * 7.0 - uTime * 0.9);
          float glow = exp(-max(0.0, r - 0.32) * 4.2) * smoothstep(1.0, 0.36, r);
          vec3 amber = vec3(1.0, 0.68, 0.25);
          vec3 violet = vec3(0.58, 0.45, 0.96);
          vec3 col = mix(amber, violet, clamp((uTotality - 0.45) * 1.4, 0.0, 0.7));
          gl_FragColor = vec4(col * rays, glow * (0.65 + uTotality * 0.45));
        }
      `,
    });
    this.coronaQuad = new THREE.Mesh(coronaGeo, coronaShader);
    this.solarAnchor.add(this.coronaQuad);

    const moonMat = new THREE.MeshStandardMaterial({
      color: 0x05070e,
      roughness: 0.9,
      metalness: 0.08,
      emissive: 0x110c24,
      emissiveIntensity: 0.35,
    });
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.68, 28, 28), moonMat);
    this.moonMesh.position.set(-8.5, 0, 2.2);
    this.solarAnchor.add(this.moonMesh);
  }

  setReferenceStars(stars = []) {
    for (const entry of this.referenceStarMeshes) {
      this.group.remove(entry.group);
      entry.group.traverse((n) => {
        n.geometry?.dispose();
        n.material?.dispose();
      });
    }
    this.referenceStarMeshes = [];
    if (this.constellationLine) {
      this.group.remove(this.constellationLine);
      this.constellationLine.geometry.dispose();
      this.constellationLine.material.dispose();
      this.constellationLine = null;
    }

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
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), coreMat);
      starGroup.add(core);

      const haloMat = new THREE.MeshBasicMaterial({
        color: star.identified ? 0x35d6b4 : 0xf3f6ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.7, 24), haloMat);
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
    entry.data.identified = true;
    entry.core.material.color.setHex(0x35d6b4);
    entry.halo.material.color.setHex(0x35d6b4);
    entry.halo.material.opacity = 0.9;
    this._rebuildConstellationArc();
  }

  _rebuildConstellationArc() {
    if (this.constellationLine) {
      this.group.remove(this.constellationLine);
      this.constellationLine.geometry.dispose();
      this.constellationLine.material.dispose();
      this.constellationLine = null;
    }
    const pts = this.referenceStarMeshes
      .filter((e) => e.data.identified)
      .map((e) => e.worldPos);
    if (pts.length < 2) return;
    if (pts.length >= 3) {
      pts.push(pts[0]); // Close celestial triangle/polygon
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xd7b56d,
      transparent: true,
      opacity: 0.78,
    });
    this.constellationLine = new THREE.Line(geo, mat);
    this.group.add(this.constellationLine);
  }

  getReferenceStarMeshes() {
    return this.referenceStarMeshes;
  }

  update(dt, camera, totality = 0.35) {
    this.time += dt;
    const offset = (1 - totality) * 11.5;
    this.moonMesh.position.x = -offset;
    this.moonMesh.position.y = offset * 0.14;

    if (this.coronaQuad?.material?.uniforms) {
      this.coronaQuad.material.uniforms.uTime.value = this.time;
      this.coronaQuad.material.uniforms.uTotality.value = totality;
    }

    if (camera) {
      this.coronaQuad.lookAt(camera.position);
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
