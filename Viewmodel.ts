import * as THREE from 'three';
import { PBRMaterialSet } from './TextureGen';

export type WeaponId = 0 | 1; // 0 = Pump Shotgun 12ga, 1 = PM 9x18

/**
 * High-detail 3D first-person weapon viewmodels rendered in a dedicated depth-cleared pass
 * so weapons never clip into walls, doors, or cover.
 */
export class Viewmodel {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  private root = new THREE.Group();
  private shotgunGroup = new THREE.Group();
  private pistolGroup = new THREE.Group();

  // Animated sub-parts
  private shotgunPump!: THREE.Group;
  private shotgunFlash!: THREE.Mesh;
  private pistolSlide!: THREE.Group;
  private pistolFlash!: THREE.Mesh;
  private shellInChamber!: THREE.Mesh;

  // Dynamic spring states
  private swayX = 0;
  private swayY = 0;
  private bobPhase = 0;
  private recoilZ = 0;
  private recoilPitch = 0;
  private recoilRoll = 0;
  private adsT = 0;
  private flashTimer = 0;
  private kickTimer = 0;
  private pumpCycleT = 0; // 0 = idle, >0 = cycling
  private reloadTilt = 0;
  private switchDrop = 0;
  private activeWeapon: WeaponId = 0;

  private sleeveMat = new THREE.MeshStandardMaterial({ color: '#262d32', roughness: 0.92, metalness: 0.05 });
  private gloveMat = new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.72, metalness: 0.15 });
  private brassMat = new THREE.MeshStandardMaterial({ color: '#c8a34b', roughness: 0.25, metalness: 0.9 });
  private hullMat = new THREE.MeshStandardMaterial({ color: '#9c221d', roughness: 0.5, metalness: 0.2 });

  constructor(aspect: number, mats: PBRMaterialSet) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.01, 4);
    this.scene.add(this.root);

    // Crisp cool rim + warm sodium fill so blued steel & walnut read vividly
    const hemi = new THREE.HemisphereLight('#94bce4', '#2e2620', 1.45);
    this.scene.add(hemi);

    const rim = new THREE.DirectionalLight('#b4d5f5', 1.9);
    rim.position.set(-1.5, 2.2, 1.2);
    this.scene.add(rim);

    const warm = new THREE.PointLight('#ffc278', 1.65, 3.8);
    warm.position.set(0.6, 0.55, -0.35);
    this.scene.add(warm);

    this.buildShotgun(mats);
    this.buildPistol(mats);

    this.root.add(this.shotgunGroup);
    this.root.add(this.pistolGroup);
    this.setActiveWeapon(0);
  }

  private createFlashMesh(size: number): THREE.Mesh {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,252,225,1)');
    g.addColorStop(0.25, 'rgba(255,190,85,0.92)');
    g.addColorStop(0.65, 'rgba(255,110,25,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // Star rays
    ctx.fillStyle = 'rgba(255,235,170,0.75)';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(64, 64);
      ctx.rotate((i / 6) * Math.PI);
      ctx.fillRect(-56, -4, 112, 8);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.visible = false;
    return m;
  }

  private buildShotgun(mats: PBRMaterialSet): void {
    const g = this.shotgunGroup;
    const steel = mats.gunmetal;
    const wood = mats.gunwood;

    // Receiver
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.24), steel);
    receiver.position.set(0, 0.0, -0.02);
    g.add(receiver);

    // Top bevel rib on receiver
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.23), steel);
    rib.position.set(0, 0.039, -0.025);
    g.add(rib);

    // Ejection port recess + visible red 12ga hull inside
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.028, 0.085), new THREE.MeshBasicMaterial({ color: '#09090b' }));
    port.position.set(0.026, 0.008, -0.035);
    g.add(port);

    this.shellInChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 8), this.hullMat);
    this.shellInChamber.rotation.x = Math.PI / 2;
    this.shellInChamber.position.set(0.021, 0.008, -0.035);
    g.add(this.shellInChamber);

    // Heavy barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.56, 12), steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.39);
    g.add(barrel);

    // Perforated heat shield accents
    for (let i = 0; i < 6; i++) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 10), mats.metal_dark);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.02, -0.22 - i * 0.048);
      g.add(band);
    }

    // Brass front bead sight
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), this.brassMat);
    bead.position.set(0, 0.043, -0.65);
    g.add(bead);

    // Under-barrel magazine tube
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.44, 10), steel);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.018, -0.34);
    g.add(magTube);

    // Barrel clamp
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.072, 0.024), mats.metal_dark);
    clamp.position.set(0, 0.002, -0.51);
    g.add(clamp);

    // Movable ribbed walnut pump forend + left support hand
    this.shotgunPump = new THREE.Group();
    const pumpCore = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.029, 0.19, 10), wood);
    pumpCore.rotation.x = Math.PI / 2;
    pumpCore.position.set(0, -0.022, -0.32);
    this.shotgunPump.add(pumpCore);
    for (let r = 0; r < 6; r++) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.012, 10), wood);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.022, -0.24 - r * 0.032);
      this.shotgunPump.add(ring);
    }
    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.092), this.gloveMat);
    leftHand.position.set(-0.012, -0.042, -0.31);
    this.shotgunPump.add(leftHand);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.082, 0.34), this.sleeveMat);
    leftArm.position.set(-0.09, -0.105, -0.11);
    leftArm.rotation.set(0.18, -0.38, 0.12);
    this.shotgunPump.add(leftArm);
    g.add(this.shotgunPump);

    // Walnut stock / pistol grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.125, 0.068), wood);
    grip.position.set(0, -0.068, 0.105);
    grip.rotation.x = -0.34;
    g.add(grip);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.098, 0.24), wood);
    stock.position.set(0, -0.052, 0.24);
    stock.rotation.x = -0.12;
    g.add(stock);

    // Trigger guard
    const tGuard = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.034, 0.072), steel);
    tGuard.position.set(0, -0.045, 0.03);
    g.add(tGuard);

    // Right firing hand & sleeve
    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.066, 0.095), this.gloveMat);
    rightHand.position.set(0.014, -0.068, 0.095);
    g.add(rightHand);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.086, 0.32), this.sleeveMat);
    rightArm.position.set(0.082, -0.135, 0.26);
    rightArm.rotation.set(-0.18, 0.22, -0.08);
    g.add(rightArm);

    this.shotgunFlash = this.createFlashMesh(0.32);
    this.shotgunFlash.position.set(0, 0.02, -0.71);
    g.add(this.shotgunFlash);
  }

  private buildPistol(mats: PBRMaterialSet): void {
    const g = this.pistolGroup;
    const steel = mats.gunmetal;
    const bake = mats.bakelite;

    // Frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.165), steel);
    frame.position.set(0, -0.004, -0.02);
    g.add(frame);

    // Animated blowback slide
    this.pistolSlide = new THREE.Group();
    const slideBody = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.036, 0.175), steel);
    slideBody.position.set(0, 0.024, -0.022);
    this.pistolSlide.add(slideBody);

    // Rear serrations
    for (let i = 0; i < 6; i++) {
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.037, 0.022, 0.004), mats.metal_dark);
      notch.position.set(0, 0.024, 0.036 + i * 0.006);
      this.pistolSlide.add(notch);
    }

    // Iron sights with subtle white paint dots
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.014), mats.metal_dark);
    rearSight.position.set(0, 0.044, 0.052);
    this.pistolSlide.add(rearSight);
    const dotMat = new THREE.MeshBasicMaterial({ color: '#d8e6f0' });
    const dotL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.003), dotMat);
    dotL.position.set(-0.007, 0.045, 0.06);
    const dotR = dotL.clone();
    dotR.position.x = 0.007;
    this.pistolSlide.add(dotL, dotR);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.013, 0.014), dotMat);
    frontSight.position.set(0, 0.045, -0.098);
    this.pistolSlide.add(frontSight);
    g.add(this.pistolSlide);

    // Barrel muzzle peeking out
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.05, 10), mats.metal_dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, -0.105);
    g.add(barrel);

    // Bakelite checkered PM grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.115, 0.054), bake);
    grip.position.set(0, -0.055, 0.042);
    grip.rotation.x = -0.22;
    g.add(grip);

    // Trigger guard
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.032, 0.055), steel);
    guard.position.set(0, -0.03, -0.018);
    g.add(guard);

    // Two-handed tactical grip
    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.088), this.gloveMat);
    rightHand.position.set(0.01, -0.054, 0.045);
    g.add(rightHand);

    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.062, 0.08), this.gloveMat);
    leftHand.position.set(-0.022, -0.06, 0.036);
    g.add(leftHand);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.072, 0.34), this.sleeveMat);
    rightArm.position.set(0.08, -0.12, 0.21);
    rightArm.rotation.set(-0.15, 0.28, -0.06);
    g.add(rightArm);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.07, 0.34), this.sleeveMat);
    leftArm.position.set(-0.095, -0.125, 0.2);
    leftArm.rotation.set(-0.12, -0.34, 0.08);
    g.add(leftArm);

    this.pistolFlash = this.createFlashMesh(0.2);
    this.pistolFlash.position.set(0, 0.022, -0.16);
    g.add(this.pistolFlash);
  }

  public setActiveWeapon(id: WeaponId): void {
    this.activeWeapon = id;
    this.shotgunGroup.visible = id === 0;
    this.pistolGroup.visible = id === 1;
    this.switchDrop = 0.22;
  }

  public onResize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public triggerShot(isShotgun: boolean): void {
    this.recoilZ = isShotgun ? 0.14 : 0.075;
    this.recoilPitch = isShotgun ? 0.24 : 0.12;
    this.recoilRoll = (Math.random() - 0.5) * (isShotgun ? 0.12 : 0.06);
    this.flashTimer = 0.055;
    if (isShotgun) {
      this.shotgunFlash.rotation.z = Math.random() * Math.PI * 2;
      this.shotgunFlash.visible = true;
    } else {
      this.pistolFlash.rotation.z = Math.random() * Math.PI * 2;
      this.pistolFlash.visible = true;
    }
  }

  public triggerPumpCycle(): void {
    this.pumpCycleT = 1.0;
  }

  public triggerKick(): void {
    this.kickTimer = 0.34;
  }

  public update(
    dt: number,
    lookDX: number,
    lookDY: number,
    moveSpeedRatio: number,
    sprinting: boolean,
    ads: boolean,
    reloading: boolean,
    pistolEmptyLock: boolean
  ): void {
    // Sway lag from camera rotation
    const targetSwayX = THREE.MathUtils.clamp(-lookDX * 0.45, -0.055, 0.055);
    const targetSwayY = THREE.MathUtils.clamp(lookDY * 0.38, -0.045, 0.045);
    this.swayX = THREE.MathUtils.lerp(this.swayX, targetSwayX, Math.min(1, dt * 12));
    this.swayY = THREE.MathUtils.lerp(this.swayY, targetSwayY, Math.min(1, dt * 12));

    // Figure-8 walk bob
    if (moveSpeedRatio > 0.05) {
      this.bobPhase += dt * (sprinting ? 12.5 : 8.2) * moveSpeedRatio;
    } else {
      this.bobPhase += dt * 1.4; // subtle breathing idle
    }
    const bobAmp = ads ? 0.0025 : sprinting ? 0.018 : 0.01 * moveSpeedRatio + 0.0018;
    const bobX = Math.cos(this.bobPhase) * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * -bobAmp * 1.15;

    // ADS interpolation
    this.adsT = THREE.MathUtils.lerp(this.adsT, ads ? 1 : 0, Math.min(1, dt * 14));
    const targetFov = THREE.MathUtils.lerp(62, this.activeWeapon === 0 ? 50 : 48, this.adsT);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Recoil spring recovery
    this.recoilZ = THREE.MathUtils.lerp(this.recoilZ, 0, Math.min(1, dt * 11));
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, Math.min(1, dt * 10));
    this.recoilRoll = THREE.MathUtils.lerp(this.recoilRoll, 0, Math.min(1, dt * 10));
    this.switchDrop = THREE.MathUtils.lerp(this.switchDrop, 0, Math.min(1, dt * 9));
    this.reloadTilt = THREE.MathUtils.lerp(this.reloadTilt, reloading ? 1 : 0, Math.min(1, dt * 10));

    // Hip vs ADS anchor position
    const hipPos = this.activeWeapon === 0 ? { x: 0.21, y: -0.145, z: -0.18 } : { x: 0.19, y: -0.13, z: -0.31 };
    const adsPos = this.activeWeapon === 0 ? { x: 0.0, y: -0.088, z: -0.18 } : { x: 0.0, y: -0.068, z: -0.29 };

    let px = THREE.MathUtils.lerp(hipPos.x, adsPos.x, this.adsT) + this.swayX + bobX;
    let py = THREE.MathUtils.lerp(hipPos.y, adsPos.y, this.adsT) + this.swayY + bobY - this.switchDrop - this.reloadTilt * 0.09;
    let pz = THREE.MathUtils.lerp(hipPos.z, adsPos.z, this.adsT) + this.recoilZ;

    let rx = this.recoilPitch + (sprinting && !ads ? -0.18 : 0) - this.reloadTilt * 0.34;
    let ry = (sprinting && !ads ? 0.32 : 0) + this.reloadTilt * 0.25;
    let rz = this.recoilRoll + (sprinting && !ads ? 0.2 : 0) + this.reloadTilt * 0.38;

    // Kick / buttstroke thrust
    if (this.kickTimer > 0) {
      this.kickTimer = Math.max(0, this.kickTimer - dt);
      const k = Math.sin((this.kickTimer / 0.34) * Math.PI);
      px -= k * 0.14;
      py -= k * 0.04;
      pz -= k * 0.16;
      ry += k * 0.65;
      rz -= k * 0.45;
    }

    this.root.position.set(px, py, pz);
    this.root.rotation.set(rx, ry, rz);

    // Pump rack animation ("CHAK-CHAK")
    if (this.pumpCycleT > 0) {
      this.pumpCycleT = Math.max(0, this.pumpCycleT - dt * 2.5);
      const pull = Math.sin(this.pumpCycleT * Math.PI) * 0.115;
      this.shotgunPump.position.z = pull;
      this.shellInChamber.visible = this.pumpCycleT < 0.55;
      this.root.rotation.z += Math.sin(this.pumpCycleT * Math.PI) * 0.11;
    } else {
      this.shotgunPump.position.z = THREE.MathUtils.lerp(this.shotgunPump.position.z, 0, Math.min(1, dt * 16));
      this.shellInChamber.visible = true;
    }

    // Pistol slide blowback or empty slide lock
    if (this.activeWeapon === 1) {
      const targetSlideZ = pistolEmptyLock ? 0.042 : Math.min(0.045, this.recoilZ * 0.62);
      this.pistolSlide.position.z = THREE.MathUtils.lerp(this.pistolSlide.position.z, targetSlideZ, Math.min(1, dt * 24));
    }

    // Muzzle flash sprite fade
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.shotgunFlash.visible = false;
        this.pistolFlash.visible = false;
      }
    }
  }
}
