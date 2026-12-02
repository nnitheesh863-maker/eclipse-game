import * as THREE from 'three';

/**
 * Object-pooled 3D Particle System for dust motes, tile collapse debris,
 * astrolabe activation pulses, and totality starlight bursts.
 */
export class ParticleEffects {
  constructor(parentGroup, maxParticles = 180) {
    this.parentGroup = parentGroup;
    this.maxParticles = maxParticles;
    this.pool = [];

    const geo = new THREE.OctahedronGeometry(0.09, 0);
    for (let i = 0; i < maxParticles; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x54e6ff,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.parentGroup.add(mesh);

      this.pool.push({
        mesh,
        active: false,
        velocity: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        gravity: 0,
        baseScale: 1,
      });
    }

    this.ambientTimer = 0;
  }

  _acquire() {
    for (const p of this.pool) {
      if (!p.active) return p;
    }
    return null;
  }

  spawnBurst(pos, { count = 18, color = 0x54e6ff, speed = 4.5, gravity = 6, scale = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.45;
      p.gravity = gravity;
      p.baseScale = scale * (0.65 + Math.random() * 0.7);

      p.mesh.visible = true;
      p.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.6,
        pos.y + 0.1 + Math.random() * 0.4,
        pos.z + (Math.random() - 0.5) * 0.6
      );
      p.mesh.material.color.setHex(color);
      p.mesh.material.opacity = 0.95;
      p.mesh.scale.setScalar(p.baseScale);

      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.velocity.set(Math.cos(theta) * spd, 1.5 + Math.random() * speed, Math.sin(theta) * spd);
    }
  }

  spawnAmbientDust(centerPos) {
    const p = this._acquire();
    if (!p) return;
    p.active = true;
    p.life = 0;
    p.maxLife = 2.4 + Math.random() * 1.4;
    p.gravity = -0.25;
    p.baseScale = 0.45;

    p.mesh.visible = true;
    p.mesh.position.set(
      centerPos.x + (Math.random() - 0.5) * 18,
      centerPos.y + 0.3 + Math.random() * 5,
      centerPos.z + (Math.random() - 0.5) * 18
    );
    p.mesh.material.color.setHex(Math.random() > 0.5 ? 0xf3f6ff : 0x54e6ff);
    p.mesh.material.opacity = 0.4;
    p.velocity.set((Math.random() - 0.5) * 0.3, 0.25, (Math.random() - 0.5) * 0.3);
  }

  update(dt, playerPos) {
    this.ambientTimer += dt;
    if (this.ambientTimer > 0.16 && playerPos) {
      this.ambientTimer = 0;
      this.spawnAmbientDust(playerPos);
    }

    for (const p of this.pool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const ratio = 1 - p.life / p.maxLife;
      p.velocity.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.y += dt * 3;
      p.mesh.material.opacity = ratio * 0.9;
      p.mesh.scale.setScalar(p.baseScale * ratio);
    }
  }
}
