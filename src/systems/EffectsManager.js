import * as THREE from 'three';
import gsap from 'gsap';

const MAX_CONFETTI = 160;
const MAX_FIREWORKS = 180;
const RING_POOL_SIZE = 10;

export class EffectsManager {
  constructor({ scene, uiRoot, camera, particles, audio }) {
    this.scene = scene;
    this.uiRoot = uiRoot;
    this.camera = camera;
    this.particles = particles;
    this.audio = audio;

    this._slowMoTimer = 0;
    this._slowMoTarget = 1.0;
    this._slowMoCurrent = 1.0;

    this._confetti = [];
    this._fireworks = [];
    this._activeCelebration = false;
    this._celebrationTimeout = null;
    this._fireworkInterval = null;
    this._achQueue = [];
    this._showingAch = false;
    this._milestoneTimeout = null;
    this._glitchTimeout = null;

    this._init3DRingPool();
    this._initOverlays();
    this._initFXCanvas();
  }

  _init3DRingPool() {
    this._ringGeo = new THREE.RingGeometry(0.55, 0.78, 28);
    this._ringPool = [];
    for (let i = 0; i < RING_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfca311,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(this._ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this._ringPool.push({ mesh, mat, active: false, life: 0, maxLife: 0.5, endScale: 4 });
    }
  }

  _initOverlays() {
    // Screen flash
    this.flashEl = document.createElement('div');
    this.flashEl.className = 'fx-flash';
    this.uiRoot.appendChild(this.flashEl);

    // Subtle glitch overlay
    this.glitchEl = document.createElement('div');
    this.glitchEl.className = 'fx-glitch';
    this.uiRoot.appendChild(this.glitchEl);

    // Floating score text layer
    this.floatLayer = document.createElement('div');
    this.floatLayer.className = 'fx-float-layer';
    this.uiRoot.appendChild(this.floatLayer);
    this._floatPool = [];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('div');
      el.className = 'fx-float-text';
      el.style.display = 'none';
      this.floatLayer.appendChild(el);
      this._floatPool.push({ el, active: false });
    }

    // Distance Milestone full-width banner
    this.milestoneEl = document.createElement('div');
    this.milestoneEl.className = 'fx-milestone hidden';
    this.milestoneEl.innerHTML = `
      <div class="fx-milestone-inner">
        <div class="fx-milestone-kicker">MILESTONE REACHED!</div>
        <div class="fx-milestone-dist" id="fx-ms-dist">1000 METRES</div>
        <div class="fx-milestone-sub" id="fx-ms-sub">YOU ARE GETTING FASTER!</div>
      </div>
    `;
    this.uiRoot.appendChild(this.milestoneEl);

    // Top-right Achievement Unlock toast
    this.achEl = document.createElement('div');
    this.achEl.className = 'fx-achievement hidden';
    this.achEl.innerHTML = `
      <div class="fx-ach-icon" aria-hidden="true">★</div>
      <div class="fx-ach-body">
        <div class="fx-ach-kicker">ACHIEVEMENT UNLOCKED</div>
        <div class="fx-ach-title" id="fx-ach-title">TITLE</div>
        <div class="fx-ach-desc" id="fx-ach-desc">Description</div>
      </div>
    `;
    this.uiRoot.appendChild(this.achEl);

    // New High Score Celebration overlay
    this.recordEl = document.createElement('div');
    this.recordEl.className = 'fx-record-overlay hidden';
    this.recordEl.innerHTML = `
      <div class="fx-record-glow"></div>
      <div class="fx-record-card">
        <div class="fx-trophy" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="76" height="76" fill="none">
            <path d="M18 10h28v16c0 8.8-6.3 16-14 16s-14-7.2-14-16V10Z" fill="#FCA311" stroke="#FFF3C4" stroke-width="2.5"/>
            <path d="M18 16H10c0 9 3.5 14 9 14" stroke="#FCA311" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M46 16h8c0 9-3.5 14-9 14" stroke="#FCA311" stroke-width="3.5" stroke-linecap="round"/>
            <rect x="27" y="42" width="10" height="8" fill="#E09100"/>
            <rect x="20" y="50" width="24" height="6" rx="2" fill="#FCA311" stroke="#FFF3C4" stroke-width="2"/>
            <polygon points="32,16 34.8,22 41,22.8 36.4,27 37.6,33 32,29.8 26.4,33 27.6,27 23,22.8 29.2,22" fill="#080B14"/>
          </svg>
        </div>
        <div class="fx-record-title">NEW RECORD!</div>
        <div class="fx-record-sub">YOU BEAT YOUR BEST!</div>
        <div class="fx-record-score">SCORE: <span id="fx-rec-val">0</span></div>
        <div class="fx-record-hint">CLICK TO CONTINUE</div>
      </div>
    `;
    this.recordEl.addEventListener('click', () => this.dismissRecordCelebration());
    this.uiRoot.appendChild(this.recordEl);
  }

  _initFXCanvas() {
    this.fxCanvas = document.createElement('canvas');
    this.fxCanvas.className = 'fx-canvas';
    this.uiRoot.appendChild(this.fxCanvas);
    this.fxCtx = this.fxCanvas.getContext('2d');
    this.resize();
  }

  resize() {
    if (!this.fxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.fxCanvas.width = Math.max(1, Math.floor(w * dpr));
    this.fxCanvas.height = Math.max(1, Math.floor(h * dpr));
    this.fxCanvas.style.width = `${w}px`;
    this.fxCanvas.style.height = `${h}px`;
    this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ===== TIME SCALE / SLOW MOTION =====
  triggerSlowMo(scale = 0.45, duration = 0.65) {
    this._slowMoTarget = Math.max(0.2, Math.min(1, scale));
    this._slowMoTimer = Math.max(this._slowMoTimer, duration);
  }

  getTimeScale() {
    return this._slowMoCurrent;
  }

  // ===== 3D SHOCKWAVE RINGS =====
  spawnShockwave(x, y, z, colorHex = 0xfca311, endScale = 4.2, duration = 0.48, flat = true) {
    const slot = this._ringPool.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    slot.endScale = endScale;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.9;
    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
    slot.mesh.scale.set(0.4, 0.4, 0.4);
    slot.mesh.visible = true;
  }

  // ===== SCREEN FLASH & GLITCH =====
  screenFlash(color = 'rgba(252, 163, 17, 0.28)', duration = 0.22) {
    if (!this.flashEl) return;
    gsap.killTweensOf(this.flashEl);
    this.flashEl.style.background = color;
    gsap.fromTo(
      this.flashEl,
      { opacity: 1 },
      { opacity: 0, duration, ease: 'power2.out' }
    );
  }

  triggerGlitch(durationMs = 340) {
    if (!this.glitchEl) return;
    this.glitchEl.classList.add('active');
    if (this._glitchTimeout) window.clearTimeout(this._glitchTimeout);
    this._glitchTimeout = window.setTimeout(() => {
      this.glitchEl.classList.remove('active');
    }, durationMs);
  }

  // ===== CAMERA SHAKE =====
  shakeCamera(amount = 0.35) {
    this.camera?.shake(amount);
  }

  // ===== FLOATING SCORE TEXT =====
  spawnFloatingText(text, worldPos, cameraObj, color = '#FCA311', isBig = false) {
    const slot = this._floatPool.find((f) => !f.active);
    if (!slot) return;

    let sx = window.innerWidth * 0.5 + (Math.random() - 0.5) * 80;
    let sy = window.innerHeight * 0.48;

    if (worldPos && cameraObj) {
      const proj = worldPos.clone().project(cameraObj);
      sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
      sy = (-proj.y * 0.5 + 0.5) * window.innerHeight - 24;
    }

    slot.active = true;
    const el = slot.el;
    el.textContent = text;
    el.style.color = color;
    el.style.left = `${Math.round(sx)}px`;
    el.style.top = `${Math.round(sy)}px`;
    el.style.fontSize = isBig ? '1.25rem' : '0.98rem';
    el.style.display = 'block';

    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { opacity: 1, y: 0, scale: isBig ? 0.75 : 0.85 },
      {
        opacity: 0,
        y: isBig ? -68 : -48,
        scale: isBig ? 1.25 : 1.05,
        duration: isBig ? 0.85 : 0.65,
        ease: 'power2.out',
        onComplete: () => {
          el.style.display = 'none';
          slot.active = false;
        }
      }
    );
  }

  // ===== COIN & POWER-UP COMBINED FEEDBACK =====
  onCoinCollected(x, y, z, isBonus, pts, combo, playerPos, cameraObj) {
    this.particles?.emit(
      x, y, z,
      isBonus ? 0xc084fc : 0xfca311,
      isBonus ? 20 : 10,
      isBonus ? 6.8 : 4.8,
      isBonus ? 0.55 : 0.38
    );
    if (isBonus) {
      this.spawnShockwave(x, y, z, 0xa855f7, 3.0, 0.4, false);
      this.screenFlash('rgba(168, 85, 247, 0.22)', 0.22);
      this.camera?.shake(0.22);
      this.spawnFloatingText(`+${pts} BONUS!`, playerPos, cameraObj, '#D8B4FE', true);
    } else {
      this.camera?.shake(0.08);
      const label = combo >= 5 ? `+${pts} x${combo}` : `+${pts}`;
      this.spawnFloatingText(label, playerPos, cameraObj, '#FCA311', combo >= 5);
    }
  }

  onPowerUpActivated(x, y, z, colorHex, hexStr, label, playerPos, cameraObj) {
    this.particles?.emit(x, y, z, colorHex, 24, 7.2, 0.6);
    this.spawnShockwave(x, Math.max(0.12, y - 0.6), z, colorHex, 5.2, 0.55, true);
    this.screenFlash(`${hexStr}33`, 0.28);
    this.camera?.shake(0.28);
    this.spawnFloatingText(label, playerPos, cameraObj, hexStr, true);
  }

  // ===== DISTANCE MILESTONE CELEBRATION =====
  triggerMilestone(meters, bonusPts, playerPos) {
    this.audio?.playMilestone();
    this.triggerSlowMo(0.55, 0.55);
    this.screenFlash('rgba(252, 163, 17, 0.28)', 0.32);
    this.camera?.shake(0.25);

    if (playerPos) {
      this.particles?.emit(playerPos.x, playerPos.y + 1.2, playerPos.z, 0xfca311, 24, 7.5, 0.65);
      this.spawnShockwave(playerPos.x, 0.12, playerPos.z, 0xfca311, 6.2, 0.6, true);
    }

    const distEl = this.milestoneEl.querySelector('#fx-ms-dist');
    const subEl = this.milestoneEl.querySelector('#fx-ms-sub');
    distEl.textContent = `${meters.toLocaleString()} METRES`;
    subEl.textContent = meters >= 3000
      ? `EXTREME SPEED! +${bonusPts} BONUS`
      : `YOU ARE GETTING FASTER! +${bonusPts} BONUS`;

    this.milestoneEl.classList.remove('hidden');
    gsap.killTweensOf(this.milestoneEl);
    gsap.fromTo(
      this.milestoneEl,
      { opacity: 0, scale: 0.92, y: -12 },
      { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: 'back.out(1.6)' }
    );

    if (this._milestoneTimeout) window.clearTimeout(this._milestoneTimeout);
    this._milestoneTimeout = window.setTimeout(() => {
      gsap.to(this.milestoneEl, {
        opacity: 0,
        y: -14,
        duration: 0.25,
        onComplete: () => this.milestoneEl.classList.add('hidden')
      });
    }, 2200);
  }

  // ===== ACHIEVEMENT UNLOCK TOAST =====
  queueAchievement(ach) {
    this._achQueue.push(ach);
    if (!this._showingAch) {
      this._showNextAchievement();
    }
  }

  _showNextAchievement() {
    if (this._achQueue.length === 0) {
      this._showingAch = false;
      return;
    }
    this._showingAch = true;
    const ach = this._achQueue.shift();

    this.audio?.playAchievement();
    this.achEl.querySelector('#fx-ach-title').textContent = ach.title;
    this.achEl.querySelector('#fx-ach-desc').textContent = ach.desc;
    this.achEl.classList.remove('hidden');

    // Small golden confetti spark burst near top-right
    this._spawnFirework(window.innerWidth - 130, 80, '#FCA311', 18);

    gsap.killTweensOf(this.achEl);
    gsap.fromTo(
      this.achEl,
      { opacity: 0, x: 80 },
      { opacity: 1, x: 0, duration: 0.32, ease: 'power3.out' }
    );

    window.setTimeout(() => {
      gsap.to(this.achEl, {
        opacity: 0,
        x: 60,
        duration: 0.26,
        onComplete: () => {
          this.achEl.classList.add('hidden');
          this._showNextAchievement();
        }
      });
    }, 2700);
  }

  // ===== CONFETTI & FIREWORKS =====
  spawnConfettiCannons(countPerSide = 45) {
    const palette = ['#FCA311', '#FFD166', '#FFF3C4', '#A855F7', '#FFFFFF'];
    const h = window.innerHeight;
    const w = window.innerWidth;

    const launch = (originX, dirX) => {
      for (let i = 0; i < countPerSide; i++) {
        if (this._confetti.length >= MAX_CONFETTI) break;
        const speed = 280 + Math.random() * 440;
        const angle = -Math.PI * (0.22 + Math.random() * 0.24);
        this._confetti.push({
          x: originX,
          y: h * (0.58 + Math.random() * 0.22),
          vx: Math.cos(angle) * speed * dirX,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 2.6 + Math.random() * 1.6,
          maxLife: 4.2
        });
      }
    };

    launch(0, 1);
    launch(w, -1);
  }

  _spawnFirework(cx, cy, baseColor = '#FCA311', count = 28) {
    const colors = [baseColor, '#FFD166', '#FFFFFF', '#A855F7'];
    for (let i = 0; i < count; i++) {
      if (this._fireworks.length >= MAX_FIREWORKS) break;
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const spd = 70 + Math.random() * 210;
      this._fireworks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2 + Math.random() * 2.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.75 + Math.random() * 0.55,
        maxLife: 1.3
      });
    }
  }

  // ===== NEW HIGH SCORE CELEBRATION =====
  triggerNewRecordCelebration(newScore, previousBest) {
    this._activeCelebration = true;
    this.audio?.playNewRecord();
    this.screenFlash('rgba(252, 163, 17, 0.4)', 0.45);
    this.camera?.shake(0.45);

    this.recordEl.classList.remove('hidden');
    const scoreSpan = this.recordEl.querySelector('#fx-rec-val');
    const card = this.recordEl.querySelector('.fx-record-card');
    const trophy = this.recordEl.querySelector('.fx-trophy');

    const counter = { val: Math.max(0, Math.floor(previousBest)) };
    scoreSpan.textContent = counter.val.toLocaleString();

    gsap.killTweensOf(card);
    gsap.killTweensOf(trophy);
    gsap.fromTo(card, { opacity: 0, scale: 0.78, y: 24 }, { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'back.out(1.7)' });
    gsap.fromTo(trophy, { scale: 0.4, rotation: -12 }, { scale: 1.05, rotation: 0, duration: 0.65, ease: 'elastic.out(1, 0.5)' });
    gsap.to(counter, {
      val: Math.floor(newScore),
      duration: 1.5,
      ease: 'power2.out',
      onUpdate: () => {
        scoreSpan.textContent = Math.floor(counter.val).toLocaleString();
      }
    });

    // Dual golden confetti cannons + sequential fireworks
    this.spawnConfettiCannons(55);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this._spawnFirework(w * 0.25, h * 0.28, '#FCA311', 32);
    this._spawnFirework(w * 0.75, h * 0.25, '#A855F7', 30);

    let bursts = 0;
    if (this._fireworkInterval) window.clearInterval(this._fireworkInterval);
    this._fireworkInterval = window.setInterval(() => {
      if (!this._activeCelebration || bursts >= 4) {
        window.clearInterval(this._fireworkInterval);
        this._fireworkInterval = null;
        return;
      }
      bursts += 1;
      const fx = w * (0.18 + Math.random() * 0.64);
      const fy = h * (0.18 + Math.random() * 0.3);
      this._spawnFirework(fx, fy, bursts % 2 === 0 ? '#FCA311' : '#C084FC', 26);
    }, 650);

    if (this._celebrationTimeout) window.clearTimeout(this._celebrationTimeout);
    this._celebrationTimeout = window.setTimeout(() => {
      this.dismissRecordCelebration();
    }, 4200);
  }

  dismissRecordCelebration() {
    if (!this._activeCelebration) return;
    this._activeCelebration = false;
    if (this._celebrationTimeout) {
      window.clearTimeout(this._celebrationTimeout);
      this._celebrationTimeout = null;
    }
    if (this._fireworkInterval) {
      window.clearInterval(this._fireworkInterval);
      this._fireworkInterval = null;
    }
    gsap.to(this.recordEl, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => {
        this.recordEl.classList.add('hidden');
        this.recordEl.style.opacity = '';
      }
    });
  }

  // ===== MAIN UPDATE LOOP =====
  update(realDt, isPaused = false) {
    if (isPaused) return;

    // Update timed slow-motion scale smoothly
    if (this._slowMoTimer > 0) {
      this._slowMoTimer = Math.max(0, this._slowMoTimer - realDt);
      if (this._slowMoTimer <= 0) this._slowMoTarget = 1.0;
    }
    this._slowMoCurrent += (this._slowMoTarget - this._slowMoCurrent) * Math.min(1, realDt * 9);

    // Update 3D shockwave rings
    for (let i = 0; i < this._ringPool.length; i++) {
      const r = this._ringPool[i];
      if (!r.active) continue;
      r.life -= realDt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const s = 0.4 + t * r.endScale;
      r.mesh.scale.set(s, s, s);
      r.mat.opacity = (1 - t) * 0.85;
    }

    // Update 2D canvas confetti & fireworks
    const ctx = this.fxCtx;
    if (!ctx) return;
    const hasParticles = this._confetti.length > 0 || this._fireworks.length > 0;
    if (!hasParticles) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = this._confetti.length - 1; i >= 0; i--) {
      const c = this._confetti[i];
      c.life -= realDt;
      if (c.life <= 0) {
        this._confetti.splice(i, 1);
        continue;
      }
      c.vy += 420 * realDt; // gravity
      c.vx *= 1 - realDt * 0.45;
      c.x += c.vx * realDt;
      c.y += c.vy * realDt;
      c.rot += c.vRot * realDt;

      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life * 1.4);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size * 0.5, -c.size * 0.3, c.size, c.size * 0.6);
      ctx.restore();
    }

    for (let i = this._fireworks.length - 1; i >= 0; i--) {
      const f = this._fireworks[i];
      f.life -= realDt;
      if (f.life <= 0) {
        this._fireworks.splice(i, 1);
        continue;
      }
      f.vy += 180 * realDt;
      f.vx *= 1 - realDt * 1.8;
      f.x += f.vx * realDt;
      f.y += f.vy * realDt;

      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  reset() {
    this._slowMoTimer = 0;
    this._slowMoTarget = 1.0;
    this._slowMoCurrent = 1.0;
    this._confetti.length = 0;
    this._fireworks.length = 0;
    this.dismissRecordCelebration();
    this.milestoneEl.classList.add('hidden');
    this.glitchEl.classList.remove('active');
    this.flashEl.style.opacity = '0';
    for (let i = 0; i < this._ringPool.length; i++) {
      this._ringPool[i].active = false;
      this._ringPool[i].mesh.visible = false;
    }
    for (let i = 0; i < this._floatPool.length; i++) {
      this._floatPool[i].active = false;
      this._floatPool[i].el.style.display = 'none';
    }
  }

  dispose() {
    this.reset();
    if (this._milestoneTimeout) window.clearTimeout(this._milestoneTimeout);
    if (this._glitchTimeout) window.clearTimeout(this._glitchTimeout);
    this._ringGeo.dispose();
    this._ringPool.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    });
    this.fxCanvas?.remove();
    this.flashEl?.remove();
    this.glitchEl?.remove();
    this.floatLayer?.remove();
    this.milestoneEl?.remove();
    this.achEl?.remove();
    this.recordEl?.remove();
  }
}
