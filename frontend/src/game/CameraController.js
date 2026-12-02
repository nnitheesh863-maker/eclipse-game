import * as THREE from 'three';
import { CAMERA_CONFIG } from '../utils/Constants.js';
import { clamp, damp } from '../utils/MathUtils.js';

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = CAMERA_CONFIG.defaultPitch;
    this.distance = CAMERA_CONFIG.defaultDistance;
    this.target = new THREE.Vector3(0, 1.5, 0);
    this.currentPos = new THREE.Vector3(0, 6, 10);
    this.lookAtPoint = new THREE.Vector3(0, 1.5, 0);

    // Cinematic override state
    this.mode = 'follow'; // follow | cinematic | menu | victory | defeat
    this.cinematicTimer = 0;
    this.cinematicDuration = 0;
    this.cinematicFrom = new THREE.Vector3();
    this.cinematicTo = new THREE.Vector3();
    this.cinematicLookAt = new THREE.Vector3();
    this.menuOrbitAngle = 0;
    this.shakeIntensity = 0;
    this._onCinematicComplete = null;
  }

  setOrbit(yawDelta, pitchDelta, sensitivity = 1.0) {
    if (this.mode !== 'follow') return;
    this.yaw -= yawDelta * 0.0024 * sensitivity;
    this.pitch = clamp(
      this.pitch + pitchDelta * 0.002 * sensitivity,
      CAMERA_CONFIG.minPitch,
      CAMERA_CONFIG.maxPitch
    );
  }

  zoom(delta) {
    this.distance = clamp(this.distance + delta * 0.006, CAMERA_CONFIG.minDistance, CAMERA_CONFIG.maxDistance);
  }

  resetForPlayer(playerPos, initialYaw = 0) {
    this.mode = 'follow';
    this.yaw = initialYaw;
    this.pitch = CAMERA_CONFIG.defaultPitch;
    this.distance = CAMERA_CONFIG.defaultDistance;
    this.target.set(playerPos.x, playerPos.y + CAMERA_CONFIG.targetOffsetY, playerPos.z);
    const desired = this._computeFollowPosition(this.target);
    this.currentPos.copy(desired);
    this.lookAtPoint.copy(this.target);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.lookAtPoint);
  }

  startIntroSweep(fromPos, toTarget, duration = 2.4, onComplete = null) {
    this.mode = 'cinematic';
    this.cinematicTimer = 0;
    this.cinematicDuration = duration;
    this.cinematicFrom.copy(fromPos);
    this.cinematicTo.set(
      toTarget.x + Math.sin(this.yaw) * this.distance * Math.cos(this.pitch),
      toTarget.y + CAMERA_CONFIG.targetOffsetY + Math.sin(this.pitch) * this.distance,
      toTarget.z + Math.cos(this.yaw) * this.distance * Math.cos(this.pitch)
    );
    this.cinematicLookAt.set(toTarget.x, toTarget.y + 1.3, toTarget.z);
    this._onCinematicComplete = onComplete;
  }

  focusObjective(worldPos, duration = 1.6, onComplete = null) {
    this.mode = 'cinematic';
    this.cinematicTimer = 0;
    this.cinematicDuration = duration;
    this.cinematicFrom.copy(this.camera.position);
    this.cinematicTo.set(worldPos.x + 6, worldPos.y + 4.5, worldPos.z + 6);
    this.cinematicLookAt.copy(worldPos);
    this._onCinematicComplete = onComplete;
  }

  setMode(mode, focusPoint = null) {
    this.mode = mode;
    if (focusPoint) {
      this.cinematicLookAt.copy(focusPoint);
    }
  }

  triggerShake(intensity = 0.14) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  _computeFollowPosition(targetVec) {
    const horizDist = this.distance * Math.cos(this.pitch);
    const vertDist = this.distance * Math.sin(this.pitch);
    return new THREE.Vector3(
      targetVec.x + Math.sin(this.yaw) * horizDist,
      targetVec.y + vertDist,
      targetVec.z + Math.cos(this.yaw) * horizDist
    );
  }

  update(dt, playerPos) {
    if (this.mode === 'menu') {
      this.menuOrbitAngle += dt * 0.12;
      const radius = 32;
      this.camera.position.set(
        Math.cos(this.menuOrbitAngle) * radius,
        15 + Math.sin(this.menuOrbitAngle * 0.7) * 2.5,
        Math.sin(this.menuOrbitAngle) * radius
      );
      this.camera.lookAt(0, 4, 0);
      return;
    }

    if (this.mode === 'victory') {
      this.menuOrbitAngle += dt * 0.35;
      const focus = this.cinematicLookAt;
      this.camera.position.set(
        focus.x + Math.cos(this.menuOrbitAngle) * 14,
        focus.y + 6.5,
        focus.z + Math.sin(this.menuOrbitAngle) * 14
      );
      this.camera.lookAt(focus.x, focus.y + 1.5, focus.z);
      return;
    }

    if (this.mode === 'defeat') {
      this.camera.position.y = damp(this.camera.position.y, this.camera.position.y + 0.8, 1.5, dt);
      this.camera.lookAt(this.lookAtPoint);
      return;
    }

    if (this.mode === 'cinematic') {
      this.cinematicTimer += dt;
      const rawT = clamp(this.cinematicTimer / Math.max(0.01, this.cinematicDuration), 0, 1);
      // Cubic ease-out for smooth arrival
      const t = 1 - Math.pow(1 - rawT, 3);
      this.currentPos.lerpVectors(this.cinematicFrom, this.cinematicTo, t);
      this.lookAtPoint.lerp(this.cinematicLookAt, Math.min(1, dt * 4));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.lookAtPoint);

      if (rawT >= 1) {
        this.mode = 'follow';
        const cb = this._onCinematicComplete;
        this._onCinematicComplete = null;
        if (cb) cb();
      }
      return;
    }

    // Standard third-person follow
    const desiredTarget = new THREE.Vector3(
      playerPos.x,
      playerPos.y + CAMERA_CONFIG.targetOffsetY,
      playerPos.z
    );
    this.target.lerp(desiredTarget, 1 - Math.exp(-CAMERA_CONFIG.followLerp * dt));

    const desiredPos = this._computeFollowPosition(this.target);
    this.currentPos.lerp(desiredPos, 1 - Math.exp(-CAMERA_CONFIG.followLerp * dt));
    this.lookAtPoint.copy(this.target);

    if (this.shakeIntensity > 0.002) {
      this.camera.position.set(
        this.currentPos.x + (Math.random() - 0.5) * this.shakeIntensity,
        this.currentPos.y + (Math.random() - 0.5) * this.shakeIntensity,
        this.currentPos.z + (Math.random() - 0.5) * this.shakeIntensity
      );
      this.shakeIntensity = damp(this.shakeIntensity, 0, 10, dt);
    } else {
      this.camera.position.copy(this.currentPos);
    }

    this.camera.lookAt(this.lookAtPoint);
  }
}
