import * as THREE from 'three';

export class Lighting {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.hemiLight = new THREE.HemisphereLight(0x80b5ff, 0x0c172b, 1.05);
    this.group.add(this.hemiLight);

    // Primary eclipse/moonlight casting soft shadows across balconies
    this.keyLight = new THREE.DirectionalLight(0xd9e8ff, 1.85);
    this.keyLight.position.set(18, 36, 14);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 110;
    const bound = 34;
    this.keyLight.shadow.camera.left = -bound;
    this.keyLight.shadow.camera.right = bound;
    this.keyLight.shadow.camera.top = bound;
    this.keyLight.shadow.camera.bottom = -bound;
    this.keyLight.shadow.bias = -0.0005;
    this.group.add(this.keyLight);

    // Solar rim light warming up as dawn approaches
    this.solarRimLight = new THREE.DirectionalLight(0xffb547, 0.85);
    this.solarRimLight.position.set(-22, 16, -42);
    this.group.add(this.solarRimLight);

    // Volumetric-style light shaft cones from dome aperture
    const shaftGeo = new THREE.ConeGeometry(16, 42, 24, 1, true);
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x6037a6,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.lightShaft = new THREE.Mesh(shaftGeo, shaftMat);
    this.lightShaft.position.set(0, 14, -4);
    this.group.add(this.lightShaft);
  }

  applyGraphicsQuality(quality) {
    const size = quality === 'low' ? 512 : quality === 'medium' ? 1024 : 2048;
    if (this.keyLight.shadow.mapSize.x !== size) {
      this.keyLight.shadow.mapSize.set(size, size);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
    this.lightShaft.visible = quality !== 'low';
  }

  update(dawnProgress = 0, totality = 0) {
    // Dawn warms the solar rim light and lifts ambient illumination
    this.solarRimLight.intensity = 0.75 + dawnProgress * 1.9;
    this.hemiLight.intensity = 1.0 + dawnProgress * 0.45 - totality * 0.2;
    this.lightShaft.material.color.setHex(dawnProgress > 0.75 ? 0xffb547 : 0x6037a6);
    this.lightShaft.material.opacity = 0.045 + totality * 0.05;
  }
}
