import * as THREE from 'three';
import { LANES } from '../core/constants.js';

export class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    this.pools = {
      laser: [],
      overhead: [],
      drone: [],
      mover: [],
      gate: []
    };

    this._initSharedResources();
    this._initPools();
  }

  _initSharedResources() {
    this.matDark = new THREE.MeshStandardMaterial({
      color: 0x1a2234,
      roughness: 0.55,
      metalness: 0.45,
      flatShading: true
    });
    this.matLaser = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
    this.matLaserCore = new THREE.MeshBasicMaterial({ color: 0xffb3c1 });
    this.matHazard = new THREE.MeshStandardMaterial({
      color: 0xfca311,
      emissive: 0xfca311,
      emissiveIntensity: 0.75,
      roughness: 0.4,
      flatShading: true
    });
    this.matDroneBody = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.4,
      metalness: 0.65,
      flatShading: true
    });
    this.matSafe = new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      transparent: true,
      opacity: 0.25
    });

    this.postGeo = new THREE.BoxGeometry(0.28, 1.55, 0.28);
    this.beamGeo = new THREE.BoxGeometry(2.3, 0.14, 0.14);
    this.beamCoreGeo = new THREE.BoxGeometry(2.26, 0.06, 0.06);
    this.overheadBarGeo = new THREE.BoxGeometry(2.8, 1.15, 0.55);
    this.overheadStripGeo = new THREE.BoxGeometry(2.76, 0.14, 0.58);
    this.overheadLegGeo = new THREE.BoxGeometry(0.28, 2.75, 0.36);
    this.moverGeo = new THREE.BoxGeometry(2.1, 1.55, 1.1);
    this.moverStripeGeo = new THREE.BoxGeometry(2.14, 0.22, 1.14);
    this.moverGlowGeo = new THREE.BoxGeometry(1.7, 0.14, 1.16);
    this.droneBodyGeo = new THREE.OctahedronGeometry(0.68, 0);
    this.droneEyeGeo = new THREE.SphereGeometry(0.22, 8, 8);
    this.droneWingGeo = new THREE.BoxGeometry(1.7, 0.12, 0.36);
    this.droneRingGeo = new THREE.TorusGeometry(0.95, 0.05, 6, 20);
    this.gatePillarGeo = new THREE.BoxGeometry(0.36, 3.2, 0.44);
    this.gateTopGeo = new THREE.BoxGeometry(9.6, 0.42, 0.52);
    this.gateFieldGeo = new THREE.BoxGeometry(2.45, 2.6, 0.14);
    this._boxResults = [];
  }

  _initPools() {
    for (let i = 0; i < 16; i++) this._createPooled('laser');
    for (let i = 0; i < 8; i++) this._createPooled('overhead');
    for (let i = 0; i < 8; i++) this._createPooled('drone');
    for (let i = 0; i < 8; i++) this._createPooled('mover');
    for (let i = 0; i < 6; i++) this._createPooled('gate');
  }

  _createPooled(type) {
    const group = new THREE.Group();
    group.visible = false;
    const item = {
      type,
      group,
      active: false,
      hitCooldown: false,
      phase: 0,
      speedMul: 1,
      baseX: 0,
      wide: false,
      safeLaneIdx: 1,
      boxes: [],
      rotors: null
    };

    if (type === 'laser') {
      const postL = new THREE.Mesh(this.postGeo, this.matDark);
      postL.position.set(-1.2, 0.78, 0);
      postL.castShadow = true;
      group.add(postL);
      const postR = new THREE.Mesh(this.postGeo, this.matDark);
      postR.position.set(1.2, 0.78, 0);
      postR.castShadow = true;
      group.add(postR);

      for (const y of [0.55, 1.08]) {
        const beam = new THREE.Mesh(this.beamGeo, this.matLaser);
        beam.position.set(0, y, 0);
        group.add(beam);
        const core = new THREE.Mesh(this.beamCoreGeo, this.matLaserCore);
        core.position.set(0, y, 0);
        group.add(core);
      }
      item.boxes = [new THREE.Box3()];
    } else if (type === 'overhead') {
      const legL = new THREE.Mesh(this.overheadLegGeo, this.matDark);
      legL.position.set(-1.42, 1.38, 0);
      legL.castShadow = true;
      group.add(legL);
      const legR = new THREE.Mesh(this.overheadLegGeo, this.matDark);
      legR.position.set(1.42, 1.38, 0);
      legR.castShadow = true;
      group.add(legR);

      const bar = new THREE.Mesh(this.overheadBarGeo, this.matHazard);
      bar.position.set(0, 1.98, 0);
      bar.castShadow = true;
      group.add(bar);

      const lowerStrip = new THREE.Mesh(this.overheadStripGeo, this.matLaser);
      lowerStrip.position.set(0, 1.4, 0);
      group.add(lowerStrip);

      item.legL = legL;
      item.legR = legR;
      item.bar = bar;
      item.lowerStrip = lowerStrip;
      item.boxes = [new THREE.Box3()];
    } else if (type === 'drone') {
      const body = new THREE.Mesh(this.droneBodyGeo, this.matDroneBody);
      body.scale.set(1.15, 0.65, 1.15);
      body.castShadow = true;
      group.add(body);

      const eye = new THREE.Mesh(this.droneEyeGeo, this.matLaser);
      eye.position.set(0, 0, 0.56);
      group.add(eye);

      const wing = new THREE.Mesh(this.droneWingGeo, this.matHazard);
      wing.position.set(0, 0.25, 0);
      group.add(wing);

      const ring = new THREE.Mesh(this.droneRingGeo, this.matLaser);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.18;
      group.add(ring);

      item.rotors = wing;
      item.boxes = [new THREE.Box3()];
    } else if (type === 'mover') {
      const block = new THREE.Mesh(this.moverGeo, this.matDark);
      block.position.y = 0.78;
      block.castShadow = true;
      group.add(block);

      const stripe = new THREE.Mesh(this.moverStripeGeo, this.matHazard);
      stripe.position.y = 0.78;
      group.add(stripe);

      const glow = new THREE.Mesh(this.moverGlowGeo, this.matLaser);
      glow.position.y = 1.32;
      group.add(glow);

      item.boxes = [new THREE.Box3()];
    } else if (type === 'gate') {
      const top = new THREE.Mesh(this.gateTopGeo, this.matDark);
      top.position.set(0, 3.05, 0);
      top.castShadow = true;
      group.add(top);

      for (const px of [-4.5, -1.5, 1.5, 4.5]) {
        const p = new THREE.Mesh(this.gatePillarGeo, this.matDark);
        p.position.set(px, 1.6, 0);
        p.castShadow = true;
        group.add(p);
      }

      item.fields = [];
      for (let i = 0; i < 3; i++) {
        const field = new THREE.Mesh(this.gateFieldGeo, this.matLaser);
        field.position.set(LANES[i], 1.3, 0);
        group.add(field);
        item.fields.push(field);
      }
      item.boxes = [new THREE.Box3(), new THREE.Box3()];
    }

    this.scene.add(group);
    this.pools[type].push(item);
    return item;
  }

  _acquire(type) {
    const pool = this.pools[type];
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].active) return pool[i];
    }
    return this._createPooled(type);
  }

  spawn(type, x, z, opts = {}) {
    const item = this._acquire(type);
    item.active = true;
    item.hitCooldown = false;
    item.baseX = x;
    item.phase = Math.random() * Math.PI * 2;
    item.speedMul = opts.speedMul || 1;
    item.wide = Boolean(opts.wide);
    item.safeLaneIdx = opts.safeLaneIdx ?? 1;

    const y = type === 'drone' ? 1.15 : 0;
    item.group.position.set(x, y, z);
    item.group.visible = true;

    if (type === 'overhead') {
      const s = item.wide ? 3.2 : 1.0;
      item.bar.scale.set(s, 1, 1);
      item.lowerStrip.scale.set(s, 1, 1);
      item.legL.position.x = item.wide ? -4.55 : -1.42;
      item.legR.position.x = item.wide ? 4.55 : 1.42;
    } else if (type === 'gate') {
      for (let i = 0; i < 3; i++) {
        const isSafe = i === item.safeLaneIdx;
        item.fields[i].material = isSafe ? this.matSafe : this.matLaser;
        item.fields[i].scale.set(isSafe ? 0.96 : 1, 1, 1);
      }
    }

    this.active.push(item);
    return item;
  }

  reset() {
    for (let i = 0; i < this.active.length; i++) {
      this.active[i].active = false;
      this.active[i].group.visible = false;
    }
    this.active.length = 0;
  }

  update(dt, worldSpeed, time) {
    const moveZ = worldSpeed * dt;

    for (let i = this.active.length - 1; i >= 0; i--) {
      const item = this.active[i];
      item.group.position.z += moveZ;

      if (item.type === 'drone') {
        item.phase += dt * 1.65 * item.speedMul;
        item.group.position.x = Math.sin(item.phase) * 3.15;
        item.group.position.y = 1.12 + Math.sin(time * 5 + item.phase) * 0.18;
        if (item.rotors) item.rotors.rotation.y += dt * 14;
      } else if (item.type === 'mover') {
        item.phase += dt * 1.45 * item.speedMul;
        item.group.position.x = Math.sin(item.phase) * 3.05;
      }

      if (item.group.position.z > 16) {
        item.active = false;
        item.group.visible = false;
        this.active.splice(i, 1);
      }
    }
  }

  getActiveBoxes() {
    const results = this._boxResults;
    results.length = 0;
    for (let i = 0; i < this.active.length; i++) {
      const item = this.active[i];
      if (!item.active || item.hitCooldown) continue;
      const p = item.group.position;
      // Fast z-window cull
      if (p.z < -4.2 || p.z > 2.2) continue;

      if (item.type === 'laser') {
        const b = item.boxes[0];
        b.min.set(p.x - 1.15, 0, p.z - 0.25);
        b.max.set(p.x + 1.15, 1.45, p.z + 0.25);
        results.push({ item, box: b });
      } else if (item.type === 'overhead') {
        const halfW = item.wide ? 4.4 : 1.35;
        const b = item.boxes[0];
        // Safe to slide underneath (player slide height is 0.85)
        b.min.set(p.x - halfW, 1.28, p.z - 0.32);
        b.max.set(p.x + halfW, 2.7, p.z + 0.32);
        results.push({ item, box: b });
      } else if (item.type === 'drone') {
        const b = item.boxes[0];
        b.min.set(p.x - 0.68, p.y - 0.45, p.z - 0.62);
        b.max.set(p.x + 0.68, p.y + 0.45, p.z + 0.62);
        results.push({ item, box: b });
      } else if (item.type === 'mover') {
        const b = item.boxes[0];
        b.min.set(p.x - 1.0, 0, p.z - 0.55);
        b.max.set(p.x + 1.0, 1.5, p.z + 0.55);
        results.push({ item, box: b });
      } else if (item.type === 'gate') {
        let boxIdx = 0;
        for (let l = 0; l < 3; l++) {
          if (l === item.safeLaneIdx) continue;
          const lx = LANES[l];
          const b = item.boxes[boxIdx++];
          b.min.set(lx - 1.15, 0, p.z - 0.22);
          b.max.set(lx + 1.15, 2.65, p.z + 0.22);
          results.push({ item, box: b });
        }
      }
    }
    return results;
  }

  consumeObstacle(item) {
    item.hitCooldown = true;
    item.group.visible = false;
  }

  dispose() {
    Object.values(this.pools).forEach((arr) => {
      arr.forEach((it) => this.scene.remove(it.group));
    });
    [
      this.matDark, this.matLaser, this.matLaserCore, this.matHazard,
      this.matDroneBody, this.matSafe
    ].forEach((m) => m.dispose());
    [
      this.postGeo, this.beamGeo, this.beamCoreGeo, this.overheadBarGeo,
      this.overheadStripGeo, this.overheadLegGeo, this.moverGeo,
      this.moverStripeGeo, this.moverGlowGeo, this.droneBodyGeo,
      this.droneEyeGeo, this.droneWingGeo, this.droneRingGeo,
      this.gatePillarGeo, this.gateTopGeo, this.gateFieldGeo
    ].forEach((g) => g.dispose());
  }
}
