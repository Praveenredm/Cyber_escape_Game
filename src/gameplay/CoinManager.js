import * as THREE from 'three';

export class CoinManager {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.active = [];
    this.poolSize = 72;

    this.coreGeo = new THREE.OctahedronGeometry(0.36, 0);
    this.bonusGeo = new THREE.DodecahedronGeometry(0.46, 0);
    this.ringGeo = new THREE.TorusGeometry(0.5, 0.04, 6, 16);

    this.coreMat = new THREE.MeshStandardMaterial({
      color: 0xfca311,
      emissive: 0xfca311,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.6,
      flatShading: true
    });
    this.bonusMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xc084fc,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.5,
      flatShading: true
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.65
    });

    for (let i = 0; i < this.poolSize; i++) {
      const group = new THREE.Group();
      const mesh = new THREE.Mesh(this.coreGeo, this.coreMat);
      group.add(mesh);
      const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
      group.add(ring);
      group.visible = false;
      this.scene.add(group);

      this.pool.push({
        group,
        mesh,
        ring,
        active: false,
        isBonus: false,
        baseY: 1,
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

  spawnCoin(x, y, z, isBonus = false) {
    const c = this._acquire();
    if (!c) return null;
    c.active = true;
    c.isBonus = isBonus;
    c.baseY = y;
    c.phase = z * 0.25;
    c.mesh.geometry = isBonus ? this.bonusGeo : this.coreGeo;
    c.mesh.material = isBonus ? this.bonusMat : this.coreMat;
    c.ring.visible = isBonus;
    c.group.position.set(x, y, z);
    c.group.visible = true;
    this.active.push(c);
    return c;
  }

  spawnLine(x, zStart, zStep, count, y = 0.9, bonusAtEnd = false) {
    for (let i = 0; i < count; i++) {
      const isBonus = bonusAtEnd && i === count - 1;
      this.spawnCoin(x, isBonus ? y + 0.25 : y, zStart + i * zStep, isBonus);
    }
  }

  spawnArc(x, zCenter, span, peakY = 2.4, count = 5) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const z = zCenter + span * 0.5 - t * span;
      const y = 0.9 + Math.sin(t * Math.PI) * (peakY - 0.9);
      this.spawnCoin(x, y, z, false);
    }
  }

  reset() {
    for (let i = 0; i < this.active.length; i++) {
      this.active[i].active = false;
      this.active[i].group.visible = false;
    }
    this.active.length = 0;
  }

  update(dt, worldSpeed, time, playerPos, magnetActive, onCollect) {
    const moveZ = worldSpeed * dt;
    const magnetRangeSq = 11.5 * 11.5;
    const collectRadiusSq = 1.28 * 1.28;

    for (let i = this.active.length - 1; i >= 0; i--) {
      const c = this.active[i];
      const p = c.group.position;
      p.z += moveZ;

      // Spin & gentle float
      c.mesh.rotation.y += dt * (c.isBonus ? 3.8 : 2.8);
      c.mesh.rotation.x += dt * 1.2;
      if (c.ring.visible) {
        c.ring.rotation.x = time * 2.5 + c.phase;
        c.ring.rotation.y = time * 2.0;
      }

      const dx = playerPos.x - p.x;
      const dy = (playerPos.y + 0.95) - p.y;
      const dz = playerPos.z - p.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (magnetActive && distSq < magnetRangeSq && p.z < 3) {
        const pull = Math.min(1, dt * 12);
        p.x += dx * pull;
        p.y += dy * pull;
        p.z += dz * pull;
      } else {
        p.y = c.baseY + Math.sin(time * 4.5 + c.phase) * 0.14;
      }

      if (distSq <= collectRadiusSq) {
        if (onCollect) onCollect(p.x, p.y, p.z, c.isBonus);
        c.active = false;
        c.group.visible = false;
        this.active.splice(i, 1);
        continue;
      }

      if (p.z > 14) {
        c.active = false;
        c.group.visible = false;
        this.active.splice(i, 1);
      }
    }
  }

  dispose() {
    this.pool.forEach((c) => this.scene.remove(c.group));
    this.coreGeo.dispose();
    this.bonusGeo.dispose();
    this.ringGeo.dispose();
    this.coreMat.dispose();
    this.bonusMat.dispose();
    this.ringMat.dispose();
  }
}
