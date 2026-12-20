import * as THREE from 'three';
import { LANES } from '../core/constants.js';

export class PlayerPhysics {
  constructor() {
    this.position = new THREE.Vector3(0, 0, 0);
    this.laneIndex = 1; // 0: left (-3), 1: center (0), 2: right (+3)
    this.targetX = LANES[1];
    this.lateralVelocity = 0;
    this.verticalVelocity = 0;

    this.gravity = -44;
    this.jumpForce = 16.2;
    this.fastFallVelocity = -28;
    this.laneSpeed = 16;

    this.isGrounded = true;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.slideDuration = 0.72;
    this.landingTimer = 0;
    this.coyoteTimer = 0;
    this.coyoteDuration = 0.1;

    this.normalHeight = 1.9;
    this.slideHeight = 0.85;
    this.colliderHeight = this.normalHeight;
    this.colliderHalfWidth = 0.38;
    this.colliderHalfDepth = 0.36;

    this.onJump = null;
    this.onLand = null;
    this.onSlide = null;
    this.onLaneChange = null;
  }

  reset() {
    this.position.set(0, 0, 0);
    this.laneIndex = 1;
    this.targetX = LANES[1];
    this.lateralVelocity = 0;
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.landingTimer = 0;
    this.coyoteTimer = 0;
    this.colliderHeight = this.normalHeight;
  }

  changeLane(delta) {
    const next = THREE.MathUtils.clamp(this.laneIndex + delta, 0, 2);
    if (next !== this.laneIndex) {
      this.laneIndex = next;
      this.targetX = LANES[this.laneIndex];
      if (this.onLaneChange) this.onLaneChange(this.laneIndex);
      return true;
    }
    return false;
  }

  requestJump() {
    if (this.isGrounded || this.coyoteTimer > 0) {
      this.isGrounded = false;
      this.isJumping = true;
      this.coyoteTimer = 0;
      if (this.isSliding) {
        this.isSliding = false;
        this.slideTimer = 0;
        this.colliderHeight = this.normalHeight;
      }
      this.verticalVelocity = this.jumpForce;
      if (this.onJump) this.onJump();
      return true;
    }
    return false;
  }

  requestSlide() {
    if (!this.isGrounded) {
      // Slam downward into a slide for responsive parkour feel
      this.verticalVelocity = Math.min(this.verticalVelocity, this.fastFallVelocity);
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.colliderHeight = this.slideHeight;
      if (this.onSlide) this.onSlide();
      return true;
    }
    if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.colliderHeight = this.slideHeight;
      if (this.onSlide) this.onSlide();
      return true;
    }
    // Extend slide slightly if tapped again near the end
    if (this.slideTimer < 0.25) {
      this.slideTimer = this.slideDuration * 0.8;
      return true;
    }
    return false;
  }

  update(dt, groundY = 0, hasGround = true) {
    const events = { landed: false, fellInGap: false };

    // Smooth lateral lane transition
    const prevX = this.position.x;
    const diffX = this.targetX - this.position.x;
    const maxStep = this.laneSpeed * dt;
    if (Math.abs(diffX) <= maxStep) {
      this.position.x = this.targetX;
    } else {
      this.position.x += Math.sign(diffX) * maxStep;
      // Add subtle spring easing for snappy finish
      this.position.x = THREE.MathUtils.lerp(this.position.x, this.targetX, Math.min(1, dt * 11));
    }
    this.lateralVelocity = dt > 0 ? (this.position.x - prevX) / dt : 0;

    // Slide timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
        this.slideTimer = 0;
        this.colliderHeight = this.normalHeight;
      }
    }

    if (this.landingTimer > 0) {
      this.landingTimer = Math.max(0, this.landingTimer - dt);
    }

    // Vertical physics + gap detection
    const wasGrounded = this.isGrounded;
    if (hasGround && this.position.y <= groundY + 0.06 && this.verticalVelocity <= 0) {
      if (!wasGrounded) {
        events.landed = true;
        this.landingTimer = 0.16;
        if (this.onLand) this.onLand();
      }
      this.position.y = groundY;
      this.verticalVelocity = 0;
      this.isGrounded = true;
      this.isJumping = false;
      this.coyoteTimer = this.coyoteDuration;
    } else {
      if (wasGrounded && !hasGround) {
        // Just stepped off a rooftop edge: allow coyote jump window
        this.coyoteTimer = this.coyoteDuration;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      this.isGrounded = false;
      this.verticalVelocity += this.gravity * dt;
      this.position.y += this.verticalVelocity * dt;

      if (hasGround && this.position.y <= groundY && this.verticalVelocity <= 0) {
        // Prevent tunneling through rooftop
        if (this.position.y >= groundY - 1.35) {
          this.position.y = groundY;
          this.verticalVelocity = 0;
          this.isGrounded = true;
          this.isJumping = false;
          this.coyoteTimer = this.coyoteDuration;
          events.landed = true;
          this.landingTimer = 0.16;
          if (this.onLand) this.onLand();
        }
      }

      if (this.position.y < -5.8) {
        events.fellInGap = true;
      }
    }

    return events;
  }
}
