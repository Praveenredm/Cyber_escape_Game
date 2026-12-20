export class PlayerController {
  constructor(physics) {
    this.physics = physics;
    this._jumpBuffer = 0;
    this._slideBuffer = 0;
    this.bufferWindow = 0.14;
  }

  reset() {
    this._jumpBuffer = 0;
    this._slideBuffer = 0;
  }

  moveLeft() {
    this.physics.changeLane(-1);
  }

  moveRight() {
    this.physics.changeLane(1);
  }

  jump() {
    if (!this.physics.requestJump()) {
      this._jumpBuffer = this.bufferWindow;
    }
  }

  slide() {
    if (!this.physics.requestSlide()) {
      this._slideBuffer = this.bufferWindow;
    }
  }

  update(dt) {
    if (this._jumpBuffer > 0) {
      this._jumpBuffer = Math.max(0, this._jumpBuffer - dt);
      if (this.physics.requestJump()) {
        this._jumpBuffer = 0;
      }
    }
    if (this._slideBuffer > 0) {
      this._slideBuffer = Math.max(0, this._slideBuffer - dt);
      if (this.physics.requestSlide()) {
        this._slideBuffer = 0;
      }
    }
  }
}
