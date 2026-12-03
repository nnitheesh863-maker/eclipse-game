import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';
import { degToRad } from '../utils/MathUtils.js';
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

    this.shards = [];
    this.brazierFlames = [];
    this.spyglasses = [];
    this.conduitLine = null;
    this.waypointGroup = null;
    this.energyPillars = [];
    this.shockwaveRing = null;
    this.shockwaveProgress = -1;
    this._time = 0;
  }

  loadLevel(levelId, difficultyOverride = 'auto') {
    this.sceneManager.clearGroup(this.sceneManager.levelGroup);
    this.collisionSystem.clear();
    this.collapsingTiles.clear();
    this.astrolabeController.clear();
    this.eclipseController.clear();
    this.shards = [];
    this.brazierFlames = [];
    this.spyglasses = [];
    this.conduitLine = null;
    this.waypointGroup = null;
    this.energyPillars = [];
    this.shockwaveRing = null;
    this.shockwaveProgress = -1;
    this._time = 0;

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

    if (config.compassRose) this._buildCompassRose(config.compassRose);
    if (config.arches?.length) config.arches.forEach((a) => this._buildStoneArch(a));
    if (config.braziers?.length) config.braziers.forEach((b) => this._buildBrazier(b));
    if (config.spyglasses?.length) config.spyglasses.forEach((s) => this._buildSpyglass(s));
    if (config.shards?.length) config.shards.forEach((s) => this._buildShard(s));
    if (config.conduit) this._buildConduit(config.conduit);

    this._buildBeacon(config.beacon);
    this._buildWaypointMarker();

    return config;
  }

  _buildWaypointMarker() {
    const group = new THREE.Group();
    const chevron = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.68, 4),
      new THREE.MeshBasicMaterial({ color: 0x54e6ff, transparent: true, opacity: 0.92 })
    );
    chevron.rotation.x = Math.PI; // Point downward
    chevron.position.y = 4.2;
    group.add(chevron);

    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 24),
      new THREE.MeshBasicMaterial({
        color: 0xd7b56d,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.08;
    group.add(pulseRing);

    group.visible = false;
    this.sceneManager.levelGroup.add(group);
    this.waypointGroup = group;
    this.waypointChevron = chevron;
    this.waypointPulseRing = pulseRing;
  }

  spawnStationPillar(pos) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.55, 42, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x35d6b4,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    pillar.position.set(pos.x, pos.y + 21, pos.z);
    this.sceneManager.levelGroup.add(pillar);
    this.energyPillars.push(pillar);
  }

  triggerBeaconShockwave() {
    if (this.shockwaveRing) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.35, 48),
      new THREE.MeshBasicMaterial({
        color: 0x54e6ff,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.beaconPos.x, this.beaconPos.y + 0.15, this.beaconPos.z);
    this.sceneManager.levelGroup.add(ring);
    this.shockwaveRing = ring;
    this.shockwaveProgress = 0;
  }

  updateObjectiveWaypoint(targetPos, visible = true, colorHex = 0x54e6ff) {
    if (!this.waypointGroup) return;
    this.waypointGroup.visible = Boolean(visible && targetPos);
    if (visible && targetPos) {
      this.waypointGroup.position.copy(targetPos);
      this.waypointChevron.material.color.setHex(colorHex);
    }
  }

  _buildCompassRose({ x, y, z, radius }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const goldMat = new THREE.MeshBasicMaterial({
      color: 0xd7b56d,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const cyanMat = new THREE.MeshBasicMaterial({
      color: 0x54e6ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });

    const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.1, radius, 48), goldMat);
    outer.rotation.x = -Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.RingGeometry(radius * 0.56, radius * 0.62, 36), cyanMat);
    inner.rotation.x = -Math.PI / 2;
    const star = new THREE.Mesh(new THREE.RingGeometry(radius * 0.18, radius * 0.42, 4), goldMat);
    star.rotation.x = -Math.PI / 2;
    const star2 = star.clone();
    star2.rotation.z = Math.PI / 4;

    group.add(outer, inner, star, star2);
    this.sceneManager.levelGroup.add(group);
  }

  _buildStoneArch({ x, y, z, width, height, rotationY = 0 }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotationY;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x162033,
      roughness: 0.78,
      metalness: 0.16,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x9e7d45,
      roughness: 0.3,
      metalness: 0.88,
    });

    const pillarH = height * 0.72;
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, pillarH, 0.45), stoneMat);
      col.position.set(side * (width * 0.5), pillarH * 0.5, 0);
      col.castShadow = true;
      group.add(col);
    }

    const archSpan = new THREE.Mesh(
      new THREE.TorusGeometry(width * 0.5, 0.22, 8, 24, Math.PI),
      stoneMat
    );
    archSpan.position.y = pillarH;
    group.add(archSpan);

    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bronzeMat);
    keystone.position.y = pillarH + width * 0.5;
    group.add(keystone);

    this.sceneManager.levelGroup.add(group);
  }

  _buildBrazier({ x, y, z, color = 0xffb547 }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x8f6f3c,
      roughness: 0.34,
      metalness: 0.86,
    });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.18, 0.48, 12), bronzeMat);
    bowl.position.y = 0.24;
    bowl.castShadow = true;
    group.add(bowl);

    const flameMat = new THREE.MeshBasicMaterial({ color });
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), flameMat);
    flame.position.y = 0.62;
    group.add(flame);

    const light = new THREE.PointLight(color, 0.7, 6.5);
    light.position.y = 0.9;
    group.add(light);

    this.brazierFlames.push({ flame, baseY: 0.62, offset: x + z });
    this.sceneManager.levelGroup.add(group);
  }

  _buildSpyglass({ x, y, z, starId, azimuth, elevation }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xa68346,
      roughness: 0.26,
      metalness: 0.9,
    });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.0, 12), bronzeMat);
    stand.position.y = 0.5;
    group.add(stand);

    const tubeGroup = new THREE.Group();
    tubeGroup.position.y = 1.05;
    tubeGroup.rotation.y = -degToRad(azimuth);
    tubeGroup.rotation.x = degToRad(elevation);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.85, 14), bronzeMat);
    tube.rotation.x = Math.PI / 2;
    tubeGroup.add(tube);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x54e6ff,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 18, 8), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.z = -9.4;
    tubeGroup.add(beam);

    group.add(tubeGroup);
    this.spyglasses.push({ starId, beam });
    this.sceneManager.levelGroup.add(group);
  }

  _buildShard({ id, x, y, z, label }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0x54e6ff,
        emissive: 0x54e6ff,
        emissiveIntensity: 1.3,
        roughness: 0.15,
        metalness: 0.3,
      })
    );
    group.add(core);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.025, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xd7b56d, transparent: true, opacity: 0.78 })
    );
    group.add(halo);

    this.sceneManager.levelGroup.add(group);
    this.shards.push({
      id,
      label,
      position: new THREE.Vector3(x, y, z),
      group,
      core,
      halo,
      collected: false,
    });
  }

  _buildConduit({ from, to }) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(from.x, from.y, from.z),
      new THREE.Vector3(to.x, to.y, to.z),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: 0x54e6ff,
      transparent: true,
      opacity: 0.28,
    });
    this.conduitLine = new THREE.Line(geo, mat);
    this.sceneManager.levelGroup.add(this.conduitLine);
  }

  _buildBeacon(beaconCfg) {
    this.beaconPos.set(beaconCfg.x, beaconCfg.y, beaconCfg.z);
    const group = new THREE.Group();
    group.position.copy(this.beaconPos);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xa68346,
      roughness: 0.28,
      metalness: 0.88,
    });

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.35, 0.55, 24),
      new THREE.MeshStandardMaterial({ color: 0x131d2e, roughness: 0.75 })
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
      emissiveIntensity: 0.55,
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

    this.beaconLight = new THREE.PointLight(0xffb547, 0.9, 10);
    this.beaconLight.position.y = 2.1;
    group.add(this.beaconLight);

    this.sceneManager.levelGroup.add(group);
    this.beaconMeshGroup = group;
    this.beaconCore = core;
    this.beaconRing = beaconRing;
  }

  checkShardCollection(playerPos) {
    const collectedNow = [];
    for (const shard of this.shards) {
      if (shard.collected) continue;
      const dx = playerPos.x - shard.position.x;
      const dz = playerPos.z - shard.position.z;
      const dy = Math.abs(playerPos.y + 0.9 - shard.position.y);
      if (Math.hypot(dx, dz) <= 1.35 && dy <= 1.6) {
        shard.collected = true;
        shard.group.visible = false;
        collectedNow.push(shard);
      }
    }
    return collectedNow;
  }

  updateBeacon(dt, ready) {
    this._time += dt;

    for (const b of this.brazierFlames) {
      b.flame.rotation.y += dt * 2.2;
      b.flame.position.y = b.baseY + Math.sin(this._time * 5 + b.offset) * 0.04;
    }

    for (const s of this.shards) {
      if (s.collected) continue;
      s.core.rotation.y += dt * 1.8;
      s.halo.rotation.x += dt * 1.1;
      s.halo.rotation.y += dt * 0.9;
      s.group.position.y = s.position.y + Math.sin(this._time * 2.8 + s.position.x) * 0.14;
    }

    for (const spy of this.spyglasses) {
      const star = this.starTriangulation.stars.find((st) => st.id === spy.starId);
      if (star?.identified) {
        spy.beam.material.color.setHex(0x35d6b4);
        spy.beam.material.opacity = 0.55;
      }
    }

    if (this.conduitLine) {
      this.conduitLine.material.color.setHex(ready ? 0x35d6b4 : 0x54e6ff);
      this.conduitLine.material.opacity = ready ? 0.9 : 0.25;
    }

    for (const p of this.energyPillars) {
      p.rotation.y += dt * 1.4;
      p.material.opacity = 0.34 + Math.sin(this._time * 4) * 0.1;
    }

    if (this.waypointGroup?.visible) {
      this.waypointChevron.rotation.y += dt * 2.4;
      this.waypointChevron.position.y = 4.2 + Math.sin(this._time * 3.8) * 0.28;
      const scale = 1 + (this._time % 1.2) * 0.65;
      this.waypointPulseRing.scale.setScalar(scale);
      this.waypointPulseRing.material.opacity = Math.max(0, 0.85 - (this._time % 1.2) * 0.7);
    }

    if (this.shockwaveRing && this.shockwaveProgress >= 0) {
      this.shockwaveProgress = Math.min(1, this.shockwaveProgress + dt * 0.85);
      const s = 1 + this.shockwaveProgress * 18;
      this.shockwaveRing.scale.setScalar(s);
      this.shockwaveRing.material.opacity = Math.max(0, 0.95 * (1 - this.shockwaveProgress));
      if (this.shockwaveProgress >= 1) {
        this.shockwaveRing.visible = false;
      }
    }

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
      this.beaconCore.material.emissiveIntensity = 0.55;
      this.beaconRing.material.opacity = 0.35;
      this.beaconLight.intensity = 0.9;
    }
  }
}
