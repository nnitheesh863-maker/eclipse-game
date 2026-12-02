import { PHYSICS } from '../utils/Constants.js';

/**
 * Resolves solid platform boxes, circular balconies, and active collapsing tiles.
 */
export class CollisionSystem {
  constructor() {
    this.colliders = [];
  }

  setColliders(colliders) {
    this.colliders = colliders;
  }

  addCollider(collider) {
    this.colliders.push(collider);
  }

  clear() {
    this.colliders = [];
  }

  _isOverlappingXZ(x, z, radius, col) {
    if (col.shape === 'cylinder') {
      const dx = x - col.x;
      const dz = z - col.z;
      return Math.hypot(dx, dz) <= col.radius + radius;
    }
    const halfX = col.width * 0.5 + radius;
    const halfZ = col.depth * 0.5 + radius;
    return Math.abs(x - col.x) <= halfX && Math.abs(z - col.z) <= halfZ;
  }

  /**
   * Resolves player position against all active colliders.
   * Returns { grounded, groundY, stoodOnCollider }
   */
  resolvePlayer(position, velocity, dt) {
    const radius = PHYSICS.playerRadius;
    const playerHeight = PHYSICS.playerHeight;
    let grounded = false;
    let highestGround = -Infinity;
    let stoodOnCollider = null;

    // 1. Horizontal push-out for walls / elevated curbs
    for (const col of this.colliders) {
      if (col.active === false) continue;

      const topY = col.y + col.height * 0.5;
      const bottomY = col.y - col.height * 0.5;

      // Only collide horizontally if player's body intersects vertical span beyond stepHeight
      if (position.y + playerHeight <= bottomY || position.y >= topY - PHYSICS.stepHeight) {
        continue;
      }

      if (col.shape === 'cylinder') {
        const dx = position.x - col.x;
        const dz = position.z - col.z;
        const dist = Math.hypot(dx, dz);
        const minDist = col.radius + radius;
        if (dist < minDist && dist > 0.0001) {
          const push = minDist - dist;
          position.x += (dx / dist) * push;
          position.z += (dz / dist) * push;
        }
      } else {
        const halfX = col.width * 0.5 + radius;
        const halfZ = col.depth * 0.5 + radius;
        const dx = position.x - col.x;
        const dz = position.z - col.z;
        if (Math.abs(dx) < halfX && Math.abs(dz) < halfZ) {
          const overlapX = halfX - Math.abs(dx);
          const overlapZ = halfZ - Math.abs(dz);
          if (overlapX < overlapZ) {
            position.x += dx >= 0 ? overlapX : -overlapX;
            velocity.x = 0;
          } else {
            position.z += dz >= 0 ? overlapZ : -overlapZ;
            velocity.z = 0;
          }
        }
      }
    }

    // 2. Vertical ground & ceiling check
    const prevY = position.y - velocity.y * dt;
    for (const col of this.colliders) {
      if (col.active === false) continue;
      if (!this._isOverlappingXZ(position.x, position.z, radius * 0.72, col)) continue;

      const topY = col.y + col.height * 0.5;
      const bottomY = col.y - col.height * 0.5;

      // Landing or standing on top surface (with step-up tolerance)
      if (
        velocity.y <= 0.15 &&
        prevY >= topY - PHYSICS.stepHeight - 0.18 &&
        position.y <= topY + 0.14
      ) {
        if (topY > highestGround) {
          highestGround = topY;
          stoodOnCollider = col;
          grounded = true;
        }
      } else if (
        velocity.y > 0 &&
        prevY + playerHeight <= bottomY + 0.1 &&
        position.y + playerHeight >= bottomY
      ) {
        // Head bump against underside
        position.y = bottomY - playerHeight;
        velocity.y = 0;
      }
    }

    if (grounded) {
      position.y = highestGround;
      velocity.y = Math.max(0, velocity.y);
    }

    return { grounded, groundY: highestGround, stoodOnCollider };
  }
}
