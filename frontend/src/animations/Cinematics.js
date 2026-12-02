import * as THREE from 'three';

export class Cinematics {
  constructor({ cameraController, observatory, particleEffects }) {
    this.cameraController = cameraController;
    this.observatory = observatory;
    this.particleEffects = particleEffects;
  }

  playLevelIntro(levelConfig, onComplete = null) {
    const from = new THREE.Vector3(
      levelConfig.introCameraFrom?.x ?? -16,
      levelConfig.introCameraFrom?.y ?? 14,
      levelConfig.introCameraFrom?.z ?? 24
    );
    const to = new THREE.Vector3(levelConfig.spawn.x, levelConfig.spawn.y, levelConfig.spawn.z);
    this.observatory.setDomeOpen(0);
    this.cameraController.startIntroSweep(from, to, 1.9, onComplete);
  }

  playVictorySequence(beaconPos, isFinalLevel = false) {
    this.cameraController.setMode('victory', beaconPos);
    this.particleEffects.spawnBurst(beaconPos, {
      count: isFinalLevel ? 48 : 28,
      color: isFinalLevel ? 0xffb547 : 0x35d6b4,
      speed: 7,
      gravity: 2.5,
      scale: 1.5,
    });
    if (isFinalLevel) {
      this.observatory.setDomeOpen(1);
    }
  }

  playDefeatSequence() {
    this.cameraController.setMode('defeat');
  }
}
