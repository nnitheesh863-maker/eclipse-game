import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';
import { Platforms } from '../environment/Platforms.js';
import { getLevelConfig } from '../levels/levelConfig.js';

export class LevelManager {
  constructor({
    sceneManager,
    collisionSystem,
    collapsingTiles,
    astrolabeController,
    eclipseController,
    starTriangulation,
    celestialBodies,
  }) {
    this.sceneManager = sceneManager;
    this.collisionSystem = collisionSystem;
    this.collapsingTiles = collapsingTiles;
    this.astrolabeController = astrolabeController;
    this.eclipseController = eclipseController;
    this.starTriangulation = starTriangulation;
    this.celestialBodies = celestialBodies;

    this.currentConfig = null;
    this.beaconMeshGroup = null;
    this.beaconCore = null;
    this.beaconRing = null;
    this.beaconPos = new THREE.Vector3();
  }

  loadLevel(levelId, difficultyOverride = 'auto') {
    // Dispose previous level geometry cleanly
    this.sceneManager.clearGroup(this.sceneManager.levelGroup);
    this.collisionSystem.clear();
    this.collapsingTiles.clear();
    this.astrolabeController.clear();
    this.eclipseController.clear();

    const config = getLevelConfig(levelId, difficultyOverride);
    this.currentConfig = config;

    const platforms = new Platforms(this.sceneManager.levelGroup, this.collisionSystem);
    for (const p of config.platforms) {
      if (p.type === 'circle') {
        platforms.addCircularBalcony(p);
      } else {
        platforms.addBoxPlatform(p);
      }
    }

    for (const tile of config.collapsingTiles) {
      this.collapsingTiles.addTile(tile);
    }

    this.starTriangulation.configure(config.referenceStars, config.targetBearing);
    this.celestialBodies.setReferenceStars(this.starTriangulation.stars);

    this.astrolabeController.loadStations(config.stations, config.toleranceDeg);
    this.eclipseController.loadZones(config.penumbraZones, config.penumbraSpeedMultiplier);

    this._buildBeacon(config.beacon);

    return config;
  }

  _buildBeacon(beaconCfg) {
    this.beaconPos.set(beaconCfg.x, beaconCfg.y, beaconCfg.z);
    const group = new THREE.Group();
    group.position.copy(this.beaconPos);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd7b56d,
      roughness: 0.3,
      metalness: 0.85,
    });

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.35, 0.55, 24),
      new THREE.MeshStandardMaterial({ color: 0x102d50, roughness: 0.75 })
    );
    base.position.y = 0.28;
    group.add(base);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 10, 36), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.62;
    group.add(ring);

    const coreMat = new THREE.MeshStandardMaterial({
      color: PALETTE.solarAmber,
      emissive: 0xffb547,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), coreMat);
    core.position.y = 1.65;
    group.add(core);

    const beaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.035, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x54e6ff, transparent: true, opacity: 0.35 })
    );
    beaconRing.position.y = 1.65;
    group.add(beaconRing);

    this.beaconLight = new THREE.PointLight(0xffb547, 0.8, 9);
    this.beaconLight.position.y = 2.1;
    group.add(this.beaconLight);

    this.sceneManager.levelGroup.add(group);
    this.beaconMeshGroup = group;
    this.beaconCore = core;
    this.beaconRing = beaconRing;
  }

  updateBeacon(dt, ready) {
    if (!this.beaconCore) return;
    this.beaconCore.rotation.y += dt * (ready ? 2.5 : 0.7);
    this.beaconRing.rotation.x += dt * (ready ? 1.8 : 0.4);
    this.beaconRing.rotation.z += dt * 0.6;
    if (ready) {
      this.beaconCore.material.color.setHex(0x35d6b4);
      this.beaconCore.material.emissive.setHex(0x35d6b4);
      this.beaconCore.material.emissiveIntensity = 1.6;
      this.beaconRing.material.color.setHex(0x35d6b4);
      this.beaconRing.material.opacity = 0.9;
      this.beaconLight.color.setHex(0x35d6b4);
      this.beaconLight.intensity = 2.4;
    } else {
      this.beaconCore.material.color.setHex(0xffb547);
      this.beaconCore.material.emissive.setHex(0xffb547);
      this.beaconCore.material.emissiveIntensity = 0.45;
      this.beaconRing.material.opacity = 0.35;
      this.beaconLight.intensity = 0.8;
    }
  }
}
