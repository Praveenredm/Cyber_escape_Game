export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.handlers = {
      left: null,
      right: null,
      jump: null,
      slide: null,
      pause: null
    };

    this._touchStartX = 0;
    this._touchStartY = 0;
    this._touchActive = false;
    this._swipeThreshold = 34;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onTouchStart = this._handleTouchStart.bind(this);
    this._onTouchMove = this._handleTouchMove.bind(this);
    this._onTouchEnd = this._handleTouchEnd.bind(this);

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    this.domElement.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.domElement.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.domElement.addEventListener('touchend', this._onTouchEnd, { passive: true });
  }

  bind(handlers) {
    this.handlers = { ...this.handlers, ...handlers };
  }

  _handleKeyDown(e) {
    if (e.repeat) return;
    const code = e.code;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'ArrowLeft' || code === 'KeyA') {
      this.handlers.left?.();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      this.handlers.right?.();
    } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.handlers.jump?.();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      this.handlers.slide?.();
    } else if (code === 'Escape' || code === 'KeyP') {
      this.handlers.pause?.();
    }
  }

  _handleTouchStart(e) {
    if (!e.touches.length) return;
    const t = e.touches[0];
    this._touchStartX = t.clientX;
    this._touchStartY = t.clientY;
    this._touchActive = true;
  }

  _handleTouchMove(e) {
    if (!this._touchActive || !e.touches.length) return;
    e.preventDefault();
    const t = e.touches[0];
    const dx = t.clientX - this._touchStartX;
    const dy = t.clientY - this._touchStartY;

    if (Math.abs(dx) < this._swipeThreshold && Math.abs(dy) < this._swipeThreshold) return;

    this._touchActive = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) this.handlers.right?.();
      else this.handlers.left?.();
    } else {
      if (dy < 0) this.handlers.jump?.();
      else this.handlers.slide?.();
    }
  }

  _handleTouchEnd() {
    this._touchActive = false;
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    this.domElement.removeEventListener('touchstart', this._onTouchStart);
    this.domElement.removeEventListener('touchmove', this._onTouchMove);
    this.domElement.removeEventListener('touchend', this._onTouchEnd);
  }
}
