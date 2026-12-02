import * as THREE from 'three';

export class Lighting {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    // Rich dark cosmic ambient contrast (cool upper sky, deep obsidian ground bounce)
    this.hemiLight = new THREE.HemisphereLight(0x5278b8, 0x050811, 0.72);
    this.group.add(this.hemiLight);

    // Primary moonlight casting crisp soft shadows across dark stone balconies
    this.keyLight = new THREE.DirectionalLight(0xcbe0ff, 2.05);
    this.keyLight.position.set(20, 38, 16);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 115;
    const bound = 34;
    this.keyLight.shadow.camera.left = -bound;
    this.keyLight.shadow.camera.right = bound;
    this.keyLight.shadow.camera.top = bound;
    this.keyLight.shadow.camera.bottom = -bound;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.group.add(this.keyLight);

    // Warm solar-eclipse amber rim light cutting silhouettes out of the dark stone
    this.solarRimLight = new THREE.DirectionalLight(0xffa438, 1.25);
    this.solarRimLight.position.set(-22, 16, -42);
    this.group.add(this.solarRimLight);

    // Dual layered volumetric-style light shafts descending from the dome aperture
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x5c36a4,
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.lightShaft = new THREE.Mesh(new THREE.ConeGeometry(16, 44, 24, 1, true), shaftMat);
    this.lightShaft.position.set(0, 14, -4);
    this.group.add(this.lightShaft);

    const innerShaftMat = new THREE.MeshBasicMaterial({
      color: 0x54e6ff,
      transparent: true,
      opacity: 0.025,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.innerShaft = new THREE.Mesh(new THREE.ConeGeometry(7.5, 42, 20, 1, true), innerShaftMat);
    this.innerShaft.position.set(0, 14, -4);
    this.group.add(this.innerShaft);
  }

  applyGraphicsQuality(quality) {
    const size = quality === 'low' ? 512 : quality === 'medium' ? 1024 : 2048;
    if (this.keyLight.shadow.mapSize.x !== size) {
      this.keyLight.shadow.mapSize.set(size, size);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
    this.lightShaft.visible = quality !== 'low';
    this.innerShaft.visible = quality === 'high';
  }

  update(dawnProgress = 0, totality = 0) {
    this.solarRimLight.intensity = 1.1 + dawnProgress * 1.8;
    this.hemiLight.intensity = 0.68 + dawnProgress * 0.35 - totality * 0.16;
    this.lightShaft.material.color.setHex(dawnProgress > 0.75 ? 0xffb547 : 0x5c36a4);
    this.lightShaft.material.opacity = 0.038 + totality * 0.048;
  }
}
