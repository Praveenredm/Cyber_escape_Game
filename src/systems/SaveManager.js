const STORAGE_KEY = 'cyber_escape_save_v1';

const DEFAULT_SAVE = {
  highScore: 0,
  bestDistance: 0,
  totalCores: 0,
  totalRuns: 0,
  recordsBroken: 0,
  reachedExtreme: false,
  powerUpsUsed: [],
  selectedSkin: 'phantom',
  unlockedSkins: ['phantom'],
  unlockedAchievements: [],
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    masterVolume: 0.7,
    graphicsQuality: 'high',
    cameraSensitivity: 1.0,
    cameraDistance: 8.4,
    showTouchControls: false
  }
};

export class SaveManager {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        unlockedSkins: Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
          ? parsed.unlockedSkins
          : ['phantom'],
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
          ? parsed.unlockedAchievements
          : [],
        powerUpsUsed: Array.isArray(parsed.powerUpsUsed)
          ? parsed.powerUpsUsed
          : [],
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings || {})
        }
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  get settings() {
    return this.data.settings;
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
  }

  recordRun({ score, distance, cores }) {
    const previousHighScore = this.data.highScore;
    const isNewRecord = Math.floor(score) > previousHighScore;
    if (isNewRecord) {
      this.data.highScore = Math.floor(score);
      if (previousHighScore > 0) {
        this.data.recordsBroken = (this.data.recordsBroken || 0) + 1;
      }
    }
    if (distance > this.data.bestDistance) this.data.bestDistance = Math.floor(distance);
    if (distance >= 3000) this.data.reachedExtreme = true;
    this.data.totalCores += Math.max(0, Math.floor(cores));
    this.data.totalRuns += 1;
    this.save();
    return { isNewRecord, previousHighScore };
  }

  recordPowerUpUsed(type) {
    if (!Array.isArray(this.data.powerUpsUsed)) this.data.powerUpsUsed = [];
    if (!this.data.powerUpsUsed.includes(type)) {
      this.data.powerUpsUsed.push(type);
      this.save();
      return true;
    }
    return false;
  }

  recordExtremeSpeed() {
    if (!this.data.reachedExtreme) {
      this.data.reachedExtreme = true;
      this.save();
      return true;
    }
    return false;
  }

  unlockAchievement(id) {
    if (!this.data.unlockedAchievements.includes(id)) {
      this.data.unlockedAchievements.push(id);
      this.save();
      return true;
    }
    return false;
  }

  selectOrUnlockSkin(skinId, cost) {
    if (this.data.unlockedSkins.includes(skinId)) {
      this.data.selectedSkin = skinId;
      this.save();
      return { success: true, unlocked: false };
    }
    if (this.data.totalCores >= cost) {
      this.data.totalCores -= cost;
      this.data.unlockedSkins.push(skinId);
      this.data.selectedSkin = skinId;
      this.save();
      return { success: true, unlocked: true };
    }
    return { success: false, unlocked: false };
  }

  resetStats() {
    this.data = structuredClone(DEFAULT_SAVE);
    this.save();
  }
}
