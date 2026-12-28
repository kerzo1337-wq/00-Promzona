import * as THREE from 'three';
import { PhysicsWorld } from '../core/Physics';
import { AudioEngine } from '../core/AudioEngine';
import { InputSnapshot } from '../core/Input';

export class PlayerController {
  public readonly position = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0;
  public hp = 100;
  public maxHp = 100;
  public alive = true;
  public flashlightOn = true;

  public readonly radius = 0.42;
  public readonly height = 1.72;
  public readonly eyeOffset = 1.56;
  public currentHeight = 1.72;
  public currentEyeOffset = 1.56;
  public crouchAmount = 0;
  public isCrouching = false;

  // Jump physics state
  public vy = 0;
  public isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private landDip = 0;
  private readonly gravity = 19.5;
  private readonly jumpSpeed = 7.3;

  private recoilPitchOffset = 0;
  private recoilYawOffset = 0;
  private damageShake = 0;
  private blastTrauma = 0;
  private fovKick = 0;
  private strafeRoll = 0;
  private stepTimer = 0;
  public moveSpeedRatio = 0;
  public isSprinting = false;
  public isIndoor = false;

  public readonly flashlight: THREE.SpotLight;
  private flashTarget = new THREE.Object3D();
  private flashIntensity = 3.1;
  private headBobPhase = 0;

  // Reusable scratch vectors (zero per-frame GC allocations)
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpUpOff = new THREE.Vector3(0, -0.1, 0);

  public hasKeycard = false;
  public hasBreakerPower = false;

  constructor(scene: THREE.Scene) {
    // Softer penumbra & moderate peak intensity so walls up close never blow out to pure white
    this.flashlight = new THREE.SpotLight('#d8eaff', 3.1, 26, Math.PI / 5.0, 0.86, 1.55);
    this.flashlight.castShadow = false;
    scene.add(this.flashlight);
    scene.add(this.flashTarget);
    this.flashlight.target = this.flashTarget;
  }

  public get isAirborne(): boolean {
    return !this.isGrounded;
  }

  public reset(x: number, y: number, z: number, yaw: number): void {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.pitch = 0;
    this.vy = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.landDip = 0;
    this.crouchAmount = 0;
    this.isCrouching = false;
    this.currentHeight = 1.72;
    this.currentEyeOffset = 1.56;
    this.hp = this.maxHp;
    this.alive = true;
    this.recoilPitchOffset = 0;
    this.recoilYawOffset = 0;
    this.damageShake = 0;
    this.blastTrauma = 0;
    this.fovKick = 0;
    this.strafeRoll = 0;
    this.stepTimer = 0;
    this.hasKeycard = false;
    this.hasBreakerPower = false;
    this.flashlightOn = true;
    this.flashlight.visible = true;
  }

  public addBlastTrauma(strength: number): void {
    this.blastTrauma = Math.min(1.0, this.blastTrauma + strength);
    this.fovKick = Math.min(9.0, this.fovKick + strength * 7.5);
  }

  public addRecoil(pitch: number, yaw: number): void {
    this.recoilPitchOffset = Math.min(0.24, this.recoilPitchOffset + pitch);
    this.recoilYawOffset += yaw;
    this.fovKick = Math.min(4.0, this.fovKick + pitch * 16);
  }

  public takeDamage(amount: number, audio: AudioEngine): boolean {
    if (!this.alive) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.damageShake = Math.min(1, this.damageShake + 0.72);
    audio.playPlayerDamage();
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  public heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public update(
    dt: number,
    input: InputSnapshot,
    physics: PhysicsWorld,
    audio: AudioEngine,
    camera: THREE.PerspectiveCamera,
    aimAssistDelta: { x: number; y: number } | null,
    fovBase = 72,
    headBobScale = 0.7,
    adsFovOverride?: number,
    moveSpeedMult = 1.0
  ): void {
    if (!this.alive) return;

    // Look rotation with optional subtle touch friction
    let dx = input.lookDeltaX;
    let dy = input.lookDeltaY;
    if (aimAssistDelta) {
      dx *= aimAssistDelta.x;
      dy *= aimAssistDelta.y;
    }
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.28, 1.28);

    // Toggle tactical flashlight
    if (input.flashlightJustPressed) {
      this.flashlightOn = !this.flashlightOn;
      this.flashlight.visible = this.flashlightOn;
      audio.playFlashlight();
    }

    // Recover recoil & blast trauma smoothly
    this.recoilPitchOffset = THREE.MathUtils.lerp(this.recoilPitchOffset, 0, Math.min(1, dt * 8.5));
    this.recoilYawOffset = THREE.MathUtils.lerp(this.recoilYawOffset, 0, Math.min(1, dt * 8.5));
    this.damageShake = Math.max(0, this.damageShake - dt * 2.8);
    this.blastTrauma = Math.max(0, this.blastTrauma - dt * 2.1);
    this.fovKick = THREE.MathUtils.lerp(this.fovKick, 0, Math.min(1, dt * 11));
    const targetRoll = input.adsHeld ? 0 : -input.moveX * 0.022;
    this.strafeRoll = THREE.MathUtils.lerp(this.strafeRoll, targetRoll, Math.min(1, dt * 10));

    // Crouch stance & overhead clearance check
    const ceilingY = physics.getCeilingAt(this.position.x, this.position.z, this.position.y, this.radius * 0.68);
    const canStand = ceilingY - this.position.y >= 1.78;
    const wantCrouch = input.crouch || !canStand;
    this.crouchAmount = THREE.MathUtils.lerp(this.crouchAmount, wantCrouch ? 1 : 0, Math.min(1, dt * 12));
    this.isCrouching = this.crouchAmount > 0.35;
    this.currentHeight = THREE.MathUtils.lerp(this.height, 1.18, this.crouchAmount);
    this.currentEyeOffset = THREE.MathUtils.lerp(this.eyeOffset, 1.02, this.crouchAmount);

    // Movement vector in camera horizontal space
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const movingForward = input.moveZ > 0.25;
    this.isSprinting = input.sprint && movingForward && !input.adsHeld && !wantCrouch && this.isGrounded;
    const baseSpeed =
      (input.adsHeld ? 2.9 : this.isSprinting ? 6.45 : this.isGrounded ? 4.55 : 4.25) *
      (this.isCrouching ? 0.68 : 1.0) *
      moveSpeedMult;

    const wishX = fwdX * input.moveZ + rightX * input.moveX;
    const wishZ = fwdZ * input.moveZ + rightZ * input.moveX;
    const wishLen = Math.hypot(wishX, wishZ);
    const speedFactor = Math.min(1, wishLen);

    if (speedFactor > 0.01) {
      const moveX = (wishX / wishLen) * speedFactor * baseSpeed * dt;
      const moveZ = (wishZ / wishLen) * speedFactor * baseSpeed * dt;
      physics.resolveMove(this.position, moveX, moveZ, this.radius, this.currentHeight);
    }

    // Vertical physics: gravity, coyote time (~0.1s), jump buffer (~0.1s), ceiling head-bump check
    if (input.jumpJustPressed) {
      this.jumpBufferTimer = 0.11;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const floor = physics.getFloorAt(this.position.x, this.position.z, this.position.y);
    const onGroundNow = this.position.y <= floor.y + 0.045 && this.vy <= 0.2;

    if (onGroundNow) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      const maxRise = ceilingY - (this.position.y + this.currentHeight);
      if (maxRise > 0.18) {
        this.vy = this.jumpSpeed;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        audio.playJump();
      }
    }

    if (!this.isGrounded || this.vy > 0 || this.position.y > floor.y + 0.08) {
      this.isGrounded = false;
      this.vy -= this.gravity * dt;
      this.position.y += this.vy * dt;

      // Ceiling collision stops upward velocity cleanly so player never clips through roofs/catwalks
      if (this.vy > 0 && this.position.y + this.currentHeight > ceilingY - 0.06) {
        this.position.y = Math.max(floor.y, ceilingY - 0.06 - this.currentHeight);
        this.vy = 0;
      }

      if (this.position.y <= floor.y) {
        const impactSpeed = Math.abs(this.vy);
        this.position.y = floor.y;
        this.vy = 0;
        this.isGrounded = true;
        if (impactSpeed > 2.2) {
          const strength = Math.min(1, (impactSpeed - 2.0) / 8.5);
          this.landDip = Math.min(0.18, 0.04 + strength * 0.12);
          audio.playLand(strength, floor.surface);
        }
      }
    } else {
      // Smooth step-up on stairs/curbs while grounded
      this.position.y = THREE.MathUtils.lerp(this.position.y, floor.y, Math.min(1, dt * 16));
      this.vy = 0;
      this.isGrounded = true;
    }

    this.landDip = THREE.MathUtils.lerp(this.landDip, 0, Math.min(1, dt * 10));
    this.moveSpeedRatio = speedFactor;

    // Footsteps synced to ground material (only when grounded)
    if (this.isGrounded && speedFactor > 0.2) {
      this.stepTimer -= dt * (this.isSprinting ? 1.45 : input.adsHeld ? 0.72 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.44;
        audio.playFootstep(floor.surface, this.isSprinting);
      }
    } else if (this.isGrounded) {
      this.stepTimer = 0.1;
    }

    // Subtle camera head bob scaled by settings (0%..100%)
    if (this.isGrounded && speedFactor > 0.15) {
      this.headBobPhase += dt * (this.isSprinting ? 11.8 : 7.8) * speedFactor;
    }
    const camBobY =
      this.isGrounded && speedFactor > 0.15 && !input.adsHeld
        ? Math.sin(this.headBobPhase * 2) * 0.028 * speedFactor * headBobScale
        : 0;

    // Apply camera transform with recoil, landing dip, strafe roll & blast trauma shake
    const totalShake = Math.min(1.2, this.damageShake + this.blastTrauma * 0.9);
    const joltX = (Math.random() - 0.5) * 0.048 * totalShake;
    const joltY = (Math.random() - 0.5) * 0.048 * totalShake;
    camera.position.set(this.position.x, this.position.y + this.currentEyeOffset + camBobY - this.landDip, this.position.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw + this.recoilYawOffset + joltX;
    camera.rotation.x = THREE.MathUtils.clamp(this.pitch + this.recoilPitchOffset + joltY, -1.35, 1.35);
    camera.rotation.z = this.strafeRoll + totalShake * (Math.random() > 0.5 ? 0.055 : -0.055);

    // Update FOV subtly on sprint/ADS/blast kick
    const adsTargetFov = adsFovOverride ?? Math.max(46, fovBase - 14);
    const targetFov = (input.adsHeld ? adsTargetFov : this.isSprinting ? Math.min(102, fovBase + 6) : fovBase) + (input.adsHeld ? 0 : this.fovKick);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 13));
      camera.updateProjectionMatrix();
    }

    // Attach flashlight slightly below/right of eye with adaptive near-wall dimming (zero alloc)
    camera.getWorldDirection(this.tmpDir);
    this.tmpRight.set(rightX, 0, rightZ);
    this.flashlight.position
      .copy(camera.position)
      .addScaledVector(this.tmpRight, 0.14)
      .add(this.tmpUpOff);
    this.flashTarget.position.copy(this.flashlight.position).addScaledVector(this.tmpDir, 14);

    if (this.flashlightOn) {
      const hit = physics.raycastWorldOnly(this.flashlight.position, this.tmpDir, 4.8);
      const dist = hit ? hit.t : 4.8;
      // Smoothly attenuate hotspot when shining straight onto a close wall
      const factor = dist < 0.7 ? 0.22 : dist < 4.5 ? 0.22 + ((dist - 0.7) / 3.8) * 0.78 : 1.0;
      const targetIntensity = 3.1 * factor;
      this.flashIntensity = THREE.MathUtils.lerp(this.flashIntensity, targetIntensity, Math.min(1, dt * 14));
      this.flashlight.intensity = this.flashIntensity;
    }
  }
}
