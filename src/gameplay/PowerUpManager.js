import * as THREE from 'three';
import { POWERUP_CONFIG, POWERUP_TYPES } from '../core/constants.js';

export class PowerUpManager {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.activeOrbs = [];
    this.timers = {
      [POWERUP_TYPES.SHIELD]: 0,
      [POWERUP_TYPES.MAGNET]: 0,
      [POWERUP_TYPES.SLOW_MO]: 0,
      [POWERUP_TYPES.MULTIPLIER]: 0
    };

    this.coreGeo = new THREE.IcosahedronGeometry(0.5, 0);
    this.ringGeo = new THREE.TorusGeometry(0.72, 0.055, 6, 20);
    this.materials = {};
    Object.entries(POWERUP_CONFIG).forEach(([type, cfg]) => {
      this.materials[type] = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 1.75,
        roughness: 0.15,
        metalness: 0.35,
        flatShading: true
      });
    });

    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(this.coreGeo, this.materials[POWERUP_TYPES.SHIELD]);
      const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
      group.add(core);
      group.add(ring);
      group.visible = false;
      this.scene.add(group);
      this.pool.push({
        group,
        core,
        ring,
        type: POWERUP_TYPES.SHIELD,
        active: false,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  _acquire() {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    return null;
  }

  spawn(type, x, z) {
    const orb = this._acquire();
    if (!orb) return;
    orb.active = true;
    orb.type = type;
    orb.core.material = this.materials[type];
    orb.ring.material.color.setHex(POWERUP_CONFIG[type].color);
    orb.group.position.set(x, 1.15, z);
    orb.group.visible = true;
    this.activeOrbs.push(orb);
  }

  activate(type) {
    const cfg = POWERUP_CONFIG[type];
    if (!cfg) return;
    this.timers[type] = cfg.duration;
  }

  isActive(type) {
    return this.timers[type] > 0;
  }

  consumeShield() {
    if (this.timers[POWERUP_TYPES.SHIELD] > 0) {
      this.timers[POWERUP_TYPES.SHIELD] = 0;
      return true;
    }
    return false;
  }

  getActiveList() {
    const list = [];
    for (const type of Object.keys(this.timers)) {
      const remaining = this.timers[type];
      if (remaining > 0) {
        const cfg = POWERUP_CONFIG[type];
        list.push({
          type,
          label: cfg.shortLabel,
          hex: cfg.hex,
          remaining,
          ratio: remaining / cfg.duration
        });
      }
    }
    return list;
  }

  reset() {
    Object.keys(this.timers).forEach((k) => {
      this.timers[k] = 0;
    });
    this.activeOrbs.forEach((o) => {
      o.active = false;
      o.group.visible = false;
    });
    this.activeOrbs.length = 0;
  }

  update(dt, worldSpeed, time, playerPos, onCollect) {
    // Decrement active power-up durations (use real dt so slow-mo lasts exact seconds)
    Object.keys(this.timers).forEach((k) => {
      if (this.timers[k] > 0) {
        this.timers[k] = Math.max(0, this.timers[k] - dt);
      }
    });

    const moveZ = worldSpeed * dt;
    const collectSq = 1.4 * 1.4;

    for (let i = this.activeOrbs.length - 1; i >= 0; i--) {
      const orb = this.activeOrbs[i];
      const p = orb.group.position;
      p.z += moveZ;
      p.y = 1.15 + Math.sin(time * 4 + orb.phase) * 0.22;
      orb.core.rotation.y += dt * 2.5;
      orb.core.rotation.x += dt * 1.7;
      orb.ring.rotation.z -= dt * 3.0;
      orb.ring.rotation.x = Math.sin(time * 2 + orb.phase) * 0.6;

      const dx = playerPos.x - p.x;
      const dy = (playerPos.y + 1.0) - p.y;
      const dz = playerPos.z - p.z;
      if (dx * dx + dy * dy + dz * dz <= collectSq) {
        this.activate(orb.type);
        if (onCollect) onCollect(orb.type, p.x, p.y, p.z);
        orb.active = false;
        orb.group.visible = false;
        this.activeOrbs.splice(i, 1);
        continue;
      }

      if (p.z > 14) {
        orb.active = false;
        orb.group.visible = false;
        this.activeOrbs.splice(i, 1);
      }
    }
  }

  dispose() {
    this.pool.forEach((o) => {
      this.scene.remove(o.group);
      o.ring.material.dispose();
    });
    this.coreGeo.dispose();
    this.ringGeo.dispose();
    Object.values(this.materials).forEach((m) => m.dispose());
  }
}
