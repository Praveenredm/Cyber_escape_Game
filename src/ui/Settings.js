import gsap from 'gsap';

export class Settings {
  constructor(root, callbacks) {
    this.root = root;
    this.callbacks = callbacks;

    this.el = document.createElement('div');
    this.el.className = 'screen overlay-backdrop hidden';
    this.el.style.zIndex = '20';
    this.root.appendChild(this.el);
  }

  show(currentSettings) {
    this.el.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h2 class="panel-title">SYSTEM <span>SETTINGS</span></h2>
          <button class="panel-close" id="set-close" aria-label="Close">✕</button>
        </div>

        <div class="setting-row">
          <label>Sound Effects</label>
          <label class="toggle">
            <input type="checkbox" id="set-sound" ${currentSettings.soundEnabled ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <div class="setting-row">
          <label>Background Music</label>
          <label class="toggle">
            <input type="checkbox" id="set-music" ${currentSettings.musicEnabled ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <div class="setting-row">
          <label>Master Volume (<span id="set-vol-val">${Math.round(currentSettings.masterVolume * 100)}%</span>)</label>
          <input type="range" id="set-vol" min="0" max="1" step="0.05" value="${currentSettings.masterVolume}" />
        </div>

        <div class="setting-row">
          <label>Graphics Quality</label>
          <select id="set-gfx">
            <option value="high" ${currentSettings.graphicsQuality === 'high' ? 'selected' : ''}>High (Bloom + Shadows)</option>
            <option value="medium" ${currentSettings.graphicsQuality === 'medium' ? 'selected' : ''}>Medium (Shadows)</option>
            <option value="low" ${currentSettings.graphicsQuality === 'low' ? 'selected' : ''}>Low (Battery / Mobile)</option>
          </select>
        </div>

        <div class="setting-row">
          <label>Camera Sensitivity (<span id="set-sens-val">${currentSettings.cameraSensitivity.toFixed(1)}x</span>)</label>
          <input type="range" id="set-sens" min="0.5" max="1.8" step="0.1" value="${currentSettings.cameraSensitivity}" />
        </div>

        <div class="setting-row">
          <label>Camera Distance (<span id="set-dist-val">${currentSettings.cameraDistance.toFixed(1)}</span>)</label>
          <input type="range" id="set-dist" min="6.5" max="11.5" step="0.5" value="${currentSettings.cameraDistance}" />
        </div>

        <div class="setting-row">
          <label>On-Screen Touch Controls</label>
          <label class="toggle">
            <input type="checkbox" id="set-touch" ${currentSettings.showTouchControls ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <button class="btn btn-primary" id="set-done">SAVE & CLOSE</button>
      </div>
    `;

    this.el.classList.remove('hidden');
    gsap.fromTo(
      this.el.querySelector('.panel'),
      { opacity: 0, scale: 0.94 },
      { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' }
    );

    const emitChange = (partial) => this.callbacks.onChange(partial);

    this.el.querySelector('#set-sound').addEventListener('change', (e) => emitChange({ soundEnabled: e.target.checked }));
    this.el.querySelector('#set-music').addEventListener('change', (e) => emitChange({ musicEnabled: e.target.checked }));
    this.el.querySelector('#set-vol').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.el.querySelector('#set-vol-val').textContent = `${Math.round(v * 100)}%`;
      emitChange({ masterVolume: v });
    });
    this.el.querySelector('#set-gfx').addEventListener('change', (e) => emitChange({ graphicsQuality: e.target.value }));
    this.el.querySelector('#set-sens').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.el.querySelector('#set-sens-val').textContent = `${v.toFixed(1)}x`;
      emitChange({ cameraSensitivity: v });
    });
    this.el.querySelector('#set-dist').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.el.querySelector('#set-dist-val').textContent = v.toFixed(1);
      emitChange({ cameraDistance: v });
    });
    this.el.querySelector('#set-touch').addEventListener('change', (e) => emitChange({ showTouchControls: e.target.checked }));

    this.el.querySelector('#set-close').addEventListener('click', () => this.hide());
    this.el.querySelector('#set-done').addEventListener('click', () => this.hide());
  }

  hide() {
    this.el.classList.add('hidden');
    this.callbacks.onClose?.();
  }
}
