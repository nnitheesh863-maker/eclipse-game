import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.midnightNavy);
    this.scene.fog = new THREE.FogExp2(PALETTE.midnightNavy, 0.0085);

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
      });
    } catch (err) {
      this.webglSupported = false;
      this.renderer = null;
      return;
    }

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.appendChild(this.renderer.domElement);

    // Persistent root groups so level transitions can cleanly dispose level geometry
    this.environmentGroup = new THREE.Group();
    this.levelGroup = new THREE.Group();
    this.effectsGroup = new THREE.Group();
    this.scene.add(this.environmentGroup, this.levelGroup, this.effectsGroup);

    this._onResize = this.handleResize.bind(this);
    window.addEventListener('resize', this._onResize);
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
      this.scene.fog.density = 0.009;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.scene.fog.density = 0.0085;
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
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
