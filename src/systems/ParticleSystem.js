import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene, maxParticles = 240) {
    this.scene = scene;
    this.max = maxParticles;
    this.cursor = 0;

    this.positions = new Float32Array(this.max * 3);
    this.colors = new Float32Array(this.max * 3);
    this.velocities = new Float32Array(this.max * 3);
    this.life = new Float32Array(this.max);
    this.maxLife = new Float32Array(this.max);

    for (let i = 0; i < this.max; i++) {
      this.positions[i * 3 + 1] = -999;
      this.life[i] = 0;
      this.maxLife[i] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.32,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this._color = new THREE.Color();
  }

  emit(x, y, z, colorHex = 0xfca311, count = 12, speed = 5.5, lifeSec = 0.48) {
    this._color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const i3 = idx * 3;

      this.positions[i3] = x + (Math.random() - 0.5) * 0.25;
      this.positions[i3 + 1] = y + (Math.random() - 0.5) * 0.25;
      this.positions[i3 + 2] = z + (Math.random() - 0.5) * 0.25;

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.25) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.85);
      this.velocities[i3] = Math.cos(theta) * Math.cos(phi) * spd;
      this.velocities[i3 + 1] = Math.abs(Math.sin(phi) * spd) + 1.5;
      this.velocities[i3 + 2] = Math.sin(theta) * Math.cos(phi) * spd;

      this.colors[i3] = this._color.r;
      this.colors[i3 + 1] = this._color.g;
      this.colors[i3 + 2] = this._color.b;

      this.life[idx] = lifeSec * (0.7 + Math.random() * 0.5);
      this.maxLife[idx] = this.life[idx];
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  reset() {
    for (let i = 0; i < this.max; i++) {
      this.life[i] = 0;
      this.positions[i * 3 + 1] = -999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }

  update(dt, worldSpeed) {
    let dirty = false;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      dirty = true;
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0) {
        this.positions[i3 + 1] = -999;
        continue;
      }
      this.velocities[i3 + 1] -= 14 * dt;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += (this.velocities[i3 + 2] + worldSpeed * 0.35) * dt;
    }
    if (dirty) {
      this.points.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.scene.remove(this.points);
  }
}
