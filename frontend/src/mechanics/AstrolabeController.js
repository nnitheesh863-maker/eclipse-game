import * as THREE from 'three';
import { PALETTE } from '../utils/Constants.js';
import { computeAlignmentMetrics, degToRad, normalizeAngle } from '../utils/MathUtils.js';

export class AstrolabeStation {
  constructor(parentGroup, config, umbraSystem) {
    this.id = config.id;
    this.label = config.label;
    this.position = new THREE.Vector3(config.x, config.y, config.z);
    this.targetAzimuth = normalizeAngle(config.targetAzimuth);
    this.targetElevation = config.targetElevation;
    this.currentAzimuth = normalizeAngle(config.initialAzimuth ?? 0);
    this.currentElevation = config.initialElevation ?? 30;
    this.toleranceDeg = config.toleranceDeg ?? 8;
    this.umbraSystem = umbraSystem;

    this.aligned = false;
    this.interactRadius = config.interactRadius ?? 2.7;
    this.failedFlashTimer = 0;
    this.activationPulse = 0;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    parentGroup.add(this.group);

    this._buildAstrolabeMesh();
    this._syncVisualRings();
  }

  _buildAstrolabeMesh() {
    const stoneBaseMat = new THREE.MeshStandardMaterial({
      color: 0x0c111b,
      roughness: 0.78,
      metalness: 0.18,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xa68346,
      roughness: 0.26,
      metalness: 0.9,
    });
    this.cyanMat = new THREE.MeshStandardMaterial({
      color: 0x54e6ff,
      emissive: 0x54e6ff,
      emissiveIntensity: 0.8,
      roughness: 0.25,
    });

    // Pedestal base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.9, 16), stoneBaseMat);
    base.position.y = 0.45;
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.16, 20), brassMat);
    brassCollar.position.y = 0.95;
    this.group.add(brassCollar);

    // Mechanical drive gear on collar
    this.gearWheel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 18), brassMat);
    this.gearWheel.rotation.x = Math.PI / 2;
    this.gearWheel.position.y = 1.05;
    this.group.add(this.gearWheel);

    // Azimuth gimbal pivot (rotates around Y)
    this.azimuthPivot = new THREE.Group();
    this.azimuthPivot.position.y = 2.15;
    this.group.add(this.azimuthPivot);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 12, 42), brassMat);
    outerRing.castShadow = true;
    this.azimuthPivot.add(outerRing);

    const vernierRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.02, 8, 48),
      this.cyanMat
    );
    vernierRing.rotation.x = Math.PI / 2;
    this.azimuthPivot.add(vernierRing);
    this.vernierRing = vernierRing;

    const pointerNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 8), this.cyanMat);
    pointerNeedle.rotation.x = -Math.PI / 2;
    pointerNeedle.position.set(0, 0, -1.25);
    this.azimuthPivot.add(pointerNeedle);

    // Dual optical sapphire lens nodes along gimbal axis
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), this.cyanMat);
      lens.position.set(side * 1.05, 0, 0);
      this.azimuthPivot.add(lens);
    }

    // Elevation gimbal pivot (rotates around X inside azimuth frame)
    this.elevationPivot = new THREE.Group();
    this.azimuthPivot.add(this.elevationPivot);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.048, 10, 36), brassMat);
    innerRing.rotation.y = Math.PI / 2;
    this.elevationPivot.add(innerRing);

    const prismRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 8, 28), this.cyanMat);
    this.elevationPivot.add(prismRing);

    this.coreOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 1),
      new THREE.MeshStandardMaterial({
        color: PALETTE.solarAmber,
        emissive: 0xffb547,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    this.elevationPivot.add(this.coreOrb);

    // Holographic projection dome rings visible above active astrolabe
    this.holoGroup = new THREE.Group();
    this.holoGroup.position.y = 3.55;
    this.holoGroup.visible = false;
    const holoOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.018, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x54e6ff, transparent: true, opacity: 0.65 })
    );
    const holoInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.015, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xd7b56d, transparent: true, opacity: 0.72 })
    );
    holoInner.rotation.x = Math.PI / 2;
    this.holoGroup.add(holoOuter, holoInner);
    this.holoOuter = holoOuter;
    this.holoInner = holoInner;
    this.group.add(this.holoGroup);

    // Floor interaction aura ring
    this.floorHalo = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.65, 36),
      new THREE.MeshBasicMaterial({
        color: 0x54e6ff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    this.floorHalo.rotation.x = -Math.PI / 2;
    this.floorHalo.position.y = 0.04;
    this.group.add(this.floorHalo);

    // Point light indicating station state
    this.stationLight = new THREE.PointLight(0x54e6ff, 1.1, 7);
    this.stationLight.position.y = 2.2;
    this.group.add(this.stationLight);
  }

  adjust(deltaAzimuthDeg, deltaElevationDeg) {
    if (this.aligned) return;
    this.currentAzimuth = normalizeAngle(this.currentAzimuth + deltaAzimuthDeg);
    this.currentElevation = Math.max(5, Math.min(85, this.currentElevation + deltaElevationDeg));
    this._syncVisualRings();
  }

  _syncVisualRings() {
    this.azimuthPivot.rotation.y = -degToRad(this.currentAzimuth);
    this.elevationPivot.rotation.x = degToRad(this.currentElevation - 45) * 0.85;
    this.gearWheel.rotation.z = degToRad(this.currentAzimuth) * 2;
  }

  getMetrics() {
    return computeAlignmentMetrics(
      this.currentAzimuth,
      this.currentElevation,
      this.targetAzimuth,
      this.targetElevation,
      this.toleranceDeg
    );
  }

  confirmAlignment() {
    if (this.aligned) return { success: true, metrics: this.getMetrics() };
    const metrics = this.getMetrics();
    if (metrics.isAligned) {
      this.aligned = true;
      this.activationPulse = 1.0;
      this.floorHalo.material.color.setHex(0x35d6b4);
      this.cyanMat.color.setHex(0x35d6b4);
      this.cyanMat.emissive.setHex(0x35d6b4);
      this.coreOrb.material.color.setHex(0x35d6b4);
      this.coreOrb.material.emissive.setHex(0x35d6b4);
      this.stationLight.color.setHex(0x35d6b4);
      this.stationLight.intensity = 2.2;
      return { success: true, metrics };
    }

    this.failedFlashTimer = 0.55;
    return { success: false, metrics };
  }

  update(dt, time, isActiveStation = false) {
    if (this.failedFlashTimer > 0) {
      this.failedFlashTimer -= dt;
      this.floorHalo.material.color.setHex(0xff4e5b);
      this.stationLight.color.setHex(0xff4e5b);
    } else if (!this.aligned) {
      this.floorHalo.material.color.setHex(isActiveStation ? 0xffb547 : 0x54e6ff);
      this.stationLight.color.setHex(isActiveStation ? 0xffb547 : 0x54e6ff);
    }

    if (this.activationPulse > 0) {
      this.activationPulse = Math.max(0, this.activationPulse - dt * 1.4);
      this.coreOrb.scale.setScalar(1 + Math.sin(this.activationPulse * Math.PI) * 0.45);
    }

    this.coreOrb.rotation.y += dt * (this.aligned ? 2.4 : 0.8);
    if (this.vernierRing) {
      this.vernierRing.rotation.z += dt * (this.aligned ? 1.4 : 0.45);
    }
    if (this.holoGroup) {
      this.holoGroup.visible = isActiveStation || this.aligned;
      if (this.holoGroup.visible) {
        this.holoOuter.rotation.y += dt * 1.2;
        this.holoInner.rotation.z -= dt * 1.6;
        this.holoGroup.rotation.y = this.azimuthPivot.rotation.y;
      }
    }
    this.floorHalo.material.opacity = this.aligned
      ? 0.72
      : isActiveStation
        ? 0.85
        : 0.35 + Math.sin(time * 3) * 0.1;
  }
}

export class AstrolabeController {
  constructor(parentGroup, umbraSystem) {
    this.parentGroup = parentGroup;
    this.umbraSystem = umbraSystem;
    this.stations = [];
    this.activeStation = null;
    this.isAdjusting = false;
  }

  loadStations(stationConfigs = [], toleranceDeg = 8) {
    this.clear();
    for (const cfg of stationConfigs) {
      const station = new AstrolabeStation(
        this.parentGroup,
        { ...cfg, toleranceDeg: cfg.toleranceDeg ?? toleranceDeg },
        this.umbraSystem
      );
      this.stations.push(station);
    }
    this.activeStation = null;
    this.isAdjusting = false;
  }

  findNearestStation(playerPos) {
    let best = null;
    let bestDist = Infinity;
    for (const st of this.stations) {
      const d = playerPos.distanceTo(st.position);
      if (d <= st.interactRadius && d < bestDist) {
        best = st;
        bestDist = d;
      }
    }
    return best;
  }

  enterAdjustment(station) {
    this.activeStation = station;
    this.isAdjusting = Boolean(station);
    if (station && this.umbraSystem) {
      this.umbraSystem.attachToStation(station);
    }
  }

  exitAdjustment() {
    this.isAdjusting = false;
    if (this.umbraSystem) {
      this.umbraSystem.hide();
    }
  }

  getOverallProgress() {
    if (this.stations.length === 0) return { alignedCount: 0, total: 0, pct: 0, avgAccuracy: 100 };
    let alignedCount = 0;
    let totalPct = 0;
    for (const st of this.stations) {
      if (st.aligned) {
        alignedCount += 1;
        totalPct += 100;
      } else {
        totalPct += st.getMetrics().alignmentPct;
      }
    }
    return {
      alignedCount,
      total: this.stations.length,
      pct: Math.round(totalPct / this.stations.length),
      avgAccuracy: Math.round(totalPct / this.stations.length),
    };
  }

  update(dt, time) {
    for (const st of this.stations) {
      st.update(dt, time, st === this.activeStation && this.isAdjusting);
    }
    if (this.isAdjusting && this.activeStation && this.umbraSystem) {
      this.umbraSystem.updateForStation(this.activeStation);
    }
  }

  clear() {
    this.stations = [];
    this.activeStation = null;
    this.isAdjusting = false;
  }
}
