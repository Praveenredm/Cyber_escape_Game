import gsap from 'gsap';

export class GameOver {
  constructor(root, callbacks) {
    this.root = root;
    this.callbacks = callbacks;

    this.el = document.createElement('div');
    this.el.className = 'screen overlay-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h2 class="panel-title">LINK <span>SEVERED</span></h2>
        </div>
        <div class="record-banner hidden" id="go-record">NEW HIGH SCORE RECORD</div>
        <div class="gameover-stats">
          <div class="go-stat highlight">
            <div class="label">FINAL SCORE</div>
            <div class="val" id="go-score">0</div>
          </div>
          <div class="go-stat">
            <div class="label">DISTANCE</div>
            <div class="val" id="go-dist">0m</div>
          </div>
          <div class="go-stat">
            <div class="label">CORES COLLECTED</div>
            <div class="val" id="go-cores">0</div>
          </div>
          <div class="go-stat">
            <div class="label">HIGH SCORE</div>
            <div class="val" id="go-high">0</div>
          </div>
        </div>
        <div style="text-align:center; font-family:var(--font-mono); font-size:0.78rem; color:rgba(229,229,229,0.75);">
          BEST DISTANCE: <span id="go-bestdist" style="color:var(--orange)">0m</span>
        </div>
        <button class="btn btn-primary" id="go-restart">RETRY ESCAPE</button>
        <button class="btn" id="go-menu">MAIN MENU</button>
      </div>
    `;
    this.root.appendChild(this.el);

    this.el.querySelector('#go-restart').addEventListener('click', () => this.callbacks.onRestart());
    this.el.querySelector('#go-menu').addEventListener('click', () => this.callbacks.onMenu());
  }

  show({ score, distance, cores, highScore, bestDistance, isNewRecord, previousHighScore = 0 }) {
    const scoreEl = this.el.querySelector('#go-score');
    const distEl = this.el.querySelector('#go-dist');
    const coresEl = this.el.querySelector('#go-cores');
    const highEl = this.el.querySelector('#go-high');
    const bestDistEl = this.el.querySelector('#go-bestdist');
    const recordEl = this.el.querySelector('#go-record');

    scoreEl.textContent = '0';
    distEl.textContent = '0m';
    coresEl.textContent = '0';
    highEl.textContent = Math.floor(highScore).toLocaleString();
    bestDistEl.textContent = `${Math.floor(bestDistance).toLocaleString()}m`;
    recordEl.textContent = isNewRecord
      ? `NEW RECORD! (+${Math.max(0, Math.floor(score - previousHighScore)).toLocaleString()} OVER BEST)`
      : '';
    recordEl.classList.toggle('hidden', !isNewRecord);

    this.el.classList.remove('hidden');
    const panel = this.el.querySelector('.panel');
    const stats = this.el.querySelectorAll('.go-stat');
    const buttons = this.el.querySelectorAll('.btn');

    gsap.killTweensOf([panel, ...stats, ...buttons]);
    gsap.fromTo(panel, { opacity: 0, y: 28, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'power3.out' });
    gsap.fromTo(stats, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.06, delay: 0.12, ease: 'power2.out' });
    gsap.fromTo(buttons, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, stagger: 0.07, delay: 0.28, ease: 'power2.out' });

    const anim = { s: 0, d: 0, c: 0 };
    gsap.to(anim, {
      s: Math.floor(score),
      d: Math.floor(distance),
      c: Math.floor(cores),
      duration: 0.9,
      delay: 0.15,
      ease: 'power2.out',
      onUpdate: () => {
        scoreEl.textContent = Math.floor(anim.s).toLocaleString();
        distEl.textContent = `${Math.floor(anim.d).toLocaleString()}m`;
        coresEl.textContent = Math.floor(anim.c).toLocaleString();
      }
    });
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
