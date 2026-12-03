import { damp } from '../utils/MathUtils.js';

export class PlayerAnimations {
  constructor(player) {
    this.player = player;
    this.state = 'idle';
    this.time = 0;
    this.actionTimer = 0;
    this.actionState = null; // interact | rotate | activate | victory | defeat | land
  }

  triggerAction(action, duration = 0.55) {
    this.actionState = action;
    this.actionTimer = duration;
  }

  clearAction() {
    this.actionState = null;
    this.actionTimer = 0;
  }

  update(dt, motion) {
    this.time += dt;
    if (this.actionTimer > 0) {
      this.actionTimer -= dt;
      if (this.actionTimer <= 0 && !['victory', 'defeat'].includes(this.actionState)) {
        this.actionState = null;
      }
    }

    if (motion.landedThisFrame && !this.actionState) {
      this.triggerAction('land', 0.24);
    }

    // Determine locomotion state
    if (this.actionState) {
      this.state = this.actionState;
    } else if (!motion.grounded) {
      this.state = motion.velocityY > 0.5 ? 'jump' : 'fall';
    } else if (motion.speed > 7.8) {
      this.state = 'run';
    } else if (motion.speed > 0.55) {
      this.state = 'walk';
    } else {
      this.state = 'idle';
    }

    const j = this.player.joints;
    const blend = Math.min(1, dt * 14);

    // Compass ambient pulse
    const pulse = 1.2 + Math.sin(this.time * 3.5) * 0.45;
    if (j.compass?.material) {
      j.compass.material.emissiveIntensity = pulse;
    }

    let hipY = 0.88;
    let torsoPitch = 0;
    let torsoYaw = 0;
    let lHipX = 0;
    let rHipX = 0;
    let lKneeX = 0;
    let rKneeX = 0;
    let lShoulderX = 0;
    let rShoulderX = 0;
    let lShoulderZ = 0.12;
    let rShoulderZ = -0.12;
    let lElbowX = -0.18;
    let rElbowX = -0.18;
    let headPitch = 0;

    if (this.state === 'idle') {
      hipY = 0.88 + Math.sin(this.time * 2.2) * 0.018;
      lShoulderZ = 0.1 + Math.sin(this.time * 2.2) * 0.025;
      rShoulderZ = -0.1 - Math.sin(this.time * 2.2) * 0.025;
      headPitch = Math.sin(this.time * 1.1) * 0.04;
    } else if (this.state === 'walk' || this.state === 'run') {
      const freq = this.state === 'run' ? 11.5 : 7.2;
      const amp = this.state === 'run' ? 0.78 : 0.46;
      const phase = this.time * freq;
      hipY = 0.88 + Math.abs(Math.sin(phase)) * (this.state === 'run' ? 0.09 : 0.045);
      torsoPitch = this.state === 'run' ? 0.18 : 0.07;

      lHipX = Math.sin(phase) * amp;
      rHipX = -Math.sin(phase) * amp;
      lKneeX = Math.max(0, -Math.cos(phase)) * (amp * 0.9);
      rKneeX = Math.max(0, Math.cos(phase)) * (amp * 0.9);

      lShoulderX = -Math.sin(phase) * (amp * 0.8);
      rShoulderX = Math.sin(phase) * (amp * 0.8);
      lElbowX = -0.35 - Math.max(0, Math.sin(phase)) * 0.4;
      rElbowX = -0.35 - Math.max(0, -Math.sin(phase)) * 0.4;
    } else if (this.state === 'jump') {
      hipY = 0.94;
      torsoPitch = -0.08;
      lHipX = -0.35;
      rHipX = 0.25;
      lKneeX = 0.55;
      rKneeX = 0.2;
      lShoulderX = -0.85;
      rShoulderX = -0.55;
      lShoulderZ = 0.35;
      rShoulderZ = -0.35;
    } else if (this.state === 'fall') {
      hipY = 0.9;
      torsoPitch = 0.12;
      lHipX = -0.2;
      rHipX = 0.15;
      lKneeX = 0.3;
      rKneeX = 0.3;
      lShoulderX = -1.2;
      rShoulderX = -1.2;
      lShoulderZ = 0.55 + Math.sin(this.time * 12) * 0.12;
      rShoulderZ = -0.55 - Math.sin(this.time * 12) * 0.12;
    } else if (this.state === 'land') {
      hipY = 0.74;
      torsoPitch = 0.24;
      lHipX = -0.45;
      rHipX = -0.45;
      lKneeX = 0.85;
      rKneeX = 0.85;
      lShoulderX = 0.25;
      rShoulderX = 0.25;
    } else if (this.state === 'interact' || this.state === 'rotate') {
      hipY = 0.86;
      torsoPitch = 0.14;
      torsoYaw = Math.sin(this.time * 4) * 0.1;
      lShoulderX = -0.95;
      rShoulderX = -0.95;
      lElbowX = -0.45;
      rElbowX = -0.45;
    } else if (this.state === 'activate') {
      hipY = 0.9;
      torsoPitch = -0.1;
      rShoulderX = -2.1;
      lShoulderX = -0.4;
      rElbowX = -0.1;
      headPitch = -0.25;
    } else if (this.state === 'victory') {
      hipY = 0.9 + Math.sin(this.time * 3) * 0.03;
      lShoulderX = -2.35;
      rShoulderX = -2.35;
      lShoulderZ = 0.35;
      rShoulderZ = -0.35;
      headPitch = -0.22;
    } else if (this.state === 'defeat') {
      hipY = 0.65;
      torsoPitch = 0.45;
      headPitch = 0.38;
      lHipX = -0.5;
      rHipX = -0.5;
      lKneeX = 0.9;
      rKneeX = 0.9;
      lShoulderX = 0.35;
      rShoulderX = 0.35;
    }

    j.hips.position.y = damp(j.hips.position.y, hipY, 14, dt);
    j.torso.rotation.x += (torsoPitch - j.torso.rotation.x) * blend;
    j.torso.rotation.y += (torsoYaw - j.torso.rotation.y) * blend;
    j.head.rotation.x += (headPitch - j.head.rotation.x) * blend;

    j.leftHip.rotation.x += (lHipX - j.leftHip.rotation.x) * blend;
    j.rightHip.rotation.x += (rHipX - j.rightHip.rotation.x) * blend;
    j.leftKnee.rotation.x += (lKneeX - j.leftKnee.rotation.x) * blend;
    j.rightKnee.rotation.x += (rKneeX - j.rightKnee.rotation.x) * blend;

    j.leftShoulder.rotation.x += (lShoulderX - j.leftShoulder.rotation.x) * blend;
    j.rightShoulder.rotation.x += (rShoulderX - j.rightShoulder.rotation.x) * blend;
    j.leftShoulder.rotation.z += (lShoulderZ - j.leftShoulder.rotation.z) * blend;
    j.rightShoulder.rotation.z += (rShoulderZ - j.rightShoulder.rotation.z) * blend;
    j.leftElbow.rotation.x += (lElbowX - j.leftElbow.rotation.x) * blend;
    j.rightElbow.rotation.x += (rElbowX - j.rightElbow.rotation.x) * blend;

    // Flowing capelet animation responsive to movement speed & air state
    if (j.cloak) {
      const targetCloakPitch =
        !motion.grounded
          ? 0.62 + Math.sin(this.time * 10) * 0.08
          : this.state === 'run'
            ? 0.48 + Math.sin(this.time * 12) * 0.09
            : this.state === 'walk'
              ? 0.24 + Math.sin(this.time * 7) * 0.05
              : 0.08 + Math.sin(this.time * 2) * 0.03;
      j.cloak.rotation.x += (targetCloakPitch - j.cloak.rotation.x) * blend;
    }
  }
}
