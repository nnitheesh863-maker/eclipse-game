import * as THREE from 'three';

export class Lighting {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    // Balanced lite-dark cosmic hemisphere illumination for readable shadows & metallic sheen
    this.hemiLight = new THREE.HemisphereLight(0x7ca8eb, 0x0d1424, 0.92);
    this.group.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xdcebff, 2.05);
    this.keyLight.position.set(20, 38, 16);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 115;
    const bound = 36;
    this.keyLight.shadow.camera.left = -bound;
    this.keyLight.shadow.camera.right = bound;
    this.keyLight.shadow.camera.top = bound;
    this.keyLight.shadow.camera.bottom = -bound;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.group.add(this.keyLight);

    // Warm solar-eclipse amber rim light
    this.solarRimLight = new THREE.DirectionalLight(0xffb259, 1.3);
    this.solarRimLight.position.set(-22, 16, -42);
    this.group.add(this.solarRimLight);

    // Subtle cool cyan fill from sky horizon so dark character fabric retains crisp folds
    this.coolFillLight = new THREE.DirectionalLight(0x54e6ff, 0.35);
    this.coolFillLight.position.set(16, 10, 26);
    this.group.add(this.coolFillLight);

    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x6a43b8,
      transparent: true,
      opacity: 0.05,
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
      opacity: 0.028,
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
    this.solarRimLight.intensity = 1.15 + dawnProgress * 1.75;
    this.hemiLight.intensity = 0.88 + dawnProgress * 0.35 - totality * 0.14;
    this.lightShaft.material.color.setHex(dawnProgress > 0.75 ? 0xffb547 : 0x6a43b8);
    this.lightShaft.material.opacity = 0.042 + totality * 0.048;
  }
}
