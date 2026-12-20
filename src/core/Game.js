import { ACHIEVEMENTS, GAME_STATES, POWERUP_CONFIG, POWERUP_TYPES } from './constants.js';
import { GameState } from './GameState.js';
import { SceneManager } from './SceneManager.js';
import { Renderer } from './Renderer.js';
import { Camera } from './Camera.js';

import { Player } from '../player/Player.js';
import { Lighting } from '../world/Lighting.js';
import { Environment } from '../world/Environment.js';
import { City } from '../world/City.js';
import { WorldGenerator } from '../world/WorldGenerator.js';

import { ObstacleManager } from '../gameplay/ObstacleManager.js';
import { CoinManager } from '../gameplay/CoinManager.js';
import { PowerUpManager } from '../gameplay/PowerUpManager.js';
import { CollisionManager } from '../gameplay/CollisionManager.js';
import { DifficultyManager } from '../gameplay/DifficultyManager.js';
import { ScoreManager } from '../gameplay/ScoreManager.js';

import { InputManager } from '../systems/InputManager.js';
import { AudioManager } from '../systems/AudioManager.js';
import { ParticleSystem } from '../systems/ParticleSystem.js';
import { EffectsManager } from '../systems/EffectsManager.js';
import { SaveManager } from '../systems/SaveManager.js';

import { MainMenu } from '../ui/MainMenu.js';
import { HUD } from '../ui/HUD.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { GameOver } from '../ui/GameOver.js';
import { Settings } from '../ui/Settings.js';

export class Game {
  constructor(container, uiRoot) {
    this.container = container;
    this.uiRoot = uiRoot;
    this._rafId = null;
    this._lastTime = 0;
    this._elapsed = 0;
    this._disposed = false;

    this.saveManager = new SaveManager();
    this.gameState = new GameState();
    this.audio = new AudioManager(this.saveManager.settings);

    // Loading overlay
    this._createLoadingScreen();
    this._setLoadingProgress(18, 'INITIALIZING CORE ENGINE');

    // Core 3D stack
    this.sceneManager = new SceneManager();
    this.camera = new Camera();
    this.camera.setSensitivity(this.saveManager.settings.cameraSensitivity);
    this.camera.setDistance(this.saveManager.settings.cameraDistance);
    this.renderer = new Renderer(
      this.container,
      this.sceneManager.scene,
      this.camera.camera,
      this.saveManager.settings.graphicsQuality
    );

    this._setLoadingProgress(38, 'SYNTHESIZING 2099 SKYLINE');
    this.lighting = new Lighting(this.sceneManager.scene);
    this.lighting.setShadowEnabled(this.saveManager.settings.graphicsQuality !== 'low');
    this.environment = new Environment(this.sceneManager, this.lighting);
    this.city = new City(this.sceneManager.scene);
    this.particles = new ParticleSystem(this.sceneManager.scene);
    this.effects = new EffectsManager({
      scene: this.sceneManager.scene,
      uiRoot: this.uiRoot,
      camera: this.camera,
      particles: this.particles,
      audio: this.audio
    });

    this._setLoadingProgress(58, 'BUILDING RUNNER & SECURITY SYSTEMS');
    this.obstacleManager = new ObstacleManager(this.sceneManager.scene);
    this.coinManager = new CoinManager(this.sceneManager.scene);
    this.powerUpManager = new PowerUpManager(this.sceneManager.scene);
    this.worldGenerator = new WorldGenerator(
      this.sceneManager.scene,
      this.city,
      this.obstacleManager,
      this.coinManager,
      this.powerUpManager
    );

    this.collisionManager = new CollisionManager();
    this.difficulty = new DifficultyManager();
    this.scoreManager = new ScoreManager();

    this.player = new Player(this.saveManager.data.selectedSkin);
    this.sceneManager.add(this.player.group);
    this._bindPlayerCallbacks();

    this._setLoadingProgress(80, 'MOUNTING INTERFACE');
    this._initUI();
    this._initInput();

    this._onResize = () => {
      this.renderer.resize();
      this.effects.resize();
    };
    window.addEventListener('resize', this._onResize);

    // Pause automatically if tab loses focus during gameplay
    this._onVisibility = () => {
      if (document.hidden && this.gameState.is(GAME_STATES.PLAYING)) {
        this.pauseGame();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    this._setLoadingProgress(100, 'SYSTEMS ONLINE');

    // Start single animation loop
    this._lastTime = performance.now();
    this._loop(this._lastTime);

    window.setTimeout(() => {
      if (this._disposed) return;
      this.loadingEl.classList.add('hidden');
      this.goToMenu();
    }, 450);
  }

  _createLoadingScreen() {
    this.loadingEl = document.createElement('div');
    this.loadingEl.className = 'screen loading-screen';
    this.loadingEl.innerHTML = `
      <div class="loading-logo">CYBER<span>ESCAPE</span></div>
      <div class="loading-bar-wrap">
        <div class="loading-bar-fill" id="ld-fill"></div>
      </div>
      <div class="loading-status" id="ld-status">BOOTING...</div>
    `;
    this.uiRoot.appendChild(this.loadingEl);
    this._ldFill = this.loadingEl.querySelector('#ld-fill');
    this._ldStatus = this.loadingEl.querySelector('#ld-status');
  }

  _setLoadingProgress(pct, text) {
    if (this._ldFill) this._ldFill.style.width = `${pct}%`;
    if (this._ldStatus) this._ldStatus.textContent = text;
  }

  _bindPlayerCallbacks() {
    const ph = this.player.physics;
    ph.onLaneChange = () => {
      this.audio.playLane();
      const p = this.player.getPosition();
      this.particles.emit(p.x, p.y + 0.55, p.z + 0.25, 0xa855f7, 4, 2.8, 0.24);
    };
    ph.onJump = () => {
      this.audio.playJump();
      this.scoreManager.recordJump();
      this.camera.shake(0.11);
      const p = this.player.getPosition();
      this.particles.emit(p.x, p.y + 0.1, p.z, 0xfca311, 10, 4.2, 0.36);
    };
    ph.onLand = () => {
      this.audio.playLand();
      this.camera.shake(0.16);
      const p = this.player.getPosition();
      this.particles.emit(p.x, p.y + 0.08, p.z, 0xa855f7, 10, 3.8, 0.34);
      this.effects.spawnShockwave(p.x, Math.max(0.06, p.y + 0.05), p.z, 0xa855f7, 2.1, 0.32, true);
    };
    ph.onSlide = () => {
      this.audio.playSlide();
      this.scoreManager.recordSlide();
      const p = this.player.getPosition();
      this.particles.emit(p.x, p.y + 0.15, p.z + 0.2, 0xfca311, 8, 4.6, 0.3);
    };
  }

  _initUI() {
    this.mainMenu = new MainMenu(this.uiRoot, {
      onPlay: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.startRun();
      },
      onSettings: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.settingsUI.show(this.saveManager.settings);
      },
      onSelectSkin: (skinId, cost) => {
        this.audio.unlock();
        const res = this.saveManager.selectOrUnlockSkin(skinId, cost);
        if (res.success) {
          this.audio.playPowerUp();
          this.player.setSkin(skinId);
          this._checkAchievements();
          this.mainMenu.updateStats(this.saveManager.data, this.scoreManager.getMissionProgress());
        }
      },
      onClickSound: () => {
        this.audio.unlock();
        this.audio.playClick();
      }
    });

    this.hud = new HUD(this.uiRoot, {
      onPause: () => this.togglePause(),
      onMove: (dir) => {
        this.audio.unlock();
        if (!this.gameState.is(GAME_STATES.PLAYING)) return;
        if (dir === 'left') this.player.controller.moveLeft();
        else if (dir === 'right') this.player.controller.moveRight();
        else if (dir === 'jump') this.player.controller.jump();
        else if (dir === 'slide') this.player.controller.slide();
      }
    });

    this.pauseMenu = new PauseMenu(this.uiRoot, {
      onResume: () => {
        this.audio.playClick();
        this.resumeGame();
      },
      onRestart: () => {
        this.audio.playClick();
        this.startRun();
      },
      onSettings: () => {
        this.audio.playClick();
        this.settingsUI.show(this.saveManager.settings);
      },
      onMenu: () => {
        this.audio.playClick();
        this.goToMenu();
      }
    });

    this.gameOverUI = new GameOver(this.uiRoot, {
      onRestart: () => {
        this.audio.playClick();
        this.startRun();
      },
      onMenu: () => {
        this.audio.playClick();
        this.goToMenu();
      }
    });

    this.settingsUI = new Settings(this.uiRoot, {
      onChange: (partial) => {
        this.saveManager.updateSettings(partial);
        const s = this.saveManager.settings;
        this.audio.applySettings(s);
        this.camera.setSensitivity(s.cameraSensitivity);
        this.camera.setDistance(s.cameraDistance);
        if (partial.graphicsQuality) {
          this.renderer.applyQuality(partial.graphicsQuality);
          this.lighting.setShadowEnabled(partial.graphicsQuality !== 'low');
        }
        if (typeof partial.showTouchControls === 'boolean' && this.gameState.is(GAME_STATES.PLAYING)) {
          this.hud.setTouchControlsVisible(partial.showTouchControls);
        }
      },
      onClose: () => {
        this.audio.playClick();
      }
    });
  }

  _initInput() {
    this.input = new InputManager(this.renderer.webgl.domElement);
    this.input.bind({
      left: () => {
        this.audio.unlock();
        if (this.gameState.is(GAME_STATES.PLAYING)) this.player.controller.moveLeft();
      },
      right: () => {
        this.audio.unlock();
        if (this.gameState.is(GAME_STATES.PLAYING)) this.player.controller.moveRight();
      },
      jump: () => {
        this.audio.unlock();
        if (this.gameState.is(GAME_STATES.PLAYING)) this.player.controller.jump();
      },
      slide: () => {
        this.audio.unlock();
        if (this.gameState.is(GAME_STATES.PLAYING)) this.player.controller.slide();
      },
      pause: () => {
        if (this.gameState.is(GAME_STATES.PLAYING) || this.gameState.is(GAME_STATES.PAUSED)) {
          this.togglePause();
        }
      }
    });
  }

  goToMenu() {
    this.gameState.setState(GAME_STATES.MENU);
    this._resetWorld();
    this.mainMenu.updateStats(this.saveManager.data, this.scoreManager.getMissionProgress());
    this.mainMenu.show();
    this.hud.hide();
    this.pauseMenu.hide();
    this.gameOverUI.hide();
  }

  startRun() {
    this._resetWorld();
    this.gameState.setState(GAME_STATES.PLAYING);
    this.mainMenu.hide();
    this.pauseMenu.hide();
    this.gameOverUI.hide();
    const touchAuto = window.matchMedia?.('(pointer: coarse)').matches;
    this.hud.show(this.saveManager.settings.showTouchControls || touchAuto);
    this.hud.showToast('ESCAPE INITIATED', 1300);
  }

  pauseGame() {
    if (!this.gameState.is(GAME_STATES.PLAYING)) return;
    this.gameState.setState(GAME_STATES.PAUSED);
    this.pauseMenu.show();
  }

  resumeGame() {
    if (!this.gameState.is(GAME_STATES.PAUSED)) return;
    this.pauseMenu.hide();
    this.gameState.setState(GAME_STATES.PLAYING);
    this._lastTime = performance.now();
  }

  togglePause() {
    if (this.gameState.is(GAME_STATES.PLAYING)) this.pauseGame();
    else if (this.gameState.is(GAME_STATES.PAUSED)) this.resumeGame();
  }

  _resetWorld() {
    this.player.reset();
    this.obstacleManager.reset();
    this.coinManager.reset();
    this.powerUpManager.reset();
    this.particles.reset();
    this.effects.reset();
    this.worldGenerator.reset();
    this.difficulty.reset();
    this.scoreManager.reset();
    this.environment.reset();
    this.worldGenerator.applyDistrict(this.environment.currentDistrict);
    this.camera.reset(this.player.getPosition());
  }

  _checkAchievements(notify = true) {
    const unlocked = [];
    for (const ach of ACHIEVEMENTS) {
      if (ach.req(this.saveManager.data) && this.saveManager.unlockAchievement(ach.id)) {
        unlocked.push(ach);
        if (notify) {
          this.effects.queueAchievement(ach);
        }
      }
    }
    return unlocked;
  }

  _triggerGameOver(reason = 'collision') {
    if (this.gameState.is(GAME_STATES.GAME_OVER)) return;
    this.gameState.setState(GAME_STATES.GAME_OVER);
    this.audio.playCrash();
    this.camera.shake(0.95);
    this.effects.triggerSlowMo(0.35, 0.6);
    this.effects.triggerGlitch(380);
    this.effects.screenFlash('rgba(255, 42, 85, 0.34)', 0.3);
    this.player.triggerCrash();

    const p = this.player.getPosition();
    this.particles.emit(
      p.x,
      Math.max(0.4, p.y + 1.0),
      p.z,
      reason === 'gap' ? 0xa855f7 : 0xff2a55,
      30,
      9.0,
      0.78
    );
    this.effects.spawnShockwave(p.x, Math.max(0.15, p.y + 0.8), p.z, 0xff2a55, 4.8, 0.55, false);

    // Compare against previous high score BEFORE saving
    const { isNewRecord, previousHighScore } = this.saveManager.recordRun({
      score: this.scoreManager.score,
      distance: this.scoreManager.distance,
      cores: this.scoreManager.cores
    });
    this._checkAchievements(true);

    this.hud.hide();
    this.pauseMenu.hide();

    // Show Game Over card cleanly after brief cinematic beat
    window.setTimeout(() => {
      if (!this.gameState.is(GAME_STATES.GAME_OVER)) return;
      this.gameOverUI.show({
        score: this.scoreManager.score,
        distance: this.scoreManager.distance,
        cores: this.scoreManager.cores,
        highScore: this.saveManager.data.highScore,
        bestDistance: this.saveManager.data.bestDistance,
        isNewRecord,
        previousHighScore
      });
      if (isNewRecord && this.scoreManager.score > previousHighScore) {
        this.effects.triggerNewRecordCelebration(this.scoreManager.score, previousHighScore);
      }
    }, 360);
  }

  _loop(now) {
    if (this._disposed) return;
    this._rafId = window.requestAnimationFrame((t) => this._loop(t));

    const realDt = Math.min(0.05, Math.max(0, (now - this._lastTime) / 1000));
    this._lastTime = now;
    this._elapsed += realDt;

    const state = this.gameState.state;

    if (state === GAME_STATES.PAUSED) {
      this.effects.update(realDt, true);
      this.renderer.render();
      return;
    }

    if (state === GAME_STATES.MENU || state === GAME_STATES.LOADING) {
      this.effects.update(realDt, false);
      this.city.update(realDt, 11);
      this.environment.update(realDt, 0, 10, false);
      this.lighting.update(realDt, 0);
      this.player.update(realDt, {
        isPlaying: false,
        isGameOver: false,
        speedRatio: 0,
        hasGround: true,
        groundY: 0,
        time: this._elapsed
      });
      this.camera.updateMenu(realDt, this.player.getPosition());
      this.renderer.render();
      return;
    }

    if (state === GAME_STATES.GAME_OVER) {
      this.effects.update(realDt, false);
      this.particles.update(realDt, 0);
      this.player.update(realDt, {
        isPlaying: false,
        isGameOver: true,
        speedRatio: 0,
        hasGround: true,
        groundY: 0,
        time: this._elapsed
      });
      this.camera.updateGameOver(realDt, this.player.getPosition());
      this.renderer.render();
      return;
    }

    // === PLAYING STATE ===
    this.effects.update(realDt, false);
    const diff = this.difficulty.update(this.scoreManager.distance);
    if (diff.stage === 'EXTREME' && this.saveManager.recordExtremeSpeed()) {
      this._checkAchievements(true);
    }
    const slowMoActive = this.powerUpManager.isActive(POWERUP_TYPES.SLOW_MO);
    const fxTimeScale = this.effects.getTimeScale();
    const simScale = (slowMoActive ? 0.56 : 1.0) * fxTimeScale;
    const worldSpeed = diff.speed * simScale;
    const dt = realDt * simScale;

    // Ground / gap check under player
    const ground = this.worldGenerator.getGroundStateAt(this.player.getPosition().z);

    // Update player
    const pEvents = this.player.update(realDt, {
      isPlaying: true,
      isGameOver: false,
      speedRatio: diff.ratio,
      hasGround: ground.hasGround,
      groundY: ground.groundY,
      time: this._elapsed
    });

    if (pEvents?.fellInGap) {
      this._triggerGameOver('gap');
      return;
    }

    // Move world, city, obstacles, collectibles, power-ups
    this.worldGenerator.update(realDt, worldSpeed, diff.factor);
    this.city.update(realDt, worldSpeed);
    this.obstacleManager.update(realDt, worldSpeed, this._elapsed);

    const magnetActive = this.powerUpManager.isActive(POWERUP_TYPES.MAGNET);
    const multActive = this.powerUpManager.isActive(POWERUP_TYPES.MULTIPLIER);
    const shieldActive = this.powerUpManager.isActive(POWERUP_TYPES.SHIELD);
    this.player.setPowerUpVisuals({ shield: shieldActive, magnet: magnetActive });

    this.coinManager.update(realDt, worldSpeed, this._elapsed, this.player.getPosition(), magnetActive, (x, y, z, isBonus) => {
      const { pts, combo } = this.scoreManager.addCore(isBonus, multActive);
      this.audio.playCoin(isBonus, combo);
      this.effects.onCoinCollected(x, y, z, isBonus, pts, combo, this.player.getPosition(), this.camera.camera);
    });

    this.powerUpManager.update(realDt, worldSpeed, this._elapsed, this.player.getPosition(), (type, x, y, z) => {
      this.scoreManager.recordPowerUp();
      this.saveManager.recordPowerUpUsed(type);
      this._checkAchievements(true);
      this.audio.playPowerUp();
      const cfg = POWERUP_CONFIG[type];
      this.effects.onPowerUpActivated(x, y, z, cfg.color, cfg.hex, `${cfg.shortLabel}!`, this.player.getPosition(), this.camera.camera);
      this.hud.showToast(`${cfg.label} ONLINE`, 1400);
    });

    // Subtle ground sparks while sliding
    if (this.player.physics.isSliding && Math.random() < 0.45) {
      const sp = this.player.getPosition();
      this.particles.emit(sp.x + (Math.random() - 0.5) * 0.4, sp.y + 0.08, sp.z + 0.35, 0xfca311, 2, 3.2, 0.2);
    }

    // Collision detection against active obstacles
    const hitItem = this.collisionManager.checkObstacles(
      this.player.getColliderBox(),
      this.obstacleManager.getActiveBoxes()
    );
    if (hitItem) {
      if (this.powerUpManager.consumeShield()) {
        this.obstacleManager.consumeObstacle(hitItem);
        this.audio.playShieldBreak();
        this.camera.shake(0.55);
        this.effects.screenFlash('rgba(56, 189, 248, 0.32)', 0.28);
        const p = this.player.getPosition();
        this.particles.emit(p.x, p.y + 1.0, p.z, 0x38bdf8, 26, 8.0, 0.6);
        this.effects.spawnShockwave(p.x, p.y + 1.0, p.z, 0x38bdf8, 5.2, 0.5, false);
        this.hud.showToast('SHIELD ABSORBED IMPACT', 1200);
      } else {
        this._triggerGameOver('collision');
        return;
      }
    }

    // Score, distance milestones & missions
    const milestone = this.scoreManager.addDistance(worldSpeed * realDt, multActive);
    if (milestone) {
      this.effects.triggerMilestone(milestone.meters, milestone.bonusPts, this.player.getPosition());
    }
    const missionDone = this.scoreManager.update(dt);
    if (missionDone) {
      this.audio.playPowerUp();
      this.hud.showToast(`MISSION COMPLETE +${missionDone.reward}`, 2000);
      this.effects.spawnConfettiCannons(22);
    }

    // Environment & district shifts
    const changedDistrict = this.environment.update(realDt, this.scoreManager.distance, worldSpeed, slowMoActive);
    if (changedDistrict) {
      this.worldGenerator.applyDistrict(changedDistrict);
      this.hud.showToast(`ENTERING ${changedDistrict.name}`, 2000);
    }
    this.lighting.update(realDt, this.player.getPosition().x);
    this.particles.update(realDt, worldSpeed);

    // Camera tracking
    this.camera.updatePlay(
      realDt,
      this.player.getPosition(),
      this.player.physics.lateralVelocity,
      this.player.physics.isSliding,
      diff.ratio,
      slowMoActive
    );

    // HUD update
    this.hud.update({
      score: this.scoreManager.score,
      distance: this.scoreManager.distance,
      cores: this.scoreManager.cores,
      speed: worldSpeed,
      stage: diff.stage,
      districtName: this.environment.currentDistrict.name,
      combo: this.scoreManager.combo,
      activePowerUps: this.powerUpManager.getActiveList(),
      multiplierActive: multActive
    });

    this.renderer.render();
  }

  dispose() {
    this._disposed = true;
    if (this._rafId) window.cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.input?.dispose();
    this.audio?.dispose();
    this.effects?.dispose();
    this.particles?.dispose();
    this.player?.dispose();
    this.worldGenerator?.dispose();
    this.obstacleManager?.dispose();
    this.coinManager?.dispose();
    this.powerUpManager?.dispose();
    this.city?.dispose();
    this.environment?.dispose();
    this.lighting?.dispose();
    this.renderer?.dispose();
  }
}
