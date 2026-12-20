import * as THREE from 'three';
import { PLAYER_SKINS } from '../core/constants.js';
import { PlayerPhysics } from './PlayerPhysics.js';
import { PlayerAnimation } from './PlayerAnimation.js';
import { PlayerController } from './PlayerController.js';

export class Player {
  constructor(skinId = 'phantom') {
    this.group = new THREE.Group();
    this.modelRoot = new THREE.Group();
    this.group.add(this.modelRoot);

    this.physics = new PlayerPhysics();
    this.controller = new PlayerController(this.physics);
    this.parts = {};
    this.materials = {};
    this.currentSkin = skinId;

    this._buildModel(skinId);
    this.animation = new PlayerAnimation(this.parts);

    // Shield visual
    const shieldGeo = new THREE.IcosahedronGeometry(1.38, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.42
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.set(0, 1.05, 0);
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    const shieldInnerGeo = new THREE.SphereGeometry(1.26, 16, 12);
    const shieldInnerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    });
    this.shieldInner = new THREE.Mesh(shieldInnerGeo, shieldInnerMat);
    this.shieldMesh.add(this.shieldInner);

    // Magnet visual ring
    const magnetGeo = new THREE.TorusGeometry(1.25, 0.045, 8, 32);
    const magnetMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.7
    });
    this.magnetRing = new THREE.Mesh(magnetGeo, magnetMat);
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.position.set(0, 1.0, 0);
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    // Ground contact shadow blob
    const shadowGeo = new THREE.CircleGeometry(0.68, 18);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.03;
    this.group.add(this.contactShadow);

    this.colliderBox = new THREE.Box3();
    this._minVec = new THREE.Vector3();
    this._maxVec = new THREE.Vector3();
  }

  _buildModel(skinId) {
    const skin = PLAYER_SKINS.find((s) => s.id === skinId) || PLAYER_SKINS[0];

    this.materials.suit = new THREE.MeshStandardMaterial({
      color: skin.suitColor,
      roughness: 0.55,
      metalness: 0.25,
      flatShading: true
    });
    this.materials.dark = new THREE.MeshStandardMaterial({
      color: 0x0b0f19,
      roughness: 0.65,
      metalness: 0.35,
      flatShading: true
    });
    this.materials.accent = new THREE.MeshStandardMaterial({
      color: skin.accentColor,
      emissive: skin.accentColor,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.4,
      flatShading: true
    });
    this.materials.glow = new THREE.MeshStandardMaterial({
      color: skin.glowColor,
      emissive: skin.glowColor,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.1
    });
    this.materials.visor = new THREE.MeshStandardMaterial({
      color: skin.visorColor,
      emissive: skin.visorColor,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.6
    });

    const hips = new THREE.Group();
    hips.position.set(0, 0.95, 0);
    this.modelRoot.add(hips);

    // Belt / pelvis
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.28), this.materials.dark);
    pelvis.castShadow = true;
    hips.add(pelvis);

    const beltStrip = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.3), this.materials.accent);
    beltStrip.position.y = 0.04;
    hips.add(beltStrip);

    // Torso (cyber jacket)
    const torso = new THREE.Group();
    torso.position.set(0, 0.12, 0);
    hips.add(torso);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.34), this.materials.suit);
    chest.position.y = 0.28;
    chest.castShadow = true;
    torso.add(chest);

    // Shoulder pads
    const padGeo = new THREE.BoxGeometry(0.18, 0.14, 0.32);
    const padL = new THREE.Mesh(padGeo, this.materials.dark);
    padL.position.set(-0.34, 0.48, 0);
    padL.castShadow = true;
    torso.add(padL);
    const padR = new THREE.Mesh(padGeo, this.materials.dark);
    padR.position.set(0.34, 0.48, 0);
    padR.castShadow = true;
    torso.add(padR);

    // Glowing jacket collar
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.3), this.materials.dark);
    collar.position.set(0, 0.59, 0.01);
    torso.add(collar);
    const collarTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.32), this.materials.accent);
    collarTrim.position.set(0, 0.62, 0.01);
    torso.add(collarTrim);

    // AI Data Core Backpack (prominent from third-person view!)
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.22), this.materials.dark);
    pack.position.set(0, 0.31, 0.24);
    pack.castShadow = true;
    torso.add(pack);

    const packCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.08), this.materials.glow);
    packCore.position.set(0, 0.31, 0.35);
    torso.add(packCore);

    const packBarL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.06), this.materials.accent);
    packBarL.position.set(-0.15, 0.31, 0.34);
    torso.add(packBarL);
    const packBarR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.06), this.materials.accent);
    packBarR.position.set(0.15, 0.31, 0.34);
    torso.add(packBarR);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.28, 6), this.materials.dark);
    antenna.position.set(0.14, 0.64, 0.26);
    torso.add(antenna);
    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), this.materials.glow);
    antennaTip.position.set(0.14, 0.79, 0.26);
    torso.add(antennaTip);

    // Head
    const head = new THREE.Group();
    head.position.set(0, 0.68, 0);
    torso.add(head);

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.38), this.materials.suit);
    helmet.position.y = 0.16;
    helmet.castShadow = true;
    head.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.12), this.materials.visor);
    visor.position.set(0, 0.17, -0.17);
    head.add(visor);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.4), this.materials.accent);
    crest.position.set(0, 0.35, 0.01);
    head.add(crest);

    // Arms
    const buildArm = (side) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.38, 0.46, 0);
      torso.add(armPivot);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.32, 0.15), this.materials.suit);
      upper.position.y = -0.14;
      upper.castShadow = true;
      armPivot.add(upper);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.13), this.materials.dark);
      lower.position.set(0, -0.4, -0.02);
      lower.castShadow = true;
      armPivot.add(lower);

      const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.14), this.materials.accent);
      wrist.position.set(0, -0.48, -0.02);
      armPivot.add(wrist);

      return armPivot;
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Legs
    const buildLeg = (side) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.15, -0.06, 0);
      hips.add(legPivot);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.44, 0.2), this.materials.suit);
      thigh.position.y = -0.2;
      thigh.castShadow = true;
      legPivot.add(thigh);

      const knee = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.22), this.materials.dark);
      knee.position.set(0, -0.44, -0.02);
      legPivot.add(knee);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.17), this.materials.dark);
      shin.position.y = -0.62;
      shin.castShadow = true;
      legPivot.add(shin);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.32), this.materials.suit);
      shoe.position.set(0, -0.82, -0.06);
      shoe.castShadow = true;
      legPivot.add(shoe);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.33), this.materials.accent);
      sole.position.set(0, -0.88, -0.06);
      legPivot.add(sole);

      return legPivot;
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    this.parts = {
      hips,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      packCore,
      antennaTip
    };
  }

  setSkin(skinId) {
    if (this.currentSkin === skinId) return;
    this.currentSkin = skinId;
    const skin = PLAYER_SKINS.find((s) => s.id === skinId) || PLAYER_SKINS[0];
    this.materials.suit.color.setHex(skin.suitColor);
    this.materials.accent.color.setHex(skin.accentColor);
    this.materials.accent.emissive.setHex(skin.accentColor);
    this.materials.glow.color.setHex(skin.glowColor);
    this.materials.glow.emissive.setHex(skin.glowColor);
    this.materials.visor.color.setHex(skin.visorColor);
    this.materials.visor.emissive.setHex(skin.visorColor);
  }

  setPowerUpVisuals({ shield, magnet }) {
    this.shieldMesh.visible = Boolean(shield);
    this.magnetRing.visible = Boolean(magnet);
  }

  triggerCrash() {
    this.animation.triggerCrash();
  }

  reset() {
    this.physics.reset();
    this.controller.reset();
    this.animation.reset();
    this.group.position.set(0, 0, 0);
    this.modelRoot.rotation.set(0, 0, 0);
    this.shieldMesh.visible = false;
    this.magnetRing.visible = false;
    this.contactShadow.visible = true;
    this.contactShadow.scale.set(1, 1, 1);
  }

  update(dt, { isPlaying, isGameOver, speedRatio, hasGround, groundY, time }) {
    if (isGameOver) {
      this.animation.update(dt, this.physics, {
        isPlaying: false,
        isGameOver: true,
        speedRatio: 0,
        time
      });
      return;
    }

    if (!isPlaying) {
      this.group.position.set(0, 0, 0);
      this.animation.update(dt, this.physics, {
        isPlaying: false,
        isGameOver: false,
        speedRatio: 0,
        time
      });
      return;
    }

    this.controller.update(dt);
    const events = this.physics.update(dt, groundY, hasGround);

    this.group.position.copy(this.physics.position);

    // Update contact shadow
    const heightAboveGround = Math.max(0, this.physics.position.y - groundY);
    this.contactShadow.visible = hasGround && heightAboveGround < 6;
    if (this.contactShadow.visible) {
      const s = Math.max(0.35, 1 - heightAboveGround * 0.14);
      this.contactShadow.position.y = groundY - this.physics.position.y + 0.035;
      this.contactShadow.scale.set(s, s, s);
      this.contactShadow.material.opacity = Math.max(0.1, 0.45 * s);
    }

    // Power-up visuals animation
    if (this.shieldMesh.visible) {
      this.shieldMesh.rotation.y += dt * 1.8;
      this.shieldMesh.rotation.x += dt * 0.9;
      const pulse = 1 + Math.sin(time * 8) * 0.04;
      this.shieldMesh.scale.set(pulse, pulse, pulse);
    }
    if (this.magnetRing.visible) {
      this.magnetRing.rotation.z += dt * 4.5;
      const pulse = 1 + Math.sin(time * 10) * 0.08;
      this.magnetRing.scale.set(pulse, pulse, 1);
    }

    this.animation.update(dt, this.physics, {
      isPlaying: true,
      isGameOver: false,
      speedRatio,
      time
    });

    return events;
  }

  getColliderBox() {
    const p = this.physics.position;
    const halfW = this.physics.colliderHalfWidth;
    const halfD = this.physics.colliderHalfDepth;
    const h = this.physics.colliderHeight;

    this._minVec.set(p.x - halfW, p.y + 0.05, p.z - halfD);
    this._maxVec.set(p.x + halfW, p.y + h, p.z + halfD);
    this.colliderBox.set(this._minVec, this._maxVec);
    return this.colliderBox;
  }

  getPosition() {
    return this.physics.position;
  }

  dispose() {
    Object.values(this.materials).forEach((m) => m.dispose());
    this.shieldMesh.geometry.dispose();
    this.shieldMesh.material.dispose();
    this.shieldInner.geometry.dispose();
    this.shieldInner.material.dispose();
    this.magnetRing.geometry.dispose();
    this.magnetRing.material.dispose();
    this.contactShadow.geometry.dispose();
    this.contactShadow.material.dispose();
  }
}
