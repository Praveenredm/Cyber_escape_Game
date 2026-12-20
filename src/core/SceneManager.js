import * as THREE from 'three';

export class SceneManager {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x080b14);
    this.scene.fog = new THREE.FogExp2(0x0a0e1a, 0.0085);
  }

  add(obj) {
    this.scene.add(obj);
  }

  remove(obj) {
    this.scene.remove(obj);
  }

  setAtmosphere(bgColorHex, fogColorHex, fogDensity = 0.0085) {
    this.scene.background.setHex(bgColorHex);
    this.scene.fog.color.setHex(fogColorHex);
    this.scene.fog.density = fogDensity;
  }

  lerpAtmosphere(targetColor, fogDensity, alpha) {
    this.scene.background.lerp(targetColor, alpha);
    this.scene.fog.color.lerp(targetColor, alpha);
    this.scene.fog.density += (fogDensity - this.scene.fog.density) * alpha;
  }

  dispose() {
    this.scene.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        } else {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
        }
      }
    });
  }
}
