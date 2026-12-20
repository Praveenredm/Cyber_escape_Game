import gsap from 'gsap';

export class PauseMenu {
  constructor(root, callbacks) {
    this.root = root;
    this.callbacks = callbacks;

    this.el = document.createElement('div');
    this.el.className = 'screen overlay-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h2 class="panel-title">SYSTEM <span>PAUSED</span></h2>
          <button class="panel-close" id="pm-x" aria-label="Resume">✕</button>
        </div>
        <button class="btn btn-primary" id="pm-resume">RESUME RUN</button>
        <button class="btn" id="pm-restart">RESTART</button>
        <button class="btn btn-purple" id="pm-settings">SETTINGS</button>
        <button class="btn btn-danger" id="pm-menu">MAIN MENU</button>
      </div>
    `;
    this.root.appendChild(this.el);

    this.el.querySelector('#pm-resume').addEventListener('click', () => this.callbacks.onResume());
    this.el.querySelector('#pm-x').addEventListener('click', () => this.callbacks.onResume());
    this.el.querySelector('#pm-restart').addEventListener('click', () => this.callbacks.onRestart());
    this.el.querySelector('#pm-settings').addEventListener('click', () => this.callbacks.onSettings());
    this.el.querySelector('#pm-menu').addEventListener('click', () => this.callbacks.onMenu());
  }

  show() {
    this.el.classList.remove('hidden');
    gsap.fromTo(
      this.el.querySelector('.panel'),
      { opacity: 0, scale: 0.92 },
      { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' }
    );
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
