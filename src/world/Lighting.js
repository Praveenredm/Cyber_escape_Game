import * as THREE from 'three';

export class Lighting {
  constructor(scene) {
    this.scene = scene;

    // Soft ambient sky/ground fill
    this.hemi = new THREE.HemisphereLight(0x4b5c99, 0x10131e, 0.85);
    this.hemi.position.set(0, 40, 0);
    this.scene.add(this.hemi);

    // Key warm moonlight / sunset rim
    this.keyLight = new THREE.DirectionalLight(0xffd194, 1.35);
    this.keyLight.position.set(16, 28, 12);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 75;
    const d = 18;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    // Cool neon purple rim light from ahead-left
    this.rimLight = new THREE.DirectionalLight(0xa855f7, 0.85);
    this.rimLight.position.set(-18, 14, -22);
    this.scene.add(this.rimLight);

    // Subtle player-follow accent light (only 1 dynamic point light for performance)
    this.accentLight = new THREE.PointLight(0xfca311, 2.2, 22, 1.6);
    this.accentLight.position.set(0, 3.6, 2);
    this.scene.add(this.accentLight);

    this._targetAmbient = new THREE.Color(0x2d3561);
    this._targetDir = new THREE.Color(0xffd194);
    this._targetRim = new THREE.Color(0xa855f7);
    this._targetAccent = new THREE.Color(0xfca311);
  }

  setDistrictTarget(district) {
    this._targetAmbient.setHex(district.ambientColor);
    this._targetDir.setHex(district.dirColor);
    this._targetRim.setHex(district.accentSecondary);
    this._targetAccent.setHex(district.accentPrimary);
  }

  setShadowEnabled(enabled) {
    this.keyLight.castShadow = enabled;
  }

  update(dt, playerX) {
    const a = Math.min(1, dt * 1.4);
    this.hemi.color.lerp(this._targetAmbient, a);
    this.keyLight.color.lerp(this._targetDir, a);
    this.rimLight.color.lerp(this._targetRim, a);
    this.accentLight.color.lerp(this._targetAccent, a);

    // Keep accent light tracking player smoothly
    this.accentLight.position.x = THREE.MathUtils.lerp(this.accentLight.position.x, playerX, Math.min(1, dt * 6));
  }

  dispose() {
    this.scene.remove(this.hemi);
    this.scene.remove(this.keyLight);
    this.scene.remove(this.rimLight);
    this.scene.remove(this.accentLight);
  }
}
