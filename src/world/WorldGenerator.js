import { LANES, SEGMENT_LENGTH, POWERUP_TYPES } from '../core/constants.js';
import { Rooftop, RooftopSharedAssets } from './Rooftop.js';

export class WorldGenerator {
  constructor(scene, city, obstacleManager, coinManager, powerUpManager) {
    this.scene = scene;
    this.city = city;
    this.obstacleManager = obstacleManager;
    this.coinManager = coinManager;
    this.powerUpManager = powerUpManager;

    this.assets = new RooftopSharedAssets();
    this.pool = [];
    this.activeSegments = [];
    this.poolSize = 14;

    this.furthestZ = 0;
    this.segmentsSpawned = 0;
    this.lastWasGap = false;
    this.gapLength = 9.0;

    for (let i = 0; i < this.poolSize; i++) {
      const seg = new Rooftop(this.assets, this.city.holoTextures);
      seg.deactivate();
      this.scene.add(seg.group);
      this.pool.push(seg);
    }

    this.reset();
  }

  _acquireSegment() {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    return null;
  }

  applyDistrict(district) {
    this.assets.applyDistrict(district);
  }

  reset() {
    this.activeSegments.forEach((s) => s.deactivate());
    this.activeSegments.length = 0;
    this.segmentsSpawned = 0;
    this.lastWasGap = false;
    this.furthestZ = 14;

    // First 3 segments are completely safe runway rooftops
    for (let i = 0; i < 10; i++) {
      this._spawnNext(i < 3 ? 0 : 0.1, i < 3);
    }
  }

  _spawnNext(difficultyFactor, forceSafe = false) {
    const seg = this._acquireSegment();
    if (!seg) return;

    // Decide whether to insert a rooftop gap (never two in a row, never at start)
    const gapChance = forceSafe || this.lastWasGap || this.segmentsSpawned < 4
      ? 0
      : Math.min(0.24, 0.08 + difficultyFactor * 0.16);

    const isGap = Math.random() < gapChance;
    const len = isGap ? this.gapLength : SEGMENT_LENGTH;
    const zCenter = this.furthestZ - len * 0.5;

    // If this is a gap, flag the previous solid segment with a warning strip
    if (isGap && this.activeSegments.length > 0) {
      const prev = this.activeSegments[this.activeSegments.length - 1];
      if (!prev.isGap) {
        prev.edgeWarning.visible = true;
      }
    }

    const showBillboard = !isGap && this.segmentsSpawned % 2 === 0;
    const side = this.segmentsSpawned % 4 === 0 ? -1 : 1;

    seg.configure({
      zCenter,
      isGap,
      length: len,
      showWarning: false,
      showBillboard,
      side,
      texIndex: this.segmentsSpawned
    });

    this.activeSegments.push(seg);
    this.furthestZ -= len;
    this.segmentsSpawned += 1;
    this.lastWasGap = isGap;

    if (isGap) {
      // Spawn a guiding jump arc of energy cores over the gap!
      const lane = LANES[Math.floor(Math.random() * 3)];
      this.coinManager.spawnArc(lane, zCenter, this.gapLength * 0.72, 2.3, 5);
    } else if (!forceSafe) {
      this._populateSegment(zCenter, difficultyFactor);
    } else if (this.segmentsSpawned === 2) {
      // Welcoming line of cores right on the opening stretch
      this.coinManager.spawnLine(0, zCenter + 4, -3.2, 5, 0.9);
    }
  }

  _populateSegment(zCenter, difficultyFactor) {
    // Guaranteed-solvable pattern generator:
    // Every row ALWAYS leaves at least 1 clear lane, OR is a jumpable/slidable barrier.
    const zFront = zCenter + 4.5;
    const zBack = zCenter - 6.5;

    const patternRoll = Math.random();

    if (patternRoll < 0.22) {
      // Pattern A: 2 Laser Barriers + 1 open lane with energy cores
      const safeLaneIdx = Math.floor(Math.random() * 3);
      for (let i = 0; i < 3; i++) {
        if (i !== safeLaneIdx) {
          this.obstacleManager.spawn('laser', LANES[i], zCenter);
        }
      }
      this.coinManager.spawnLine(LANES[safeLaneIdx], zFront, -3.0, 5, 0.9);
    } else if (patternRoll < 0.42) {
      // Pattern B: Overhead Barrier spanning 2 or 3 lanes (slide under!)
      const fullWidth = difficultyFactor > 0.35 && Math.random() > 0.45;
      if (fullWidth) {
        this.obstacleManager.spawn('overhead', 0, zCenter, { wide: true });
        this.coinManager.spawnLine(LANES[Math.floor(Math.random() * 3)], zFront, -3.0, 4, 0.55);
      } else {
        const lane = LANES[Math.floor(Math.random() * 3)];
        this.obstacleManager.spawn('overhead', lane, zCenter, { wide: false });
        const otherLane = LANES[(LANES.indexOf(lane) + 1) % 3];
        this.obstacleManager.spawn('laser', otherLane, zCenter);
        this.coinManager.spawnLine(lane, zFront - 1, -2.6, 3, 0.55);
      }
    } else if (patternRoll < 0.58) {
      // Pattern C: Security Gate with one open safe portal
      const safeLaneIdx = Math.floor(Math.random() * 3);
      this.obstacleManager.spawn('gate', 0, zCenter, { safeLaneIdx });
      this.coinManager.spawnLine(LANES[safeLaneIdx], zFront, -3.0, 4, 0.9);
    } else if (patternRoll < 0.75) {
      // Pattern D: Moving Security Drone (sweeps across lanes)
      const startLane = Math.floor(Math.random() * 3);
      this.obstacleManager.spawn('drone', LANES[startLane], zCenter, {
        speedMul: 1 + difficultyFactor * 1.15
      });
      this.coinManager.spawnArc(LANES[startLane], zBack, 6, 1.9, 3);
    } else if (patternRoll < 0.9) {
      // Pattern E: Moving Barrier Block + staggered bonus cores
      this.obstacleManager.spawn('mover', 0, zFront - 2, {
        speedMul: 1 + difficultyFactor * 1.1
      });
      const coinLane = LANES[Math.floor(Math.random() * 3)];
      this.coinManager.spawnLine(coinLane, zBack + 3, -2.8, 4, 0.9, Math.random() < 0.25);
    } else {
      // Pattern F: Staggered laser slalom (always solvable with 1-lane shifts)
      const firstSafe = Math.floor(Math.random() * 3);
      const secondSafe = firstSafe === 1 ? (Math.random() > 0.5 ? 0 : 2) : 1;
      for (let i = 0; i < 3; i++) {
        if (i !== firstSafe) this.obstacleManager.spawn('laser', LANES[i], zFront);
        if (i !== secondSafe) this.obstacleManager.spawn('laser', LANES[i], zBack);
      }
      this.coinManager.spawnLine(LANES[firstSafe], zFront + 1.5, -2.0, 2, 0.9);
      this.coinManager.spawnLine(LANES[secondSafe], zBack + 1.5, -2.0, 2, 0.9);
    }

    // Occasional power-up orb placed safely along a clear lane
    if (Math.random() < 0.14) {
      const types = Object.values(POWERUP_TYPES);
      const pType = types[Math.floor(Math.random() * types.length)];
      const lane = LANES[Math.floor(Math.random() * 3)];
      this.powerUpManager.spawn(pType, lane, zCenter + 8.2);
    }
  }

  getGroundStateAt(z) {
    // Check if the player's Z position sits over a solid rooftop
    for (let i = 0; i < this.activeSegments.length; i++) {
      const seg = this.activeSegments[i];
      if (!seg.active) continue;
      if (z <= seg.zStart + 0.35 && z >= seg.zEnd - 0.35) {
        return { hasGround: !seg.isGap, groundY: 0 };
      }
    }
    return { hasGround: true, groundY: 0 };
  }

  update(dt, worldSpeed, difficultyFactor) {
    const moveZ = worldSpeed * dt;
    this.furthestZ += moveZ;

    for (let i = this.activeSegments.length - 1; i >= 0; i--) {
      const seg = this.activeSegments[i];
      seg.group.position.z += moveZ;
      seg.zStart += moveZ;
      seg.zEnd += moveZ;

      if (seg.zEnd > 22) {
        seg.deactivate();
        this.activeSegments.splice(i, 1);
      }
    }

    while (this.furthestZ > -165 && this.activeSegments.length < this.poolSize) {
      this._spawnNext(difficultyFactor, false);
    }
  }

  dispose() {
    this.pool.forEach((s) => this.scene.remove(s.group));
    this.assets.dispose();
  }
}
