import * as THREE from 'three';

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d1a);
    this.scene.fog = new THREE.FogExp2(0x091022, 0.0084);

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      450
    );

    this.webglSupported = true;
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      this.webglSupported = false;
      this.renderer = null;
      return;
    }

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.appendChild(this.renderer.domElement);

    // Pre-bake dark astronomical PBR environment reflections once for realistic metals & stone
    this.envRenderTarget = this._buildAstronomicalEnvironment();
    if (this.envRenderTarget) {
      this.scene.environment = this.envRenderTarget.texture;
      this.scene.environmentIntensity = 0.92;
    }

    this.environmentGroup = new THREE.Group();
    this.levelGroup = new THREE.Group();
    this.effectsGroup = new THREE.Group();
    this.scene.add(this.environmentGroup, this.levelGroup, this.effectsGroup);

    this._onResize = this.handleResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  _buildAstronomicalEnvironment() {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x050914);

      const domeGeo = new THREE.SphereGeometry(20, 24, 16);
      const domeMat = new THREE.MeshBasicMaterial({ color: 0x0a1324, side: THREE.BackSide });
      envScene.add(new THREE.Mesh(domeGeo, domeMat));

      // Cool moonlight specular patch
      const moonPatch = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshBasicMaterial({ color: 0x8fb8ff })
      );
      moonPatch.position.set(10, 14, 8);
      moonPatch.lookAt(0, 0, 0);
      envScene.add(moonPatch);

      // Warm solar-eclipse amber rim patch
      const sunPatch = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffa640 })
      );
      sunPatch.position.set(-12, 8, -14);
      sunPatch.lookAt(0, 0, 0);
      envScene.add(sunPatch);

      // Cyan celestial bounce from below
      const cyanPatch = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 16),
        new THREE.MeshBasicMaterial({ color: 0x266b85 })
      );
      cyanPatch.position.set(0, -10, 0);
      cyanPatch.lookAt(0, 0, 0);
      envScene.add(cyanPatch);

      const rt = pmrem.fromScene(envScene, 0.04);
      domeGeo.dispose();
      domeMat.dispose();
      pmrem.dispose();
      return rt;
    } catch {
      return null;
    }
  }

  applyGraphicsQuality(quality) {
    if (!this.renderer) return;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.scene.fog.density = 0.011;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.scene.fog.density = 0.0096;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.scene.fog.density = 0.0092;
    }
  }

  stepDownPixelRatio() {
    if (!this.renderer) return;
    const current = this.renderer.getPixelRatio();
    if (current > 1.1) {
      this.renderer.setPixelRatio(Math.max(1, current - 0.35));
    }
  }

  handleResize() {
    if (!this.renderer) return;
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      this.disposeObject(child);
    }
  }

  disposeObject(obj) {
    obj.traverse?.((node) => {
      if (node.geometry) {
        node.geometry.dispose();
      }
      if (node.material) {
        if (Array.isArray(node.material)) {
          node.material.forEach((m) => this.disposeMaterial(m));
        } else {
          this.disposeMaterial(node.material);
        }
      }
    });
  }

  disposeMaterial(material) {
    for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) {
      if (material[key] && typeof material[key].dispose === 'function') {
        material[key].dispose();
      }
    }
    material.dispose();
  }

  render() {
    if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.clearGroup(this.levelGroup);
    this.clearGroup(this.environmentGroup);
    this.clearGroup(this.effectsGroup);
    this.envRenderTarget?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
