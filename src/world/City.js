import * as THREE from 'three';

function createWindowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c1222';
  ctx.fillRect(0, 0, 128, 256);

  const cols = 8;
  const rows = 24;
  const cw = 128 / cols;
  const ch = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rnd = Math.random();
      if (rnd > 0.55) {
        if (rnd > 0.92) ctx.fillStyle = '#fca311';
        else if (rnd > 0.84) ctx.fillStyle = '#a855f7';
        else if (rnd > 0.78) ctx.fillStyle = '#38bdf8';
        else ctx.fillStyle = '#3b4f78';
        ctx.fillRect(c * cw + 3, r * ch + 2, cw - 6, ch - 5);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createHoloTexture(title, subtitle, accentHex = '#fca311', secondaryHex = '#a855f7') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Translucent dark cyber panel
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, 'rgba(8, 11, 20, 0.92)');
  grad.addColorStop(1, 'rgba(20, 33, 61, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Border frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.strokeStyle = secondaryHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 212);

  // Corner accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(22, 22, 110, 10);

  // Title text
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px Orbitron, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 114);

  // Subtitle
  ctx.fillStyle = accentHex;
  ctx.font = '700 28px Rajdhani, sans-serif';
  ctx.fillText(subtitle, 256, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class City {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.windowTex = createWindowTexture();
    this.holoTextures = [
      createHoloTexture('NEXUS AI', 'SYSTEMS ONLINE // 2099', '#fca311', '#a855f7'),
      createHoloTexture('CYBER ESCAPE', 'HIGH SECURITY SECTOR', '#a855f7', '#38bdf8'),
      createHoloTexture('DATA CORE', 'UNAUTHORIZED ACCESS', '#00f5d4', '#a855f7'),
      createHoloTexture('ORBITAL', 'DRONE PATROL ACTIVE', '#ff5a1f', '#fca311')
    ];

    this._buildInstancedSkyline();
    this._buildLowPolyClouds();
    this._buildTrafficStreaks();
  }

  _buildInstancedSkyline() {
    this.buildingCount = 120;
    this.buildingData = [];
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.windowTex,
      emissive: 0xffffff,
      emissiveMap: this.windowTex,
      emissiveIntensity: 0.55,
      roughness: 0.72,
      metalness: 0.25,
      flatShading: true
    });

    this.buildingsMesh = new THREE.InstancedMesh(geo, mat, this.buildingCount);
    this.buildingsMesh.frustumCulled = false;

    const crownGeo = new THREE.BoxGeometry(1, 0.04, 1);
    const crownMat = new THREE.MeshBasicMaterial({ color: 0xfca311 });
    this.crownsMesh = new THREE.InstancedMesh(crownGeo, crownMat, this.buildingCount);
    this.crownsMesh.frustumCulled = false;

    this._dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const crownColor = new THREE.Color();

    for (let i = 0; i < this.buildingCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const laneDist = 15 + Math.random() * 52;
      const x = side * laneDist;
      const w = 6 + Math.random() * 14;
      const d = 6 + Math.random() * 14;
      const h = 24 + Math.random() * 88;
      const z = -i * 2.1 + 25;

      this.buildingData.push({ x, w, d, h, z, baseY: -36 });

      // Tinted facade color
      const shade = 0.35 + Math.random() * 0.45;
      color.setRGB(shade * 0.65, shade * 0.72, shade * 1.1);
      this.buildingsMesh.setColorAt(i, color);

      // Crown neon strip color
      const rnd = Math.random();
      if (rnd > 0.65) crownColor.setHex(0xfca311);
      else if (rnd > 0.32) crownColor.setHex(0xa855f7);
      else crownColor.setHex(0x38bdf8);
      this.crownsMesh.setColorAt(i, crownColor);
    }

    this.buildingsMesh.instanceColor.needsUpdate = true;
    this.crownsMesh.instanceColor.needsUpdate = true;
    this._syncBuildings();

    this.group.add(this.buildingsMesh);
    this.group.add(this.crownsMesh);
  }

  _syncBuildings() {
    for (let i = 0; i < this.buildingCount; i++) {
      const b = this.buildingData[i];
      this._dummy.position.set(b.x, b.baseY + b.h * 0.5, b.z);
      this._dummy.scale.set(b.w, b.h, b.d);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.buildingsMesh.setMatrixAt(i, this._dummy.matrix);

      this._dummy.position.set(b.x, b.baseY + b.h + 0.12, b.z);
      this._dummy.scale.set(b.w * 0.96, 1, b.d * 0.96);
      this._dummy.updateMatrix();
      this.crownsMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.buildingsMesh.instanceMatrix.needsUpdate = true;
    this.crownsMesh.instanceMatrix.needsUpdate = true;
  }

  _buildLowPolyClouds() {
    this.cloudCount = 16;
    this.cloudData = [];
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x1a1e38,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    this.cloudsMesh = new THREE.InstancedMesh(geo, mat, this.cloudCount);
    this.cloudsMesh.frustumCulled = false;

    for (let i = 0; i < this.cloudCount; i++) {
      this.cloudData.push({
        x: (Math.random() - 0.5) * 140,
        y: 34 + Math.random() * 24,
        z: -Math.random() * 220,
        sx: 10 + Math.random() * 14,
        sy: 2.2 + Math.random() * 3,
        sz: 6 + Math.random() * 10,
        speed: 1.5 + Math.random() * 3
      });
    }
    this.group.add(this.cloudsMesh);
  }

  _buildTrafficStreaks() {
    this.trafficCount = 30;
    this.trafficData = [];
    const geo = new THREE.BoxGeometry(0.28, 0.18, 4.6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.trafficMesh = new THREE.InstancedMesh(geo, mat, this.trafficCount);
    this.trafficMesh.frustumCulled = false;

    const c = new THREE.Color();
    for (let i = 0; i < this.trafficCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const forward = Math.random() > 0.45 ? 1 : -1;
      this.trafficData.push({
        x: side * (12 + Math.random() * 28),
        y: -8 + Math.random() * 26,
        z: -Math.random() * 200 + 20,
        speed: forward * (22 + Math.random() * 26)
      });
      c.setHex(forward > 0 ? 0xff4757 : 0xfca311);
      this.trafficMesh.setColorAt(i, c);
    }
    this.trafficMesh.instanceColor.needsUpdate = true;
    this.group.add(this.trafficMesh);
  }

  getRandomHoloTexture() {
    return this.holoTextures[Math.floor(Math.random() * this.holoTextures.length)];
  }

  update(dt, worldSpeed) {
    // Move distant skyline for rich parallax
    const parallax = worldSpeed * 0.42;
    let moved = false;
    for (let i = 0; i < this.buildingCount; i++) {
      const b = this.buildingData[i];
      b.z += parallax * dt;
      if (b.z > 32) {
        b.z -= this.buildingCount * 2.1;
        const side = i % 2 === 0 ? -1 : 1;
        b.x = side * (15 + Math.random() * 52);
        b.h = 24 + Math.random() * 88;
      }
      moved = true;
    }
    if (moved) {
      this._syncBuildings();
    }

    // Move clouds
    for (let i = 0; i < this.cloudCount; i++) {
      const cl = this.cloudData[i];
      cl.z += (cl.speed + worldSpeed * 0.12) * dt;
      cl.x += Math.sin(cl.z * 0.01) * dt * 0.5;
      if (cl.z > 40) {
        cl.z = -220;
        cl.x = (Math.random() - 0.5) * 140;
      }
      this._dummy.position.set(cl.x, cl.y, cl.z);
      this._dummy.scale.set(cl.sx, cl.sy, cl.sz);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.cloudsMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.cloudsMesh.instanceMatrix.needsUpdate = true;

    // Move flying traffic streaks
    for (let i = 0; i < this.trafficCount; i++) {
      const t = this.trafficData[i];
      t.z += (t.speed + worldSpeed * 0.4) * dt;
      if (t.z > 45) t.z = -200;
      if (t.z < -210) t.z = 35;
      this._dummy.position.set(t.x, t.y, t.z);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.trafficMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.trafficMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.windowTex.dispose();
    this.holoTextures.forEach((t) => t.dispose());
    this.buildingsMesh.geometry.dispose();
    this.buildingsMesh.material.dispose();
    this.crownsMesh.geometry.dispose();
    this.crownsMesh.material.dispose();
    this.cloudsMesh.geometry.dispose();
    this.cloudsMesh.material.dispose();
    this.trafficMesh.geometry.dispose();
    this.trafficMesh.material.dispose();
    this.scene.remove(this.group);
  }
}
