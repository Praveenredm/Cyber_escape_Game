import gsap from 'gsap';
import { ACHIEVEMENTS, PLAYER_SKINS } from '../core/constants.js';

export class MainMenu {
  constructor(root, callbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.el = document.createElement('div');
    this.el.className = 'screen main-menu hidden';
    this.root.appendChild(this.el);

    this.modalEl = document.createElement('div');
    this.modalEl.className = 'screen overlay-backdrop hidden';
    this.root.appendChild(this.modalEl);

    this._renderMain();
  }

  _renderMain() {
    this.el.innerHTML = `
      <div class="menu-top-bar">
        <div class="menu-badge">
          <span class="dot"></span>
          <span>YEAR 2099 // DATA BREACH ACTIVE</span>
        </div>
        <div class="menu-stats-row">
          <div class="stat-chip">
            <span class="label">HIGH SCORE</span>
            <span class="value" id="mm-highscore">0</span>
          </div>
          <div class="stat-chip purple">
            <span class="label">BEST DIST</span>
            <span class="value" id="mm-bestdist">0m</span>
          </div>
          <div class="stat-chip">
            <span class="label">ENERGY CORES</span>
            <span class="value" id="mm-cores">0</span>
          </div>
        </div>
      </div>

      <div class="menu-hero">
        <div class="hero-kicker">Autonomous Security Alert</div>
        <h1 class="hero-title">CYBER<span>ESCAPE</span></h1>
        <p class="hero-subtitle">
          You stole classified AI data from Nexus Corp. Outrun the patrol drones, leap rooftop chasms, slide beneath laser gates, and survive the neon skyline.
        </p>
        <div class="menu-actions">
          <button class="btn btn-primary" id="mm-play">PLAY RUN</button>
          <div class="menu-secondary-grid">
            <button class="btn btn-purple btn-sm" id="mm-skins">RUNNERS</button>
            <button class="btn btn-sm" id="mm-how">HOW TO PLAY</button>
            <button class="btn btn-sm" id="mm-settings">SETTINGS</button>
            <button class="btn btn-sm" id="mm-achievements">AWARDS</button>
          </div>
          <button class="btn btn-sm" id="mm-credits">CREDITS</button>
        </div>
      </div>

      <div class="menu-bottom-bar">
        <div class="daily-card">
          <div class="kicker" id="mm-daily-date">DAILY MISSION</div>
          <div class="text" id="mm-daily-text">Sprint 300m in a single run</div>
        </div>
        <div class="controls-hint">
          A/D or ←/→ LANE &nbsp;•&nbsp; W/↑/SPACE JUMP &nbsp;•&nbsp; S/↓ SLIDE &nbsp;•&nbsp; P/ESC PAUSE
        </div>
      </div>
    `;

    this.el.querySelector('#mm-play').addEventListener('click', () => this.callbacks.onPlay());
    this.el.querySelector('#mm-settings').addEventListener('click', () => this.callbacks.onSettings());
    this.el.querySelector('#mm-skins').addEventListener('click', () => this.openSkinsModal());
    this.el.querySelector('#mm-how').addEventListener('click', () => this.openHowToPlay());
    this.el.querySelector('#mm-achievements').addEventListener('click', () => this.openAchievements());
    this.el.querySelector('#mm-credits').addEventListener('click', () => this.openCredits());
  }

  updateStats(saveData, mission) {
    this.saveData = saveData;
    this.el.querySelector('#mm-highscore').textContent = saveData.highScore.toLocaleString();
    this.el.querySelector('#mm-bestdist').textContent = `${saveData.bestDistance.toLocaleString()}m`;
    this.el.querySelector('#mm-cores').textContent = saveData.totalCores.toLocaleString();
    if (mission) {
      this.el.querySelector('#mm-daily-date').textContent = `DAILY MISSION // ${mission.date} (+${mission.reward} PTS)`;
      this.el.querySelector('#mm-daily-text').textContent = mission.title;
    }
  }

  show() {
    this.el.classList.remove('hidden');
    this.modalEl.classList.add('hidden');
    gsap.fromTo(
      this.el.querySelector('.menu-hero'),
      { opacity: 0, x: -24 },
      { opacity: 1, x: 0, duration: 0.45, ease: 'power2.out' }
    );
  }

  hide() {
    this.el.classList.add('hidden');
    this.modalEl.classList.add('hidden');
  }

  _showModal(html) {
    this.modalEl.innerHTML = html;
    this.modalEl.classList.remove('hidden');
    const panel = this.modalEl.querySelector('.panel');
    if (panel) {
      gsap.fromTo(panel, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' });
    }
    this.modalEl.querySelector('.panel-close')?.addEventListener('click', () => this.closeModal());
  }

  closeModal() {
    this.modalEl.classList.add('hidden');
  }

  openHowToPlay() {
    this.callbacks.onClickSound?.();
    this._showModal(`
      <div class="panel">
        <div class="panel-header">
          <h2 class="panel-title">HOW TO <span>PLAY</span></h2>
          <button class="panel-close" aria-label="Close">✕</button>
        </div>
        <div class="key-table">
          <span class="keycap">A / D / ← / →</span><span>Switch between Left, Center & Right lanes</span>
          <span class="keycap">SPACE / W / ↑</span><span>Jump over lasers & rooftop gaps</span>
          <span class="keycap">S / ↓</span><span>Slide under overhead hazard barriers</span>
          <span class="keycap">P / ESC</span><span>Pause / Resume run</span>
          <span class="keycap">SWIPE</span><span>Mobile touch gestures supported</span>
        </div>
        <p style="color: rgba(229,229,229,0.82); font-size:0.95rem; line-height:1.45;">
          Collect glowing <strong>Energy Cores</strong> for points and combos. Grab <strong>Shield</strong>, <strong>Magnet</strong>, <strong>Slow-Mo</strong>, and <strong>2x Multiplier</strong> orbs to push further into harder city districts.
        </p>
        <button class="btn btn-primary" id="how-ok">GOT IT</button>
      </div>
    `);
    this.modalEl.querySelector('#how-ok').addEventListener('click', () => this.closeModal());
  }

  openSkinsModal() {
    this.callbacks.onClickSound?.();
    const save = this.saveData;
    const cards = PLAYER_SKINS.map((skin) => {
      const unlocked = save.unlockedSkins.includes(skin.id);
      const selected = save.selectedSkin === skin.id;
      const toHex = (n) => `#${n.toString(16).padStart(6, '0')}`;
      return `
        <div class="skin-card ${selected ? 'selected' : ''}">
          <div class="skin-swatches">
            <span class="swatch" style="background:${toHex(skin.suitColor)}"></span>
            <span class="swatch" style="background:${toHex(skin.accentColor)}"></span>
            <span class="swatch" style="background:${toHex(skin.glowColor)}"></span>
          </div>
          <div class="skin-name">${skin.name}</div>
          <div class="skin-desc">${skin.desc}</div>
          <button class="btn btn-sm ${selected ? 'btn-primary' : unlocked ? '' : 'btn-purple'}" data-skin="${skin.id}" data-cost="${skin.cost}">
            ${selected ? 'EQUIPPED' : unlocked ? 'EQUIP' : `UNLOCK (${skin.cost} CORES)`}
          </button>
        </div>
      `;
    }).join('');

    this._showModal(`
      <div class="panel panel-wide">
        <div class="panel-header">
          <h2 class="panel-title">RUNNER <span>SUITS</span></h2>
          <button class="panel-close" aria-label="Close">✕</button>
        </div>
        <div style="font-family:var(--font-mono); font-size:0.82rem; color:var(--orange);">
          AVAILABLE CORES: ${save.totalCores.toLocaleString()}
        </div>
        <div class="skins-grid">${cards}</div>
      </div>
    `);

    this.modalEl.querySelectorAll('[data-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skinId = btn.dataset.skin;
        const cost = Number(btn.dataset.cost);
        this.callbacks.onSelectSkin(skinId, cost);
        this.openSkinsModal();
      });
    });
  }

  openAchievements() {
    this.callbacks.onClickSound?.();
    const save = this.saveData;
    const rows = ACHIEVEMENTS.map((a) => {
      const done = save.unlockedAchievements.includes(a.id);
      return `
        <div class="ach-item ${done ? 'done' : ''}">
          <div>
            <div style="font-family:var(--font-display); font-size:0.86rem; color:${done ? 'var(--orange)' : 'var(--white)'}">${a.title}</div>
            <div style="font-size:0.86rem; color:rgba(229,229,229,0.74)">${a.desc}</div>
          </div>
          <span style="font-family:var(--font-mono); font-size:0.74rem; color:${done ? 'var(--orange)' : 'rgba(255,255,255,0.4)'}">
            ${done ? 'UNLOCKED' : 'LOCKED'}
          </span>
        </div>
      `;
    }).join('');

    this._showModal(`
      <div class="panel panel-wide">
        <div class="panel-header">
          <h2 class="panel-title">FIELD <span>ACHIEVEMENTS</span></h2>
          <button class="panel-close" aria-label="Close">✕</button>
        </div>
        <div class="ach-list">${rows}</div>
      </div>
    `);
  }

  openCredits() {
    this.callbacks.onClickSound?.();
    this._showModal(`
      <div class="panel">
        <div class="panel-header">
          <h2 class="panel-title">CYBER <span>CREDITS</span></h2>
          <button class="panel-close" aria-label="Close">✕</button>
        </div>
        <p style="line-height:1.6; color:var(--grey);">
          <strong>CYBER ESCAPE</strong> — Year 2099 Endless 3D Parkour Runner.<br/>
          Built with <strong>Three.js</strong>, <strong>JavaScript ES Modules</strong>, <strong>Vite</strong>, <strong>GSAP</strong>, and <strong>Howler.js</strong>.<br/>
          All 3D geometry, textures, holographic signs, and procedural synth audio are generated locally in real time.
        </p>
        <button class="btn btn-primary" id="cred-ok">CLOSE</button>
      </div>
    `);
    this.modalEl.querySelector('#cred-ok').addEventListener('click', () => this.closeModal());
  }
}
