import * as THREE from 'three';
import { createCloudSpriteTexture } from './ProceduralTextures.js';

export class Skybox {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.cloudSprites = [];
    this.meteors = [];
    this.starInstanced = null;
    this.time = 0;

    this._buildSkyDome();
    this._buildInstancedStars(850);
    this._buildMeteors(5);
    this._buildMountains();
    this._buildCloudSea();
  }

  _buildSkyDome() {
    const skyGeo = new THREE.SphereGeometry(240, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#070d1c') },
        uMidColor: { value: new THREE.Color('#132244') },
        uHorizonColor: { value: new THREE.Color('#2c1c52') },
        uDawnProgress: { value: 0.0 },
        uTime: { value: 0.0 },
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
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 horizonDawn = mix(uHorizonColor, vec3(0.95, 0.52, 0.25), uDawnProgress * 0.78);
          vec3 midDawn = mix(uMidColor, vec3(0.28, 0.22, 0.48), uDawnProgress * 0.6);
          vec3 col = mix(horizonDawn, midDawn, smoothstep(-0.08, 0.35, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));

          // Iridescent aurora ribbons dancing in the upper night sky
          float band = sin(dir.x * 5.0 + uTime * 0.28) * cos(dir.z * 4.2 - uTime * 0.22);
          float auroraMask = smoothstep(0.12, 0.55, h) * smoothstep(0.88, 0.35, h) * smoothstep(0.15, 0.75, band);
          vec3 auroraCol = mix(vec3(0.21, 0.84, 0.71), vec3(0.57, 0.36, 0.92), 0.5 + 0.5 * sin(dir.x * 3.0 + uTime * 0.2));
          col += auroraCol * auroraMask * 0.26 * (1.0 - uDawnProgress * 0.6);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyMat = skyMat;
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyMesh);
  }

  _buildInstancedStars(count) {
    const geo = new THREE.OctahedronGeometry(0.3, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xf3f6ff });
    const mesh = new THREE.InstancedMesh(geo, mat, count);

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const palette = [0xf3f6ff, 0x72ecff, 0xffd28a, 0xc3b0ff];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.9 + 0.06);
      const r = 175 + Math.random() * 38;

      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      const scale = 0.45 + Math.random() * 1.45;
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

  _buildMeteors(count) {
    const geo = new THREE.CylinderGeometry(0.02, 0.16, 8.5, 6);
    geo.rotateZ(Math.PI / 2);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x54e6ff : 0xffd28a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.meteors.push({
        mesh,
        timer: i * 2.2,
        cooldown: 4.5 + i * 1.4,
        active: false,
        life: 0,
        velocity: new THREE.Vector3(),
      });
    }
  }

  _buildMountains() {
    const mountainGroup = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0c1424,
      roughness: 0.92,
      metalness: 0.06,
    });

    const peakCount = 24;
    for (let i = 0; i < peakCount; i++) {
      const angle = (i / peakCount) * Math.PI * 2;
      const dist = 128 + (i % 3) * 14;
      const height = 30 + ((i * 19) % 24);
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
    const planeGeo = new THREE.PlaneGeometry(40, 40);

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
      this.skyMat.uniforms.uTime.value = this.time;
    }
    if (this.starInstanced) {
      this.starInstanced.rotation.y += dt * 0.004;
    }
    for (const cloud of this.cloudSprites) {
      cloud.userData.angle += dt * cloud.userData.speed;
      cloud.position.x = Math.cos(cloud.userData.angle) * cloud.userData.dist;
      cloud.position.z = Math.sin(cloud.userData.angle) * cloud.userData.dist;
    }

    // Periodic shooting stars arcing across the night dome
    for (const m of this.meteors) {
      if (!m.active) {
        m.timer += dt;
        if (m.timer >= m.cooldown) {
          m.timer = 0;
          m.active = true;
          m.life = 0;
          const angle = Math.random() * Math.PI * 2;
          const radius = 140;
          m.mesh.position.set(
            Math.cos(angle) * radius,
            58 + Math.random() * 48,
            Math.sin(angle) * radius
          );
          m.velocity.set(
            -Math.sin(angle) * 58 + (Math.random() - 0.5) * 18,
            -18 - Math.random() * 14,
            Math.cos(angle) * 58 + (Math.random() - 0.5) * 18
          );
          m.mesh.lookAt(m.mesh.position.clone().add(m.velocity));
          m.mesh.rotateY(Math.PI / 2);
          m.mesh.visible = true;
        }
      } else {
        m.life += dt;
        m.mesh.position.addScaledVector(m.velocity, dt);
        m.mesh.material.opacity = Math.sin(Math.min(1, m.life / 1.15) * Math.PI) * 0.85;
        if (m.life >= 1.15) {
          m.active = false;
          m.mesh.visible = false;
        }
      }
    }
  }
}
