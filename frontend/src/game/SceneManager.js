import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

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

    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);

    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.appendChild(this.renderer.domElement);

    // Pre-bake dark astronomical PBR environment reflections once for realistic metals & stone
    this.envRenderTarget = this._buildAstronomicalEnvironment();
    if (this.envRenderTarget) {
      this.scene.environment = this.envRenderTarget.texture;
      this.scene.environmentIntensity = 0.95;
    }

    // Selective UnrealBloom post-processing pipeline for stars, corona, shards & conduits
    this.bloomEnabled = true;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.42, // subtle cinematic bloom strength
      0.55, // radius
      0.76  // threshold so only bright emissive stars/energy glow
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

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
      envScene.background = new THREE.Color(0x060b16);

      const domeGeo = new THREE.SphereGeometry(20, 24, 16);
      const domeMat = new THREE.MeshBasicMaterial({ color: 0x0c162b, side: THREE.BackSide });
      envScene.add(new THREE.Mesh(domeGeo, domeMat));

      const moonPatch = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshBasicMaterial({ color: 0x99c2ff })
      );
      moonPatch.position.set(10, 14, 8);
      moonPatch.lookAt(0, 0, 0);
      envScene.add(moonPatch);

      const sunPatch = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffab48 })
      );
      sunPatch.position.set(-12, 8, -14);
      sunPatch.lookAt(0, 0, 0);
      envScene.add(sunPatch);

      const cyanPatch = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 16),
        new THREE.MeshBasicMaterial({ color: 0x2b7594 })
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
      this.bloomEnabled = false;
      this.scene.fog.density = 0.011;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.bloomEnabled = true;
      if (this.bloomPass) this.bloomPass.strength = 0.34;
      this.scene.fog.density = 0.0092;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.bloomEnabled = true;
      if (this.bloomPass) this.bloomPass.strength = 0.44;
      this.scene.fog.density = 0.0084;
    }
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
  }

  stepDownPixelRatio() {
    if (!this.renderer) return;
    const current = this.renderer.getPixelRatio();
    if (current > 1.1) {
      const next = Math.max(1, current - 0.35);
      this.renderer.setPixelRatio(next);
      this.composer?.setPixelRatio(next);
    } else if (this.bloomEnabled) {
      // Fall back to direct render pass if still below 45 FPS
      this.bloomEnabled = false;
    }
  }

  handleResize() {
    if (!this.renderer) return;
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
    this.bloomPass?.resolution.set(width, height);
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
    if (!this.renderer) return;
    if (this.bloomEnabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.clearGroup(this.levelGroup);
    this.clearGroup(this.environmentGroup);
    this.clearGroup(this.effectsGroup);
    this.envRenderTarget?.dispose();
    this.composer?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
