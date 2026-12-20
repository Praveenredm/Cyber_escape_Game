import * as THREE from 'three';

export class Camera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.2,
      360
    );

    this.baseDistance = 8.4;
    this.baseHeight = 4.2;
    this.lookAhead = 14;
    this.sensitivity = 1.0;

    this._currentPos = new THREE.Vector3(0, this.baseHeight, this.baseDistance);
    this._currentLook = new THREE.Vector3(0, 1.8, -this.lookAhead);
    this._targetPos = new THREE.Vector3();
    this._targetLook = new THREE.Vector3();

    this._shakeIntensity = 0;
    this._shakeDecay = 4.5;
    this._roll = 0;
    this._fovTarget = 62;
    this._menuAngle = 0;
    this._elapsed = 0;

    this.camera.position.copy(this._currentPos);
    this.camera.lookAt(this._currentLook);
  }

  setDistance(dist) {
    this.baseDistance = Math.max(6.2, Math.min(12, dist));
  }

  setSensitivity(val) {
    this.sensitivity = Math.max(0.5, Math.min(2.0, val));
  }

  shake(amount = 0.45) {
    this._shakeIntensity = Math.min(1.1, Math.max(this._shakeIntensity, amount));
  }

  reset(playerPos) {
    const px = playerPos ? playerPos.x : 0;
    const py = playerPos ? playerPos.y : 0;
    this._currentPos.set(px * 0.65, py + this.baseHeight, this.baseDistance);
    this._currentLook.set(px * 0.5, py + 1.8, -this.lookAhead);
    this._roll = 0;
    this._shakeIntensity = 0;
    this._fovTarget = 62;
    this.camera.fov = 62;
    this.camera.rotation.z = 0;
    this.camera.updateProjectionMatrix();
  }

  updateMenu(dt, playerPos) {
    this._menuAngle += dt * 0.22;
    const sway = Math.sin(this._menuAngle) * 3.4;
    const bob = Math.cos(this._menuAngle * 1.3) * 0.35;

    this._targetPos.set(
      playerPos.x + sway + 1.5,
      playerPos.y + 3.2 + bob,
      playerPos.z + 6.8
    );
    this._targetLook.set(playerPos.x, playerPos.y + 1.6, playerPos.z - 8);

    const k = Math.min(1, dt * 3.0);
    this._currentPos.lerp(this._targetPos, k);
    this._currentLook.lerp(this._targetLook, k);

    this.camera.position.copy(this._currentPos);
    this.camera.lookAt(this._currentLook);
    this.camera.rotation.z = THREE.MathUtils.lerp(this.camera.rotation.z, -sway * 0.012, k);

    if (Math.abs(this.camera.fov - 58) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 58, k);
      this.camera.updateProjectionMatrix();
    }
  }

  updatePlay(dt, playerPos, lateralVel, isSliding, speedRatio, slowMoActive) {
    this._elapsed += dt;

    // Slight responsive FOV boost with speed & slow-mo focus
    this._fovTarget = slowMoActive ? 54 : 62 + speedRatio * 12;
    if (Math.abs(this.camera.fov - this._fovTarget) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this._fovTarget, Math.min(1, dt * 5));
      this.camera.updateProjectionMatrix();
    }

    const slideOffset = isSliding ? -0.85 : 0;
    const followX = playerPos.x * (0.62 + 0.14 * this.sensitivity);
    const heightY = this.baseHeight + Math.max(-0.5, playerPos.y * 0.55) + slideOffset;
    const distZ = this.baseDistance + speedRatio * 1.1;

    this._targetPos.set(followX, heightY, playerPos.z + distZ);
    this._targetLook.set(
      playerPos.x * 0.42,
      Math.max(0.6, playerPos.y * 0.45) + 1.7 + slideOffset * 0.35,
      playerPos.z - this.lookAhead
    );

    const smoothPos = Math.min(1, dt * (7.5 + this.sensitivity * 2.5));
    const smoothLook = Math.min(1, dt * 10);
    this._currentPos.lerp(this._targetPos, smoothPos);
    this._currentLook.lerp(this._targetLook, smoothLook);

    // Subtle camera tilt on lane switching
    const targetRoll = THREE.MathUtils.clamp(-lateralVel * 0.008 * this.sensitivity, -0.09, 0.09);
    this._roll = THREE.MathUtils.lerp(this._roll, targetRoll, Math.min(1, dt * 9));

    // Apply collision / landing shake
    let sx = 0;
    let sy = 0;
    if (this._shakeIntensity > 0.001) {
      sx = (Math.random() - 0.5) * 2 * this._shakeIntensity;
      sy = (Math.random() - 0.5) * 2 * this._shakeIntensity;
      this._shakeIntensity = Math.max(0, this._shakeIntensity - this._shakeDecay * dt);
    }

    // Subtle sprint bob when near ground
    const bob = playerPos.y < 0.08 && !isSliding ? Math.sin(this._elapsed * 16) * 0.04 : 0;

    this.camera.position.set(this._currentPos.x + sx, this._currentPos.y + sy + bob, this._currentPos.z);
    this.camera.lookAt(this._currentLook.x + sx * 0.3, this._currentLook.y + sy * 0.3, this._currentLook.z);
    this.camera.rotation.z += this._roll;
  }

  updateGameOver(dt, playerPos) {
    this._menuAngle += dt * 0.45;
    const radius = 7.8;
    this._targetPos.set(
      playerPos.x + Math.sin(this._menuAngle) * radius,
      Math.max(2.6, playerPos.y + 4.4),
      playerPos.z + Math.cos(this._menuAngle) * radius
    );
    this._targetLook.set(playerPos.x, Math.max(0.4, playerPos.y + 1.0), playerPos.z - 1);

    const k = Math.min(1, dt * 2.5);
    this._currentPos.lerp(this._targetPos, k);
    this._currentLook.lerp(this._targetLook, k);
    this.camera.position.copy(this._currentPos);
    this.camera.lookAt(this._currentLook);
  }
}
