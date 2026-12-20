import { MILESTONES, MISSIONS_POOL } from '../core/constants.js';

export class ScoreManager {
  constructor() {
    this.reset();
    this.dailySeed = this._getDailySeed();
    this.activeMission = this._pickMission();
  }

  _getDailySeed() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  _pickMission() {
    const dayNum = Math.floor(Date.now() / 86400000);
    return { ...MISSIONS_POOL[dayNum % MISSIONS_POOL.length], completed: false };
  }

  reset() {
    this.distance = 0;
    this.score = 0;
    this.bonusPoints = 0;
    this.cores = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.slides = 0;
    this.jumps = 0;
    this.powerUpsGrabbed = 0;
    this.lastMilestone = 0;
    this._triggeredMilestones = new Set();
    if (this.activeMission) {
      this.activeMission.completed = false;
    }
  }

  addDistance(meters, multiplierActive) {
    const prevInt = Math.floor(this.distance);
    this.distance += meters;
    const newInt = Math.floor(this.distance);
    const gained = newInt - prevInt;
    if (gained > 0) {
      this.score += gained * (multiplierActive ? 2 : 1);
    }

    // Check explicit distance milestones: 500, 1000, 2000, 3000, 5000
    for (let i = 0; i < MILESTONES.length; i++) {
      const m = MILESTONES[i];
      if (newInt >= m && !this._triggeredMilestones.has(m)) {
        this._triggeredMilestones.add(m);
        this.lastMilestone = m;
        const bonusPts = m >= 3000 ? 250 : m >= 1000 ? 150 : 100;
        this.bonusPoints += bonusPts;
        this.score += bonusPts;
        return { meters: m, bonusPts };
      }
    }
    return null;
  }

  addCore(isBonus, multiplierActive) {
    this.cores += isBonus ? 2 : 1;
    this.combo += 1;
    this.comboTimer = 2.6;

    const base = isBonus ? 50 : 10;
    const comboBonus = Math.min(20, Math.floor(this.combo / 5) * 5);
    const mult = multiplierActive ? 2 : 1;
    const pts = (base + comboBonus) * mult;
    this.bonusPoints += pts;
    this.score += pts;
    return { pts, combo: this.combo };
  }

  recordJump() {
    this.jumps += 1;
  }

  recordSlide() {
    this.slides += 1;
  }

  recordPowerUp() {
    this.powerUpsGrabbed += 1;
  }

  update(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Check daily mission completion
    if (this.activeMission && !this.activeMission.completed) {
      const m = this.activeMission;
      let val = 0;
      if (m.type === 'runDistance') val = this.distance;
      else if (m.type === 'runCores') val = this.cores;
      else if (m.type === 'runSlides') val = this.slides;
      else if (m.type === 'runJumps') val = this.jumps;
      else if (m.type === 'runPowerUps') val = this.powerUpsGrabbed;

      if (val >= m.target) {
        m.completed = true;
        this.score += m.reward;
        this.bonusPoints += m.reward;
        return m;
      }
    }
    return null;
  }

  getMissionProgress() {
    const m = this.activeMission;
    if (!m) return null;
    let current = 0;
    if (m.type === 'runDistance') current = Math.floor(this.distance);
    else if (m.type === 'runCores') current = this.cores;
    else if (m.type === 'runSlides') current = this.slides;
    else if (m.type === 'runJumps') current = this.jumps;
    else if (m.type === 'runPowerUps') current = this.powerUpsGrabbed;
    return {
      ...m,
      current: Math.min(current, m.target),
      ratio: Math.min(1, current / m.target),
      date: this.dailySeed
    };
  }
}
