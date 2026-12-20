import * as THREE from 'three';
import { DISTRICTS } from '../core/constants.js';

export class Environment {
  constructor(sceneManager, lighting) {
    this.sceneManager = sceneManager;
    this.scene = sceneManager.scene;
    this.lighting = lighting;

    this.currentDistrict = DISTRICTS[0];
    this.currentDistrictIndex = 0;
    this._targetFogColor = new THREE.Color(DISTRICTS[0].fogColor);
    this._slowMoTint = new THREE.Color(0x091a2e);

    this._createSkyDome();
    this._createSunMoon();
    this._createAmbientParticles();
  }

  _createSkyDome() {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#05070f');
    grad.addColorStop(0.45, '#0c1326');
    grad.addColorStop(0.75, '#1d1436');
    grad.addColorStop(0.92, '#3a1d3d');
    grad.addColorStop(1.0, '#fca311');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._skyTex = tex;

    const geo = new THREE.SphereGeometry(280, 16, 12);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    });
    this.skyDome = new THREE.Mesh(geo, mat);
    this.scene.add(this.skyDome);
  }

  _createSunMoon() {
    // Iconic synthwave/cyberpunk low sun disk on the horizon
    const geo = new THREE.CircleGeometry(28, 32);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#ffe066');
    grad.addColorStop(0.5, '#fca311');
    grad.addColorStop(0.85, '#c026d3');
    grad.addColorStop(1, '#581c87');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();

    // Horizontal scan cutouts for retro-futuristic flair
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = 135; y < 256; y += 16) {
      const h = (y - 125) * 0.065;
      ctx.fillRect(0, y, 256, Math.max(2, h));
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._sunTex = tex;

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      fog: false,
      depthWrite: false
    });
    this.horizonSun = new THREE.Mesh(geo, mat);
    this.horizonSun.position.set(0, 24, -220);
    this.scene.add(this.horizonSun);

    // Subtle glowing halo ring
    const haloGeo = new THREE.RingGeometry(29, 44, 32);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfca311,
      transparent: true,
      opacity: 0.14,
      fog: false,
      depthWrite: false
    });
    this.sunHalo = new THREE.Mesh(haloGeo, haloMat);
    this.sunHalo.position.set(0, 24, -222);
    this.scene.add(this.sunHalo);
  }

  _createAmbientParticles() {
    this.particleCount = 160;
    const positions = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 16 + 0.5;
      positions[i * 3 + 2] = -Math.random() * 110 + 12;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfca311,
      size: 0.18,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.ambientPoints = new THREE.Points(geo, mat);
    this.scene.add(this.ambientPoints);
  }

  getDistrictForDistance(distance) {
    // Cycle districts smoothly every ~2400m so long runs stay visually varied
    const cycleDist = distance % 2400;
    let idx = 0;
    for (let i = DISTRICTS.length - 1; i >= 0; i--) {
      if (cycleDist >= DISTRICTS[i].startDist) {
        idx = i;
        break;
      }
    }
    return { index: idx, district: DISTRICTS[idx] };
  }

  reset() {
    this.currentDistrictIndex = 0;
    this.currentDistrict = DISTRICTS[0];
    this._targetFogColor.setHex(DISTRICTS[0].fogColor);
    this.sceneManager.setAtmosphere(DISTRICTS[0].fogColor, DISTRICTS[0].fogColor, 0.0085);
    this.lighting.setDistrictTarget(DISTRICTS[0]);
    this.ambientPoints.material.color.setHex(DISTRICTS[0].accentPrimary);
  }

  update(dt, distance, speed, slowMoActive) {
    const { index, district } = this.getDistrictForDistance(distance);
    let districtChanged = false;
    if (index !== this.currentDistrictIndex) {
      this.currentDistrictIndex = index;
      this.currentDistrict = district;
      this._targetFogColor.setHex(district.fogColor);
      this.lighting.setDistrictTarget(district);
      this.ambientPoints.material.color.setHex(district.accentPrimary);
      this.sunHalo.material.color.setHex(district.accentPrimary);
      districtChanged = true;
    }

    const fogTarget = slowMoActive ? this._slowMoTint : this._targetFogColor;
    const fogDensity = slowMoActive ? 0.011 : 0.0082;
    this.sceneManager.lerpAtmosphere(fogTarget, fogDensity, Math.min(1, dt * 1.4));

    // Drift ambient particles past the runner
    const pos = this.ambientPoints.geometry.attributes.position.array;
    const moveZ = (speed * 0.65 + 4) * dt;
    for (let i = 0; i < this.particleCount; i++) {
      const idx = i * 3;
      pos[idx + 2] += moveZ;
      pos[idx + 1] += Math.sin(distance * 0.04 + i) * dt * 0.3;
      if (pos[idx + 2] > 14) {
        pos[idx + 2] = -95 - Math.random() * 20;
        pos[idx] = (Math.random() - 0.5) * 44;
        pos[idx + 1] = Math.random() * 14 + 0.5;
      }
    }
    this.ambientPoints.geometry.attributes.position.needsUpdate = true;

    return districtChanged ? district : null;
  }

  dispose() {
    this._skyTex.dispose();
    this._sunTex.dispose();
    this.skyDome.geometry.dispose();
    this.skyDome.material.dispose();
    this.horizonSun.geometry.dispose();
    this.horizonSun.material.dispose();
    this.sunHalo.geometry.dispose();
    this.sunHalo.material.dispose();
    this.ambientPoints.geometry.dispose();
    this.ambientPoints.material.dispose();
  }
}
