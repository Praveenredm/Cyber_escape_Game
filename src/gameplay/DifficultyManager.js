export class DifficultyManager {
  constructor() {
    this.baseSpeed = 19;
    this.maxSpeed = 42;
    this.currentSpeed = this.baseSpeed;
    this.stage = 'EASY';
    this.factor = 0;
  }

  reset() {
    this.currentSpeed = this.baseSpeed;
    this.stage = 'EASY';
    this.factor = 0;
  }

  update(distance) {
    // Progressive smooth ramp capped at maxSpeed
    const ratio = Math.min(1, distance / 3400);
    this.factor = ratio;
    this.currentSpeed = this.baseSpeed + (this.maxSpeed - this.baseSpeed) * Math.pow(ratio, 0.78);

    if (distance < 500) this.stage = 'EASY';
    else if (distance < 1500) this.stage = 'MEDIUM';
    else if (distance < 3000) this.stage = 'HARD';
    else this.stage = 'EXTREME';

    return {
      speed: this.currentSpeed,
      ratio,
      stage: this.stage
    };
  }
}
