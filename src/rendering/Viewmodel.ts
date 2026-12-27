import * as THREE from 'three';
import {
  getWeaponCatalogEntry,
  isOpticalScope,
  ScopeType,
  WeaponId,
} from '../gameplay/WeaponCatalog';
import { ReloadStageSound } from '../core/AudioEngine';
import { PBRMaterialSet } from './TextureGen';
import {
  ArmBoneRig,
  buildArticulatedHandRig,
  dampHandPose,
  HAND_POSES,
  HandPoseName,
  SharedHandMaterials,
  solveArmIK,
} from '../models/hands/HandRig';
import { buildWeaponMesh, BuiltWeaponMesh } from '../models/weapons/WeaponMeshFactory';

export type { WeaponId };

interface Vec3Literal {
  x: number;
  y: number;
  z: number;
}

export interface ScopeOverlayState {
  active: boolean;
  scopeType: ScopeType;
  adsT: number;
  swayX: number;
  swayY: number;
}

/**
 * First-person 50-weapon Viewmodel with articulated 2-bone IK HandRig arms,
 * CODM-style per-category reload choreography + visible 3D shell loading & synced audio foley,
 * dynamic recoil, and clean full-screen optical scope handoff.
 */
export class Viewmodel {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  private root = new THREE.Group();
  private weaponMeshes = new Map<WeaponId, BuiltWeaponMesh>();
  private reloadShellMesh: THREE.Mesh;

  private leftArm!: ArmBoneRig;
  private rightArm!: ArmBoneRig;
  private leftWristVec = new THREE.Vector3();
  private rightWristVec = new THREE.Vector3();
  private leftShoulderVec = new THREE.Vector3();
  private rightShoulderVec = new THREE.Vector3();
  private leftPoleVec = new THREE.Vector3();
  private rightPoleVec = new THREE.Vector3();
  private leftWristEuler = new THREE.Euler();
  private rightWristEuler = new THREE.Euler();
  private reloadTargetVec = new THREE.Vector3();

  private swayX = 0;
  private swayY = 0;
  private bobPhase = 0;
  private recoilZ = 0;
  private recoilPitch = 0;
  private recoilRoll = 0;
  private adsT = 0;
  private airShift = 0;
  private flashTimer = 0;
  private flashDuration = 0.05;
  private kickTimer = 0;
  private pumpCycleT = 0;
  private boltCycleT = 0;
  private boltKick = 0;
  private reloadTilt = 0;
  private reloadElapsed = 0;
  private reloadDuration = 1.4;
  private wasReloading = false;
  private lastReloadStageBit = -1;
  private switchDrop = 0;
  private inspectTimer = 0;
  private readonly inspectDuration = 1.85;
  private activeWeapon: WeaponId = 8;

  public onReloadStage?: (stage: ReloadStageSound) => void;

  constructor(aspect: number, _mats: PBRMaterialSet) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.01, 4.5);
    this.scene.add(this.root);

    const gloveTex = this.createTacticalTexture('#22262b', '#111418', '#464d56', true);
    const sleeveTex = this.createTacticalTexture('#313c34', '#212923', '#49584d', false);
    const watchDialTex = this.createWatchDialTexture();

    const handMats: SharedHandMaterials = {
      sleeveMat: new THREE.MeshStandardMaterial({
        map: sleeveTex,
        roughness: 0.88,
        metalness: 0.06,
        bumpMap: sleeveTex,
        bumpScale: 0.0045,
      }),
      cuffMat: new THREE.MeshStandardMaterial({ color: '#1e2420', roughness: 0.84, metalness: 0.1 }),
      patchMat: new THREE.MeshStandardMaterial({ color: '#565c40', roughness: 0.86, metalness: 0.08 }),
      gloveMat: new THREE.MeshStandardMaterial({
        map: gloveTex,
        roughness: 0.62,
        metalness: 0.18,
        bumpMap: gloveTex,
        bumpScale: 0.0055,
      }),
      leatherPadMat: new THREE.MeshStandardMaterial({ color: '#171a1d', roughness: 0.46, metalness: 0.24 }),
      knuckleMat: new THREE.MeshStandardMaterial({ color: '#1d2025', roughness: 0.32, metalness: 0.58 }),
      watchCaseMat: new THREE.MeshStandardMaterial({ color: '#272b30', roughness: 0.26, metalness: 0.84 }),
      watchDialMat: new THREE.MeshBasicMaterial({ map: watchDialTex }),
      paracordMat: new THREE.MeshStandardMaterial({ color: '#535c42', roughness: 0.88, metalness: 0.05 }),
      stitchMat: new THREE.MeshStandardMaterial({ color: '#394046', roughness: 0.78, metalness: 0.12 }),
    };

    this.leftArm = buildArticulatedHandRig('left', handMats, { showWatch: true, upperLen: 0.31, foreLen: 0.28 });
    this.rightArm = buildArticulatedHandRig('right', handMats, { showParacord: true, upperLen: 0.31, foreLen: 0.28 });
    this.root.add(this.leftArm.root, this.rightArm.root);

    // 3D Red 12G Shell prop for shell-by-shell shotgun reloads
    const shellGrp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.056, 10),
      new THREE.MeshStandardMaterial({ color: '#b8241c', roughness: 0.4, metalness: 0.25 })
    );
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10),
      new THREE.MeshStandardMaterial({ color: '#d4af48', roughness: 0.25, metalness: 0.9 })
    );
    rim.position.y = -0.024;
    shellGrp.add(rim);
    shellGrp.visible = false;
    this.reloadShellMesh = shellGrp;
    this.root.add(this.reloadShellMesh);

    const hemi = new THREE.HemisphereLight('#a8cefa', '#3a3026', 1.78);
    this.scene.add(hemi);

    const rimLight = new THREE.DirectionalLight('#dff0ff', 2.45);
    rimLight.position.set(-1.5, 2.4, 1.2);
    this.scene.add(rimLight);

    const warm = new THREE.PointLight('#ffd08a', 2.1, 4.2);
    warm.position.set(0.62, 0.56, -0.3);
    this.scene.add(warm);

    const fillLeft = new THREE.PointLight('#8ab8e8', 1.15, 3.4);
    fillLeft.position.set(-0.68, 0.28, -0.14);
    this.scene.add(fillLeft);

    this.setActiveWeapon(8);
  }

  private getOrCreateWeapon(id: WeaponId): BuiltWeaponMesh {
    let built = this.weaponMeshes.get(id);
    if (!built) {
      built = buildWeaponMesh(id);
      built.root.visible = false;
      this.root.add(built.root);
      this.weaponMeshes.set(id, built);
    }
    return built;
  }

  private createTacticalTexture(base: string, dark: string, stitch: string, leather: boolean): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 160, 160);

    for (let y = 0; y < 160; y += 2) {
      for (let x = 0; x < 160; x += 2) {
        const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const frac = hash - Math.floor(hash);
        if (frac > (leather ? 0.55 : 0.44)) {
          ctx.fillStyle = frac > 0.84 ? stitch : dark;
          ctx.fillRect(x, y, leather ? 2 : 1, leather ? 1 : 2);
        }
      }
    }

    if (!leather) {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 160; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 160);
        ctx.moveTo(0, i);
        ctx.lineTo(160, i);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = stitch;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, 48);
      ctx.lineTo(160, 48);
      ctx.moveTo(0, 112);
      ctx.lineTo(160, 112);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(leather ? 2 : 3, leather ? 2 : 3);
    return tex;
  }

  private createWatchDialTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#09110e';
    ctx.fillRect(0, 0, 64, 64);

    ctx.strokeStyle = '#38d97c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 18 : 21;
      const r2 = 25;
      ctx.strokeStyle = i % 3 === 0 ? '#a8ffd0' : '#40c47a';
      ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(32 + Math.cos(a) * r1, 32 + Math.sin(a) * r1);
      ctx.lineTo(32 + Math.cos(a) * r2, 32 + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d8ffe8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.lineTo(22, 22);
    ctx.stroke();
    ctx.strokeStyle = '#58ff9c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.lineTo(44, 19);
    ctx.stroke();
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.arc(32, 32, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public setActiveWeapon(id: WeaponId): void {
    this.activeWeapon = id;
    this.getOrCreateWeapon(id);
    for (const [wid, mesh] of this.weaponMeshes) {
      mesh.root.visible = wid === id;
      mesh.muzzleFlash.visible = false;
      mesh.magGroup.position.set(0, 0, 0);
      mesh.magGroup.rotation.set(0, 0, 0);
      if (mesh.topCoverGroup) mesh.topCoverGroup.rotation.x = 0;
    }
    this.switchDrop = 0.22;
    this.inspectTimer = 0;
    this.reloadElapsed = 0;
    this.wasReloading = false;
    this.lastReloadStageBit = -1;
    this.reloadShellMesh.visible = false;
  }

  public onResize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public getScopedAdsAmount(): number {
    const entry = getWeaponCatalogEntry(this.activeWeapon);
    if (!isOpticalScope(entry.scopeType)) return 0;
    return THREE.MathUtils.clamp((this.adsT - 0.52) / 0.48, 0, 1) * (1 - this.reloadTilt);
  }

  public isFullScopeOverlayActive(): boolean {
    const entry = getWeaponCatalogEntry(this.activeWeapon);
    return isOpticalScope(entry.scopeType) && this.adsT >= 0.7 && !this.wasReloading;
  }

  public getActiveScopeInfo(): ScopeOverlayState {
    const entry = getWeaponCatalogEntry(this.activeWeapon);
    return {
      active: this.isFullScopeOverlayActive(),
      scopeType: entry.scopeType,
      adsT: this.adsT,
      swayX: this.swayX,
      swayY: this.swayY,
    };
  }

  public triggerShot(weaponId: WeaponId): void {
    this.inspectTimer = 0;
    const w = getWeaponCatalogEntry(weaponId);
    const isHeavy = w.category === 'shotgun' || w.category === 'sniper' || w.category === 'heavy';
    const isPistol = w.category === 'pistol';

    this.recoilZ = isHeavy ? 0.145 : isPistol ? 0.075 : w.category === 'smg' ? 0.045 : 0.068;
    this.recoilPitch = isHeavy ? 0.22 : isPistol ? 0.12 : w.category === 'smg' ? 0.065 : 0.095;
    this.recoilRoll = (Math.random() - 0.5) * (isHeavy ? 0.12 : 0.055);
    this.boltKick = 1.0;

    if (w.category === 'sniper' && w.pumpDelay > 0) {
      this.boltCycleT = 1.0;
    }

    const sup = w.audio.suppressed;
    this.flashDuration = sup ? 0.028 : isHeavy ? 0.065 : 0.046;
    this.flashTimer = this.flashDuration;
    const mesh = this.getOrCreateWeapon(weaponId);
    const flash = mesh.muzzleFlash;
    flash.rotation.z = Math.random() * Math.PI * 2;
    flash.scale.set(0.85 + Math.random() * 0.36, 0.8 + Math.random() * 0.32, 1);
    (flash.material as THREE.MeshBasicMaterial).opacity = sup ? 0.36 : isHeavy ? 0.92 : 0.84;
    flash.visible = true;
  }

  public triggerPumpCycle(): void {
    this.pumpCycleT = 1.0;
  }

  public triggerKick(): void {
    this.inspectTimer = 0;
    this.kickTimer = 0.34;
  }

  public triggerInspect(): void {
    if (this.inspectTimer <= 0.1) {
      this.inspectTimer = this.inspectDuration;
    }
  }

  public update(
    dt: number,
    lookDX: number,
    lookDY: number,
    moveSpeedRatio: number,
    sprinting: boolean,
    ads: boolean,
    reloading: boolean,
    pistolEmptyLock: boolean,
    headBobScale = 0.7,
    airborne = false,
    reloadDuration = 1.35
  ): void {
    if (reloading || ads || sprinting) {
      this.inspectTimer = 0;
    }

    const w = getWeaponCatalogEntry(this.activeWeapon);
    const bp = w.blueprint;
    const mesh = this.getOrCreateWeapon(this.activeWeapon);

    if (reloading) {
      if (!this.wasReloading) {
        this.reloadElapsed = 0;
        this.reloadDuration = Math.max(0.26, reloadDuration);
        this.lastReloadStageBit = -1;
      }
      this.reloadElapsed = this.reloadElapsed + dt;
    } else {
      this.reloadElapsed = 0;
      this.lastReloadStageBit = -1;
      this.reloadShellMesh.visible = false;
    }
    this.wasReloading = reloading;

    // For shell-by-shell shotguns, each reloadDuration inserts one shell cyclically
    const shellCycleCount = w.shellByShell ? Math.floor(this.reloadElapsed / Math.max(0.24, reloadDuration)) : 0;
    const reloadPhase = reloading
      ? w.shellByShell
        ? (this.reloadElapsed % Math.max(0.24, reloadDuration)) / Math.max(0.24, reloadDuration)
        : THREE.MathUtils.clamp(this.reloadElapsed / this.reloadDuration, 0, 1)
      : 0;

    // Emit frame-synced reload foley cues!
    if (reloading) {
      if (w.shellByShell) {
        const bit = shellCycleCount * 10 + (reloadPhase > 0.55 ? 1 : 0);
        if (bit !== this.lastReloadStageBit && reloadPhase > 0.55) {
          this.lastReloadStageBit = bit;
          this.onReloadStage?.('shellInsert');
        }
      } else if (w.category === 'heavy' && bp.magStyle === 'box_lmg') {
        const stageIdx =
          reloadPhase >= 0.84 ? 4 : reloadPhase >= 0.62 ? 3 : reloadPhase >= 0.36 ? 2 : reloadPhase >= 0.14 ? 1 : 0;
        if (stageIdx > this.lastReloadStageBit) {
          this.lastReloadStageBit = stageIdx;
          if (stageIdx === 0) this.onReloadStage?.('coverOpen');
          else if (stageIdx === 1) this.onReloadStage?.('magOut');
          else if (stageIdx === 2) this.onReloadStage?.('pouch');
          else if (stageIdx === 3) this.onReloadStage?.('magIn');
          else if (stageIdx === 4) this.onReloadStage?.('coverClose');
        }
      } else {
        const stageIdx =
          reloadPhase >= 0.74 ? 3 : reloadPhase >= 0.56 ? 2 : reloadPhase >= 0.28 ? 1 : 0;
        if (stageIdx > this.lastReloadStageBit) {
          this.lastReloadStageBit = stageIdx;
          if (stageIdx === 0) this.onReloadStage?.('magOut');
          else if (stageIdx === 1) this.onReloadStage?.('pouch');
          else if (stageIdx === 2) this.onReloadStage?.('magIn');
          else if (stageIdx === 3) this.onReloadStage?.('boltRack');
        }
      }
    }

    const bobScale = Math.max(0, Math.min(1, headBobScale));
    const targetSwayX = THREE.MathUtils.clamp(-lookDX * 0.45 * (0.25 + bobScale * 0.75), -0.055, 0.055);
    const targetSwayY = THREE.MathUtils.clamp(lookDY * 0.38 * (0.25 + bobScale * 0.75), -0.045, 0.045);
    this.swayX = THREE.MathUtils.lerp(this.swayX, targetSwayX, Math.min(1, dt * 12));
    this.swayY = THREE.MathUtils.lerp(this.swayY, targetSwayY, Math.min(1, dt * 12));

    if (moveSpeedRatio > 0.05 && !airborne) {
      this.bobPhase += dt * (sprinting ? 12.5 : 8.2) * moveSpeedRatio;
    } else {
      this.bobPhase += dt * 1.4;
    }
    const bobAmp = (ads ? 0.0022 : airborne ? 0.003 : sprinting ? 0.018 : 0.01 * moveSpeedRatio + 0.0018) * bobScale;
    const bobX = Math.cos(this.bobPhase) * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * -bobAmp * 1.15;

    this.adsT = THREE.MathUtils.damp(this.adsT, ads && !reloading ? 1 : 0, 15, dt);
    const targetFov = THREE.MathUtils.lerp(62, bp.adsFov, this.adsT);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    this.airShift = THREE.MathUtils.damp(this.airShift, airborne ? 1 : 0, 10, dt);
    this.recoilZ = THREE.MathUtils.damp(this.recoilZ, 0, 14, dt);
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 13, dt);
    this.recoilRoll = THREE.MathUtils.damp(this.recoilRoll, 0, 13, dt);
    this.boltKick = Math.max(0, this.boltKick - dt * 14);
    this.switchDrop = THREE.MathUtils.damp(this.switchDrop, 0, 11, dt);
    this.reloadTilt = THREE.MathUtils.damp(this.reloadTilt, reloading ? 1 : 0, 14, dt);

    let reloadDipY = 0;
    let reloadRollZ = 0;
    let reloadYawY = 0;
    let reloadPitchX = 0;
    let magSlideY = 0;
    let magTiltX = 0;
    let lmgCoverAngle = 0;

    if (reloading) {
      if (w.shellByShell) {
        // CODM Shotgun canted port-up loading stance + rhythmic shell-insertion jolt!
        const insertBump = Math.exp(-Math.pow((reloadPhase - 0.6) / 0.09, 2));
        reloadDipY = -0.042 + insertBump * 0.022;
        reloadPitchX = 0.24 + insertBump * 0.08;
        reloadYawY = 0.34;
        reloadRollZ = -0.82;
      } else if (w.category === 'pistol') {
        const slapPulse = Math.exp(-Math.pow((reloadPhase - 0.6) / 0.07, 2)) * 0.026;
        const slideSnap = Math.exp(-Math.pow((reloadPhase - 0.82) / 0.06, 2)) * 0.022;
        reloadDipY = -Math.sin(reloadPhase * Math.PI) * 0.048 + slapPulse;
        reloadPitchX = Math.sin(reloadPhase * Math.PI) * 0.28 + slideSnap * 1.4;
        reloadYawY = -Math.sin(reloadPhase * Math.PI) * 0.28;
        reloadRollZ = Math.sin(reloadPhase * Math.PI) * 0.64;

        if (reloadPhase < 0.25) {
          magSlideY = (reloadPhase / 0.25) * 0.16;
        } else if (reloadPhase < 0.52) {
          magSlideY = 0.16;
        } else if (reloadPhase < 0.66) {
          magSlideY = (1 - (reloadPhase - 0.52) / 0.14) * 0.16;
        }
      } else if (w.category === 'heavy' && bp.magStyle === 'box_lmg') {
        const slapPulse = Math.exp(-Math.pow((reloadPhase - 0.66) / 0.07, 2)) * 0.028;
        const closePulse = Math.exp(-Math.pow((reloadPhase - 0.88) / 0.06, 2)) * 0.032;
        reloadDipY = -Math.sin(reloadPhase * Math.PI) * 0.07 + slapPulse - closePulse * 0.6;
        reloadPitchX = -Math.sin(reloadPhase * Math.PI) * 0.18 + closePulse;
        reloadYawY = Math.sin(reloadPhase * Math.PI) * 0.22;
        reloadRollZ = Math.sin(reloadPhase * Math.PI) * 0.34;
        // Top feed cover opens 0.08..0.88
        if (reloadPhase > 0.06 && reloadPhase < 0.88) {
          const openEnv = reloadPhase < 0.2 ? (reloadPhase - 0.06) / 0.14 : reloadPhase > 0.78 ? (0.88 - reloadPhase) / 0.1 : 1;
          lmgCoverAngle = openEnv * 1.12;
        }
        if (reloadPhase < 0.36) {
          magSlideY = THREE.MathUtils.clamp((reloadPhase - 0.12) / 0.2, 0, 1) * 0.17;
        } else if (reloadPhase < 0.6) {
          magSlideY = 0.17;
        } else if (reloadPhase < 0.74) {
          magSlideY = (1 - (reloadPhase - 0.6) / 0.14) * 0.17;
        }
      } else {
        // AR / AK / SMG / Sniper tactical wrist-cant reload
        const slapPulse = Math.exp(-Math.pow((reloadPhase - 0.6) / 0.07, 2)) * 0.028;
        const rackPulse = Math.exp(-Math.pow((reloadPhase - 0.82) / 0.07, 2)) * 0.024;
        reloadDipY = -Math.sin(reloadPhase * Math.PI) * 0.055 + slapPulse;
        reloadPitchX = -Math.sin(reloadPhase * Math.PI) * 0.22 + rackPulse * 1.4;
        reloadYawY = Math.sin(reloadPhase * Math.PI) * 0.28;
        reloadRollZ = Math.sin(reloadPhase * Math.PI) * 0.48;

        if (reloadPhase < 0.28) {
          magSlideY = (reloadPhase / 0.28) * 0.16;
          magTiltX = (reloadPhase / 0.28) * -0.25;
        } else if (reloadPhase < 0.54) {
          magSlideY = 0.16;
          magTiltX = -0.25;
        } else if (reloadPhase < 0.68) {
          const k = 1 - (reloadPhase - 0.54) / 0.14;
          magSlideY = k * 0.16;
          magTiltX = k * -0.25;
        }
      }
    }

    let px = THREE.MathUtils.lerp(bp.hipPos[0], bp.adsPos[0], this.adsT) + this.swayX + bobX;
    let py =
      THREE.MathUtils.lerp(bp.hipPos[1], bp.adsPos[1], this.adsT) +
      this.swayY +
      bobY -
      this.switchDrop +
      reloadDipY -
      this.airShift * 0.028;
    let pz = THREE.MathUtils.lerp(bp.hipPos[2], bp.adsPos[2], this.adsT) + this.recoilZ;

    let rx = this.recoilPitch + (sprinting && !ads ? -0.18 : 0) + reloadPitchX - this.airShift * 0.06;
    let ry = (sprinting && !ads ? 0.32 : 0) + reloadYawY;
    let rz = this.recoilRoll + (sprinting && !ads ? 0.2 : 0) + reloadRollZ;

    if (this.inspectTimer > 0) {
      this.inspectTimer = Math.max(0, this.inspectTimer - dt);
      const p = 1 - this.inspectTimer / this.inspectDuration;
      const env = Math.sin(p * Math.PI);
      const sideRoll = Math.sin(p * Math.PI * 2) * 0.24;
      px -= env * 0.075;
      py += env * 0.032;
      pz -= env * 0.03;
      rx += env * 0.16;
      ry += env * 0.58;
      rz += env * 0.62 + sideRoll;
    }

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

    // Sub-part weapon cycle animations
    if (this.pumpCycleT > 0) {
      this.pumpCycleT = Math.max(0, this.pumpCycleT - dt * 2.5);
      const pull = Math.sin(this.pumpCycleT * Math.PI) * 0.115;
      mesh.pumpGroup.position.z = pull;
      if (mesh.chamberShell) mesh.chamberShell.visible = this.pumpCycleT < 0.55;
      this.root.rotation.z += Math.sin(this.pumpCycleT * Math.PI) * 0.11;
    } else {
      mesh.pumpGroup.position.z = THREE.MathUtils.damp(mesh.pumpGroup.position.z, 0, 16, dt);
      if (mesh.chamberShell) mesh.chamberShell.visible = true;
    }

    const boltPullReload =
      reloading && !w.shellByShell && reloadPhase > 0.72 && reloadPhase < 0.94
        ? Math.sin(((reloadPhase - 0.72) / 0.22) * Math.PI) * 0.058
        : 0;

    if (w.category === 'pistol') {
      const targetSlideZ = pistolEmptyLock
        ? 0.042
        : Math.max(boltPullReload, Math.min(0.045, this.recoilZ * 0.62));
      mesh.slideOrBolt.position.z = THREE.MathUtils.damp(mesh.slideOrBolt.position.z, targetSlideZ, 24, dt);
    } else if (w.category === 'sniper' && w.pumpDelay > 0) {
      if (this.boltCycleT > 0) {
        this.boltCycleT = Math.max(0, this.boltCycleT - dt * 1.9);
        const s = Math.sin(this.boltCycleT * Math.PI);
        mesh.slideOrBolt.rotation.z = s * 0.92;
        mesh.slideOrBolt.position.z = s * 0.078;
      } else {
        mesh.slideOrBolt.rotation.z = THREE.MathUtils.damp(mesh.slideOrBolt.rotation.z, 0, 14, dt);
        mesh.slideOrBolt.position.z = THREE.MathUtils.damp(mesh.slideOrBolt.position.z, boltPullReload, 14, dt);
      }
    } else {
      mesh.slideOrBolt.position.z = this.boltKick * 0.055 + boltPullReload;
    }

    if (bp.magStyle !== 'tube') {
      mesh.magGroup.position.y = -magSlideY;
      mesh.magGroup.rotation.x = magTiltX;
    }
    if (mesh.topCoverGroup) {
      mesh.topCoverGroup.rotation.x = lmgCoverAngle;
    }
    if (mesh.beltGroup) {
      mesh.beltGroup.position.y = this.boltKick * 0.014 - magSlideY * 0.85;
    }

    // Muzzle flash fade
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        mesh.muzzleFlash.visible = false;
      } else {
        const k = Math.max(0, this.flashTimer / Math.max(0.01, this.flashDuration));
        (mesh.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = k * (w.audio.suppressed ? 0.36 : 0.9);
      }
    }

    // Solve articulated 2-bone IK arms dynamically per category & blueprint
    const isPistol = w.category === 'pistol';
    const rightWristZ = isPistol ? 0.082 : bp.receiverLength * 0.34;
    const rightShoulder: Vec3Literal = { x: 0.22, y: -0.26, z: 0.22 };
    const rightWrist: Vec3Literal = { x: 0.03, y: -0.054, z: rightWristZ };
    const rightPole: Vec3Literal = { x: 0.55, y: -0.82, z: 0.12 };
    const rightEuler: Vec3Literal = { x: isPistol ? -0.22 : -0.27, y: 0.04, z: -1.36 };

    const leftShoulder: Vec3Literal = { x: -0.24, y: -0.27, z: 0.18 };
    const leftWrist: Vec3Literal = {
      x: bp.leftWristOffset[0],
      y: bp.leftWristOffset[1],
      z: bp.leftWristOffset[2] + (bp.handguardStyle === 'pump' ? mesh.pumpGroup.position.z : 0),
    };
    const leftPole: Vec3Literal = { x: -0.58, y: -0.82, z: 0.13 };
    const leftEuler: Vec3Literal =
      bp.leftPose === 'vertGrip'
        ? { x: 0.02, y: -0.08, z: 1.54 }
        : { x: isPistol ? -0.14 : 0.1, y: -0.21, z: isPistol ? 2.48 : 2.66 };

    this.rightShoulderVec.set(rightShoulder.x, rightShoulder.y, rightShoulder.z);
    this.rightWristVec.set(rightWrist.x, rightWrist.y, rightWrist.z);
    this.rightPoleVec.set(rightPole.x, rightPole.y, rightPole.z);
    this.rightWristEuler.set(rightEuler.x, rightEuler.y, rightEuler.z);

    this.leftShoulderVec.set(leftShoulder.x, leftShoulder.y, leftShoulder.z);
    this.leftWristVec.set(leftWrist.x, leftWrist.y, leftWrist.z);
    this.leftPoleVec.set(leftPole.x, leftPole.y, leftPole.z);
    this.leftWristEuler.set(leftEuler.x, leftEuler.y, leftEuler.z);

    let leftPoseName: HandPoseName = bp.leftPose;
    const rightPoseName: HandPoseName = reloading ? 'reload' : ads ? 'ads' : this.inspectTimer > 0 ? 'inspect' : 'pistolGrip';

    if (reloading) {
      if (w.shellByShell) {
        // Shotgun thumb-loading visible 3D shell from belt into receiver loading port!
        const portX = -0.012;
        const portY = -0.045;
        const portZ = -0.04;
        const beltX = -0.16;
        const beltY = -0.22;
        const beltZ = 0.03;

        if (reloadPhase < 0.35) {
          const t = THREE.MathUtils.smoothstep(reloadPhase / 0.35, 0, 1);
          this.leftWristVec.set(
            THREE.MathUtils.lerp(leftWrist.x, beltX, t),
            THREE.MathUtils.lerp(leftWrist.y, beltY, t),
            THREE.MathUtils.lerp(leftWrist.z, beltZ, t)
          );
          this.reloadShellMesh.visible = false;
          leftPoseName = 'reload';
        } else if (reloadPhase < 0.68) {
          const t = THREE.MathUtils.smoothstep((reloadPhase - 0.35) / 0.33, 0, 1);
          const wx = THREE.MathUtils.lerp(beltX, portX, t);
          const wy = THREE.MathUtils.lerp(beltY, portY, t);
          const wz = THREE.MathUtils.lerp(beltZ, portZ, t);
          this.leftWristVec.set(wx, wy, wz);
          this.reloadShellMesh.visible = true;
          this.reloadShellMesh.position.set(wx + 0.015, wy + 0.028, wz - 0.015);
          this.reloadShellMesh.rotation.set(Math.PI * 0.42, 0, -0.35);
          leftPoseName = 'magHold';
        } else {
          const t = THREE.MathUtils.smoothstep((reloadPhase - 0.68) / 0.32, 0, 1);
          this.leftWristVec.set(
            THREE.MathUtils.lerp(portX, beltX * 0.7, t),
            THREE.MathUtils.lerp(portY, beltY * 0.7, t),
            THREE.MathUtils.lerp(portZ, beltZ, t)
          );
          this.reloadShellMesh.visible = false;
          leftPoseName = 'fist';
        }
      } else {
        this.reloadShellMesh.visible = false;
        const [magX, magY, magZ] = bp.reloadMagOffset;
        const [boltX, boltY, boltZ] = bp.boltOffset;
        const pouchX = -0.16;
        const pouchY = -0.23;
        const pouchZ = -0.02;

        if (reloadPhase < 0.25) {
          const t = THREE.MathUtils.smoothstep(reloadPhase / 0.25, 0, 1);
          this.reloadTargetVec.set(magX, magY, magZ);
          this.leftWristVec.lerp(this.reloadTargetVec, t);
          leftPoseName = 'magHold';
        } else if (reloadPhase < 0.48) {
          const t = THREE.MathUtils.smoothstep((reloadPhase - 0.25) / 0.23, 0, 1);
          this.leftWristVec.set(
            THREE.MathUtils.lerp(magX, pouchX, t),
            THREE.MathUtils.lerp(magY, pouchY, t),
            THREE.MathUtils.lerp(magZ, pouchZ, t)
          );
          leftPoseName = 'reload';
        } else if (reloadPhase < 0.68) {
          const t = THREE.MathUtils.smoothstep((reloadPhase - 0.48) / 0.2, 0, 1);
          this.leftWristVec.set(
            THREE.MathUtils.lerp(pouchX, magX, t),
            THREE.MathUtils.lerp(pouchY, magY + 0.032, t),
            THREE.MathUtils.lerp(pouchZ, magZ, t)
          );
          leftPoseName = 'magHold';
        } else if (reloadPhase < 0.88) {
          const t = THREE.MathUtils.smoothstep((reloadPhase - 0.68) / 0.2, 0, 1);
          this.leftWristVec.set(
            THREE.MathUtils.lerp(magX, boltX, t),
            THREE.MathUtils.lerp(magY + 0.032, boltY, t),
            THREE.MathUtils.lerp(magZ, boltZ, t) + boltPullReload
          );
          leftPoseName = 'fist';
        } else {
          const t = THREE.MathUtils.smoothstep((reloadPhase - 0.88) / 0.12, 0, 1);
          this.leftWristVec.set(
            THREE.MathUtils.lerp(boltX, leftWrist.x, t),
            THREE.MathUtils.lerp(boltY, leftWrist.y, t),
            THREE.MathUtils.lerp(boltZ, leftWrist.z, t)
          );
          leftPoseName = bp.leftPose;
        }
      }
    } else if (this.inspectTimer > 0) {
      leftPoseName = 'inspect';
      this.reloadShellMesh.visible = false;
    } else if (this.kickTimer > 0) {
      leftPoseName = 'fist';
      this.reloadShellMesh.visible = false;
    } else {
      this.reloadShellMesh.visible = false;
    }

    solveArmIK(this.rightArm, this.rightShoulderVec, this.rightWristVec, this.rightPoleVec, this.rightWristEuler);
    solveArmIK(this.leftArm, this.leftShoulderVec, this.leftWristVec, this.leftPoleVec, this.leftWristEuler);

    const triggerPull = Math.min(1.0, this.recoilZ * 9.0);
    dampHandPose(this.rightArm, HAND_POSES[rightPoseName], 'right', dt, 18, triggerPull);
    dampHandPose(this.leftArm, HAND_POSES[leftPoseName], 'left', dt, 18, 0);
  }
}
