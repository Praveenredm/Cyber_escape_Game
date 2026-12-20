import gsap from 'gsap';

export class HUD {
  constructor(root, callbacks) {
    this.root = root;
    this.callbacks = callbacks;

    this.el = document.createElement('div');
    this.el.className = 'hud hidden';
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-left">
          <div class="hud-card">
            <div class="hud-label">SCORE</div>
            <div class="hud-value orange" id="hud-score">0</div>
          </div>
          <div class="hud-card purple">
            <div class="hud-label">DISTANCE</div>
            <div class="hud-value" id="hud-distance">0m</div>
          </div>
          <div class="hud-card cyan">
            <div class="hud-label">CORES</div>
            <div class="hud-value" id="hud-cores">0</div>
          </div>
        </div>

        <div class="hud-center-meta">
          <div class="district-pill" id="hud-district">NEON DISTRICT</div>
          <div class="combo-badge" id="hud-combo">COMBO x1</div>
        </div>

        <div class="hud-right">
          <button class="hud-pause-btn" id="hud-pause" aria-label="Pause Game">II</button>
        </div>
      </div>

      <div class="hud-toast" id="hud-toast"></div>

      <div class="hud-bottom">
        <div class="powerups-bar" id="hud-powerups"></div>
        <div class="speed-gauge">
          <div class="hud-label">SPEED</div>
          <div class="hud-value purple" id="hud-speed">19 m/s</div>
          <div class="speed-stage" id="hud-stage">EASY</div>
        </div>
      </div>
    `;
    this.root.appendChild(this.el);

    this.touchEl = document.createElement('div');
    this.touchEl.className = 'touch-controls hidden';
    this.touchEl.innerHTML = `
      <button class="touch-btn" id="tb-left" aria-label="Move Left">◀</button>
      <button class="touch-btn" id="tb-down" aria-label="Slide">▼</button>
      <button class="touch-btn" id="tb-up" aria-label="Jump">▲</button>
      <button class="touch-btn" id="tb-right" aria-label="Move Right">▶</button>
    `;
    this.root.appendChild(this.touchEl);

    this.el.querySelector('#hud-pause').addEventListener('click', () => this.callbacks.onPause());
    this.touchEl.querySelector('#tb-left').addEventListener('click', () => this.callbacks.onMove('left'));
    this.touchEl.querySelector('#tb-right').addEventListener('click', () => this.callbacks.onMove('right'));
    this.touchEl.querySelector('#tb-up').addEventListener('click', () => this.callbacks.onMove('jump'));
    this.touchEl.querySelector('#tb-down').addEventListener('click', () => this.callbacks.onMove('slide'));

    this._scoreEl = this.el.querySelector('#hud-score');
    this._distEl = this.el.querySelector('#hud-distance');
    this._coresEl = this.el.querySelector('#hud-cores');
    this._speedEl = this.el.querySelector('#hud-speed');
    this._stageEl = this.el.querySelector('#hud-stage');
    this._districtEl = this.el.querySelector('#hud-district');
    this._comboEl = this.el.querySelector('#hud-combo');
    this._powerupsEl = this.el.querySelector('#hud-powerups');
    this._toastEl = this.el.querySelector('#hud-toast');
    this._scoreCard = this._scoreEl.closest('.hud-card');
    this._coresCard = this._coresEl.closest('.hud-card');
    this._lastCores = 0;
    this._toastTimer = null;
  }

  pulseScore() {
    gsap.fromTo(this._scoreEl, { scale: 1.24 }, { scale: 1, duration: 0.22, ease: 'back.out(2)' });
  }

  pulseCores() {
    gsap.fromTo(this._coresEl, { scale: 1.32 }, { scale: 1, duration: 0.24, ease: 'back.out(2)' });
    if (this._coresCard) {
      gsap.fromTo(this._coresCard, { borderTopColor: '#FFD166' }, { borderTopColor: '#00F5D4', duration: 0.35 });
    }
  }

  show(showTouchControls = false) {
    this.el.classList.remove('hidden');
    this.setTouchControlsVisible(showTouchControls);
  }

  hide() {
    this.el.classList.add('hidden');
    this.touchEl.classList.add('hidden');
    this._toastEl.classList.remove('visible');
  }

  setTouchControlsVisible(visible) {
    if (visible) this.touchEl.classList.remove('hidden');
    else this.touchEl.classList.add('hidden');
  }

  showToast(message, duration = 1800) {
    this._toastEl.textContent = message;
    this._toastEl.classList.add('visible');
    if (this._toastTimer) window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this._toastEl.classList.remove('visible');
    }, duration);
  }

  update({ score, distance, cores, speed, stage, districtName, combo, activePowerUps, multiplierActive }) {
    this._scoreEl.textContent = Math.floor(score).toLocaleString();
    this._distEl.textContent = `${Math.floor(distance).toLocaleString()}m`;
    this._coresEl.textContent = cores.toLocaleString();
    if (cores > this._lastCores) {
      this.pulseCores();
      this.pulseScore();
    }
    this._lastCores = cores;
    if (this._scoreCard) {
      this._scoreCard.classList.toggle('multiplier-glow', Boolean(multiplierActive));
    }
    this._speedEl.textContent = `${Math.round(speed)} m/s`;
    this._stageEl.textContent = stage;
    if (districtName) this._districtEl.textContent = districtName;

    if (combo >= 3) {
      this._comboEl.textContent = `COMBO x${combo}`;
      this._comboEl.classList.add('visible');
    } else {
      this._comboEl.classList.remove('visible');
    }

    if (activePowerUps.length === 0) {
      if (this._powerupsEl.innerHTML !== '') this._powerupsEl.innerHTML = '';
    } else {
      this._powerupsEl.innerHTML = activePowerUps.map((p) => `
        <div class="powerup-item" style="border-color:${p.hex}">
          <div class="powerup-item-top" style="color:${p.hex}">
            <span>${p.label}</span>
            <span>${p.remaining.toFixed(1)}s</span>
          </div>
          <div class="powerup-track">
            <div class="powerup-fill" style="width:${Math.round(p.ratio * 100)}%; background:${p.hex};"></div>
          </div>
        </div>
      `).join('');
    }
  }
}
