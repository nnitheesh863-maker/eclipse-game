import * as THREE from 'three';
import { PHYSICS } from '../utils/Constants.js';
import { damp, shortestAngleDelta } from '../utils/MathUtils.js';

export class PhysicsController {
  constructor(collisionSystem) {
    this.collisionSystem = collisionSystem;
    this.position = new THREE.Vector3(0, 0.5, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.facingYaw = 0;
    this.grounded = true;
    this.wasGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.stoodOnCollider = null;
    this.lastSafePosition = new THREE.Vector3(0, 0.5, 0);
    this.isFalling = false;
  }

  reset(spawnPos, facingYaw = 0) {
    this.position.copy(spawnPos);
    this.velocity.set(0, 0, 0);
    this.facingYaw = facingYaw;
    this.grounded = true;
    this.wasGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.stoodOnCollider = null;
    this.lastSafePosition.copy(spawnPos);
    this.isFalling = false;
  }

  update(dt, axes, cameraYaw, movementLocked = false) {
    this.wasGrounded = this.grounded;

    if (axes.jumpPressed && !movementLocked) {
      this.jumpBufferTimer = 0.14;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.grounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Camera-relative movement direction on XZ plane
    const forwardX = -Math.sin(cameraYaw);
    const forwardZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    let moveX = 0;
    let moveZ = 0;
    if (!movementLocked) {
      moveX = forwardX * axes.forward + rightX * axes.right;
      moveZ = forwardZ * axes.forward + rightZ * axes.right;
    }

    const moveMag = Math.hypot(moveX, moveZ);
    const maxSpeed = PHYSICS.moveSpeed * (axes.sprinting ? PHYSICS.sprintMultiplier : 1);

    if (moveMag > 0.01) {
      const normX = moveX / moveMag;
      const normZ = moveZ / moveMag;
      const accel = this.grounded ? PHYSICS.acceleration : PHYSICS.airAcceleration;
      const targetVx = normX * maxSpeed;
      const targetVz = normZ * maxSpeed;
      this.velocity.x = damp(this.velocity.x, targetVx, accel * 0.35, dt);
      this.velocity.z = damp(this.velocity.z, targetVz, accel * 0.35, dt);

      const targetYaw = Math.atan2(normX, normZ);
      const currentDeg = (this.facingYaw * 180) / Math.PI;
      const targetDeg = (targetYaw * 180) / Math.PI;
      const deltaDeg = shortestAngleDelta(currentDeg, targetDeg);
      this.facingYaw += ((deltaDeg * Math.PI) / 180) * Math.min(1, dt * 12);
    } else {
      const decel = this.grounded ? PHYSICS.deceleration : 4;
      this.velocity.x = damp(this.velocity.x, 0, decel * 0.35, dt);
      this.velocity.z = damp(this.velocity.z, 0, decel * 0.35, dt);
    }

    // Jump execution with coyote time & jump buffer
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.velocity.y = PHYSICS.jumpVelocity;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Gravity
    this.velocity.y -= PHYSICS.gravity * dt;
    this.velocity.y = Math.max(-32, this.velocity.y);

    // Integrate
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    // Collisions
    const res = this.collisionSystem.resolvePlayer(this.position, this.velocity, dt);
    this.grounded = res.grounded;
    this.stoodOnCollider = res.stoodOnCollider;

    // Record safe respawn spot only when standing on a stable (non-collapsing) surface
    if (this.grounded && this.stoodOnCollider && !this.stoodOnCollider.isCollapsingTile) {
      this.lastSafePosition.copy(this.position);
    }

    const landedThisFrame = !this.wasGrounded && this.grounded;
    const fellOutOfWorld = this.position.y < PHYSICS.fallThresholdY;
    this.isFalling = !this.grounded && this.velocity.y < -3.5;

    return {
      speed: Math.hypot(this.velocity.x, this.velocity.z),
      sprinting: axes.sprinting && moveMag > 0.1,
      landedThisFrame,
      jumpedThisFrame: this.wasGrounded && !this.grounded && this.velocity.y > 2,
      fellOutOfWorld,
      stoodOnCollider: this.stoodOnCollider,
    };
  }
}
