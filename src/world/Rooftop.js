import * as THREE from 'three';
import { SEGMENT_LENGTH, TRACK_WIDTH } from '../core/constants.js';

export class RooftopSharedAssets {
  constructor() {
    this.deckGeo = new THREE.BoxGeometry(TRACK_WIDTH, 1.2, SEGMENT_LENGTH);
    this.bodyGeo = new THREE.BoxGeometry(TRACK_WIDTH - 0.5, 22, SEGMENT_LENGTH - 0.8);
    this.curbGeo = new THREE.BoxGeometry(0.45, 0.42, SEGMENT_LENGTH);
    this.stripGeo = new THREE.BoxGeometry(0.14, 0.06, SEGMENT_LENGTH - 0.4);
    this.edgeWarnGeo = new THREE.BoxGeometry(TRACK_WIDTH, 0.1, 0.7);
    this.laneDashGeo = new THREE.BoxGeometry(0.1, 0.04, 2.2);
    this.acGeo = new THREE.BoxGeometry(1.5, 1.1, 1.5);
    this.pipeGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.6, 6);
    this.billboardFrameGeo = new THREE.BoxGeometry(5.6, 2.9, 0.28);
    this.billboardFaceGeo = new THREE.PlaneGeometry(5.2, 2.55);
    this.pillarGeo = new THREE.BoxGeometry(0.32, 3.8, 0.32);

    this.deckMat = new THREE.MeshStandardMaterial({
      color: 0x14213d,
      roughness: 0.72,
      metalness: 0.28,
      flatShading: true
    });
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0c1324,
      roughness: 0.88,
      metalness: 0.2,
      flatShading: true
    });
    this.curbMat = new THREE.MeshStandardMaterial({
      color: 0x1f2f54,
      roughness: 0.6,
      metalness: 0.4,
      flatShading: true
    });
    this.primaryStripMat = new THREE.MeshBasicMaterial({ color: 0xfca311 });
    this.secondaryStripMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    this.dashMat = new THREE.MeshBasicMaterial({
      color: 0x3b4d75,
      transparent: true,
      opacity: 0.55
    });
    this.warnMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c });
    this.propMat = new THREE.MeshStandardMaterial({
      color: 0x1c2538,
      roughness: 0.7,
      metalness: 0.35,
      flatShading: true
    });
  }

  applyDistrict(district) {
    this.deckMat.color.setHex(district.roofColor);
    this.curbMat.color.setHex(district.roofTrim);
    this.primaryStripMat.color.setHex(district.accentPrimary);
    this.secondaryStripMat.color.setHex(district.accentSecondary);
  }

  dispose() {
    [
      this.deckGeo, this.bodyGeo, this.curbGeo, this.stripGeo,
      this.edgeWarnGeo, this.laneDashGeo, this.acGeo, this.pipeGeo,
      this.billboardFrameGeo, this.billboardFaceGeo, this.pillarGeo
    ].forEach((g) => g.dispose());
    [
      this.deckMat, this.bodyMat, this.curbMat, this.primaryStripMat,
      this.secondaryStripMat, this.dashMat, this.warnMat, this.propMat
    ].forEach((m) => m.dispose());
  }
}

export class Rooftop {
  constructor(assets, holoTextures) {
    this.assets = assets;
    this.holoTextures = holoTextures;
    this.group = new THREE.Group();
    this.active = false;
    this.isGap = false;
    this.length = SEGMENT_LENGTH;
    this.zStart = 0; // front edge closest to player (+Z)
    this.zEnd = 0;   // far edge (-Z)

    this.solidGroup = new THREE.Group();
    this.group.add(this.solidGroup);

    // Main deck (top surface sits cleanly at Y = 0)
    const deck = new THREE.Mesh(assets.deckGeo, assets.deckMat);
    deck.position.y = -0.6;
    deck.receiveShadow = true;
    this.solidGroup.add(deck);

    // Under-rooftop skyscraper shaft
    const body = new THREE.Mesh(assets.bodyGeo, assets.bodyMat);
    body.position.y = -12.2;
    this.solidGroup.add(body);

    // Side parapet curbs
    const curbL = new THREE.Mesh(assets.curbGeo, assets.curbMat);
    curbL.position.set(-TRACK_WIDTH / 2 + 0.22, 0.21, 0);
    curbL.receiveShadow = true;
    this.solidGroup.add(curbL);

    const curbR = new THREE.Mesh(assets.curbGeo, assets.curbMat);
    curbR.position.set(TRACK_WIDTH / 2 - 0.22, 0.21, 0);
    curbR.receiveShadow = true;
    this.solidGroup.add(curbR);

    // Glowing neon guide rails along curbs
    const stripL = new THREE.Mesh(assets.stripGeo, assets.primaryStripMat);
    stripL.position.set(-TRACK_WIDTH / 2 + 0.24, 0.44, 0);
    this.solidGroup.add(stripL);

    const stripR = new THREE.Mesh(assets.stripGeo, assets.secondaryStripMat);
    stripR.position.set(TRACK_WIDTH / 2 - 0.24, 0.44, 0);
    this.solidGroup.add(stripR);

    // Subtle dashed lane separators (between lanes -3 / 0 / +3)
    for (const lx of [-1.5, 1.5]) {
      for (let dz = -9; dz <= 9; dz += 6) {
        const dash = new THREE.Mesh(assets.laneDashGeo, assets.dashMat);
        dash.position.set(lx, 0.02, dz);
        this.solidGroup.add(dash);
      }
    }

    // Gap edge warning bar (shown only when next segment is a gap)
    this.edgeWarning = new THREE.Mesh(assets.edgeWarnGeo, assets.warnMat);
    this.edgeWarning.position.set(0, 0.04, -SEGMENT_LENGTH / 2 + 0.35);
    this.edgeWarning.visible = false;
    this.solidGroup.add(this.edgeWarning);

    // Side rooftop AC units / vents (outside playable lanes)
    this.props = new THREE.Group();
    const acL = new THREE.Mesh(assets.acGeo, assets.propMat);
    acL.position.set(-TRACK_WIDTH / 2 - 1.25, -0.35, -4);
    this.props.add(acL);

    const acR = new THREE.Mesh(assets.acGeo, assets.propMat);
    acR.position.set(TRACK_WIDTH / 2 + 1.25, -0.35, 5);
    this.props.add(acR);

    const pipe = new THREE.Mesh(assets.pipeGeo, assets.propMat);
    pipe.position.set(-TRACK_WIDTH / 2 - 1.1, 0.5, 6);
    this.props.add(pipe);
    this.solidGroup.add(this.props);

    // Optional holographic side billboard
    this.billboardGroup = new THREE.Group();
    const bFrame = new THREE.Mesh(assets.billboardFrameGeo, assets.curbMat);
    this.billboardGroup.add(bFrame);

    this.billboardMat = new THREE.MeshBasicMaterial({
      map: holoTextures[0],
      transparent: true,
      opacity: 0.92
    });
    const bFace = new THREE.Mesh(assets.billboardFaceGeo, this.billboardMat);
    bFace.position.z = 0.16;
    this.billboardGroup.add(bFace);

    const bBack = new THREE.Mesh(assets.billboardFaceGeo, this.billboardMat);
    bBack.position.z = -0.16;
    bBack.rotation.y = Math.PI;
    this.billboardGroup.add(bBack);

    const pillar = new THREE.Mesh(assets.pillarGeo, assets.propMat);
    pillar.position.y = -3.1;
    this.billboardGroup.add(pillar);
    this.group.add(this.billboardGroup);
  }

  configure({ zCenter, isGap, length, showWarning, showBillboard, side, texIndex }) {
    this.active = true;
    this.isGap = isGap;
    this.length = length;
    this.group.visible = true;
    this.group.position.set(0, 0, zCenter);
    this.zStart = zCenter + length * 0.5;
    this.zEnd = zCenter - length * 0.5;

    this.solidGroup.visible = !isGap;
    this.edgeWarning.visible = Boolean(showWarning);

    if (showBillboard && !isGap) {
      this.billboardGroup.visible = true;
      const sx = side >= 0 ? TRACK_WIDTH / 2 + 4.4 : -(TRACK_WIDTH / 2 + 4.4);
      this.billboardGroup.position.set(sx, 4.6, (Math.random() - 0.5) * 6);
      this.billboardGroup.rotation.y = side >= 0 ? -0.42 : 0.42;
      this.billboardMat.map = this.holoTextures[texIndex % this.holoTextures.length];
      this.billboardMat.needsUpdate = true;
    } else {
      this.billboardGroup.visible = false;
    }
  }

  deactivate() {
    this.active = false;
    this.group.visible = false;
  }
}
