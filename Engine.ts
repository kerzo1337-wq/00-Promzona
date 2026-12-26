import * as THREE from 'three';
import { AudioEngine } from './AudioEngine';
import { InputManager } from './Input';
import { PhysicsWorld } from './Physics';
import { SaveManager } from './SaveManager';
import { TextureGenerator } from '../rendering/TextureGen';
import { EnvLighting } from '../rendering/EnvLighting';
import { EffectsPool } from '../rendering/EffectsPool';
import { Viewmodel } from '../rendering/Viewmodel';
import { LevelBuilder, BuiltStage } from '../world/LevelBuilder';
import { STAGE_1 } from '../world/levels/stage1';
import { PlayerController } from '../gameplay/Player';
import { WeaponState, WEAPON_STATS, createInitialWeaponState } from '../gameplay/Weapons';
import { DoorObject, InteractableObject } from '../gameplay/Interactables';

export type GameMode = 'menu' | 'playing' | 'paused' | 'dead' | 'victory';

export interface HudState {
  mode: GameMode;
  hp: number;
  maxHp: number;
  weaponId: 0 | 1;
  weaponName: string;
  mag: number;
  magSize: number;
  reserve: number;
  reloading: boolean;
  flashlightOn: boolean;
  hasKeycard: boolean;
  hasBreaker: boolean;
  jammerDisabled: boolean;
  gateOpen: boolean;
  objectiveTitle: string;
  objectiveSub: string;
  elapsedSec: number;
  kills: number;
  totalEnemies: number;
  headshots: number;
  wallbangs: number;
  accuracy: number;
  interactPrompt: string | null;
  pointerLocked: boolean;
  isTouch: boolean;
  crosshairSpread: number;
  ads: boolean;
}

export class GameEngine {
  private renderer: THREE.WebGLRenderer;
  private worldScene: THREE.Scene;
  private worldCamera: THREE.PerspectiveCamera;
  private isMobile: boolean;

  public readonly saves: SaveManager;
  public readonly audio: AudioEngine;
  public readonly input: InputManager;
  private texGen: TextureGenerator;
  private lighting: EnvLighting;
  private effects: EffectsPool;
  private viewmodel: Viewmodel;
  private physics: PhysicsWorld;
  private builder: LevelBuilder;
  private player: PlayerController;

  private stage: BuiltStage | null = null;
  private weapons: WeaponState = createInitialWeaponState();
  private mode: GameMode = 'menu';

  private rafId = 0;
  private lastTime = 0;
  private elapsedClock = 0;
  private runTimeSec = 0;

  // Run statistics
  private shotsFired = 0;
  private shotsHit = 0;
  private kills = 0;
  private headshots = 0;
  private wallbangs = 0;
  private jammerDisabled = false;
  private hitmarkerTimer = 0;
  private flashOverlayTimer = 0;
  private damageOverlay = 0;
  private storyToastTimer = 0;
  private lastPumpSound = false;
  private activeInteractTarget: { kind: 'door'; door: DoorObject } | { kind: 'item'; item: InteractableObject } | null = null;
  private currentPrompt: string | null = null;

  // DOM FX nodes
  private fxDamage = document.getElementById('fx-damage');
  private fxFlash = document.getElementById('fx-flash');
  private fxAds = document.getElementById('fx-ads-ring');

  // Callbacks to UI layer
  public onHudUpdate?: (state: HudState) => void;
  public onHitmarker?: (isKill: boolean) => void;
  public onStoryToast?: (title: string, text: string | null) => void;
  public onModeChange?: (mode: GameMode) => void;
  public onShowTouchChange?: (show: boolean) => void;

  private hudSyncTimer = 0;
  private pendingPumpShell = false;
  private pumpShellTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.saves = new SaveManager();
    this.audio = new AudioEngine();
    this.input = new InputManager(canvas);

    this.isMobile = this.input.isTouchDevice();
    const settings = this.saves.getSettings();
    this.input.mouseSensitivity = settings.mouseSensitivity;
    this.input.touchSensitivity = settings.touchSensitivity;
    this.audio.setVolume(settings.volume);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
    });
    const dpr = settings.quality === 'high' ? Math.min(window.devicePixelRatio, 2) : Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.autoClear = false;
    this.renderer.shadowMap.enabled = !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.worldScene = new THREE.Scene();
    this.worldCamera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 140);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.texGen = new TextureGenerator(this.isMobile || settings.quality === 'medium', maxAniso);
    this.lighting = new EnvLighting(this.renderer, this.worldScene, this.isMobile);
    this.effects = new EffectsPool(this.worldScene, this.isMobile);
    this.effects.onShellBounce = (isShotgun) => this.audio.playShellBounce(isShotgun);

    this.viewmodel = new Viewmodel(window.innerWidth / window.innerHeight, this.texGen.materials);
    this.physics = new PhysicsWorld();
    this.builder = new LevelBuilder(this.texGen.materials);
    this.player = new PlayerController(this.worldScene);

    this.input.onFirstGesture = () => this.audio.unlock();
    this.input.onPointerLockChange = (locked) => {
      if (!locked && this.mode === 'playing' && !this.isMobile) {
        this.pushHud();
      }
    };

    window.addEventListener('resize', this.onResize);
    this.loadStage1();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public applySettings(): void {
    const s = this.saves.getSettings();
    this.input.mouseSensitivity = s.mouseSensitivity;
    this.input.touchSensitivity = s.touchSensitivity;
    this.audio.setVolume(s.volume);
    const dpr = s.quality === 'high' ? Math.min(window.devicePixelRatio, 2) : Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.onShowTouchChange?.(this.mode === 'playing' && (this.isMobile || s.showTouchOnDesktop));
  }

  private clearStage(): void {
    if (this.stage) {
      this.worldScene.remove(this.stage.group);
      for (const e of this.stage.enemies) {
        this.worldScene.remove(e.group);
      }
      this.stage = null;
    }
    this.physics.boxes = [];
    this.physics.floorSurfaces = [];
    this.lighting.flickerLights.length = 0;
    this.effects.clearDecals();
  }

  private loadStage1(): void {
    this.clearStage();
    this.stage = this.builder.build(STAGE_1, this.worldScene, this.physics, this.lighting);
    this.player.reset(STAGE_1.spawn.x, STAGE_1.spawn.y, STAGE_1.spawn.z, STAGE_1.spawn.yaw);
    this.weapons = createInitialWeaponState();
    this.viewmodel.setActiveWeapon(0);

    this.runTimeSec = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.kills = 0;
    this.headshots = 0;
    this.wallbangs = 0;
    this.jammerDisabled = false;
    this.pendingPumpShell = false;
    this.damageOverlay = 0;
    this.flashOverlayTimer = 0;
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.requestMobileFullscreen();
    this.loadStage1();
    this.setMode('playing');
    if (!this.isMobile) {
      this.input.requestPointerLock();
    }
    this.showToast('ВХОД В СЕКТОР 01', 'Забери ключ-карту в КПП (слева), включи питание в восточной будке и открой ворота цеха №2.');
  }

  public restartStage(): void {
    this.startNewRun();
  }

  public resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.audio.unlock();
    this.setMode('playing');
    if (!this.isMobile) {
      this.input.requestPointerLock();
    }
  }

  public pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.setMode('paused');
    this.input.exitPointerLock();
  }

  public returnToMenu(): void {
    this.setMode('menu');
    this.input.exitPointerLock();
  }

  private setMode(m: GameMode): void {
    this.mode = m;
    this.input.setEnabled(m === 'playing');
    const showTouch = m === 'playing' && (this.isMobile || this.saves.getSettings().showTouchOnDesktop);
    this.onShowTouchChange?.(showTouch);
    this.onModeChange?.(m);
    this.pushHud();
  }

  private requestMobileFullscreen(): void {
    if (!this.isMobile) return;
    try {
      const root = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (root.requestFullscreen) void root.requestFullscreen().catch(() => {});
        else if (root.webkitRequestFullscreen) void root.webkitRequestFullscreen().catch(() => {});
      }
      const orient = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
      if (orient?.lock) {
        void orient.lock('landscape').catch(() => {});
      }
    } catch {
      // Orientation lock not supported on all browsers (e.g. iOS Safari)
    }
  }

  private showToast(title: string, text: string, duration = 6.0): void {
    this.storyToastTimer = duration;
    this.onStoryToast?.(title, text);
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.worldCamera.aspect = w / h;
    this.worldCamera.updateProjectionMatrix();
    this.viewmodel.onResize(w / h);
    this.renderer.setSize(w, h);
  };

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedClock += dt;

    if (this.mode === 'menu') {
      this.updateMenuCamera(dt);
    } else if (this.mode === 'playing') {
      this.updateGameplay(dt);
    } else {
      // Keep ambient rain/flicker subtly alive on pause/end screens
      this.lighting.update(dt, this.elapsedClock, this.worldCamera.position, false);
      this.effects.update(dt);
    }

    // Two-pass rendering: World scene -> clearDepth() -> crisp FPS Viewmodel scene
    this.renderer.clear();
    this.renderer.render(this.worldScene, this.worldCamera);
    if (this.mode === 'playing' || this.mode === 'paused') {
      this.renderer.clearDepth();
      this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
    }
  };

  private updateMenuCamera(dt: number): void {
    const t = this.elapsedClock * 0.14;
    this.worldCamera.position.set(Math.sin(t) * 8.5, 3.8 + Math.sin(t * 1.4) * 0.35, 16.5 + Math.cos(t) * 3.5);
    this.worldCamera.lookAt(-2, 1.5, -6);
    this.lighting.update(dt, this.elapsedClock, this.worldCamera.position, false);
    this.effects.update(dt);
  }

  private updateGameplay(dt: number): void {
    if (!this.stage) return;
    this.runTimeSec += dt;

    const input = this.input.consume();
    if (input.pauseJustPressed) {
      this.pauseGame();
      return;
    }

    // Touch subtle aim friction when aiming over an enemy silhouette (never auto-aim)
    const assist = this.isMobile && this.saves.getSettings().aimAssist ? this.computeTouchFriction() : null;
    this.player.update(dt, input, this.physics, this.audio, this.worldCamera, assist);

    // Check indoor acoustics/rain masking (KPP or Transformer Shack)
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const inKpp = px > -13.9 && px < -4.1 && pz > 7.1 && pz < 14.9;
    const inTrans = px > 15.1 && px < 24.9 && pz > -5.9 && pz < 5.9;
    this.player.isIndoor = inKpp || inTrans;
    this.audio.setOutdoorAmount(this.player.isIndoor ? 0.15 : 1.0);

    this.lighting.update(dt, this.elapsedClock, this.player.position, this.player.isIndoor);
    this.effects.update(dt);

    // Update weapon switching
    if (input.switchWeaponJustPressed) {
      this.switchWeapon(this.weapons.active === 0 ? 1 : 0);
    } else if (input.selectWeapon !== null && input.selectWeapon !== this.weapons.active) {
      this.switchWeapon(input.selectWeapon);
    }

    this.updateWeapons(dt, input);
    this.updateDoorsAndInteractables(dt, input.interactJustPressed);
    this.updateEnemies(dt);
    this.updateOverlays(dt, input.adsHeld);

    // Victory check once gate slides open and player steps into Workshop №2 threshold
    if (this.stage.exitGateOpen && this.player.position.z < -23.0 && Math.abs(this.player.position.x) < 3.4) {
      this.triggerVictory();
    }

    // Animate beacon bobbing & exit gate sliding
    if (this.stage.exitGateOpen && this.stage.exitGateMesh && this.stage.exitGateBox) {
      if (this.stage.exitGateMesh.position.y < 5.4) {
        this.stage.exitGateMesh.position.y += dt * 1.9;
        this.stage.exitGateBox.minY = this.stage.exitGateMesh.position.y - 1.9;
        this.stage.exitGateBox.maxY = this.stage.exitGateMesh.position.y + 1.9;
        if (this.stage.exitGateMesh.position.y > 4.2) {
          this.stage.exitGateBox.active = false;
        }
      }
    }

    this.viewmodel.update(
      dt,
      input.lookDeltaX,
      input.lookDeltaY,
      this.player.moveSpeedRatio,
      this.player.isSprinting,
      input.adsHeld && !this.weapons.reloading,
      this.weapons.reloading,
      this.weapons.active === 1 && this.weapons.mag[1] === 0
    );

    if (this.storyToastTimer > 0) {
      this.storyToastTimer -= dt;
      if (this.storyToastTimer <= 0) {
        this.onStoryToast?.('', null);
      }
    }

    this.hudSyncTimer -= dt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = 0.05;
      this.pushHud(input.adsHeld);
    }
  }

  private computeTouchFriction(): { x: number; y: number } | null {
    if (!this.stage) return null;
    const camDir = new THREE.Vector3();
    this.worldCamera.getWorldDirection(camDir);
    for (const e of this.stage.enemies) {
      if (!e.alive || !e.active) continue;
      const toE = new THREE.Vector3(e.position.x, e.position.y + 1.2, e.position.z).sub(this.worldCamera.position);
      const dist = toE.length();
      if (dist > 28) continue;
      toE.normalize();
      if (toE.dot(camDir) > 0.992) {
        return { x: 0.56, y: 0.62 };
      }
    }
    return null;
  }

  private switchWeapon(next: 0 | 1): void {
    this.weapons.active = next;
    this.weapons.reloading = false;
    this.weapons.pendingPump = false;
    this.weapons.pumpTimer = 0;
    this.weapons.fireTimer = 0.25;
    this.viewmodel.setActiveWeapon(next);
    this.audio.playFlashlight();
  }

  private updateWeapons(dt: number, input: ReturnType<InputManager['consume']>): void {
    const w = this.weapons;
    const stats = WEAPON_STATS[w.active];

    if (w.fireTimer > 0) w.fireTimer -= dt;
    if (w.kickCooldown > 0) w.kickCooldown -= dt;

    // Delayed pump rack cycle ("CHAK-CHAK") + red hull eject
    if (w.pendingPump) {
      w.pumpTimer -= dt;
      if (w.pumpTimer <= 0) {
        w.pendingPump = false;
        this.viewmodel.triggerPumpCycle();
        this.audio.playPumpRack();
        this.pendingPumpShell = true;
        this.pumpShellTimer = 0.16;
      }
    }
    if (this.pendingPumpShell) {
      this.pumpShellTimer -= dt;
      if (this.pumpShellTimer <= 0) {
        this.pendingPumpShell = false;
        this.ejectShell(true);
      }
    }

    // Reload logic (shotgun is shell-by-shell & interruptible by firing!)
    if (input.reloadJustPressed && !w.reloading && w.mag[w.active] < stats.magSize && w.reserve[w.active] > 0 && !w.pendingPump) {
      w.reloading = true;
      w.reloadTimer = stats.reloadTime;
      if (!stats.shellByShell) this.audio.playMagReload();
    }

    if (w.reloading) {
      // Allow interrupting shell-by-shell shotgun reload immediately if >=1 shell loaded
      if (stats.shellByShell && (input.fireJustPressed || input.fireHeld) && w.mag[w.active] > 0 && w.fireTimer <= 0) {
        w.reloading = false;
        this.fireActiveWeapon(input.adsHeld);
        return;
      }
      w.reloadTimer -= dt;
      if (w.reloadTimer <= 0) {
        if (stats.shellByShell) {
          w.mag[w.active] += 1;
          w.reserve[w.active] -= 1;
          this.audio.playShellInsert();
          if (w.mag[w.active] >= stats.magSize || w.reserve[w.active] <= 0) {
            w.reloading = false;
            this.viewmodel.triggerPumpCycle();
            this.audio.playPumpRack();
          } else {
            w.reloadTimer = stats.reloadTime;
          }
        } else {
          const need = stats.magSize - w.mag[w.active];
          const take = Math.min(need, w.reserve[w.active]);
          w.mag[w.active] += take;
          w.reserve[w.active] -= take;
          w.reloading = false;
        }
      }
    }

    // Kick / buttstroke / door breach
    if (input.kickJustPressed && w.kickCooldown <= 0) {
      this.performKick();
    }

    // Trigger firing
    if (input.fireJustPressed && !w.reloading && !w.pendingPump && w.fireTimer <= 0) {
      if (w.mag[w.active] > 0) {
        this.fireActiveWeapon(input.adsHeld);
      } else if (w.reserve[w.active] > 0) {
        w.reloading = true;
        w.reloadTimer = stats.reloadTime;
        if (!stats.shellByShell) this.audio.playMagReload();
      } else {
        this.audio.playDryClick();
        w.fireTimer = 0.25;
      }
    }
  }

  private fireActiveWeapon(ads: boolean): void {
    if (!this.stage) return;
    const w = this.weapons;
    const stats = WEAPON_STATS[w.active];
    const isShotgun = w.active === 0;

    w.mag[w.active] -= 1;
    w.fireTimer = stats.fireCooldown;
    this.shotsFired += 1;

    // Audio & Viewmodel
    if (isShotgun) {
      this.audio.playShotgun(1.0);
      w.pendingPump = w.mag[0] > 0;
      w.pumpTimer = 0.22;
      this.lastPumpSound = !this.lastPumpSound;
    } else {
      this.audio.playPistol(1.0);
      this.ejectShell(false);
    }

    this.viewmodel.triggerShot(isShotgun);
    this.player.addRecoil(stats.recoilPitch * (ads ? 0.72 : 1.0), (Math.random() - 0.5) * stats.recoilYaw * 2);
    this.flashOverlayTimer = isShotgun ? 0.08 : 0.045;

    // World muzzle position for flash light & smoke
    const fwd = new THREE.Vector3();
    this.worldCamera.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const muzzleWorld = this.worldCamera.position
      .clone()
      .addScaledVector(fwd, 0.72)
      .addScaledVector(right, 0.16)
      .add(new THREE.Vector3(0, -0.1, 0));
    this.effects.triggerMuzzleFlash(muzzleWorld, isShotgun ? 12.0 : 6.5, isShotgun ? 6 : 2);

    // Alert nearby enemies to gunshot noise
    for (const e of this.stage.enemies) {
      e.hearNoise(this.player.position, isShotgun ? 34 : 24);
    }

    const spread = ads ? stats.spreadAds : stats.spreadHip;
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    let hitAnyEnemy = false;
    let killedAny = false;

    for (let p = 0; p < stats.pellets; p++) {
      const rx = (Math.random() - 0.5) * 2 * spread;
      const ry = (Math.random() - 0.5) * 2 * spread;
      const rayDir = fwd.clone().addScaledVector(right, rx).addScaledVector(up, ry).normalize();

      const hits = this.physics.raycastShot(this.worldCamera.position, rayDir, stats.maxRange, this.stage.enemies);
      let remPower = stats.penetrationPower;
      let dmgMult = 1.0;
      let pierced = false;
      let endPoint = this.worldCamera.position.clone().addScaledVector(rayDir, stats.maxRange);

      for (const h of hits) {
        if (h.kind === 'world') {
          this.effects.spawnImpact(h.point, h.normal, h.box.surface);
          this.audio.playImpact(h.box.surface);
          if (h.box.penetrable && remPower > 0) {
            // Bullet pierces drywall/wood/glass!
            remPower -= 1;
            dmgMult *= h.box.penetrationFactor ?? 0.62;
            pierced = true;
            continue;
          }
          endPoint = h.point;
          break;
        } else {
          const enemy = h.enemy as import('../gameplay/Enemy').EnemyEntity;
          const dmg = stats.damagePerPellet * dmgMult * (h.isHeadshot ? stats.headshotMult : 1.0);
          const died = enemy.takeDamage(dmg, this.player.position, this.audio, h.isHeadshot);
          this.effects.spawnBlood(h.point, rayDir, h.isHeadshot);
          hitAnyEnemy = true;
          if (died) {
            killedAny = true;
            this.kills += 1;
            if (h.isHeadshot) this.headshots += 1;
            if (pierced) this.wallbangs += 1;
          }
          endPoint = h.point;
          break;
        }
      }

      if (p === 0 || (isShotgun && p % 2 === 0)) {
        this.effects.spawnTracer(muzzleWorld, endPoint, isShotgun ? '#ffdd99' : '#ffd285');
      }
    }

    if (hitAnyEnemy) {
      this.shotsHit += 1;
      this.hitmarkerTimer = 0.14;
      this.onHitmarker?.(killedAny);
    }
  }

  private ejectShell(isShotgun: boolean): void {
    const fwd = new THREE.Vector3();
    this.worldCamera.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const origin = this.worldCamera.position
      .clone()
      .addScaledVector(fwd, 0.35)
      .addScaledVector(right, 0.24)
      .add(new THREE.Vector3(0, -0.14, 0));
    this.effects.spawnShell(origin, right, isShotgun);
  }

  private performKick(): void {
    if (!this.stage) return;
    this.weapons.kickCooldown = 0.55;
    this.viewmodel.triggerKick();

    const fwd = new THREE.Vector3();
    this.worldCamera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();

    let hitSomething = false;

    // Kick open nearby hinged doors violently + stun anyone behind them!
    for (const d of this.stage.doors) {
      const center = new THREE.Vector3(d.def.x, d.def.y + 1.0, d.def.z);
      if (center.distanceTo(this.player.position) < 2.65) {
        if (!d.open) {
          d.open = true;
          d.kicked = true;
          d.collider.active = false;
          d.targetAngle = Math.PI * 0.62;
          hitSomething = true;
          this.audio.playDoorOpen();
          for (const e of this.stage.enemies) {
            if (e.position.distanceTo(center) < 3.2) {
              e.applyStun(2.3, fwd, this.physics);
              e.takeDamage(20, this.player.position, this.audio, false);
            }
          }
        }
      }
    }

    // Stagger nearby enemy (interrupts Breacher shotgun telegraph!)
    for (const e of this.stage.enemies) {
      if (!e.alive || !e.active) continue;
      const toE = e.position.clone().sub(this.player.position);
      toE.y = 0;
      const dist = toE.length();
      if (dist < 2.4 && toE.normalize().dot(fwd) > 0.45) {
        e.applyStun(2.1, fwd, this.physics);
        const died = e.takeDamage(34, this.player.position, this.audio, false);
        if (died) this.kills += 1;
        this.effects.spawnBlood(e.position.clone().add(new THREE.Vector3(0, 1.2, 0)), fwd, false);
        this.onHitmarker?.(died);
        hitSomething = true;
      }
    }

    this.audio.playKick(hitSomething);
  }

  private updateDoorsAndInteractables(dt: number, interactPressed: boolean): void {
    if (!this.stage) return;

    // Smooth door swing animation
    for (const d of this.stage.doors) {
      if (Math.abs(d.currentAngle - d.targetAngle) > 0.01) {
        const speed = d.kicked ? 14 : 6;
        d.currentAngle = THREE.MathUtils.lerp(d.currentAngle, d.targetAngle, Math.min(1, dt * speed));
        d.pivot.rotation.y = d.currentAngle;
      }
    }

    // Beacon gentle spin/bob
    for (const it of this.stage.interactables) {
      if (it.beacon && it.active && !it.used) {
        it.beacon.rotation.y += dt * 1.8;
      }
    }

    // Find nearest interactable/door
    this.activeInteractTarget = null;
    this.currentPrompt = null;
    let bestDist = 2.65;

    for (const it of this.stage.interactables) {
      if (!it.active || it.used) continue;
      const pos = new THREE.Vector3(it.def.x, it.def.y, it.def.z);
      const dist = pos.distanceTo(this.player.position);
      if (dist < bestDist) {
        bestDist = dist;
        this.activeInteractTarget = { kind: 'item', item: it };
        this.currentPrompt = it.def.prompt;
      }
    }

    for (const d of this.stage.doors) {
      const center = new THREE.Vector3(d.def.x, d.def.y + 1, d.def.z);
      const dist = center.distanceTo(this.player.position);
      if (dist < Math.min(bestDist, 2.35)) {
        bestDist = dist;
        this.activeInteractTarget = { kind: 'door', door: d };
        this.currentPrompt = d.open ? `Закрыть: ${d.def.label ?? 'Дверь'}` : `Открыть / Выбить [F]: ${d.def.label ?? 'Дверь'}`;
      }
    }

    if (interactPressed && this.activeInteractTarget) {
      if (this.activeInteractTarget.kind === 'door') {
        const d = this.activeInteractTarget.door;
        d.open = !d.open;
        d.collider.active = !d.open;
        d.targetAngle = d.open ? Math.PI * 0.56 : 0;
        this.audio.playDoorOpen();
      } else {
        this.useInteractable(this.activeInteractTarget.item);
      }
    }
  }

  private useInteractable(it: InteractableObject): void {
    if (!this.stage) return;
    const def = it.def;

    if (def.kind === 'keycard') {
      this.player.hasKeycard = true;
      it.used = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.showToast('КЛЮЧ-КАРТА ПОЛУЧЕНА', 'Теперь пробивайся к восточной трансформаторной будке и включи питание ворот.');
    } else if (def.kind === 'note') {
      this.audio.playFlashlight();
      this.showToast(def.title ?? 'ЗАПИСКА', def.text ?? '', 9.0);
    } else if (def.kind === 'radio') {
      this.audio.playRadioStatic();
      this.showToast(def.title ?? 'РАЦИЯ', def.text ?? '', 9.0);
    } else if (def.kind === 'ammo_shotgun') {
      this.weapons.reserve[0] += def.amount ?? 8;
      it.used = true;
      it.mesh.visible = false;
      this.audio.playPickup();
    } else if (def.kind === 'ammo_pistol') {
      this.weapons.reserve[1] += def.amount ?? 16;
      it.used = true;
      it.mesh.visible = false;
      this.audio.playPickup();
    } else if (def.kind === 'medkit') {
      if (this.player.hp >= this.player.maxHp) {
        this.showToast('ЗДОРОВЬЕ ПОЛНОЕ', 'Аптечка не требуется.', 2.2);
        return;
      }
      this.player.heal(def.amount ?? 45);
      it.used = true;
      it.mesh.visible = false;
      this.audio.playPickup();
    } else if (def.kind === 'jammer') {
      this.jammerDisabled = true;
      it.used = true;
      const led = it.mesh.getObjectByName('jammer-led') as THREE.Mesh | undefined;
      if (led) (led.material as THREE.MeshBasicMaterial).color.set('#335533');
      if (it.beacon) it.beacon.visible = false;
      this.audio.playBreakerOn();
      this.showToast('ГЛУШИЛКА ОТКЛЮЧЕНА', 'Эфир чист. Основная цель — питание ворот и выход в цех №2.');
    } else if (def.kind === 'breaker') {
      this.player.hasBreakerPower = true;
      it.used = true;
      const lever = it.mesh.getObjectByName('breaker-lever');
      if (lever) lever.rotation.x = 0.85;
      const led = it.mesh.getObjectByName('breaker-led') as THREE.Mesh | undefined;
      if (led) (led.material as THREE.MeshBasicMaterial).color.set('#44ff77');
      if (it.beacon) (it.beacon.material as THREE.MeshBasicMaterial).color.set('#44ff77');
      this.lighting.setBreakerPowered(true);
      this.audio.playBreakerOn();
      // Spawn north loading dock reinforcement squad!
      for (const e of this.stage.enemies) {
        if (e.wave === 'breaker_reinforce') e.activate();
      }
      // Also update exit keypad LED if keycard already held
      this.updateExitKeypadVisual();
      this.showToast('ПИТАНИЕ ВОССТАНОВЛЕНО!', 'Внимание: наёмники выдвинулись к северным воротам цеха №2!');
    } else if (def.kind === 'exit_gate') {
      if (!this.player.hasKeycard) {
        this.audio.playDryClick();
        this.showToast('ДОСТУП ЗАКРЫТ', 'Нужна ключ-карта охраны из КПП (юго-запад двора).', 3.5);
        return;
      }
      if (!this.player.hasBreakerPower) {
        this.audio.playDryClick();
        this.showToast('НЕТ ПИТАНИЯ', 'Включи главный рубильник в восточной трансформаторной будке.', 3.5);
        return;
      }
      it.used = true;
      this.stage.exitGateOpen = true;
      if (it.beacon) it.beacon.visible = false;
      this.audio.playGateOpen();
      this.showToast('ВОРОТА ОТКРЫВАЮТСЯ', 'Проходи в Цех №2!', 4.5);
    }
  }

  private updateExitKeypadVisual(): void {
    if (!this.stage) return;
    const kp = this.stage.interactables.find((i) => i.def.kind === 'exit_gate');
    if (!kp) return;
    const led = kp.mesh.getObjectByName('exit-led') as THREE.Mesh | undefined;
    if (led && this.player.hasKeycard && this.player.hasBreakerPower) {
      (led.material as THREE.MeshBasicMaterial).color.set('#44ff77');
      if (kp.beacon) (kp.beacon.material as THREE.MeshBasicMaterial).color.set('#44ff77');
    }
  }

  private updateEnemies(dt: number): void {
    if (!this.stage) return;
    for (const e of this.stage.enemies) {
      e.update(
        dt,
        this.player.position,
        this.player.flashlightOn,
        this.physics,
        this.audio,
        this.effects,
        (dmg) => {
          this.damageOverlay = Math.min(1, this.damageOverlay + 0.7);
          const died = this.player.takeDamage(dmg, this.audio);
          if (died) {
            this.setMode('dead');
            this.input.exitPointerLock();
          }
        }
      );
    }
  }

  private updateOverlays(dt: number, ads: boolean): void {
    if (this.hitmarkerTimer > 0) this.hitmarkerTimer -= dt;
    if (this.flashOverlayTimer > 0) {
      this.flashOverlayTimer -= dt;
      if (this.fxFlash) this.fxFlash.style.opacity = String(Math.max(0, this.flashOverlayTimer * 9));
    } else if (this.fxFlash) {
      this.fxFlash.style.opacity = '0';
    }

    const lowHpBase = this.player.hp < 35 ? (1 - this.player.hp / 35) * 0.45 : 0;
    this.damageOverlay = Math.max(0, this.damageOverlay - dt * 1.9);
    if (this.fxDamage) {
      this.fxDamage.style.opacity = String(Math.min(0.9, lowHpBase + this.damageOverlay * 0.7));
    }
    if (this.fxAds) {
      this.fxAds.style.opacity = ads ? '1' : '0';
    }
  }

  private triggerVictory(): void {
    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    this.saves.recordStageComplete(1, this.runTimeSec, acc, this.kills);
    this.setMode('victory');
    this.input.exitPointerLock();
  }

  private pushHud(ads = false): void {
    const w = this.weapons;
    const stats = WEAPON_STATS[w.active];
    const totalEnemies = this.stage ? this.stage.enemies.filter((e) => e.active || e.wave === 'initial').length : 0;

    let objectiveTitle = 'Осмотреть КПП и забрать ключ-карту';
    let objectiveSub = this.jammerDisabled ? 'Глушилка отключена' : 'Доп.: отключить глушилку (запад)';
    if (this.stage?.exitGateOpen) {
      objectiveTitle = 'Войти в открытые ворота Цеха №2';
      objectiveSub = 'Северный погрузочный терминал';
    } else if (this.player.hasKeycard && this.player.hasBreakerPower) {
      objectiveTitle = 'Открыть терминал ворот Цеха №2';
      objectiveSub = 'Северная сторона двора';
    } else if (this.player.hasKeycard) {
      objectiveTitle = 'Включить рубильник в трансформаторной';
      objectiveSub = 'Восточная сторона двора';
    } else if (this.player.hasBreakerPower) {
      objectiveTitle = 'Забрать ключ-карту в здании КПП';
      objectiveSub = 'Юго-запад двора';
    }

    const spreadPx = Math.round((ads ? stats.spreadAds : stats.spreadHip) * 340 + this.player.moveSpeedRatio * 7);

    this.onHudUpdate?.({
      mode: this.mode,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      weaponId: w.active,
      weaponName: stats.name,
      mag: w.mag[w.active],
      magSize: stats.magSize,
      reserve: w.reserve[w.active],
      reloading: w.reloading,
      flashlightOn: this.player.flashlightOn,
      hasKeycard: this.player.hasKeycard,
      hasBreaker: this.player.hasBreakerPower,
      jammerDisabled: this.jammerDisabled,
      gateOpen: Boolean(this.stage?.exitGateOpen),
      objectiveTitle,
      objectiveSub,
      elapsedSec: this.runTimeSec,
      kills: this.kills,
      totalEnemies,
      headshots: this.headshots,
      wallbangs: this.wallbangs,
      accuracy: this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0,
      interactPrompt: this.currentPrompt,
      pointerLocked: this.input.isPointerLocked(),
      isTouch: this.isMobile,
      crosshairSpread: spreadPx,
      ads,
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.audio.dispose();
    this.lighting.dispose();
    this.texGen.dispose();
    this.renderer.dispose();
  }
}
