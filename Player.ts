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

  private recoilPitchOffset = 0;
  private recoilYawOffset = 0;
  private damageShake = 0;
  private stepTimer = 0;
  public moveSpeedRatio = 0;
  public isSprinting = false;
  public isIndoor = false;

  public readonly flashlight: THREE.SpotLight;
  private flashTarget = new THREE.Object3D();

  public hasKeycard = false;
  public hasBreakerPower = false;

  constructor(scene: THREE.Scene) {
    this.flashlight = new THREE.SpotLight('#d8eaff', 4.6, 26, Math.PI / 5.4, 0.55, 1.4);
    this.flashlight.castShadow = false;
    scene.add(this.flashlight);
    scene.add(this.flashTarget);
    this.flashlight.target = this.flashTarget;
  }

  public reset(x: number, y: number, z: number, yaw: number): void {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.pitch = 0;
    this.hp = this.maxHp;
    this.alive = true;
    this.recoilPitchOffset = 0;
    this.recoilYawOffset = 0;
    this.damageShake = 0;
    this.stepTimer = 0;
    this.hasKeycard = false;
    this.hasBreakerPower = false;
    this.flashlightOn = true;
    this.flashlight.visible = true;
  }

  public addRecoil(pitch: number, yaw: number): void {
    this.recoilPitchOffset = Math.min(0.24, this.recoilPitchOffset + pitch);
    this.recoilYawOffset += yaw;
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
    aimAssistDelta: { x: number; y: number } | null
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

    // Recover recoil smoothly
    this.recoilPitchOffset = THREE.MathUtils.lerp(this.recoilPitchOffset, 0, Math.min(1, dt * 8.5));
    this.recoilYawOffset = THREE.MathUtils.lerp(this.recoilYawOffset, 0, Math.min(1, dt * 8.5));
    this.damageShake = Math.max(0, this.damageShake - dt * 2.8);

    // Movement vector in camera horizontal space
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const movingForward = input.moveZ > 0.25;
    this.isSprinting = input.sprint && movingForward && !input.adsHeld;
    const baseSpeed = input.adsHeld ? 2.9 : this.isSprinting ? 6.45 : 4.55;

    const wishX = fwdX * input.moveZ + rightX * input.moveX;
    const wishZ = fwdZ * input.moveZ + rightZ * input.moveX;
    const wishLen = Math.hypot(wishX, wishZ);
    const speedFactor = Math.min(1, wishLen);

    if (speedFactor > 0.01) {
      const moveX = (wishX / wishLen) * speedFactor * baseSpeed * dt;
      const moveZ = (wishZ / wishLen) * speedFactor * baseSpeed * dt;
      physics.resolveMove(this.position, moveX, moveZ, this.radius, this.height);
    }

    const floor = physics.getFloorAt(this.position.x, this.position.z);
    this.position.y = THREE.MathUtils.lerp(this.position.y, floor.y, Math.min(1, dt * 14));
    this.moveSpeedRatio = speedFactor;

    // Footsteps synced to ground material
    if (speedFactor > 0.2) {
      this.stepTimer -= dt * (this.isSprinting ? 1.45 : input.adsHeld ? 0.72 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.44;
        audio.playFootstep(floor.surface, this.isSprinting);
      }
    } else {
      this.stepTimer = 0.1;
    }

    // Apply camera transform with recoil & subtle damage jolt
    const joltX = (Math.random() - 0.5) * 0.04 * this.damageShake;
    const joltY = (Math.random() - 0.5) * 0.04 * this.damageShake;
    camera.position.set(this.position.x, this.position.y + this.eyeOffset, this.position.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw + this.recoilYawOffset + joltX;
    camera.rotation.x = THREE.MathUtils.clamp(this.pitch + this.recoilPitchOffset + joltY, -1.35, 1.35);
    camera.rotation.z = this.damageShake * (Math.random() > 0.5 ? 0.05 : -0.05);

    // Update FOV subtly on sprint/ADS
    const targetFov = input.adsHeld ? 58 : this.isSprinting ? 78 : 72;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 10));
      camera.updateProjectionMatrix();
    }

    // Attach flashlight slightly below/right of eye
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    this.flashlight.position
      .copy(camera.position)
      .addScaledVector(new THREE.Vector3(rightX, 0, rightZ), 0.14)
      .add(new THREE.Vector3(0, -0.1, 0));
    this.flashTarget.position.copy(this.flashlight.position).addScaledVector(dir, 14);
  }
}
