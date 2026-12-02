import * as THREE from 'three';
import { createCloudSpriteTexture } from './ProceduralTextures.js';

export class Skybox {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.cloudSprites = [];
    this.starInstanced = null;
    this.time = 0;

    this._buildSkyDome();
    this._buildInstancedStars(650);
    this._buildMountains();
    this._buildCloudSea();
  }

  _buildSkyDome() {
    const skyGeo = new THREE.SphereGeometry(240, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#040c18') },
        uMidColor: { value: new THREE.Color('#102d50') },
        uHorizonColor: { value: new THREE.Color('#271d4d') },
        uDawnProgress: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform float uDawnProgress;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 horizonDawn = mix(uHorizonColor, vec3(0.95, 0.56, 0.28), uDawnProgress * 0.85);
          vec3 midDawn = mix(uMidColor, vec3(0.28, 0.25, 0.52), uDawnProgress * 0.65);
          vec3 col = mix(horizonDawn, midDawn, smoothstep(-0.08, 0.35, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyMat = skyMat;
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyMesh);
  }

  _buildInstancedStars(count) {
    const geo = new THREE.OctahedronGeometry(0.32, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xf3f6ff });
    const mesh = new THREE.InstancedMesh(geo, mat, count);

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const palette = [0xf3f6ff, 0x54e6ff, 0xffd699, 0xb6a4ff];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.88 + 0.08); // Upper hemisphere
      const r = 175 + Math.random() * 35;

      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      const scale = 0.5 + Math.random() * 1.45;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.starInstanced = mesh;
    this.group.add(mesh);
  }

  _buildMountains() {
    const mountainGroup = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x091629,
      roughness: 0.95,
      metalness: 0.05,
    });

    const peakCount = 24;
    for (let i = 0; i < peakCount; i++) {
      const angle = (i / peakCount) * Math.PI * 2;
      const dist = 128 + (i % 3) * 14;
      const height = 28 + ((i * 19) % 24);
      const radius = 18 + ((i * 7) % 12);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), mat);
      cone.position.set(Math.cos(angle) * dist, -26 + height * 0.4, Math.sin(angle) * dist);
      cone.rotation.y = angle;
      mountainGroup.add(cone);
    }
    this.group.add(mountainGroup);
  }

  _buildCloudSea() {
    const tex = createCloudSpriteTexture();
    const cloudMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    const planeGeo = new THREE.PlaneGeometry(38, 38);

    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const dist = 26 + (i % 4) * 20;
      const cloud = new THREE.Mesh(planeGeo, cloudMat);
      cloud.rotation.x = -Math.PI / 2;
      cloud.position.set(
        Math.cos(angle) * dist,
        -13 - (i % 3) * 2.5,
        Math.sin(angle) * dist
      );
      cloud.userData = { angle, dist, speed: 0.015 + (i % 5) * 0.004 };
      this.cloudSprites.push(cloud);
      this.group.add(cloud);
    }
  }

  update(dt, dawnProgress = 0) {
    this.time += dt;
    if (this.skyMat) {
      this.skyMat.uniforms.uDawnProgress.value = dawnProgress;
    }
    if (this.starInstanced) {
      this.starInstanced.rotation.y += dt * 0.004;
    }
    for (const cloud of this.cloudSprites) {
      cloud.userData.angle += dt * cloud.userData.speed;
      cloud.position.x = Math.cos(cloud.userData.angle) * cloud.userData.dist;
      cloud.position.z = Math.sin(cloud.userData.angle) * cloud.userData.dist;
    }
  }
}
