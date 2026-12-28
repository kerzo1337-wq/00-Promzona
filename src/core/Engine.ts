import * as THREE from 'three';
import { AudioEngine } from './AudioEngine';
import { InputManager } from './Input';
import { PhysicsWorld } from './Physics';
import { SaveManager, COMPANION_CATALOG, CompanionRole, xpForNextLevel } from './SaveManager';
import { SettingsManager } from './SettingsManager';
import { CutsceneManager, CutsceneStateView } from './CutsceneManager';
import { getDoorPrompt, getItemPrompt, getTranslations } from './i18n';
import { TextureGenerator } from '../rendering/TextureGen';
import { EnvLighting } from '../rendering/EnvLighting';
import { EffectsPool } from '../rendering/EffectsPool';
import { ScreenFX } from '../rendering/ScreenFX';
import { SunRays } from '../rendering/SunRays';
import { Viewmodel, WeaponId, ScopeOverlayState } from '../rendering/Viewmodel';
import { PlayerController } from '../gameplay/Player';
import {
  WeaponState,
  RaidRewardBreakdown,
  createInitialWeaponState,
  getEffectiveWeaponStats,
} from '../gameplay/Weapons';
import { WEAPON_CATALOG, WEAPON_COUNT, getWeaponCatalogEntry } from '../gameplay/WeaponCatalog';
import { DoorObject, InteractableObject } from '../gameplay/Interactables';
import { getLevelById, STORY_ZONES } from '../levels';
import { MapBuilder, BuiltLevel } from '../levels/MapBuilder';
import { SkyboxGenerator } from '../levels/SkyboxGenerator';
import { WeatherSystem } from '../levels/WeatherSystem';
import { ExplosiveBarrelObject } from '../levels/PropKit';
import { EnemyEntity } from '../gameplay/Enemy';
import { CampTurretEntity, CompanionEntity, SquadCommandMode } from '../gameplay/Companion';

export type GameMode = 'menu' | 'playing' | 'paused' | 'dead' | 'victory';

export interface HudState {
  mode: GameMode;
  modeKind: 'campaign' | 'raid' | 'contract' | 'zone' | 'defense';
  stageId: number;
  stageCode: string;
  stageName: string;
  hasNextStage: boolean;
  victoryTitle: string;
  hp: number;
  maxHp: number;
  weaponId: WeaponId;
  weaponName: string;
  equippedSlots: WeaponId[];
  mag: number;
  magSize: number;
  reserve: number;
  reloading: boolean;
  flashlightOn: boolean;
  hasKeycard: boolean;
  hasBreaker: boolean;
  breakersDone: number;
  breakersRequired: number;
  requiresKeycard: boolean;
  jammerDisabled: boolean;
  gateOpen: boolean;
  holdoutRemaining: number;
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
  crouching: boolean;
  credits: number;
  crystals: number;
  playerLevel: number;
  playerXp: number;
  xpNext: number;
  squadOrder: SquadCommandMode;
  companionsHud: Array<{ name: string; hp: number; maxHp: number; downed: boolean }>;
  crystalsRunEarned: number;
  crystalsRequired: number;
  bossInfo: { name: string; hp: number; maxHp: number } | null;
  scopeOverlay: ScopeOverlayState;
  lastVictoryReward: number;
  lastVictoryBreakdown: RaidRewardBreakdown | null;
  victoryAdClaimed: boolean;
  cutscene: CutsceneStateView | null;
  hordeWave: number;
  hordeAlive: number;
  hordeTargetWaves: number;
  killStreak: number;
  streakTitle: string | null;
}

export class GameEngine {
  private renderer: THREE.WebGLRenderer;
  private worldScene: THREE.Scene;
  private worldCamera: THREE.PerspectiveCamera;
  private isMobile: boolean;
  private isSoftwareGl = false;
  private adaptiveDprScale = 1.0;
  private avgFrameMs = 16.0;
  private dprAdjustCooldown = 0;

  public readonly saves: SaveManager;
  public readonly settings: SettingsManager;
  public readonly audio: AudioEngine;
  public readonly input: InputManager;
  private texGen: TextureGenerator;
  private lighting: EnvLighting;
  private skybox: SkyboxGenerator;
  private weather: WeatherSystem;
  private effects: EffectsPool;
  private screenFx: ScreenFX;
  private sunRays: SunRays;
  private viewmodel: Viewmodel;
  private physics: PhysicsWorld;
  private builder: MapBuilder;
  private player: PlayerController;
  private cutscenes: CutsceneManager;

  private currentStageId = 1;
  private stage: BuiltLevel | null = null;
  private companions: CompanionEntity[] = [];
  private campTurrets: CampTurretEntity[] = [];
  private squadOrder: SquadCommandMode = 'follow';
  private weapons: WeaponState = createInitialWeaponState();
  private mode: GameMode = 'menu';
  private cutsceneState: CutsceneStateView | null = null;
  private cutscenePrevMode: GameMode = 'playing';

  private rafId = 0;
  private lastTime = 0;
  private lastRenderTime = 0;
  private elapsedClock = 0;
  private runTimeSec = 0;
  private perfSamples = 0;
  private perfAccumMs = 0;
  private perfTimer = 0;
  private lastAppliedDpr = -1;
  private lastViewportW = -1;
  private lastViewportH = -1;
  private lastShadowQual = '';
  private lastWeatherDensity = -1;

  // Run statistics & objective state
  private shotsFired = 0;
  private shotsHit = 0;
  private kills = 0;
  private headshots = 0;
  private wallbangs = 0;
  private breakersDone = 0;
  private jammerDisabled = false;
  private holdoutActive = false;
  private holdoutRemaining = 0;
  private holdoutHalfTriggered = false;
  private crystalsRunEarned = 0;
  private crystalsRequired = 0;
  private activeSectorTriggers = new Set<string>();
  private hitmarkerTimer = 0;
  private hitstopTimer = 0;
  private killStreak = 0;
  private killStreakTimer = 0;
  private streakTitle: string | null = null;
  private hordeWave = 0;
  private hordeWaveTimer = 0;
  private hordeSpawnedCounter = 0;
  private flashOverlayTimer = 0;
  private damageOverlay = 0;
  private adsAmount = 0;
  private shadowUpdatePending = true;
  private storyToastTimer = 0;
  private activeInteractTarget: { kind: 'door'; door: DoorObject } | { kind: 'item'; item: InteractableObject } | null = null;
  private unsubscribeSettings?: () => void;

  // Reusable scratch vectors to eliminate per-frame GC allocations
  private readonly worldUp = new THREE.Vector3(0, 1, 0);
  private readonly tmpCamDir = new THREE.Vector3();
  private readonly tmpToE = new THREE.Vector3();
  private readonly tmpFwd = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3();
  private readonly tmpRayDir = new THREE.Vector3();
  private readonly tmpMuzzle = new THREE.Vector3();
  private readonly tmpEnd = new THREE.Vector3();
  private readonly tmpVecA = new THREE.Vector3();
  private readonly tmpVecB = new THREE.Vector3();
  private readonly alliedTargetScratch: Array<{ pos: THREE.Vector3; onHit: (damage: number) => void }> = [];

  // Callbacks to UI layer
  public onHudUpdate?: (state: HudState) => void;
  public onHitmarker?: (isKill: boolean, isHeadshot?: boolean) => void;
  public onStoryToast?: (title: string, text: string | null) => void;
  public onModeChange?: (mode: GameMode) => void;
  public onShowTouchChange?: (show: boolean) => void;
  public onPerfUpdate?: (fps: number, frameMs: number) => void;
  public onOpenArmory?: () => void;
  public onOpenStory?: () => void;

  private lastVictoryReward = 0;
  private lastVictoryBreakdown: RaidRewardBreakdown | null = null;
  private victoryAdClaimed = false;

  private hudSyncTimer = 0;
  private pendingPumpShell = false;
  private pumpShellTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.saves = new SaveManager();
    this.settings = new SettingsManager();
    this.audio = new AudioEngine();
    this.input = new InputManager(canvas);

    this.isMobile = this.input.isTouchDevice();
    const s = this.settings.get();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    try {
      const gl = this.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rName = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) ?? '').toLowerCase();
      this.isSoftwareGl = /swiftshader|llvmpipe|software|mesa offscreen/.test(rName);
    } catch {
      this.isSoftwareGl = false;
    }

    this.worldScene = new THREE.Scene();
    this.worldCamera = new THREE.PerspectiveCamera(s.fov, window.innerWidth / window.innerHeight, 0.1, 180);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.texGen = new TextureGenerator(this.isMobile || this.isSoftwareGl || s.preset === 'low' || s.preset === 'medium', maxAniso);
    this.lighting = new EnvLighting(this.renderer, this.worldScene, this.isMobile || this.isSoftwareGl);
    this.skybox = new SkyboxGenerator(this.renderer);
    this.weather = new WeatherSystem(this.worldScene, this.isMobile);
    this.weather.onThunder = () => this.audio.playThunder();
    this.effects = new EffectsPool(this.worldScene, this.isMobile);
    this.effects.onShellBounce = (isShotgun) => this.audio.playShellBounce(isShotgun);

    this.screenFx = new ScreenFX();
    this.screenFx.setAspect(window.innerWidth, window.innerHeight);
    this.sunRays = new SunRays(this.worldScene);

    this.viewmodel = new Viewmodel(window.innerWidth / window.innerHeight, this.texGen.materials);
    this.viewmodel.onReloadStage = (stage) => this.audio.playReloadStage(stage);
    this.physics = new PhysicsWorld();
    this.builder = new MapBuilder(this.texGen.materials);
    this.player = new PlayerController(this.worldScene);
    this.cutscenes = new CutsceneManager();

    this.applySettings();
    this.unsubscribeSettings = this.settings.subscribe(() => this.applySettings());

    this.input.onFirstGesture = () => this.audio.unlock();
    this.input.onPointerLockChange = (locked) => {
      if (!locked && this.mode === 'playing' && !this.isMobile) {
        this.pushHud();
      }
    };

    window.addEventListener('resize', this.onResize);
    this.loadStage(1);
    this.lastTime = performance.now();
    this.lastRenderTime = this.lastTime;
    this.loop(this.lastTime);
  }

  public getCurrentStageId(): number {
    return this.currentStageId;
  }

  public isTouchActive(): boolean {
    return this.isMobile || this.settings.get().showTouchOnDesktop;
  }

  public setUiOverlayOpen(open: boolean): void {
    this.input.setUiBlocked(open);
    if (open) {
      this.input.exitPointerLock();
    }
  }

  public applySettings(): void {
    const s = this.settings.get();
    this.input.mouseSensitivity = s.lookSensitivity;
    this.input.touchSensitivity = s.lookSensitivity;
    this.input.adsSensitivity = s.adsSensitivity;
    this.input.invertY = s.invertY;

    this.audio.setVolume(s.masterVolume);
    this.audio.setSfxVolume(s.sfxVolume);
    this.audio.setAmbienceVolume(s.ambienceVolume);
    this.audio.setUiVolume(s.uiVolume);

    const baseDpr = this.isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2);
    const dpr = Math.max(0.55, baseDpr * s.pixelRatioScale * this.adaptiveDprScale);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (
      Math.abs(dpr - this.lastAppliedDpr) > 0.01 ||
      vw !== this.lastViewportW ||
      vh !== this.lastViewportH
    ) {
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(vw, vh);
      this.lastAppliedDpr = dpr;
      this.lastViewportW = vw;
      this.lastViewportH = vh;
    }

    const effShadow = this.isSoftwareGl ? 'off' : s.shadowQuality;
    if (effShadow !== this.lastShadowQual || s.weatherDensity !== this.lastWeatherDensity) {
      this.lighting.applyGraphics(effShadow, s.weatherDensity);
      this.weather.setDensityScale(s.weatherDensity);
      this.shadowUpdatePending = !this.isSoftwareGl;
      this.lastShadowQual = effShadow;
      this.lastWeatherDensity = s.weatherDensity;
    }
    this.effects.setBudget(s.decalLimit, s.weatherDensity);

    if (this.mode !== 'playing') {
      this.worldCamera.fov = s.fov;
      this.worldCamera.updateProjectionMatrix();
    }

    this.onShowTouchChange?.(this.mode === 'playing' && (this.isMobile || s.showTouchOnDesktop));
    this.pushHud();
  }

  private clearStage(): void {
    for (const c of this.companions) c.dispose(this.worldScene);
    this.companions.length = 0;
    for (const t of this.campTurrets) t.dispose(this.worldScene);
    this.campTurrets.length = 0;
    if (this.stage) {
      this.builder.dispose(this.stage, this.worldScene);
      this.stage = null;
    }
    this.skybox.disposeCurrent(this.worldScene);
    this.weather.dispose();
    this.physics.boxes = [];
    this.physics.floorSurfaces = [];
    this.lighting.clearLamps();
    this.effects.clearDecals();
    this.player.maxHp = 100 + this.saves.getPlayerBonuses().maxHpBonus;
  }

  private loadStage(stageId: number): void {
    this.clearStage();
    const def = getLevelById(stageId);
    this.currentStageId = def.id;

    // Skybox & PMREM reflections (skip horizon ring on pure underground/sealed indoor maps)
    const openSky = def.envType !== 'indoor' && def.skybox.timeOfDay !== 'underground';
    this.skybox.apply(this.worldScene, def.skybox, openSky);
    this.sunRays.configure(def.skybox, openSky);
    this.lighting.applyLevelLighting(def.lighting);

    // Map-bound weather & audio bed
    this.weather.configure(def.weather);
    this.weather.setDensityScale(this.settings.get().weatherDensity);
    this.audio.setWeatherProfile(def.weather.type);

    this.stage = this.builder.build(def, this.worldScene, this.physics, this.lighting);
    const bonuses = this.saves.getPlayerBonuses();
    this.player.maxHp = 100 + bonuses.maxHpBonus;
    this.player.reset(def.spawn.x, def.spawn.y, def.spawn.z, def.spawn.yaw);

    // Spawn active deployed companions around player spawn
    this.squadOrder = 'follow';
    const deployed = this.saves.getDeployedCompanions();
    for (let i = 0; i < deployed.length; i++) {
      const cSave = deployed[i];
      const cDef = COMPANION_CATALOG.find((c) => c.id === cSave.id);
      if (!cDef) continue;
      const angle = def.spawn.yaw + (i % 2 === 0 ? -1 : 1) * (1.8 + Math.floor(i / 2) * 0.65);
      const sx = def.spawn.x - Math.sin(angle) * 2.4;
      const sz = def.spawn.z - Math.cos(angle) * 2.4;
      this.companions.push(
        new CompanionEntity(cDef, cSave, new THREE.Vector3(sx, def.spawn.y, sz), i, this.worldScene)
      );
    }

    // Spawn automated Survivor Camp perimeter turrets (scaled by Camp Turrets module level)
    if (def.campTurrets && def.campTurrets.length > 0) {
      const turretLv = Math.max(1, this.saves.getCampState().turrets);
      const count = Math.min(def.campTurrets.length, turretLv);
      for (let i = 0; i < count; i++) {
        this.campTurrets.push(new CampTurretEntity(def.campTurrets[i], turretLv, this.worldScene));
      }
    }

    this.weapons = createInitialWeaponState(this.saves.getEquippedSlots());
    for (let i = 0; i < WEAPON_COUNT; i++) {
      const eff = getEffectiveWeaponStats(i, this.saves.getWeaponUpgrades(i), 'ru', bonuses);
      this.weapons.mag[i] = eff.magSize;
    }
    if (def.ammoBonus) {
      for (const w of WEAPON_CATALOG) {
        if (w.category === 'shotgun' && def.ammoBonus.shotgun) {
          this.weapons.reserve[w.id] += def.ammoBonus.shotgun;
        } else if (w.category === 'pistol' && def.ammoBonus.pistol) {
          this.weapons.reserve[w.id] += def.ammoBonus.pistol;
        } else if (w.category === 'rifle' && def.ammoBonus.rifle) {
          this.weapons.reserve[w.id] += def.ammoBonus.rifle;
        } else if (w.category === 'smg' && def.ammoBonus.smg) {
          this.weapons.reserve[w.id] += def.ammoBonus.smg;
        } else if (w.category === 'sniper' && def.ammoBonus.sniper) {
          this.weapons.reserve[w.id] += def.ammoBonus.sniper;
        } else if (w.category === 'heavy' && def.ammoBonus.lmg) {
          this.weapons.reserve[w.id] += def.ammoBonus.lmg;
        }
        if (w.audio.suppressed && w.category === 'sniper' && def.ammoBonus.vss) {
          this.weapons.reserve[w.id] += def.ammoBonus.vss;
        }
      }
    }
    this.viewmodel.setActiveWeapon(this.weapons.active);
    this.shadowUpdatePending = true;

    this.runTimeSec = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.kills = 0;
    this.headshots = 0;
    this.wallbangs = 0;
    this.breakersDone = 0;
    this.jammerDisabled = false;
    this.holdoutActive = false;
    this.holdoutRemaining = 0;
    this.holdoutHalfTriggered = false;
    this.crystalsRunEarned = 0;
    this.crystalsRequired = def.objectives.requiredCrystals ?? 0;
    this.activeSectorTriggers.clear();
    this.pendingPumpShell = false;
    this.hitstopTimer = 0;
    this.killStreak = 0;
    this.killStreakTimer = 0;
    this.streakTitle = null;
    this.hordeWave = def.horde ? 1 : 0;
    this.hordeWaveTimer = def.horde ? 2.2 : 0;
    this.hordeSpawnedCounter = 0;
    this.damageOverlay = 0;
    this.flashOverlayTimer = 0;
    this.adsAmount = 0;
    this.lastVictoryReward = 0;
    this.lastVictoryBreakdown = null;
    this.victoryAdClaimed = false;

    if (def.horde || def.isCampDefense) {
      for (const e of this.stage.enemies) {
        if (e.alive && e.wave === 'initial') {
          e.activate();
          e.hearNoise(this.player.position, 95);
        }
      }
    }

    // Precompile shaders right after stage load to eliminate first-shot frame stalls
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.worldScene, this.worldCamera);
      } catch {
        // Safe no-op on restricted contexts
      }
    }
  }

  public playCutscene(id: string, onDone?: () => void): void {
    const lang = this.settings.get().language;
    this.cutscenePrevMode = this.mode;
    const started = this.cutscenes.start(id, lang, () => {
      this.cutsceneState = null;
      if (this.cutscenePrevMode === 'playing' && !this.isMobile && !this.input.isUiBlocked()) {
        this.input.requestPointerLock();
      }
      this.pushHud();
      onDone?.();
    });
    if (started) {
      this.input.exitPointerLock();
      this.audio.unlock();
    }
  }

  public skipCutscene(): void {
    this.cutscenes.skip();
  }

  public startStage(stageId: number, force = false): void {
    if (!force && !this.saves.isStageUnlocked(stageId)) {
      return;
    }
    this.audio.unlock();
    this.requestMobileFullscreen();
    this.cutscenes.skip();
    this.cutsceneState = null;
    this.loadStage(stageId);
    this.setMode('playing');

    const autoCutscene =
      stageId === 1
        ? 'act1_intro'
        : stageId === 2
        ? 'act2_village'
        : stageId === 3 || stageId === 4
        ? 'act3_city_mines'
        : stageId === 5
        ? 'act4_citadel'
        : null;
    if (autoCutscene && !this.saves.hasSeenCutscene(autoCutscene)) {
      this.saves.markCutsceneSeen(autoCutscene);
      this.playCutscene(autoCutscene, () => {
        const lang = this.settings.get().language;
        const def = getLevelById(this.currentStageId);
        this.showToast(def.introToast.title[lang], def.introToast.body[lang], 6.5);
      });
      return;
    }

    if (!this.isMobile && !this.input.isUiBlocked()) {
      this.input.requestPointerLock();
    }
    const lang = this.settings.get().language;
    const def = getLevelById(this.currentStageId);
    this.showToast(def.introToast.title[lang], def.introToast.body[lang], 6.5);
  }

  public startOperation(stageId?: number): void {
    const preferred = stageId ?? this.saves.getData().lastStage;
    const target = this.saves.isStageUnlocked(preferred) ? preferred : 1;
    this.startStage(target);
  }

  public startNewRun(): void {
    this.startOperation();
  }

  public startCampDefense(): void {
    this.startStage(6, true);
  }

  public startInstantNoCutscene(stageId = 1, force = false): void {
    this.saves.markCutsceneSeen('act1_intro');
    this.saves.markCutsceneSeen('act2_village');
    this.saves.markCutsceneSeen('act3_city_mines');
    this.saves.markCutsceneSeen('act4_citadel');
    this.startStage(stageId, force);
  }

  public restartStage(): void {
    this.startStage(this.currentStageId);
  }

  public nextStage(): void {
    if (this.currentStageId >= STORY_ZONES.length) return;
    const nextId = this.currentStageId + 1;
    if (!this.saves.isStageUnlocked(nextId)) return;
    this.startStage(nextId);
  }

  public refreshWeaponStats(): void {
    const slots = this.saves.getEquippedSlots();
    this.weapons.equippedSlots = slots;
    if (!slots.includes(this.weapons.active) && slots.length > 0) {
      this.weapons.active = slots[0];
      this.viewmodel.setActiveWeapon(this.weapons.active);
    }
    const bonuses = this.saves.getPlayerBonuses();
    for (let i = 0; i < WEAPON_COUNT; i++) {
      const eff = getEffectiveWeaponStats(i, this.saves.getWeaponUpgrades(i), 'ru', bonuses);
      if (this.weapons.mag[i] < eff.magSize && this.mode !== 'playing') {
        this.weapons.mag[i] = eff.magSize;
      }
    }
    this.pushHud();
  }

  public claimVictoryAdBonus(): boolean {
    if (this.victoryAdClaimed || !this.lastVictoryBreakdown) return false;
    this.saves.recordAdBonusClaimed(
      this.lastVictoryBreakdown.adBonusJt,
      this.lastVictoryBreakdown.adBonusCrystals
    );
    this.victoryAdClaimed = true;
    this.audio.playPickup();
    this.pushHud();
    return true;
  }

  public claimShopAdBonus(): void {
    this.saves.recordAdBonusClaimed(180, 3);
    this.audio.playPickup();
    this.pushHud();
  }

  public resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.audio.unlock();
    this.setMode('playing');
    if (!this.isMobile && !this.input.isUiBlocked()) {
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
    const showTouch = m === 'playing' && (this.isMobile || this.settings.get().showTouchOnDesktop);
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
      // Orientation lock not supported on all browsers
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
    this.screenFx.setAspect(w, h);
    this.renderer.setSize(w, h);
    this.lastViewportW = w;
    this.lastViewportH = h;
  };

  private loop = (now: number): void => {
    if (!this.isSoftwareGl) {
      this.rafId = requestAnimationFrame(this.loop);
    }

    const s = this.settings.get();
    if (s.fpsLimit > 0) {
      const targetInterval = 1000 / s.fpsLimit;
      const sinceLast = now - this.lastRenderTime;
      if (sinceLast < targetInterval - 1.2) {
        if (this.isSoftwareGl) {
          this.rafId = requestAnimationFrame(this.loop);
        }
        return;
      }
      this.lastRenderTime = now - (sinceLast % targetInterval);
    } else {
      this.lastRenderTime = now;
    }

    const rawMs = now - this.lastTime;
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    this.lastTime = now;
    this.elapsedClock += dt;

    if (s.fpsOverlay !== 'off') {
      this.perfSamples += 1;
      this.perfAccumMs += rawMs;
      this.perfTimer += dt;
      if (this.perfTimer >= 0.4) {
        const avgMs = this.perfAccumMs / Math.max(1, this.perfSamples);
        const fps = Math.round(1000 / Math.max(1, avgMs));
        this.onPerfUpdate?.(fps, avgMs);
        this.perfSamples = 0;
        this.perfAccumMs = 0;
        this.perfTimer = 0;
      }
    }

    // Smooth adaptive DPR guard to keep 60/120 FPS rock-solid during intense firefights
    this.avgFrameMs = this.avgFrameMs * 0.92 + rawMs * 0.08;
    if (this.dprAdjustCooldown > 0) this.dprAdjustCooldown -= dt;
    if (!this.isSoftwareGl && this.mode === 'playing' && this.dprAdjustCooldown <= 0) {
      if (this.avgFrameMs > 23.5 && this.adaptiveDprScale > 0.65) {
        this.adaptiveDprScale = Math.max(0.65, this.adaptiveDprScale - 0.1);
        this.applySettings();
        this.dprAdjustCooldown = 2.0;
      } else if (this.avgFrameMs < 11.5 && this.adaptiveDprScale < 1.0) {
        this.adaptiveDprScale = Math.min(1.0, this.adaptiveDprScale + 0.05);
        this.applySettings();
        this.dprAdjustCooldown = 3.0;
      }
    }

    if (this.cutscenes.isActive()) {
      const inp = this.input.consume();
      if (inp.pauseJustPressed || inp.jumpJustPressed) {
        this.cutscenes.skip();
      } else {
        this.cutsceneState = this.cutscenes.update(dt, this.worldCamera, this.settings.get().language);
      }
      this.weather.update(dt, this.elapsedClock, this.worldCamera.position, false);
      this.sunRays.update(dt, this.elapsedClock, this.worldCamera, this.physics, false);
      this.lighting.update(dt, this.elapsedClock, this.worldCamera.position, false, this.weather.getLightningBoost());
      this.effects.update(dt);
      this.hudSyncTimer -= dt;
      if (this.hudSyncTimer <= 0) {
        this.hudSyncTimer = 0.05;
        this.pushHud(false);
      }
    } else if (this.mode === 'menu') {
      this.cutsceneState = null;
      this.updateMenuCamera(dt);
    } else if (this.mode === 'playing') {
      this.cutsceneState = null;
      this.updateGameplay(dt);
    } else {
      this.weather.update(dt, this.elapsedClock, this.worldCamera.position, false);
      this.sunRays.update(dt, this.elapsedClock, this.worldCamera, this.physics, false);
      this.lighting.update(dt, this.elapsedClock, this.worldCamera.position, false, this.weather.getLightningBoost());
      this.effects.update(dt);
    }

    if (this.shadowUpdatePending) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowUpdatePending = false;
    }

    this.renderer.clear();
    this.renderer.render(this.worldScene, this.worldCamera);
    if (!this.cutscenes.isActive() && (this.mode === 'playing' || this.mode === 'paused')) {
      if (!this.viewmodel.isFullScopeOverlayActive()) {
        this.renderer.clearDepth();
        this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
      }
    }

    const lowHpBase = this.player.hp < 35 ? (1 - this.player.hp / 35) * 0.45 : 0;
    const isPlaying = this.mode === 'playing' && !this.cutscenes.isActive();
    this.screenFx.render(
      this.renderer,
      isPlaying ? Math.min(0.92, lowHpBase + this.damageOverlay * 0.72) : 0,
      isPlaying ? Math.min(1, Math.max(0, this.flashOverlayTimer * 9)) : 0,
      isPlaying ? this.viewmodel.getScopedAdsAmount() : 0
    );

    if (this.isSoftwareGl) {
      window.setTimeout(() => {
        this.rafId = requestAnimationFrame(this.loop);
      }, 120);
    }
  };

  private updateMenuCamera(dt: number): void {
    const camCfg = this.stage?.def.menuCamera ?? {
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      radius: 18,
      height: 4.5,
      lookX: 0,
      lookY: 1.8,
      lookZ: -6,
    };
    const t = this.elapsedClock * 0.14;
    this.worldCamera.position.set(
      camCfg.centerX + Math.sin(t) * camCfg.radius,
      camCfg.centerY + camCfg.height + Math.sin(t * 1.4) * 0.35,
      camCfg.centerZ + Math.cos(t) * (camCfg.radius * 0.85)
    );
    this.worldCamera.lookAt(camCfg.lookX, camCfg.lookY, camCfg.lookZ);
    const isMenuIndoor = this.stage?.def.envType === 'indoor';
    this.weather.update(dt, this.elapsedClock, this.worldCamera.position, isMenuIndoor);
    this.sunRays.update(dt, this.elapsedClock, this.worldCamera, this.physics, Boolean(isMenuIndoor));
    this.lighting.update(
      dt,
      this.elapsedClock,
      this.worldCamera.position,
      isMenuIndoor,
      this.weather.getLightningBoost()
    );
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

    const s = this.settings.get();
    const lang = s.language;
    const bonuses = this.saves.getPlayerBonuses();
    const hasScout = this.companions.some((c) => c.id === 'scout' && c.alive);
    const moveMult = bonuses.moveSpeedMult * (hasScout ? 1.08 : 1.0);
    const assist = this.isMobile && s.aimAssist ? this.computeTouchFriction() : null;
    const activeStats = this.getStats(this.weapons.active);
    const scopeZoomFov =
      !this.weapons.reloading && activeStats.hasOpticalScope
        ? activeStats.adsFov
        : undefined;
    this.player.update(
      dt,
      input,
      this.physics,
      this.audio,
      this.worldCamera,
      assist,
      s.fov,
      s.headBob,
      scopeZoomFov,
      moveMult
    );

    if (input.squadCommandJustPressed && this.companions.length > 0) {
      this.squadOrder = this.squadOrder === 'follow' ? 'hold' : 'follow';
      if (this.squadOrder === 'hold') {
        for (const c of this.companions) c.setHoldAnchor(this.player.position);
      }
      this.audio.playFlashlight();
      const tr = getTranslations(lang);
      this.showToast(
        this.squadOrder === 'hold' ? tr.squadHudHold : tr.squadHudFollow,
        this.squadOrder === 'hold'
          ? lang === 'en'
            ? 'Companions hold current defensive perimeter.'
            : 'Спутники удерживают текущую позицию и прикрывают сектор.'
          : lang === 'en'
          ? 'Companions regrouping and following you.'
          : 'Отряд перестраивается и следует за вами.',
        2.6
      );
    }

    const px = this.player.position.x;
    const py = this.player.position.y;
    const pz = this.player.position.z;
    let indoor = false;
    if (this.stage) {
      for (const z of this.stage.def.indoorZones) {
        if (
          px >= z.minX &&
          px <= z.maxX &&
          pz >= z.minZ &&
          pz <= z.maxZ &&
          (z.minY === undefined || py >= z.minY) &&
          (z.maxY === undefined || py <= z.maxY)
        ) {
          indoor = true;
          break;
        }
      }
    }
    this.player.isIndoor = indoor;
    this.audio.setOutdoorAmount(indoor ? 0.14 : 1.0);

    if (this.killStreakTimer > 0) {
      this.killStreakTimer -= dt;
      if (this.killStreakTimer <= 0) {
        this.killStreak = 0;
        this.streakTitle = null;
      }
    }

    const simDt = this.hitstopTimer > 0 ? dt * 0.14 : dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    }

    this.weather.update(simDt, this.elapsedClock, this.player.position, indoor);
    this.sunRays.update(simDt, this.elapsedClock, this.worldCamera, this.physics, indoor);
    this.lighting.update(simDt, this.elapsedClock, this.player.position, indoor, this.weather.getLightningBoost());
    this.effects.update(simDt);

    if (input.armoryJustPressed) {
      this.onOpenArmory?.();
      return;
    }

    const slots = this.weapons.equippedSlots;
    const curSlotIdx = Math.max(0, slots.indexOf(this.weapons.active));
    if (input.switchWeaponJustPressed && slots.length > 1) {
      this.switchWeapon(slots[(curSlotIdx + 1) % slots.length]);
    } else if (input.wheelDelta !== 0 && slots.length > 1) {
      const nextIdx = ((curSlotIdx + input.wheelDelta) % slots.length + slots.length) % slots.length;
      this.switchWeapon(slots[nextIdx]);
    } else if (input.selectWeapon !== null && input.selectWeapon >= 0 && input.selectWeapon < slots.length) {
      const nextId = slots[input.selectWeapon];
      if (nextId !== this.weapons.active) {
        this.switchWeapon(nextId);
      }
    }

    if (input.inspectJustPressed && !this.weapons.reloading) {
      this.viewmodel.triggerInspect();
    }

    this.updateWeapons(dt, input);
    this.updateOverlays(dt, input.adsHeld);

    if (this.stage) {
      const def = this.stage.def;
      if (def.sectorTriggers) {
        for (const trig of def.sectorTriggers) {
          if (this.activeSectorTriggers.has(trig.id)) continue;
          if (px >= trig.minX && px <= trig.maxX && pz >= trig.minZ && pz <= trig.maxZ) {
            this.activeSectorTriggers.add(trig.id);
            let wokeBoss: EnemyEntity | null = null;
            for (const e of this.stage.enemies) {
              if (e.wave === trig.wave && e.alive) {
                e.activate();
                if (e.isBoss && !wokeBoss) wokeBoss = e;
              }
            }
            if (trig.title && trig.body) {
              this.showToast(trig.title[lang], trig.body[lang], 4.8);
            }
            if (wokeBoss) {
              this.audio.playEnemyAlert(wokeBoss.kind);
            }
          }
        }
      }

      this.updateBarrels(simDt);
      this.updateDoorsAndInteractables(dt, input.interactJustPressed);
      if (def.horde) {
        this.updateHordeWaves(simDt);
      }
      this.updateCompanionsAndTurrets(simDt);
      this.updateEnemies(simDt);

      // Holdout countdown (Map 10 / Map 14 / Contract Drill defense)
      if (this.holdoutActive && this.holdoutRemaining > 0) {
        this.holdoutRemaining = Math.max(0, this.holdoutRemaining - dt);
        const holdDuration = def.objectives.holdoutSec ?? 90;
        if (!this.holdoutHalfTriggered && this.holdoutRemaining <= holdDuration * 0.5) {
          this.holdoutHalfTriggered = true;
          for (const e of this.stage.enemies) {
            if (e.wave === 'specops_wave3' && e.alive) {
              e.activate();
            }
          }
          if (def.modeKind === 'contract') {
            this.showToast(
              lang === 'en' ? 'NEW INFECTED SWARM!' : 'НОВАЯ ВОЛНА ЗАРАЖЁННЫХ!',
              lang === 'en' ? 'Hold the drill core until extraction!' : 'Защити буровую установку до конца цикла!',
              4.0
            );
          }
        }
        if (this.holdoutRemaining <= 0) {
          this.stage.exitGateOpen = true;
          this.showToast(
            lang === 'en' ? 'EXTRACTION READY' : 'ЭВАКУАЦИЯ ГОТОВА',
            def.modeKind === 'contract'
              ? lang === 'en'
                ? 'Drill complete! Proceed to the exit beacon!'
                : 'Бурение завершено! Двигайся к выходу!'
              : lang === 'en'
              ? 'Step onto the illuminated helipad "H"!'
              : 'Встань на вертолётную площадку «H»!',
            5.0
          );
        }
      }

      // Victory zone check once unlocked
      const ez = def.exitZone;
      const canExit = this.stage.exitGateOpen || (!def.objectives.requiresTerminalUnlock && this.areObjectivesComplete());
      const inExitY =
        (ez.minY === undefined || py >= ez.minY) &&
        (ez.maxY === undefined || py <= ez.maxY);
      if (canExit && inExitY && px >= ez.minX && px <= ez.maxX && pz >= ez.minZ && pz <= ez.maxZ) {
        this.triggerVictory();
      }

      // Animate sliding exit blast gate
      if (this.stage.exitGateOpen && this.stage.exitGateMesh && this.stage.exitGateBox) {
        const targetH = ez.gateOpenHeight ?? 5.4;
        if (this.stage.exitGateMesh.position.y < targetH) {
          this.stage.exitGateMesh.position.y += dt * 2.1;
          this.stage.exitGateBox.minY = this.stage.exitGateMesh.position.y - 2.0;
          this.stage.exitGateBox.maxY = this.stage.exitGateMesh.position.y + 2.0;
          if (this.stage.exitGateMesh.position.y > 4.0) {
            this.stage.exitGateBox.active = false;
          }
          this.shadowUpdatePending = true;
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
      activeStats.category === 'pistol' && this.weapons.mag[this.weapons.active] === 0,
      this.settings.get().headBob,
      this.player.isAirborne,
      this.weapons.reloading ? activeStats.reloadTime : 1.35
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

  private areObjectivesComplete(): boolean {
    if (!this.stage) return false;
    const obj = this.stage.def.objectives;
    if (obj.requireKeycard && !this.player.hasKeycard) return false;
    if (obj.requiredBreakers > 0 && this.breakersDone < obj.requiredBreakers) return false;
    if (obj.requiredCrystals && this.crystalsRunEarned < obj.requiredCrystals) return false;
    if (obj.requireBossKill && this.stage.enemies.some((e) => e.isBoss && e.alive)) return false;
    return true;
  }

  private updateBarrels(dt: number): void {
    if (!this.stage) return;
    for (const b of this.stage.barrels) {
      if (b.exploded || b.fuseTimer <= 0) continue;
      b.fuseTimer -= dt;
      if (b.fuseTimer <= 0) {
        this.detonateBarrel(b);
      }
    }
  }

  private detonateBarrel(b: ExplosiveBarrelObject): void {
    if (!this.stage || b.exploded) return;
    b.exploded = true;
    b.collider.active = false;
    b.mesh.visible = false;

    const origin = new THREE.Vector3(b.def.x, b.def.y + 0.35, b.def.z);
    this.audio.playExplosion();
    this.effects.spawnExplosion(origin);
    this.flashOverlayTimer = Math.max(this.flashOverlayTimer, 0.22);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);

    const pDist = this.player.position.distanceTo(origin);
    if (pDist < 28) {
      this.player.addBlastTrauma(Math.max(0.28, 1 - pDist / 26));
    }

    const blastRadius = 7.4;

    // Massive blast damage + gib dismemberment + knockback
    for (const e of this.stage.enemies) {
      if (!e.alive) continue;
      const dist = e.position.distanceTo(origin);
      if (dist <= blastRadius) {
        const falloff = 1 - dist / blastRadius;
        const dmg = 190 * Math.max(0.28, falloff);
        this.tmpVecA.copy(e.position).sub(origin).setY(0).normalize();
        const died = e.takeDamage(dmg, origin, this.audio, false);
        if (died) {
          this.kills += 1;
          this.registerKill();
          e.dismember(false, true, this.tmpVecA, this.effects, true);
          this.saves.addCredits(this.getKillReward(e.kind) + 35);
          this.awardKillXp(e.kind, false);
          this.onHitmarker?.(true, false);
        } else {
          e.applyStun(1.5, this.tmpVecA, this.physics);
        }
      }
      e.hearNoise(origin, 55);
    }

    // Hurt player if standing too close
    if (pDist < blastRadius * 0.72) {
      const dmg = Math.round(46 * (1 - pDist / (blastRadius * 0.8)));
      if (dmg > 4) {
        this.damageOverlay = Math.min(1, this.damageOverlay + 0.88);
        const died = this.player.takeDamage(dmg, this.audio);
        if (died) {
          this.setMode('dead');
          this.input.exitPointerLock();
        }
      }
    }

    // Chain-react nearby explosive barrels!
    for (const other of this.stage.barrels) {
      if (other === b || other.exploded || !other.def.explosive || other.fuseTimer > 0) continue;
      const d = Math.hypot(other.def.x - b.def.x, other.def.z - b.def.z, other.def.y - b.def.y);
      if (d <= 6.2) {
        other.fuseTimer = 0.12 + Math.random() * 0.1;
      }
    }
  }

  private awardKillXp(kind: string, isHeadshot: boolean): void {
    const base =
      kind === 'boss_tyrant' || kind === 'boss_goliath' || kind === 'boss_brood'
        ? 150
        : kind === 'z_armored' || kind === 'raider_heavy' || kind === 'heavy'
        ? 34
        : kind === 'z_stalker' || kind === 'z_spitter'
        ? 22
        : 14;
    const res = this.saves.addXp(base + (isHeadshot ? 6 : 0));
    if (res.leveledUp) {
      this.player.maxHp = 100 + this.saves.getPlayerBonuses().maxHpBonus;
      this.player.heal(25);
      const lang = this.settings.get().language;
      this.showToast(
        lang === 'en' ? `LEVEL ${res.newLevel}!` : `НОВЫЙ УРОВЕНЬ ${res.newLevel}!`,
        lang === 'en' ? 'HP, damage, speed and reload improved!' : 'Увеличены здоровье, урон, скорость и перезарядка!',
        4.2
      );
    }
  }

  private registerKill(): void {
    this.killStreak += 1;
    this.killStreakTimer = 5.0;
    const lang = this.settings.get().language;
    if (this.killStreak === 2) {
      this.streakTitle = lang === 'en' ? 'DOUBLE KILL' : 'ДВОЙНОЕ УБИЙСТВО';
    } else if (this.killStreak === 3) {
      this.streakTitle = lang === 'en' ? 'TRIPLE KILL' : 'ТРОЙНАЯ СЕРИЯ';
    } else if (this.killStreak === 4) {
      this.streakTitle = lang === 'en' ? 'MULTI KILL x4' : 'ШКВАЛ ОГНЯ x4';
    } else if (this.killStreak >= 5 && this.killStreak < 8) {
      this.streakTitle = lang === 'en' ? `DOMINATION x${this.killStreak}` : `ДОМИНАЦИЯ x${this.killStreak}`;
    } else if (this.killStreak >= 8) {
      this.streakTitle = lang === 'en' ? `UNSTOPPABLE x${this.killStreak}` : `НЕОСТАНОВИМ x${this.killStreak}`;
    }
  }

  private updateHordeWaves(dt: number): void {
    if (!this.stage || !this.stage.def.horde) return;
    const def = this.stage.def;
    const horde = def.horde!;
    if (horde.spawnPoints.length === 0) return;

    // Recycle older fallen corpses beyond cap so horde battles stay locked at 60/120 FPS
    if (this.stage.enemies.length > 42) {
      let removed = 0;
      this.stage.enemies = this.stage.enemies.filter((e) => {
        if (!e.alive && !e.isBoss && removed < 12) {
          this.worldScene.remove(e.group);
          removed += 1;
          return false;
        }
        return true;
      });
    }

    const aliveCount = this.stage.enemies.reduce((acc, e) => acc + (e.alive ? 1 : 0), 0);

    // Finite wave victory for Camp Defense mode
    if (def.isCampDefense && horde.targetWaves && this.hordeWave >= horde.targetWaves) {
      if (aliveCount === 0) {
        this.triggerVictory();
      }
      return;
    }

    this.hordeWaveTimer -= dt;
    if (aliveCount >= horde.maxAlive) return;
    if (this.hordeWaveTimer > 0 && aliveCount > 2) return;

    // Spawn next surging wave of zombies from dark branches!
    this.hordeWave += 1;
    this.hordeWaveTimer = Math.max(4.5, horde.waveIntervalSec - this.hordeWave * 0.45);
    const waveSize = Math.min(
      horde.maxAlive - aliveCount,
      horde.baseWaveSize + Math.floor(this.hordeWave * 1.4)
    );

    if (waveSize <= 0) return;

    const validSpawns = horde.spawnPoints
      .map((pt) => ({
        pt,
        dist: Math.hypot(pt.x - this.player.position.x, pt.z - this.player.position.z),
      }))
      .sort((a, b) => b.dist - a.dist);
    const pool = validSpawns.filter((s) => s.dist >= 9.5);
    const chosen = pool.length > 0 ? pool : validSpawns;

    const kinds: import('../levels/types').EnemyKind[] = [
      'z_shambler',
      'z_walker',
      'z_walker',
      'z_runner',
      'z_spitter',
      'z_stalker',
      'z_armored',
    ];

    for (let i = 0; i < waveSize; i++) {
      const sp = chosen[i % chosen.length].pt;
      const jitterX = (Math.random() - 0.5) * 1.5;
      const jitterZ = (Math.random() - 0.5) * 1.5;
      let kind = kinds[(this.hordeSpawnedCounter + i + this.hordeWave) % kinds.length];
      if (
        i === 0 &&
        ((def.isCampDefense && horde.targetWaves && this.hordeWave === horde.targetWaves) ||
          (horde.bossWaveEvery && this.hordeWave % horde.bossWaveEvery === 0)) &&
        !this.stage.enemies.some((e) => e.alive && e.isBoss)
      ) {
        kind = def.isCampDefense ? 'boss_tyrant' : this.hordeWave % 4 === 0 ? 'boss_brood' : 'boss_goliath';
      }

      const id = `horde_w${this.hordeWave}_${this.hordeSpawnedCounter++}`;
      const z = new EnemyEntity(
        {
          id,
          kind,
          x: sp.x + jitterX,
          y: sp.y,
          z: sp.z + jitterZ,
          yaw: Math.atan2(sp.x - this.player.position.x, sp.z - this.player.position.z),
          wave: `horde_${this.hordeWave}`,
        },
        this.worldScene
      );
      z.activate();
      z.hearNoise(this.player.position, 140);
      this.stage.enemies.push(z);
    }

    const lang = this.settings.get().language;
    this.audio.playEnemyAlert(this.hordeWave % 3 === 0 ? 'z_armored' : 'z_runner');
    if (this.hordeWave % 2 === 0 || this.hordeWave === 2 || (def.isCampDefense && this.hordeWave === horde.targetWaves)) {
      this.showToast(
        lang === 'en' ? `HORDE WAVE ${this.hordeWave}` : `ВОЛНА ОРДЫ №${this.hordeWave}`,
        def.isCampDefense && this.hordeWave === horde.targetWaves
          ? lang === 'en'
            ? 'FINAL SIEGE WAVE — TYRANT DETECTED!'
            : 'ФИНАЛЬНЫЙ ШТУРМ УБЕЖИЩА — ОСАДНЫЙ ТИРАН!'
          : lang === 'en'
          ? 'Infected surging toward your position!'
          : 'Заражённые хлынули со всех сторон!',
        3.5
      );
    }
  }

  private computeTouchFriction(): { x: number; y: number } | null {
    if (!this.stage) return null;
    this.worldCamera.getWorldDirection(this.tmpCamDir);
    for (const e of this.stage.enemies) {
      if (!e.alive || !e.active) continue;
      this.tmpToE.set(e.position.x, e.position.y + 1.2, e.position.z).sub(this.worldCamera.position);
      const dist = this.tmpToE.length();
      if (dist > 28) continue;
      this.tmpToE.normalize();
      if (this.tmpToE.dot(this.tmpCamDir) > 0.992) {
        return { x: 0.56, y: 0.62 };
      }
    }
    return null;
  }

  private switchWeapon(next: WeaponId): void {
    this.weapons.active = next;
    this.weapons.reloading = false;
    this.weapons.pendingPump = false;
    this.weapons.pumpTimer = 0;
    this.weapons.fireTimer = 0.25;
    this.viewmodel.setActiveWeapon(next);
    this.audio.playFlashlight();
  }

  private getKillReward(kind: string): number {
    if (kind === 'boss_tyrant') return 320;
    if (kind === 'boss_goliath' || kind === 'boss_brood') return 240;
    if (kind === 'z_armored' || kind === 'raider_heavy' || kind === 'heavy') return 55;
    if (kind === 'z_stalker' || kind === 'z_spitter') return 32;
    if (kind === 'z_runner' || kind === 'raider_gunner') return 26;
    if (kind === 'z_walker' || kind === 'z_shambler') return 18;
    if (kind === 'breacher') return 40;
    if (kind === 'rifleman') return 30;
    return 25;
  }

  private getStats(id: WeaponId) {
    const lang = this.settings.get().language;
    return getEffectiveWeaponStats(id, this.saves.getWeaponUpgrades(id), lang, this.saves.getPlayerBonuses());
  }

  private updateWeapons(dt: number, input: ReturnType<InputManager['consume']>): void {
    const w = this.weapons;
    const stats = this.getStats(w.active);

    if (w.fireTimer > 0) w.fireTimer -= dt;
    if (w.kickCooldown > 0) w.kickCooldown -= dt;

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

    if (input.reloadJustPressed && !w.reloading && w.mag[w.active] < stats.magSize && w.reserve[w.active] > 0 && !w.pendingPump) {
      w.reloading = true;
      w.reloadTimer = stats.reloadTime;
    }

    if (w.reloading) {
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

    if (input.kickJustPressed && w.kickCooldown <= 0) {
      this.performKick();
    }

    const wantFire = stats.isAuto ? input.fireHeld : input.fireJustPressed;
    if (wantFire && !w.reloading && !w.pendingPump && w.fireTimer <= 0) {
      if (w.mag[w.active] > 0) {
        this.fireActiveWeapon(input.adsHeld);
      } else if (w.reserve[w.active] > 0) {
        w.reloading = true;
        w.reloadTimer = stats.reloadTime;
      } else {
        this.audio.playDryClick();
        w.fireTimer = 0.25;
      }
    }
  }

  private fireActiveWeapon(ads: boolean): void {
    if (!this.stage) return;
    const w = this.weapons;
    const weaponId = w.active;
    const stats = this.getStats(weaponId);
    const isShotgun = stats.category === 'shotgun';

    w.mag[weaponId] -= 1;
    w.fireTimer = stats.fireCooldown;
    this.shotsFired += 1;

    this.audio.playWeaponFire(stats.audio, 1.0);

    let flashIntensity = 6.5;
    let flashSparks = 2;
    let noiseRadius = 26;

    if (stats.pumpDelay > 0 && stats.shellByShell) {
      w.pendingPump = w.mag[weaponId] > 0;
      w.pumpTimer = Math.max(0.14, stats.pumpDelay * 0.52);
    } else {
      this.ejectShell(isShotgun);
    }

    if (stats.audio.suppressed) {
      this.flashOverlayTimer = 0.022;
      flashIntensity = 3.0;
      flashSparks = 1;
      noiseRadius = 11;
    } else if (stats.category === 'sniper') {
      this.flashOverlayTimer = 0.095;
      flashIntensity = 14.0;
      flashSparks = 5;
      noiseRadius = 46;
    } else if (isShotgun) {
      this.flashOverlayTimer = 0.075;
      flashIntensity = 11.5;
      flashSparks = 5;
      noiseRadius = 35;
    } else if (stats.category === 'heavy') {
      this.flashOverlayTimer = 0.06;
      flashIntensity = 10.0;
      flashSparks = 4;
      noiseRadius = 40;
    } else if (stats.category === 'smg' || stats.category === 'pistol') {
      this.flashOverlayTimer = 0.036;
      flashIntensity = 5.5;
      flashSparks = 2;
      noiseRadius = 21;
    } else {
      this.flashOverlayTimer = 0.048;
      flashIntensity = 8.5;
      flashSparks = 3;
      noiseRadius = 32;
    }

    this.viewmodel.triggerShot(weaponId);
    this.player.addRecoil(stats.recoilPitch * (ads ? 0.72 : 1.0), (Math.random() - 0.5) * stats.recoilYaw * 2);

    this.worldCamera.getWorldDirection(this.tmpFwd);
    this.tmpRight.crossVectors(this.tmpFwd, this.worldUp).normalize();
    this.tmpMuzzle
      .copy(this.worldCamera.position)
      .addScaledVector(this.tmpFwd, 0.72)
      .addScaledVector(this.tmpRight, 0.16);
    this.tmpMuzzle.y -= 0.1;
    this.effects.triggerMuzzleFlash(this.tmpMuzzle, flashIntensity, flashSparks, this.tmpFwd);

    if (this.stage) {
      for (const e of this.stage.enemies) {
        e.hearNoise(this.player.position, noiseRadius);
      }
    }

    const airBonus = this.player.isAirborne ? stats.spreadAirBonus : 0;
    const moveBloom = this.player.moveSpeedRatio * (ads ? 0.006 : 0.014);
    const crouchSpreadMult = this.player.isCrouching ? 0.72 : 1.0;
    const spread = ((ads ? stats.spreadAds : stats.spreadHip) * crouchSpreadMult) + airBonus + moveBloom;
    this.tmpUp.crossVectors(this.tmpRight, this.tmpFwd).normalize();

    let hitAnyEnemy = false;
    let killedAny = false;
    let anyHeadshot = false;
    let worldDecalsLeft = 2;
    let bloodDecalSpawned = false;

    for (let p = 0; p < stats.pellets; p++) {
      const rx = (Math.random() - 0.5) * 2 * spread;
      const ry = (Math.random() - 0.5) * 2 * spread;
      this.tmpRayDir
        .copy(this.tmpFwd)
        .addScaledVector(this.tmpRight, rx)
        .addScaledVector(this.tmpUp, ry)
        .normalize();

      const hits = this.physics.raycastShot(this.worldCamera.position, this.tmpRayDir, stats.maxRange, this.stage!.enemies);
      let remPower = stats.penetrationPower;
      let dmgMult = 1.0;
      let pierced = false;
      this.tmpEnd.copy(this.worldCamera.position).addScaledVector(this.tmpRayDir, stats.maxRange);

      for (const h of hits) {
        if (h.kind === 'world') {
          const allowDecal = worldDecalsLeft > 0;
          if (allowDecal) worldDecalsLeft -= 1;
          this.effects.spawnImpact(h.point, h.normal, h.box.surface, allowDecal);
          this.audio.playImpact(h.box.surface);

          if (this.stage && h.box.id?.startsWith('exp_barrel:')) {
            const barrelId = h.box.id.slice('exp_barrel:'.length);
            const barrel = this.stage.barrels.find((br) => br.def.id === barrelId && !br.exploded);
            if (barrel) {
              barrel.hp -= stats.damagePerPellet * dmgMult;
              if (barrel.hp <= 0) {
                this.detonateBarrel(barrel);
              }
            }
            this.tmpEnd.copy(h.point);
            break;
          }

          if (h.box.penetrable && remPower > 0) {
            remPower -= 1;
            dmgMult *= h.box.penetrationFactor ?? 0.62;
            pierced = true;
            continue;
          }
          this.tmpEnd.copy(h.point);
          break;
        } else {
          const dmg = stats.damagePerPellet * dmgMult * (h.isHeadshot ? stats.headshotMult : 1.0);
          this.effects.spawnBlood(h.point, this.tmpRayDir, h.isHeadshot, !bloodDecalSpawned, h.enemy.position.y);
          bloodDecalSpawned = true;
          hitAnyEnemy = true;
          if (h.isHeadshot) anyHeadshot = true;

          const enemy = h.enemy as EnemyEntity;
          const died = enemy.takeDamage(dmg, this.player.position, this.audio, h.isHeadshot);
          if (died) {
            killedAny = true;
            this.kills += 1;
            this.registerKill();
            const isOverkill = isShotgun || stats.category === 'sniper' || stats.category === 'heavy' || stats.damagePerPellet >= 55;
            enemy.dismember(h.isHeadshot, false, this.tmpRayDir, this.effects, isOverkill);
            let earn = this.getKillReward(enemy.kind);
            if (h.isHeadshot) {
              this.headshots += 1;
              earn += 20;
            }
            if (pierced) {
              this.wallbangs += 1;
              earn += 25;
            }
            this.saves.addCredits(earn);
            this.awardKillXp(enemy.kind, h.isHeadshot);
          }
          this.tmpEnd.copy(h.point);
          break;
        }
      }

      if (p === 0 || (isShotgun && p % 3 === 0)) {
        this.effects.spawnTracer(this.tmpMuzzle, this.tmpEnd, isShotgun ? '#ffdd99' : '#ffd285');
      }
    }

    if (hitAnyEnemy) {
      this.shotsHit += 1;
      this.hitmarkerTimer = 0.14;
      if (killedAny && (anyHeadshot || isShotgun || stats.category === 'sniper')) {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.028);
      }
      this.onHitmarker?.(killedAny, anyHeadshot);
    }
  }

  private ejectShell(isShotgun: boolean): void {
    this.worldCamera.getWorldDirection(this.tmpFwd);
    this.tmpRight.crossVectors(this.tmpFwd, this.worldUp).normalize();
    this.tmpVecA
      .copy(this.worldCamera.position)
      .addScaledVector(this.tmpFwd, 0.35)
      .addScaledVector(this.tmpRight, 0.24);
    this.tmpVecA.y -= 0.14;
    this.effects.spawnShell(this.tmpVecA, this.tmpRight, isShotgun);
  }

  private performKick(): void {
    if (!this.stage) return;
    this.weapons.kickCooldown = 0.55;
    this.viewmodel.triggerKick();

    this.worldCamera.getWorldDirection(this.tmpFwd);
    this.tmpFwd.y = 0;
    this.tmpFwd.normalize();

    let hitSomething = false;

    const st = this.stage!;
    for (const d of st.doors) {
      this.tmpVecA.set(d.def.x, d.def.y + 1.0, d.def.z);
      if (this.tmpVecA.distanceTo(this.player.position) < 2.65) {
        if (!d.open) {
          d.open = true;
          d.kicked = true;
          d.collider.active = false;
          d.targetAngle = Math.PI * 0.62;
          hitSomething = true;
          this.shadowUpdatePending = true;
          this.audio.playDoorOpen();
          for (const e of st.enemies) {
            if (e.position.distanceTo(this.tmpVecA) < 3.2) {
              e.applyStun(2.3, this.tmpFwd, this.physics);
              e.takeDamage(20, this.player.position, this.audio, false);
            }
          }
        }
      }
    }

    for (const e of st.enemies) {
      if (!e.alive || !e.active) continue;
      this.tmpVecB.copy(e.position).sub(this.player.position);
      this.tmpVecB.y = 0;
      const dist = this.tmpVecB.length();
      if (dist < 2.4 && this.tmpVecB.normalize().dot(this.tmpFwd) > 0.45) {
        e.applyStun(2.1, this.tmpFwd, this.physics);
        const died = e.takeDamage(34, this.player.position, this.audio, false);
        if (died) this.kills += 1;
        this.tmpVecA.set(e.position.x, e.position.y + 1.2, e.position.z);
        this.effects.spawnBlood(this.tmpVecA, this.tmpFwd, false);
        this.onHitmarker?.(died);
        hitSomething = true;
      }
    }

    this.audio.playKick(hitSomething);
  }

  private updateDoorsAndInteractables(dt: number, interactPressed: boolean): void {
    if (!this.stage) return;

    for (const d of this.stage.doors) {
      if (Math.abs(d.currentAngle - d.targetAngle) > 0.01) {
        const speed = d.kicked ? 14 : 6;
        d.currentAngle = THREE.MathUtils.lerp(d.currentAngle, d.targetAngle, Math.min(1, dt * speed));
        d.pivot.rotation.y = d.currentAngle;
        this.shadowUpdatePending = true;
      }
    }

    for (const it of this.stage.interactables) {
      if (it.beacon && it.active && !it.used) {
        it.beacon.rotation.y += dt * 1.8;
      }
    }

    this.activeInteractTarget = null;
    let bestDist = 2.85;

    for (const it of this.stage.interactables) {
      if (!it.active || it.used) continue;
      this.tmpVecA.set(it.def.x, it.def.y, it.def.z);
      const dist = this.tmpVecA.distanceTo(this.player.position);
      if (dist < bestDist) {
        bestDist = dist;
        this.activeInteractTarget = { kind: 'item', item: it };
      }
    }

    for (const d of this.stage.doors) {
      this.tmpVecA.set(d.def.x, d.def.y + 1, d.def.z);
      const dist = this.tmpVecA.distanceTo(this.player.position);
      if (dist < Math.min(bestDist, 2.35)) {
        bestDist = dist;
        this.activeInteractTarget = { kind: 'door', door: d };
      }
    }

    if (interactPressed && this.activeInteractTarget) {
      if (this.activeInteractTarget.kind === 'door') {
        const d = this.activeInteractTarget.door;
        d.open = !d.open;
        d.collider.active = !d.open;
        d.targetAngle = d.open ? Math.PI * 0.56 : 0;
        this.shadowUpdatePending = true;
        this.audio.playDoorOpen();
      } else {
        this.useInteractable(this.activeInteractTarget.item);
      }
    }
  }

  private useInteractable(it: InteractableObject): void {
    if (!this.stage) return;
    const def = it.def;
    const obj = this.stage.def.objectives;
    const lang = this.settings.get().language;
    const tr = getTranslations(lang);
    const locItem = tr.items[def.id];

    if (def.kind === 'keycard') {
      this.player.hasKeycard = true;
      it.used = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.updateExitKeypadVisual();
      this.showToast(
        lang === 'en' ? 'OBJECTIVE ITEM ACQUIRED' : 'ПРЕДМЕТ ПОЛУЧЕН',
        lang === 'en'
          ? 'Continue to the next objective or exit terminal.'
          : 'Двигайся к следующей цели или терминалу выхода.'
      );
    } else if (def.kind === 'note') {
      this.audio.playFlashlight();
      this.showToast(locItem?.title ?? def.title ?? def.prompt, locItem?.text ?? def.text ?? '', 9.0);
    } else if (def.kind === 'radio') {
      this.audio.playRadioStatic();
      this.showToast(locItem?.title ?? def.title ?? def.prompt, locItem?.text ?? def.text ?? '', 9.0);
    } else if (def.kind === 'crystal_vein') {
      const amt = def.amount ?? 2;
      this.crystalsRunEarned += amt;
      this.saves.addCrystals(amt);
      it.used = true;
      it.mesh.visible = false;
      if (it.beacon) it.beacon.visible = false;
      this.audio.playCrystalMine();
      this.updateExitKeypadVisual();
      this.showToast(
        lang === 'en' ? `+${amt} ◈ CRYSTALS MINED` : `+${amt} ◈ КРИСТАЛЛЫ ДОБЫТЫ`,
        lang === 'en'
          ? 'Crystal vein extracted into secure container.'
          : 'Жила выработана и загружена в контейнер.',
        2.8
      );
    } else if (def.kind === 'drill_core') {
      it.used = true;
      if (it.beacon) it.beacon.visible = false;
      this.holdoutActive = true;
      this.holdoutRemaining = obj.holdoutSec ?? 90;
      this.holdoutHalfTriggered = false;
      for (const e of this.stage.enemies) {
        if (e.wave === 'specops_wave2' || e.wave === 'breaker_reinforce') {
          e.activate();
        }
      }
      this.audio.playBreakerOn();
      this.audio.playRadioStatic();
      this.showToast(
        lang === 'en' ? 'DRILL ACTIVE — DEFEND!' : 'БУР ЗАПУЩЕН — ОБОРОНЯЙ!',
        lang === 'en'
          ? `Hold off the infected for ${Math.round(this.holdoutRemaining)}s!`
          : `Удерживай периметр ${Math.round(this.holdoutRemaining)} сек от мутантов!`,
        5.5
      );
    } else if (
      def.kind === 'ammo_shotgun' ||
      def.kind === 'ammo_pistol' ||
      def.kind === 'ammo_rifle' ||
      def.kind === 'ammo_smg' ||
      def.kind === 'ammo_sniper' ||
      def.kind === 'ammo_saiga' ||
      def.kind === 'ammo_lmg' ||
      def.kind === 'ammo_vss'
    ) {
      const amt = def.amount ?? 16;
      const activeStats = this.getStats(this.weapons.active);
      const crateCat =
        def.kind === 'ammo_shotgun' || def.kind === 'ammo_saiga'
          ? 'shotgun'
          : def.kind === 'ammo_pistol'
          ? 'pistol'
          : def.kind === 'ammo_smg'
          ? 'smg'
          : def.kind === 'ammo_sniper' || def.kind === 'ammo_vss'
          ? 'sniper'
          : def.kind === 'ammo_lmg'
          ? 'heavy'
          : 'rifle';

      for (const slotId of this.weapons.equippedSlots) {
        const entry = WEAPON_CATALOG[slotId];
        if (!entry) continue;
        if (entry.category === crateCat) {
          this.weapons.reserve[slotId] += Math.max(6, Math.round(amt));
        } else if (slotId === this.weapons.active) {
          this.weapons.reserve[slotId] += Math.max(4, Math.round(activeStats.magSize * 0.8));
        }
      }
      it.used = true;
      it.mesh.visible = false;
      this.audio.playPickup();
    } else if (def.kind === 'medkit') {
      if (this.player.hp >= this.player.maxHp) {
        this.showToast(tr.toastFullHpTitle, tr.toastFullHpBody, 2.2);
        return;
      }
      this.player.heal(def.amount ?? 45);
      it.used = true;
      it.mesh.visible = false;
      if (it.beacon) it.beacon.visible = false;
      this.audio.playPickup();
    } else if (def.kind === 'weapon_cache') {
      const wId = def.weaponId ?? 16;
      const entry = getWeaponCatalogEntry(wId);
      const isNew = this.saves.unlockFoundWeapon(wId);
      this.refreshWeaponStats();
      const eff = this.getStats(wId);
      this.weapons.mag[wId] = eff.magSize;
      this.weapons.reserve[wId] += eff.magSize * 3;
      if (this.weapons.equippedSlots.includes(wId)) {
        this.switchWeapon(wId);
      }
      this.saves.addXp(isNew ? 85 : 35);
      it.used = true;
      it.mesh.visible = false;
      if (it.beacon) it.beacon.visible = false;
      this.audio.playPickup();
      this.showToast(
        lang === 'en' ? `WEAPON FOUND: ${entry.shortName.en}` : `НАЙДЕНО ОРУЖИЕ: ${entry.shortName.ru}`,
        isNew
          ? lang === 'en'
            ? 'Added permanently to your Arsenal & active loadout!'
            : 'Навсегда добавлено в ваш Арсенал и боекомплект!'
          : lang === 'en'
          ? 'Magazine & reserve ammo replenished (+35 XP).'
          : 'Боекомплект пополнен (+35 опыта).',
        4.6
      );
    } else if (def.kind === 'survivor_npc') {
      const role = (def.companionId ?? 'scout') as CompanionRole;
      const cDef = COMPANION_CATALOG.find((c) => c.id === role);
      const newlyRecruited = this.saves.recruitCompanion(role);
      if (cDef && this.companions.length < 4 && !this.companions.some((c) => c.id === role)) {
        const cSave = this.saves.getCompanionStates().find((s) => s.id === role)!;
        this.companions.push(
          new CompanionEntity(
            cDef,
            cSave,
            new THREE.Vector3(def.x, def.y, def.z),
            this.companions.length,
            this.worldScene
          )
        );
      }
      this.saves.addXp(newlyRecruited ? 120 : 40);
      it.used = true;
      it.mesh.visible = false;
      if (it.beacon) it.beacon.visible = false;
      this.audio.playPickup();
      this.showToast(
        cDef
          ? lang === 'en'
            ? `COMPANION RECRUITED: ${cDef.name.en}`
            : `СПУТНИК ПРИСОЕДИНИЛСЯ: ${cDef.name.ru}`
          : lang === 'en'
          ? 'SURVIVOR RECRUITED'
          : 'ВЫЖИВШИЙ СПАСЁН',
        cDef
          ? `${cDef.title[lang]} — ${cDef.bonusDesc[lang]}`
          : lang === 'en'
          ? 'Joined your squad and Refugee Camp.'
          : 'Теперь в вашем отряде и в Убежище.',
        5.0
      );
    } else if (def.kind === 'supply_crate') {
      const activeStats = this.getStats(this.weapons.active);
      this.weapons.reserve[this.weapons.active] += Math.max(8, activeStats.magSize * 2);
      for (const sId of this.weapons.equippedSlots) {
        if (sId !== this.weapons.active) {
          const st = this.getStats(sId);
          this.weapons.reserve[sId] += Math.max(6, st.magSize);
        }
      }
      this.player.heal(25);
      it.used = true;
      it.mesh.visible = false;
      if (it.beacon) it.beacon.visible = false;
      this.audio.playPickup();
      this.showToast(
        lang === 'en' ? 'SUPPLIES REPLENISHED' : 'ПРИПАСЫ ПОПОЛНЕНЫ',
        lang === 'en' ? '+Ammo for all slots & +25 HP.' : 'Пополнен боекомплект всех слотов и +25 HP.',
        2.8
      );
    } else if (def.kind === 'zone_portal') {
      if (!this.areObjectivesComplete()) {
        this.audio.playDryClick();
        this.showToast(
          lang === 'en' ? 'PATH BLOCKED' : 'ПРОХОД НЕ ГОТОВ',
          lang === 'en' ? 'Finish zone objectives before moving on.' : 'Выполни задачи текущей зоны перед переходом.',
          3.4
        );
        return;
      }
      it.used = true;
      if (it.beacon) it.beacon.visible = false;
      this.triggerVictory();
    } else if (def.kind === 'jammer') {
      this.jammerDisabled = true;
      it.used = true;
      const led = it.mesh.getObjectByName('jammer-led') as THREE.Mesh | undefined;
      if (led) (led.material as THREE.MeshBasicMaterial).color.set('#335533');
      if (it.beacon) it.beacon.visible = false;
      this.audio.playBreakerOn();
      this.showToast(tr.toastJammerTitle, tr.toastJammerBody);
    } else if (def.kind === 'breaker') {
      this.breakersDone += 1;
      it.used = true;
      const lever = it.mesh.getObjectByName('breaker-lever');
      if (lever) lever.rotation.x = 0.85;
      const led = it.mesh.getObjectByName('breaker-led') as THREE.Mesh | undefined;
      if (led) (led.material as THREE.MeshBasicMaterial).color.set('#44ff77');
      if (it.beacon) (it.beacon.material as THREE.MeshBasicMaterial).color.set('#44ff77');
      this.audio.playBreakerOn();

      const allPowered = this.breakersDone >= obj.requiredBreakers;
      if (allPowered) {
        this.player.hasBreakerPower = true;
        this.lighting.setBreakerPowered(true);
        for (const e of this.stage.enemies) {
          if (e.wave === 'breaker_reinforce' || e.wave === 'specops_wave2' || e.wave === 'specops_wave3') {
            e.activate();
          }
        }
        this.updateExitKeypadVisual();
        this.showToast(
          lang === 'en' ? 'SYSTEMS ACTIVATED!' : 'СИСТЕМЫ АКТИВИРОВАНЫ!',
          lang === 'en'
            ? 'Warning: hostiles deployed near the exit!'
            : 'Внимание: враги выдвинулись к выходу из сектора!'
        );
      } else if (this.breakersDone === 1) {
        for (const e of this.stage.enemies) {
          if (e.wave === 'specops_wave2') e.activate();
        }
        this.showToast(
          lang === 'en'
            ? `NODE 1 ONLINE (${this.breakersDone}/${obj.requiredBreakers})`
            : `УЗЕЛ 1 АКТИВЕН (${this.breakersDone}/${obj.requiredBreakers})`,
          lang === 'en'
            ? 'Counterattack wave incoming!'
            : 'Вражеская волна пошла на перехват!',
          4.2
        );
      } else if (this.breakersDone === 2 && obj.requiredBreakers > 2) {
        for (const e of this.stage.enemies) {
          if (e.wave === 'specops_wave3') e.activate();
        }
        this.showToast(
          lang === 'en'
            ? `NODE 2 ONLINE (${this.breakersDone}/${obj.requiredBreakers})`
            : `УЗЕЛ 2 АКТИВЕН (${this.breakersDone}/${obj.requiredBreakers})`,
          lang === 'en'
            ? 'Elite assault squad deployed near the command block!'
            : 'Элитная группа штурма выдвинулась к штабу!',
          4.2
        );
      } else {
        this.showToast(
          lang === 'en'
            ? `PROGRESS ${this.breakersDone}/${obj.requiredBreakers}`
            : `ПРОГРЕСС ${this.breakersDone}/${obj.requiredBreakers}`,
          lang === 'en' ? 'Activate the remaining objective.' : 'Активируй оставшуюся точку.',
          3.5
        );
      }
    } else if (def.kind === 'exit_gate') {
      if (obj.requireKeycard && !this.player.hasKeycard) {
        this.audio.playDryClick();
        this.showToast(tr.toastDeniedTitle, obj.keycardLabel?.[lang] ?? tr.toastDeniedBody, 3.5);
        return;
      }
      if (obj.requiredBreakers > 0 && this.breakersDone < obj.requiredBreakers) {
        this.audio.playDryClick();
        this.showToast(
          tr.toastNoPowerTitle,
          `${obj.breakerLabel?.[lang] ?? tr.toastNoPowerBody} (${this.breakersDone}/${obj.requiredBreakers})`,
          3.5
        );
        return;
      }
      if (obj.requiredCrystals && this.crystalsRunEarned < obj.requiredCrystals) {
        this.audio.playDryClick();
        this.showToast(
          lang === 'en' ? 'MORE CRYSTALS NEEDED' : 'НУЖНО БОЛЬШЕ КРИСТАЛЛОВ',
          lang === 'en'
            ? `Mine at least ${obj.requiredCrystals} ◈ crystals (${this.crystalsRunEarned}/${obj.requiredCrystals}).`
            : `Добудь минимум ${obj.requiredCrystals} ◈ кристаллов (${this.crystalsRunEarned}/${obj.requiredCrystals}).`,
          3.6
        );
        return;
      }
      if (obj.requireBossKill && this.stage.enemies.some((e) => e.isBoss && e.alive)) {
        this.audio.playDryClick();
        this.showToast(
          lang === 'en' ? 'SECTOR BOSS ALIVE' : 'БОСС СЕКТОРА ЖИВ',
          lang === 'en' ? 'Eliminate the sector boss before extracting!' : 'Ликвидируй босса перед эвакуацией!',
          3.6
        );
        return;
      }

      it.used = true;
      if (it.beacon) it.beacon.visible = false;

      if (obj.holdoutSec && obj.holdoutSec > 0) {
        this.holdoutActive = true;
        this.holdoutRemaining = obj.holdoutSec;
        this.holdoutHalfTriggered = false;
        for (const e of this.stage.enemies) {
          if (e.wave === 'breaker_reinforce') e.activate();
        }
        this.audio.playRadioStatic();
        this.showToast(
          lang === 'en' ? 'BEACON ACTIVE — HOLD!' : 'МАЯК АКТИВЕН — ДЕРЖИСЬ!',
          lang === 'en'
            ? `Survive ${obj.holdoutSec}s until extraction clears!`
            : `Продержись ${obj.holdoutSec} сек до посадки вертолёта!`,
          5.5
        );
      } else {
        this.stage.exitGateOpen = true;
        this.audio.playGateOpen();
        this.showToast(tr.toastGateTitle, tr.toastGateBody, 4.5);
      }
    }
  }

  private updateExitKeypadVisual(): void {
    if (!this.stage) return;
    const kp = this.stage.interactables.find((i) => i.def.kind === 'exit_gate');
    if (!kp) return;
    const led = kp.mesh.getObjectByName('exit-led') as THREE.Mesh | undefined;
    if (led && this.areObjectivesComplete()) {
      (led.material as THREE.MeshBasicMaterial).color.set('#44ff77');
      if (kp.beacon) (kp.beacon.material as THREE.MeshBasicMaterial).color.set('#44ff77');
    }
  }

  private updateCompanionsAndTurrets(dt: number): void {
    if (!this.stage) return;
    const hasSapper = this.companions.some((c) => c.id === 'sapper' && c.alive);
    const campTurretLv = Math.max(1, this.saves.getCampState().turrets);
    const companionDpsMult = (hasSapper ? 1.12 : 1.0) * (1 + (this.saves.getLevel() - 1) * 0.03);
    const turretDpsMult = (hasSapper ? 1.25 : 1.0) * (1 + (campTurretLv - 1) * 0.12);

    const onCompanionDamageEnemy = (enemy: EnemyEntity, dmg: number, isHs: boolean, dir: THREE.Vector3): boolean => {
      this.tmpVecA.set(enemy.position.x, enemy.position.y + (isHs ? enemy.headY : enemy.bodyHeight * 0.6), enemy.position.z);
      this.effects.spawnBlood(this.tmpVecA, dir, isHs, false, enemy.position.y);
      const died = enemy.takeDamage(dmg, this.player.position, this.audio, isHs);
      if (died) {
        this.kills += 1;
        this.registerKill();
        enemy.dismember(isHs, false, dir, this.effects, false);
        this.saves.addCredits(this.getKillReward(enemy.kind));
        this.awardKillXp(enemy.kind, isHs);
      }
      return died;
    };

    for (const c of this.companions) {
      c.update(
        dt,
        this.player.position,
        this.player.yaw,
        this.squadOrder,
        this.stage.enemies,
        this.physics,
        this.audio,
        this.effects,
        companionDpsMult,
        onCompanionDamageEnemy,
        (hp) => this.player.heal(hp)
      );
    }

    for (const t of this.campTurrets) {
      t.update(
        dt,
        this.player.position,
        this.stage.enemies,
        this.physics,
        this.audio,
        this.effects,
        turretDpsMult,
        onCompanionDamageEnemy
      );
    }
  }

  private updateEnemies(dt: number): void {
    if (!this.stage) return;
    this.worldCamera.getWorldDirection(this.tmpCamDir);
    this.alliedTargetScratch.length = 0;
    for (const c of this.companions) {
      if (c.alive) {
        this.alliedTargetScratch.push({
          pos: c.position,
          onHit: (d: number) => c.takeDamage(d),
        });
      }
    }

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
        },
        this.tmpCamDir,
        this.alliedTargetScratch
      );
    }
  }

  private updateOverlays(dt: number, ads: boolean): void {
    if (this.hitmarkerTimer > 0) this.hitmarkerTimer -= dt;
    if (this.flashOverlayTimer > 0) {
      this.flashOverlayTimer = Math.max(0, this.flashOverlayTimer - dt);
    }
    this.damageOverlay = Math.max(0, this.damageOverlay - dt * 1.9);
    const targetAds = ads && !this.weapons.reloading ? 1 : 0;
    this.adsAmount = THREE.MathUtils.lerp(this.adsAmount, targetAds, Math.min(1, dt * 12));
  }

  private triggerVictory(): void {
    if (this.mode === 'victory') return;
    const def = this.stage?.def ?? getLevelById(this.currentStageId);
    const modeKind = def.modeKind ?? (def.isCampDefense ? 'defense' : 'zone');
    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    const bossDefeated = Boolean(this.stage?.enemies.some((e) => e.isBoss && !e.alive));
    this.lastVictoryBreakdown = this.saves.recordMissionComplete(
      def.id,
      modeKind,
      this.runTimeSec,
      acc,
      this.kills,
      this.crystalsRunEarned,
      bossDefeated
    );
    this.lastVictoryReward = this.lastVictoryBreakdown.totalJt;
    this.victoryAdClaimed = false;
    this.setMode('victory');
    this.input.exitPointerLock();
  }

  private pushHud(ads = false): void {
    const w = this.weapons;
    const stats = this.getStats(w.active);
    const totalEnemies = this.stage ? this.stage.enemies.filter((e) => e.active || e.wave === 'initial').length : 0;
    const lang = this.settings.get().language;
    const tr = getTranslations(lang);
    const def = this.stage?.def ?? getLevelById(this.currentStageId);
    const modeKind = def.modeKind ?? (def.isCampDefense ? 'defense' : 'zone');
    const obj = def.objectives;

    let objectiveTitle = obj.exitLabel?.[lang] ?? tr.objOpenTerminal;
    let objectiveSub = def.weatherLabel[lang];

    if (def.isCampDefense && def.horde?.targetWaves) {
      objectiveTitle =
        lang === 'en'
          ? `DEFEND CAMP · WAVE ${this.hordeWave}/${def.horde.targetWaves}`
          : `ОБОРОНА УБЕЖИЩА · ВОЛНА ${this.hordeWave}/${def.horde.targetWaves}`;
      objectiveSub = lang === 'en' ? 'Hold the perimeter with turrets & squad!' : 'Удерживай периметр с турелями и отрядом!';
    } else if (this.holdoutActive && this.holdoutRemaining > 0) {
      objectiveTitle =
        lang === 'en'
          ? `HOLD POSITION · ${Math.ceil(this.holdoutRemaining)}s`
          : `УДЕРЖАНИЕ · ${Math.ceil(this.holdoutRemaining)}с`;
      objectiveSub = lang === 'en' ? 'Eliminate assault wave!' : 'Уничтожай волну заражённых!';
    } else if (this.stage?.exitGateOpen) {
      objectiveTitle =
        def.id === 5
          ? lang === 'en'
            ? 'Step onto Helipad "H"!'
            : 'Встань на площадку «H»!'
          : lang === 'en'
          ? 'Enter the open exit!'
          : 'Войди в открытый выход!';
      objectiveSub = def.name[lang];
    } else if (obj.requireKeycard && !this.player.hasKeycard) {
      objectiveTitle = obj.keycardLabel?.[lang] ?? tr.objKeycard;
      objectiveSub = obj.requiredBreakers > 0 ? `${this.breakersDone}/${obj.requiredBreakers}` : def.weatherLabel[lang];
    } else if (obj.requiredBreakers > 0 && this.breakersDone < obj.requiredBreakers) {
      objectiveTitle = obj.breakerLabel?.[lang] ?? tr.objFlipBreaker;
      objectiveSub = `${this.breakersDone}/${obj.requiredBreakers}`;
    } else if (obj.requiredCrystals && this.crystalsRunEarned < obj.requiredCrystals) {
      objectiveTitle =
        lang === 'en'
          ? `Mine Crystals (${this.crystalsRunEarned}/${obj.requiredCrystals} ◈)`
          : `Добудь кристаллы (${this.crystalsRunEarned}/${obj.requiredCrystals} ◈)`;
      objectiveSub = def.weatherLabel[lang];
    } else if (obj.requireBossKill && this.stage?.enemies.some((e) => e.isBoss && e.alive)) {
      objectiveTitle =
        lang === 'en'
          ? `Defeat ${def.bossTitle?.en ?? 'Sector Boss'}`
          : `Уничтожь босса: ${def.bossTitle?.ru ?? 'Босс сектора'}`;
      objectiveSub = def.name[lang];
    }

    const localizedPrompt = this.activeInteractTarget
      ? this.activeInteractTarget.kind === 'door'
        ? getDoorPrompt(
            lang,
            this.activeInteractTarget.door.def.id,
            this.activeInteractTarget.door.def.label ?? 'Door',
            this.activeInteractTarget.door.open,
            this.isTouchActive()
          )
        : getItemPrompt(
            lang,
            this.activeInteractTarget.item.def.id,
            this.activeInteractTarget.item.def.prompt,
            this.isTouchActive()
          )
      : null;

    const airSpreadBonus = this.player.isAirborne ? stats.spreadAirBonus : 0;
    const crouchMul = this.player.isCrouching ? 0.72 : 1.0;
    const spreadPx = Math.round(
      ((ads ? stats.spreadAds : stats.spreadHip) * crouchMul + airSpreadBonus) * 340 + this.player.moveSpeedRatio * 7
    );
    const weaponName = `${stats.name}`;
    const hasNextStage = def.id >= 1 && def.id < STORY_ZONES.length;

    const activeBoss = this.stage?.enemies.find((e) => e.isBoss && e.alive && e.active) ?? null;
    const bossInfo = activeBoss
      ? {
          name: def.bossTitle?.[lang] ?? tr.bossLabel,
          hp: Math.max(0, Math.round(activeBoss.hp)),
          maxHp: activeBoss.maxHp,
        }
      : null;

    const pLevel = this.saves.getLevel();
    const companionsHud = this.companions.map((c) => ({
      name: c.def.name[lang],
      hp: Math.round(c.hp),
      maxHp: c.maxHp,
      downed: !c.alive,
    }));

    this.onHudUpdate?.({
      mode: this.mode,
      modeKind,
      stageId: def.id,
      stageCode: def.code,
      stageName: def.name[lang],
      hasNextStage,
      victoryTitle: def.victoryTitle[lang],
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      weaponId: w.active,
      weaponName,
      equippedSlots: [...w.equippedSlots],
      mag: w.mag[w.active] ?? 0,
      magSize: stats.magSize,
      reserve: w.reserve[w.active] ?? 0,
      reloading: w.reloading,
      flashlightOn: this.player.flashlightOn,
      hasKeycard: this.player.hasKeycard,
      hasBreaker: this.breakersDone >= obj.requiredBreakers && obj.requiredBreakers > 0,
      breakersDone: this.breakersDone,
      breakersRequired: obj.requiredBreakers,
      requiresKeycard: obj.requireKeycard,
      jammerDisabled: this.jammerDisabled,
      gateOpen: Boolean(this.stage?.exitGateOpen),
      holdoutRemaining: this.holdoutRemaining,
      objectiveTitle,
      objectiveSub,
      elapsedSec: this.runTimeSec,
      kills: this.kills,
      totalEnemies,
      headshots: this.headshots,
      wallbangs: this.wallbangs,
      accuracy: this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0,
      interactPrompt: localizedPrompt,
      pointerLocked: this.input.isPointerLocked(),
      isTouch: this.isMobile,
      crosshairSpread: spreadPx,
      ads,
      crouching: this.player.isCrouching,
      credits: this.saves.getCredits(),
      crystals: this.saves.getCrystals(),
      playerLevel: pLevel,
      playerXp: this.saves.getXp(),
      xpNext: xpForNextLevel(pLevel),
      squadOrder: this.squadOrder,
      companionsHud,
      crystalsRunEarned: this.crystalsRunEarned,
      crystalsRequired: this.crystalsRequired,
      bossInfo,
      scopeOverlay: this.viewmodel.getActiveScopeInfo(),
      lastVictoryReward: this.lastVictoryReward,
      lastVictoryBreakdown: this.lastVictoryBreakdown,
      victoryAdClaimed: this.victoryAdClaimed,
      cutscene: this.cutsceneState,
      hordeWave: this.hordeWave,
      hordeAlive: this.stage ? this.stage.enemies.filter((e) => e.alive).length : 0,
      hordeTargetWaves: def.horde?.targetWaves ?? 0,
      killStreak: this.killStreak,
      streakTitle: this.streakTitle,
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.unsubscribeSettings?.();
    this.clearStage();
    this.skybox.dispose(this.worldScene);
    this.weather.dispose();
    this.input.dispose();
    this.audio.dispose();
    this.lighting.dispose();
    this.screenFx.dispose();
    this.sunRays.dispose();
    this.texGen.dispose();
    this.renderer.dispose();
  }
}
