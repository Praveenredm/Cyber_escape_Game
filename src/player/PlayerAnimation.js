import * as THREE from 'three';

export class PlayerAnimation {
  constructor(parts) {
    this.parts = parts;
    this.phase = 0;
    this.crashTime = 0;
    this.isCrashed = false;
  }

  reset() {
    this.phase = 0;
    this.crashTime = 0;
    this.isCrashed = false;

    const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg } = this.parts;
    hips.position.set(0, 0.95, 0);
    hips.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    leftArm.rotation.set(0, 0, 0);
    rightArm.rotation.set(0, 0, 0);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
  }

  triggerCrash() {
    this.isCrashed = true;
    this.crashTime = 0;
  }

  update(dt, physics, { isPlaying, isGameOver, speedRatio, time }) {
    const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, packCore, antennaTip } = this.parts;
    const k = Math.min(1, dt * 15);

    // Subtle pulsing AI data core on the backpack
    if (packCore) {
      packCore.material.emissiveIntensity = 1.2 + Math.sin(time * 6.5) * 0.45;
    }
    if (antennaTip) {
      antennaTip.scale.setScalar(0.9 + Math.sin(time * 10) * 0.2);
    }

    if (isGameOver || this.isCrashed) {
      this.crashTime += dt;
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.35, Math.min(1, dt * 7));
      hips.rotation.x = THREE.MathUtils.lerp(hips.rotation.x, -1.15, Math.min(1, dt * 7));
      hips.rotation.z = THREE.MathUtils.lerp(hips.rotation.z, 0.28, Math.min(1, dt * 6));
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -1.2, Math.min(1, dt * 7));
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.7, Math.min(1, dt * 7));
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0.5, Math.min(1, dt * 7));
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -0.4, Math.min(1, dt * 7));
      return;
    }

    if (!isPlaying) {
      // Alert hero idle stance on the menu rooftop
      const breath = Math.sin(time * 2.2) * 0.03;
      hips.position.y = 0.95 + breath;
      hips.rotation.set(0, Math.sin(time * 0.7) * 0.08, 0);
      torso.rotation.set(0.08, 0, 0);
      head.rotation.set(-0.04, Math.sin(time * 1.1) * 0.14, 0);
      leftArm.rotation.set(0.18, 0, -0.14);
      rightArm.rotation.set(-0.22, 0, 0.14);
      leftLeg.rotation.set(-0.08, 0, -0.05);
      rightLeg.rotation.set(0.12, 0, 0.05);
      return;
    }

    // Bank torso slightly during lane switches
    const bankZ = THREE.MathUtils.clamp(-physics.lateralVelocity * 0.025, -0.34, 0.34);

    if (physics.isSliding) {
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.44, k);
      hips.rotation.x = THREE.MathUtils.lerp(hips.rotation.x, -0.95, k);
      hips.rotation.z = THREE.MathUtils.lerp(hips.rotation.z, bankZ * 0.5, k);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.18, k);
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0.65, k);

      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0.95, k);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0.2, k);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0.8, k);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.45, k);
      return;
    }

    if (!physics.isGrounded) {
      const rising = physics.verticalVelocity > 0;
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 1.0, k);
      hips.rotation.x = THREE.MathUtils.lerp(hips.rotation.x, rising ? 0.18 : 0.34, k);
      hips.rotation.z = THREE.MathUtils.lerp(hips.rotation.z, bankZ, k);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, rising ? 0.1 : 0.22, k);
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, rising ? -0.14 : 0.1, k);

      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, rising ? -0.7 : 0.35, k);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, rising ? 0.55 : -0.35, k);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, rising ? -0.95 : -0.4, k);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, rising ? -0.35 : -0.85, k);
      return;
    }

    // Grounded sprinting animation
    const runFreq = 12.5 + speedRatio * 7.5;
    this.phase += dt * runFreq;

    const swing = Math.sin(this.phase);
    const bounce = Math.abs(Math.cos(this.phase)) * 0.11;
    const landSquash = physics.landingTimer > 0 ? -0.22 * (physics.landingTimer / 0.16) : 0;

    hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.94 + bounce + landSquash, k);
    hips.rotation.x = THREE.MathUtils.lerp(hips.rotation.x, 0.14, k);
    hips.rotation.z = THREE.MathUtils.lerp(hips.rotation.z, bankZ, k);

    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.22 + speedRatio * 0.12, k);
    torso.rotation.y = Math.sin(this.phase) * 0.12;
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.18, k);

    leftLeg.rotation.x = swing * 0.92;
    rightLeg.rotation.x = -swing * 0.92;
    leftArm.rotation.x = -swing * 0.82;
    rightArm.rotation.x = swing * 0.82;
    leftArm.rotation.z = -0.16;
    rightArm.rotation.z = 0.16;
  }
}
