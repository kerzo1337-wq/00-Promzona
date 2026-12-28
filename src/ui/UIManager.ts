import { GameEngine, GameMode, HudState } from '../core/Engine';
import {
  CAMP_MAX_LEVEL,
  CampModuleKey,
  COMPANION_CATALOG,
  MAX_DEPLOYED_COMPANIONS,
  xpForNextLevel,
} from '../core/SaveManager';
import {
  CrosshairSettings,
  DecalLimit,
  FpsLimit,
  FpsOverlayMode,
  GraphicsPreset,
  ShadowQuality,
  WeatherDensity,
} from '../core/SettingsManager';
import { getTranslations, Language, TranslationBundle } from '../core/i18n';
import {
  buildWeaponSilhouetteSvg,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CRYSTAL_TO_JT_RATE,
  getWeaponCatalogEntry,
  ScopeType,
  WEAPON_CATALOG,
  WeaponCategory,
} from '../gameplay/WeaponCatalog';
import {
  getEffectiveWeaponStats,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  UPGRADE_TRACKS,
  UpgradeTrack,
} from '../gameplay/Weapons';
import { WeaponId } from '../rendering/Viewmodel';
import { getLevelById, SURVIVAL_ZONES } from '../levels';
import { CUTSCENES, CutsceneStateView } from '../core/CutsceneManager';
import { HudEditor } from './HudEditor';
import { TouchControls } from './TouchControls';
import { WeaponPreview3D } from './WeaponPreview3D';

type SettingsTab = 'graphics' | 'crosshair' | 'controls' | 'audio' | 'game';

const EMBLEM_SVG = `<svg viewBox="0 0 40 40" class="brand-emblem" fill="none" aria-hidden="true"><polygon points="6,4 34,4 38,10 38,30 34,36 6,36 2,30 2,10" stroke="#e69d3c" stroke-width="1.8" fill="rgba(230,157,60,0.08)"/><path d="M12 28V12h16v4.5H17v11.5h-5z" fill="#e69d3c"/><path d="M22 20h7v8h-7z" stroke="#dce5ec" stroke-width="1.5"/></svg>`;

const PAUSE_SVG = `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="4" height="14"/><rect x="12" y="3" width="4" height="14"/></svg>`;

const CROSSHAIR_SWATCHES = [
  '#f2f5f7',
  '#58ff7a',
  '#e69d3c',
  '#4fe3ff',
  '#ff4e42',
  '#ffe853',
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function buildScopeReticleSvg(scopeType: ScopeType): string {
  if (scopeType === 'pso1') {
    return `
      <svg viewBox="0 0 400 400" class="scope-reticle-svg">
        <line x1="20" y1="200" x2="176" y2="200" stroke="#e9eef2" stroke-width="1.6"/>
        <line x1="224" y1="200" x2="380" y2="200" stroke="#e9eef2" stroke-width="1.6"/>
        <line x1="200" y1="230" x2="200" y2="380" stroke="#e9eef2" stroke-width="1.6"/>
        <path d="M193 206 L200 198 L207 206" fill="none" stroke="#ff483b" stroke-width="2.2"/>
        <path d="M194 218 L200 211 L206 218" fill="none" stroke="#e9eef2" stroke-width="1.4"/>
        <path d="M194 229 L200 222 L206 229" fill="none" stroke="#e9eef2" stroke-width="1.2"/>
        <line x1="150" y1="194" x2="150" y2="206" stroke="#e9eef2" stroke-width="1.3"/>
        <line x1="168" y1="195" x2="168" y2="205" stroke="#e9eef2" stroke-width="1.2"/>
        <line x1="232" y1="195" x2="232" y2="205" stroke="#e9eef2" stroke-width="1.2"/>
        <line x1="250" y1="194" x2="250" y2="206" stroke="#e9eef2" stroke-width="1.3"/>
        <path d="M58 295 Q85 258 118 258 L118 295 Z" fill="none" stroke="rgba(233,238,242,0.55)" stroke-width="1.1"/>
        <text x="200" y="34" text-anchor="middle" fill="#e69d3c" font-size="10" font-family="monospace" letter-spacing="2">PSO-1M2 · 4X</text>
      </svg>
    `;
  }
  if (scopeType === 'heavy_optic') {
    return `
      <svg viewBox="0 0 400 400" class="scope-reticle-svg">
        <circle cx="200" cy="200" r="142" fill="none" stroke="rgba(110,210,255,0.28)" stroke-width="1"/>
        <line x1="15" y1="200" x2="178" y2="200" stroke="#7fe6ff" stroke-width="2.2"/>
        <line x1="222" y1="200" x2="385" y2="200" stroke="#7fe6ff" stroke-width="2.2"/>
        <line x1="200" y1="20" x2="200" y2="178" stroke="#7fe6ff" stroke-width="1.4"/>
        <line x1="200" y1="222" x2="200" y2="380" stroke="#7fe6ff" stroke-width="2.6"/>
        <circle cx="200" cy="200" r="2.8" fill="#ff4e42"/>
        <line x1="190" y1="228" x2="210" y2="228" stroke="#7fe6ff" stroke-width="1.4"/>
        <line x1="186" y1="254" x2="214" y2="254" stroke="#7fe6ff" stroke-width="1.4"/>
        <line x1="182" y1="280" x2="218" y2="280" stroke="#7fe6ff" stroke-width="1.4"/>
        <text x="200" y="34" text-anchor="middle" fill="#7fe6ff" font-size="10" font-family="monospace" letter-spacing="2">BALLISTIC · 10X</text>
      </svg>
    `;
  }
  if (scopeType === 'mildot') {
    return `
      <svg viewBox="0 0 400 400" class="scope-reticle-svg">
        <line x1="16" y1="200" x2="128" y2="200" stroke="#eef4f8" stroke-width="3"/>
        <line x1="272" y1="200" x2="384" y2="200" stroke="#eef4f8" stroke-width="3"/>
        <line x1="200" y1="20" x2="200" y2="128" stroke="#eef4f8" stroke-width="1.6"/>
        <line x1="200" y1="272" x2="200" y2="384" stroke="#eef4f8" stroke-width="3"/>
        <line x1="128" y1="200" x2="272" y2="200" stroke="#eef4f8" stroke-width="1.1"/>
        <line x1="200" y1="128" x2="200" y2="272" stroke="#eef4f8" stroke-width="1.1"/>
        <circle cx="152" cy="200" r="2.2" fill="#eef4f8"/>
        <circle cx="176" cy="200" r="2.2" fill="#eef4f8"/>
        <circle cx="224" cy="200" r="2.2" fill="#eef4f8"/>
        <circle cx="248" cy="200" r="2.2" fill="#eef4f8"/>
        <circle cx="200" cy="152" r="2.2" fill="#eef4f8"/>
        <circle cx="200" cy="176" r="2.2" fill="#eef4f8"/>
        <circle cx="200" cy="224" r="2.2" fill="#eef4f8"/>
        <circle cx="200" cy="248" r="2.2" fill="#eef4f8"/>
        <circle cx="200" cy="200" r="2.6" fill="#ff483b"/>
        <text x="200" y="34" text-anchor="middle" fill="#e69d3c" font-size="10" font-family="monospace" letter-spacing="2">MIL-DOT · 6X</text>
      </svg>
    `;
  }
  return `
    <svg viewBox="0 0 400 400" class="scope-reticle-svg">
      <line x1="12" y1="200" x2="138" y2="200" stroke="#f0f5f8" stroke-width="3.2"/>
      <line x1="262" y1="200" x2="388" y2="200" stroke="#f0f5f8" stroke-width="3.2"/>
      <line x1="200" y1="12" x2="200" y2="138" stroke="#f0f5f8" stroke-width="3.2"/>
      <line x1="200" y1="262" x2="200" y2="388" stroke="#f0f5f8" stroke-width="3.2"/>
      <line x1="138" y1="200" x2="262" y2="200" stroke="#f0f5f8" stroke-width="1"/>
      <line x1="200" y1="138" x2="200" y2="262" stroke="#f0f5f8" stroke-width="1"/>
      <line x1="194" y1="218" x2="206" y2="218" stroke="#f0f5f8" stroke-width="1.2"/>
      <line x1="194" y1="236" x2="206" y2="236" stroke="#f0f5f8" stroke-width="1.2"/>
      <line x1="194" y1="254" x2="206" y2="254" stroke="#f0f5f8" stroke-width="1.2"/>
      <circle cx="200" cy="200" r="2.8" fill="#ff3c32"/>
      <text x="200" y="34" text-anchor="middle" fill="#e69d3c" font-size="10" font-family="monospace" letter-spacing="2">S&amp;B PMII · 8X</text>
    </svg>
  `;
}

export class UIManager {
  private layer: HTMLElement;
  private engine: GameEngine;
  private touch: TouchControls;
  private editor: HudEditor;

  private menuEl!: HTMLDivElement;
  private settingsEl!: HTMLDivElement;
  private armoryEl!: HTMLDivElement;
  private campEl!: HTMLDivElement;
  private zonesEl!: HTMLDivElement;
  private storyEl!: HTMLDivElement;
  private adEl!: HTMLDivElement;
  private cutsceneEl!: HTMLDivElement;
  private pauseEl!: HTMLDivElement;
  private deadEl!: HTMLDivElement;
  private victoryEl!: HTMLDivElement;
  private hudEl!: HTMLDivElement;
  private rotateEl!: HTMLDivElement;
  private fpsEl!: HTMLDivElement;

  // Dynamic HUD nodes
  private hudSector!: HTMLElement;
  private hudObj!: HTMLElement;
  private hudSubObj!: HTMLElement;
  private hudTimer!: HTMLElement;
  private hudKills!: HTMLElement;
  private hudCredits!: HTMLElement;
  private hudCrystals!: HTMLElement;
  private hudBossBar!: HTMLElement;
  private hudBossName!: HTMLElement;
  private hudBossHp!: HTMLElement;
  private hudBossFill!: HTMLElement;
  private hudScopeOverlay!: HTMLElement;
  private hudScopeReticle!: HTMLElement;
  private hudPauseBtn!: HTMLButtonElement;
  private hudAmmoBox!: HTMLElement;
  private hudHpContainer!: HTMLElement;
  private hudHpVal!: HTMLElement;
  private hudHpFill!: HTMLElement;
  private hudHpGhost!: HTMLElement;
  private hudLvPill!: HTMLElement;
  private hudSquadBox!: HTMLElement;
  private hudWeapon!: HTMLElement;
  private hudMag!: HTMLElement;
  private hudRes!: HTMLElement;
  private hudPips!: HTMLElement;
  private hudHotbar!: HTMLElement;
  private hudHordeBadge!: HTMLElement;
  private hudStreak!: HTMLElement;
  private hudFlashPill!: HTMLElement;
  private hudCrouchPill!: HTMLElement;
  private hudKeyPill!: HTMLElement;
  private hudPowerPill!: HTMLElement;
  private hudPrompt!: HTMLElement;
  private hudPromptKey!: HTMLElement;
  private hudPromptText!: HTMLElement;
  private hudToast!: HTMLElement;
  private hudToastTitle!: HTMLElement;
  private hudToastText!: HTMLElement;
  private hudLockHint!: HTMLElement;
  private hudCh!: HTMLElement;
  private chHit!: HTMLElement;
  private chLines: HTMLElement[] = [];

  private preview3d: WeaponPreview3D | null = null;
  private adIntervalId: number | null = null;

  private lastHud: HudState | null = null;
  private hudCache = {
    sector: '',
    obj: '',
    subObj: '',
    timer: '',
    kills: '',
    credits: -1,
    crystals: -1,
    bossKey: '',
    scopeActive: false,
    scopeType: '' as string,
    hpVal: -1,
    hpPct: -1,
    hpColor: '',
    lvKey: '',
    squadKey: '',
    crouchShow: '',
    weapon: '',
    mag: -1,
    res: -1,
    pipsKey: '',
    hotbarKey: '',
    hordeKey: '',
    streakKey: '',
    flashText: '',
    flashCls: '',
    keyShow: '',
    keyCls: '',
    powerShow: '',
    powerText: '',
    powerCls: '',
    gap: -1,
    chVis: '',
    promptMode: '',
    promptText: '',
    promptKeyShow: '',
    lockHintShow: '',
  };
  private lastAmmoTapMs = 0;
  private hitTimeout = 0;
  private devFeedback: { text: string; ok: boolean } | null = null;
  private activeTab: SettingsTab = 'graphics';
  private activeShopCat: WeaponCategory = 'pistol';
  private settingsOpen = false;
  private armoryOpen = false;
  private campOpen = false;
  private zonesOpen = false;
  private storyOpen = false;
  private adOpen = false;
  private storyTab: 'raid' | 'specops' = 'raid';
  private selectedWeaponId: WeaponId = 8;
  private selectedStageId = 1;
  private touchVisible = false;
  private suppressModalRebuild = false;
  private unsubscribeSettings?: () => void;
  private onWindowKeyDown: (e: KeyboardEvent) => void;

  constructor(layer: HTMLElement, engine: GameEngine) {
    this.layer = layer;
    this.engine = engine;
    this.touch = new TouchControls(layer, engine.input);
    this.editor = new HudEditor(layer, engine.settings, () => this.playUiClick());

    const initLast = this.engine.saves.getData().lastStage;
    this.selectedStageId = this.engine.saves.isStageUnlocked(initLast) ? initLast : 1;
    const slots = this.engine.saves.getEquippedSlots();
    if (slots.length > 0) {
      this.selectedWeaponId = slots[0];
      this.activeShopCat = getWeaponCatalogEntry(slots[0]).category;
    }

    this.buildScreens();
    this.buildHud();
    this.buildFpsBadge();
    this.buildRotateOverlay();

    this.applyLanguageAndLayout();

    this.unsubscribeSettings = this.engine.settings.subscribe(() => {
      this.applyLanguageAndLayout();
      if (this.settingsOpen && !this.suppressModalRebuild) this.renderSettingsModal();
      if (this.armoryOpen) this.updateArmoryDynamic();
      if (this.campOpen) this.renderCampModal();
      if (this.zonesOpen) this.renderZonesModal();
    });

    this.onWindowKeyDown = (e: KeyboardEvent) => {
      if (document.body.dataset.state !== 'title') return;
      if (
        this.settingsOpen ||
        this.armoryOpen ||
        this.campOpen ||
        this.zonesOpen ||
        this.storyOpen ||
        this.adOpen ||
        this.editor.isOpen()
      ) {
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.playUiClick();
        this.engine.startOperation(this.selectedStageId);
      }
    };
    window.addEventListener('keydown', this.onWindowKeyDown);

    this.engine.onModeChange = (mode) => this.handleMode(mode);
    this.engine.onHudUpdate = (state) => this.updateHud(state);
    this.engine.onShowTouchChange = (show) => {
      this.touchVisible = show;
      this.touch.setVisible(show);
      this.hudEl.classList.toggle('touch-hud', show);
      this.applyHudElementLayout(show);
    };
    this.engine.onHitmarker = (isKill, isHeadshot) => this.flashHitmarker(isKill, Boolean(isHeadshot));
    this.engine.onStoryToast = (title, text) => this.showToast(title, text);
    this.engine.onPerfUpdate = (fps, frameMs) => this.updatePerfBadge(fps, frameMs);
    this.engine.onOpenArmory = () => this.openArmory();
    this.engine.onOpenStory = () => this.openStoryModal();

    this.handleMode('menu');
  }

  private playUiClick(): void {
    this.engine.audio.unlock();
    this.engine.audio.playUiClick();
  }

  private blockOverlayLeak(el: HTMLElement): void {
    for (const ev of ['pointerdown', 'mousedown', 'touchstart'] as const) {
      el.addEventListener(ev, (e) => e.stopPropagation());
    }
  }

  private syncOverlayBlock(): void {
    const blocked =
      this.settingsOpen ||
      this.armoryOpen ||
      this.campOpen ||
      this.zonesOpen ||
      this.storyOpen ||
      this.adOpen ||
      this.editor.isOpen();
    this.engine.setUiOverlayOpen(blocked);
  }

  private buildScreens(): void {
    this.menuEl = document.createElement('div');
    this.menuEl.className = 'screen-overlay';
    this.blockOverlayLeak(this.menuEl);
    this.layer.appendChild(this.menuEl);

    this.settingsEl = document.createElement('div');
    this.settingsEl.className = 'screen-overlay centered settings-overlay';
    this.settingsEl.style.display = 'none';
    this.settingsEl.style.zIndex = '45';
    this.blockOverlayLeak(this.settingsEl);
    this.layer.appendChild(this.settingsEl);

    this.armoryEl = document.createElement('div');
    this.armoryEl.className = 'screen-overlay centered';
    this.armoryEl.style.display = 'none';
    this.armoryEl.style.zIndex = '46';
    this.blockOverlayLeak(this.armoryEl);
    this.layer.appendChild(this.armoryEl);

    this.campEl = document.createElement('div');
    this.campEl.className = 'screen-overlay centered';
    this.campEl.style.display = 'none';
    this.campEl.style.zIndex = '47';
    this.blockOverlayLeak(this.campEl);
    this.layer.appendChild(this.campEl);

    this.zonesEl = document.createElement('div');
    this.zonesEl.className = 'screen-overlay centered';
    this.zonesEl.style.display = 'none';
    this.zonesEl.style.zIndex = '47';
    this.blockOverlayLeak(this.zonesEl);
    this.layer.appendChild(this.zonesEl);

    this.storyEl = document.createElement('div');
    this.storyEl.className = 'screen-overlay centered';
    this.storyEl.style.display = 'none';
    this.storyEl.style.zIndex = '48';
    this.blockOverlayLeak(this.storyEl);
    this.layer.appendChild(this.storyEl);

    this.adEl = document.createElement('div');
    this.adEl.className = 'screen-overlay centered';
    this.adEl.style.display = 'none';
    this.adEl.style.zIndex = '60';
    this.blockOverlayLeak(this.adEl);
    this.layer.appendChild(this.adEl);

    this.cutsceneEl = document.createElement('div');
    this.cutsceneEl.className = 'cutscene-overlay';
    this.cutsceneEl.style.display = 'none';
    this.blockOverlayLeak(this.cutsceneEl);
    this.layer.appendChild(this.cutsceneEl);

    this.pauseEl = document.createElement('div');
    this.pauseEl.className = 'screen-overlay centered';
    this.pauseEl.style.display = 'none';
    this.pauseEl.style.zIndex = '25';
    this.blockOverlayLeak(this.pauseEl);
    this.layer.appendChild(this.pauseEl);

    this.deadEl = document.createElement('div');
    this.deadEl.className = 'screen-overlay centered';
    this.deadEl.style.display = 'none';
    this.blockOverlayLeak(this.deadEl);
    this.layer.appendChild(this.deadEl);

    this.victoryEl = document.createElement('div');
    this.victoryEl.className = 'screen-overlay centered';
    this.victoryEl.style.display = 'none';
    this.blockOverlayLeak(this.victoryEl);
    this.layer.appendChild(this.victoryEl);
  }

  private buildHud(): void {
    this.hudEl = document.createElement('div');
    this.hudEl.className = 'hud-root';
    this.hudEl.style.display = 'none';
    this.hudEl.innerHTML = `
      <div class="scope-overlay" id="hud-scope-overlay" style="display:none">
        <div class="scope-vignette"></div>
        <div class="scope-lens">
          <div class="scope-reticle" id="hud-scope-reticle"></div>
        </div>
      </div>

      <div class="hud-boss-bar" id="hud-boss-bar" style="display:none">
        <div class="hud-boss-head">
          <span id="hud-boss-name">BOSS</span>
          <span id="hud-boss-hp">2400 / 2400</span>
        </div>
        <div class="hud-boss-track"><div class="hud-boss-fill" id="hud-boss-fill" style="width:100%"></div></div>
      </div>

      <div class="hud-top-left">
        <div class="hud-sector" id="hud-sector"></div>
        <div class="hud-obj" id="hud-obj"></div>
        <div class="hud-subobj" id="hud-subobj"></div>
        <div class="hud-horde-badge" id="hud-horde-badge" style="display:none"></div>
      </div>

      <div class="hud-top-right">
        <div class="hud-stat hud-crystals" id="hud-crystals">0 ◈</div>
        <div class="hud-stat hud-credits" id="hud-credits">900 ЖТ</div>
        <div class="hud-stat" id="hud-timer">00:00</div>
        <div class="hud-stat" id="hud-kills">0/12</div>
        <button class="hud-icon-btn" id="hud-pause-btn" type="button" tabindex="-1" aria-label="Pause">${PAUSE_SVG}</button>
      </div>

      <div class="hud-bottom-right" id="hud-ammo-box">
        <div class="weapon-name" id="hud-weapon"></div>
        <div class="ammo-readout"><span id="hud-mag">6</span><span class="ammo-reserve" id="hud-res">/ 24</span></div>
        <div class="shell-pips" id="hud-pips"></div>
        <div class="hud-hotbar" id="hud-hotbar"></div>
      </div>

      <div class="lock-hint" id="hud-lock-hint" style="display:none"></div>

      <div class="hud-streak" id="hud-streak" style="display:none"></div>

      <div class="crosshair" id="hud-ch">
        <div class="ch-dot"></div>
        <div class="ch-line" data-dir="t"></div>
        <div class="ch-line" data-dir="b"></div>
        <div class="ch-line" data-dir="l"></div>
        <div class="ch-line" data-dir="r"></div>
        <div class="ch-hit" id="ch-hit"></div>
      </div>

      <button class="interact-prompt" id="hud-prompt" type="button" style="display:none">
        <span class="key-cap" id="hud-prompt-key">E</span><span id="hud-prompt-text"></span>
      </button>

      <div class="story-toast" id="hud-toast" style="display:none">
        <div class="story-toast-title" id="hud-toast-title"></div>
        <div id="hud-toast-text"></div>
      </div>

      <div class="hud-bottom-left" id="hud-hp-box">
        <div class="hud-squad-box" id="hud-squad-box" style="display:none"></div>
        <div class="hud-level-row">
          <span class="hud-lv-pill" id="hud-lv-pill">УР. 1</span>
          <span class="pill active" id="pill-crouch" style="display:none">ПРИСЕД</span>
        </div>
        <div class="hp-wrap">
          <div class="hp-val" id="hud-hp-val">100</div>
          <div class="hp-bar-bg">
            <div class="hp-bar-ghost" id="hud-hp-ghost" style="width:100%"></div>
            <div class="hp-bar-fill" id="hud-hp-fill" style="width:100%"></div>
          </div>
        </div>
        <div class="status-pills">
          <span class="pill active" id="pill-flash"></span>
          <span class="pill" id="pill-key"></span>
          <span class="pill" id="pill-power"></span>
        </div>
      </div>
    `;
    this.layer.appendChild(this.hudEl);

    this.hudScopeOverlay = this.hudEl.querySelector('#hud-scope-overlay')!;
    this.hudScopeReticle = this.hudEl.querySelector('#hud-scope-reticle')!;
    this.hudBossBar = this.hudEl.querySelector('#hud-boss-bar')!;
    this.hudBossName = this.hudEl.querySelector('#hud-boss-name')!;
    this.hudBossHp = this.hudEl.querySelector('#hud-boss-hp')!;
    this.hudBossFill = this.hudEl.querySelector('#hud-boss-fill')!;
    this.hudSector = this.hudEl.querySelector('#hud-sector')!;
    this.hudObj = this.hudEl.querySelector('#hud-obj')!;
    this.hudSubObj = this.hudEl.querySelector('#hud-subobj')!;
    this.hudHordeBadge = this.hudEl.querySelector('#hud-horde-badge')!;
    this.hudTimer = this.hudEl.querySelector('#hud-timer')!;
    this.hudKills = this.hudEl.querySelector('#hud-kills')!;
    this.hudCredits = this.hudEl.querySelector('#hud-credits')!;
    this.hudCrystals = this.hudEl.querySelector('#hud-crystals')!;
    this.hudPauseBtn = this.hudEl.querySelector('#hud-pause-btn')!;
    this.hudAmmoBox = this.hudEl.querySelector('#hud-ammo-box')!;
    this.hudHpContainer = this.hudEl.querySelector('#hud-hp-box')!;
    this.hudHpVal = this.hudEl.querySelector('#hud-hp-val')!;
    this.hudHpFill = this.hudEl.querySelector('#hud-hp-fill')!;
    this.hudHpGhost = this.hudEl.querySelector('#hud-hp-ghost')!;
    this.hudLvPill = this.hudEl.querySelector('#hud-lv-pill')!;
    this.hudSquadBox = this.hudEl.querySelector('#hud-squad-box')!;
    this.hudWeapon = this.hudEl.querySelector('#hud-weapon')!;
    this.hudMag = this.hudEl.querySelector('#hud-mag')!;
    this.hudRes = this.hudEl.querySelector('#hud-res')!;
    this.hudPips = this.hudEl.querySelector('#hud-pips')!;
    this.hudHotbar = this.hudEl.querySelector('#hud-hotbar')!;
    this.hudStreak = this.hudEl.querySelector('#hud-streak')!;
    this.hudFlashPill = this.hudEl.querySelector('#pill-flash')!;
    this.hudCrouchPill = this.hudEl.querySelector('#pill-crouch')!;
    this.hudKeyPill = this.hudEl.querySelector('#pill-key')!;
    this.hudPowerPill = this.hudEl.querySelector('#pill-power')!;
    this.hudPrompt = this.hudEl.querySelector('#hud-prompt')!;
    this.hudPromptKey = this.hudEl.querySelector('#hud-prompt-key')!;
    this.hudPromptText = this.hudEl.querySelector('#hud-prompt-text')!;
    this.hudToast = this.hudEl.querySelector('#hud-toast')!;
    this.hudToastTitle = this.hudEl.querySelector('#hud-toast-title')!;
    this.hudToastText = this.hudEl.querySelector('#hud-toast-text')!;
    this.hudLockHint = this.hudEl.querySelector('#hud-lock-hint')!;
    this.hudCh = this.hudEl.querySelector('#hud-ch')!;
    this.chHit = this.hudEl.querySelector('#ch-hit')!;
    this.chLines = Array.from(this.hudEl.querySelectorAll('.ch-line'));

    this.blockOverlayLeak(this.hudPauseBtn);
    this.hudPauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.playUiClick();
      this.engine.pauseGame();
    });

    this.blockOverlayLeak(this.hudPrompt);
    this.hudPrompt.addEventListener('click', (e) => {
      e.stopPropagation();
      this.engine.input.triggerInteract();
    });

    this.blockOverlayLeak(this.hudLockHint);
    this.hudLockHint.addEventListener('click', (e) => {
      e.stopPropagation();
      if (
        !this.settingsOpen &&
        !this.armoryOpen &&
        !this.campOpen &&
        !this.zonesOpen &&
        !this.storyOpen &&
        !this.adOpen &&
        !this.editor.isOpen()
      ) {
        this.engine.input.requestPointerLock();
      }
    });

    this.hudAmmoBox.addEventListener('pointerdown', (e) => {
      if (!this.touchVisible) return;
      e.stopPropagation();
      const now = performance.now();
      if (now - this.lastAmmoTapMs < 320) {
        this.engine.input.triggerInspect();
        this.lastAmmoTapMs = 0;
      } else {
        this.lastAmmoTapMs = now;
      }
    });
  }

  private buildFpsBadge(): void {
    this.fpsEl = document.createElement('div');
    this.fpsEl.className = 'fps-badge';
    this.fpsEl.style.display = 'none';
    this.fpsEl.textContent = '-- FPS';
    this.layer.appendChild(this.fpsEl);
  }

  private updatePerfBadge(fps: number, frameMs: number): void {
    const mode = this.engine.settings.get().fpsOverlay;
    if (mode === 'off') {
      this.fpsEl.style.display = 'none';
      return;
    }
    this.fpsEl.style.display = 'block';
    this.fpsEl.textContent = mode === 'fps_ms' ? `${fps} FPS · ${frameMs.toFixed(1)} ms` : `${fps} FPS`;
  }

  private buildRotateOverlay(): void {
    this.rotateEl = document.createElement('div');
    this.rotateEl.className = 'rotate-overlay enabled';
    this.layer.appendChild(this.rotateEl);
  }

  private applyCrosshairDom(
    root: HTMLElement,
    cfg: CrosshairSettings,
    spreadOverride?: number
  ): void {
    const dot = root.querySelector('.ch-dot') as HTMLElement | null;
    const lines = Array.from(root.querySelectorAll<HTMLElement>('.ch-line'));
    const gap = Math.round(spreadOverride ?? cfg.gap);
    const t = cfg.thickness;
    const len = cfg.length;
    const shadow = cfg.outline ? '0 0 0 1px rgba(0, 0, 0, 0.92), 0 0 3px rgba(0, 0, 0, 0.85)' : 'none';

    root.style.opacity = String(cfg.opacity);

    if (dot) {
      dot.style.display = cfg.dot ? 'block' : 'none';
      dot.style.width = `${cfg.dotSize}px`;
      dot.style.height = `${cfg.dotSize}px`;
      dot.style.left = `${-cfg.dotSize * 0.5}px`;
      dot.style.top = `${-cfg.dotSize * 0.5}px`;
      dot.style.background = cfg.color;
      dot.style.boxShadow = shadow;
    }

    for (const el of lines) {
      const d = el.dataset.dir;
      el.style.background = cfg.color;
      el.style.boxShadow = shadow;
      if (d === 't') {
        el.style.width = `${t}px`;
        el.style.height = `${len}px`;
        el.style.left = `${-t * 0.5}px`;
        el.style.top = `${-gap - len}px`;
      } else if (d === 'b') {
        el.style.width = `${t}px`;
        el.style.height = `${len}px`;
        el.style.left = `${-t * 0.5}px`;
        el.style.top = `${gap}px`;
      } else if (d === 'l') {
        el.style.width = `${len}px`;
        el.style.height = `${t}px`;
        el.style.top = `${-t * 0.5}px`;
        el.style.left = `${-gap - len}px`;
      } else if (d === 'r') {
        el.style.width = `${len}px`;
        el.style.height = `${t}px`;
        el.style.top = `${-t * 0.5}px`;
        el.style.left = `${gap}px`;
      }
    }
  }

  private renderMainMenu(): void {
    const s = this.engine.settings.get();
    const tr = getTranslations(s.language);
    const save = this.engine.saves.getData();

    if (!this.engine.saves.isStageUnlocked(this.selectedStageId)) {
      this.selectedStageId = 1;
    }
    const activeZone = getLevelById(this.selectedStageId);
    const playerLv = this.engine.saves.getLevel();
    const playerXp = this.engine.saves.getXp();
    const nextXp = xpForNextLevel(playerLv);
    const xpPct = Math.min(100, Math.round((playerXp / Math.max(1, nextXp)) * 100));
    const recruited = this.engine.saves.getRecruitedCompanions().length;
    const deployed = this.engine.saves.getDeployedCompanions().length;
    const supplies = this.engine.saves.getAvailableSupplies();
    const supplyReadyTag =
      supplies.jt > 0 || supplies.crystals > 0
        ? ` · +${supplies.jt} ${tr.currencyJt}`
        : '';

    this.menuEl.innerHTML = `
      <div class="menu-shell">
        <div class="menu-command-col">
          <div class="brand-lockup">
            ${EMBLEM_SVG}
            <div class="brand-copy">
              <div class="brand-tag">${tr.brandTag}</div>
              <h1 class="game-title">${tr.gameTitle}</h1>
              <div class="game-sub">${tr.gameSub}</div>
            </div>
          </div>

          <div class="menu-status-row">
            <div class="menu-lv-badge">
              <span>${tr.levelLabel} ${playerLv}</span>
              <div class="menu-xp-track"><div class="menu-xp-fill" style="width:${xpPct}%"></div></div>
            </div>
            <span class="jt-num" style="font-family:var(--display);font-size:17px;color:var(--amber);font-weight:700">${save.credits} ${tr.currencyJt}</span>
            <span class="cry-num" style="font-family:var(--display);font-size:17px;color:#4fe3ff;font-weight:700">${save.crystals} ◈</span>
            <span class="menu-zone-pill">${activeZone.code} · ${activeZone.name[s.language]}</span>
            <span class="menu-squad-pill">${deployed}/${MAX_DEPLOYED_COMPANIONS} (${recruited}/5)</span>
          </div>

          <div class="menu-actions-grid">
            <button class="btn primary menu-start-cta" id="btn-play" data-start="true">
              <span>${tr.playBtn}</span>
              <span class="btn-meta">${activeZone.code} · ${activeZone.name[s.language]}</span>
            </button>

            <div class="menu-sub-actions five-grid">
              <button class="btn secondary-btn" id="btn-armory">
                <span>${tr.armoryBtn}</span>
                <span class="btn-meta">${tr.armoryMeta}</span>
              </button>
              <button class="btn secondary-btn" id="btn-camp">
                <span>${tr.campBtn}</span>
                <span class="btn-meta">${recruited}/5${supplyReadyTag}</span>
              </button>
              <button class="btn secondary-btn" id="btn-zones">
                <span>${tr.zonesBtn}</span>
                <span class="btn-meta">${tr.zonesMeta}</span>
              </button>
              <button class="btn secondary-btn" id="btn-story">
                <span>${tr.storyBtn}</span>
                <span class="btn-meta">${tr.storyMeta}</span>
              </button>
              <button class="btn secondary-btn" id="btn-settings">
                <span>${tr.settingsBtn}</span>
                <span class="btn-meta">${tr.settingsMeta}</span>
              </button>
            </div>
          </div>

          <div class="controls-hint-line">${this.engine.saves.isDevMode() ? tr.devBadgeText : tr.controlsHint}</div>
        </div>
      </div>
    `;

    this.menuEl.querySelector('#btn-play')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.startOperation(this.selectedStageId);
    });
    this.menuEl.querySelector('#btn-armory')!.addEventListener('click', () => {
      this.playUiClick();
      this.openArmory();
    });
    this.menuEl.querySelector('#btn-camp')!.addEventListener('click', () => {
      this.playUiClick();
      this.openCampModal();
    });
    this.menuEl.querySelector('#btn-zones')!.addEventListener('click', () => {
      this.playUiClick();
      this.openZonesModal();
    });
    this.menuEl.querySelector('#btn-story')!.addEventListener('click', () => {
      this.playUiClick();
      this.openStoryModal();
    });
    this.menuEl.querySelector('#btn-settings')!.addEventListener('click', () => {
      this.playUiClick();
      this.openSettings();
    });
  }

  private applyLanguageAndLayout(): void {
    const s = this.engine.settings.get();
    const tr = getTranslations(s.language);
    document.documentElement.lang = s.language;

    this.touch.applyLanguage(s.language);
    this.touch.applyLayout(s.touchLayout);
    this.applyHudElementLayout(this.touchVisible);
    this.applyCrosshairDom(this.hudCh, s.crosshair);
    this.hudCache.gap = -1;

    this.fpsEl.style.display = s.fpsOverlay === 'off' ? 'none' : 'block';

    this.hudSector.textContent = tr.sectorLabel;
    this.hudLockHint.textContent = tr.lockHint;
    this.hudKeyPill.textContent = tr.pillKey;
    this.hudPowerPill.textContent = tr.pillPower;
    this.hudFlashPill.textContent = this.touchVisible ? tr.pillFlash : tr.pillFlashKey;
    this.hudCrouchPill.textContent = tr.touchCrouch;

    this.renderMainMenu();

    const save = this.engine.saves.getData();

    // Pause screen
    this.pauseEl.innerHTML = `
      <div class="modal-card" style="max-width:360px">
        <div class="modal-header"><span class="modal-title">${tr.pauseTitle}</span></div>
        <div class="menu-actions" style="width:100%">
          <button class="btn primary" id="p-resume">${tr.resume}</button>
          <button class="btn" id="p-armory"><span>${tr.armoryBtn}</span><span class="btn-meta">${save.credits} ${tr.currencyJt} · ${save.crystals} ◈</span></button>
          <button class="btn" id="p-restart">${tr.restart}</button>
          <button class="btn" id="p-settings">${tr.settingsBtn}</button>
          <button class="btn danger" id="p-menu">${tr.toMenu}</button>
        </div>
      </div>
    `;
    this.pauseEl.querySelector('#p-resume')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.resumeGame();
    });
    this.pauseEl.querySelector('#p-armory')!.addEventListener('click', () => {
      this.playUiClick();
      this.openArmory();
    });
    this.pauseEl.querySelector('#p-restart')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.restartStage();
    });
    this.pauseEl.querySelector('#p-settings')!.addEventListener('click', () => {
      this.playUiClick();
      this.openSettings();
    });
    this.pauseEl.querySelector('#p-menu')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.returnToMenu();
    });

    // Death screen
    this.deadEl.innerHTML = `
      <div class="brand-tag" style="color:var(--red)">${tr.deadTag}</div>
      <h2 class="game-title" style="font-size:clamp(38px,7vw,66px)">${tr.deadTitle}</h2>
      <div class="game-sub">${tr.deadSub}</div>
      <div class="menu-actions">
        <button class="btn primary" id="d-retry">${tr.retryStage}</button>
        <button class="btn" id="d-menu">${tr.toMenu}</button>
      </div>
    `;
    this.deadEl.querySelector('#d-retry')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.restartStage();
    });
    this.deadEl.querySelector('#d-menu')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.returnToMenu();
    });

    // Rotate overlay
    this.rotateEl.innerHTML = `
      <div class="rotate-icon"></div>
      <div class="brand-tag">${tr.gameTitle}</div>
      <p style="font-size:14px;color:var(--text)">${tr.rotateTitle}</p>
      <p style="font-size:11px;color:var(--muted);margin-top:6px">${tr.rotateSub}</p>
    `;

    if (this.victoryEl.style.display === 'flex' && this.lastHud) {
      this.renderVictory(this.lastHud);
    }
  }

  private applyHudElementLayout(isTouch: boolean): void {
    const layout = this.engine.settings.get().touchLayout;
    if (isTouch) {
      const place = (el: HTMLElement, t: { x: number; y: number; scale: number; opacity: number }) => {
        el.style.position = 'fixed';
        el.style.left = `${t.x * 100}%`;
        el.style.top = `${t.y * 100}%`;
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        el.style.transform = `translate3d(-50%, -50%, 0) scale(${t.scale})`;
        el.style.opacity = String(t.opacity);
        el.style.zIndex = '32';
      };
      place(this.hudPauseBtn, layout.pause);
      place(this.hudAmmoBox, layout.ammo);
      place(this.hudHpContainer, layout.hp);
    } else {
      for (const el of [this.hudPauseBtn, this.hudAmmoBox, this.hudHpContainer]) {
        el.style.position = '';
        el.style.left = '';
        el.style.top = '';
        el.style.right = '';
        el.style.bottom = '';
        el.style.transform = '';
        el.style.opacity = '';
        el.style.zIndex = '';
      }
    }
  }

  private openSettings(): void {
    this.settingsOpen = true;
    this.renderSettingsModal();
    this.settingsEl.style.display = 'flex';
    this.syncOverlayBlock();
  }

  private closeSettings(): void {
    this.settingsOpen = false;
    this.settingsEl.style.display = 'none';
    this.syncOverlayBlock();
  }

  private openHudEditor(): void {
    this.settingsEl.style.display = 'none';
    this.editor.open(() => {
      this.applyHudElementLayout(this.touchVisible);
      this.settingsEl.style.display = 'flex';
      this.renderSettingsModal();
      this.syncOverlayBlock();
    });
    this.syncOverlayBlock();
  }

  private getTrackLabel(track: UpgradeTrack, tr: TranslationBundle): string {
    switch (track) {
      case 'damage': return tr.trackDamage;
      case 'fireRate': return tr.trackFireRate;
      case 'reload': return tr.trackReload;
      case 'mag': return tr.trackMag;
      case 'stability': return tr.trackStability;
    }
  }

  // ==================== REDESIGNED 3D WEAPON SHOP ====================

  private openArmory(): void {
    if (this.editor.isOpen()) return;
    this.armoryOpen = true;
    this.buildArmoryShell();
    this.updateArmoryDynamic();
    this.armoryEl.style.display = 'flex';
    this.syncOverlayBlock();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    const canvas = this.armoryEl.querySelector<HTMLCanvasElement>('#shop-preview-canvas');
    if (canvas) {
      this.preview3d?.dispose();
      this.preview3d = new WeaponPreview3D(canvas, this.selectedWeaponId);
    }
  }

  private closeArmory(): void {
    this.armoryOpen = false;
    this.preview3d?.dispose();
    this.preview3d = null;
    this.armoryEl.style.display = 'none';
    this.syncOverlayBlock();
    this.applyLanguageAndLayout();
  }

  private buildArmoryShell(): void {
    const tr = getTranslations(this.engine.settings.get().language);
    this.armoryEl.innerHTML = `
      <div class="modal-card shop-card">
        <div class="modal-header shop-header">
          <span class="modal-title">${tr.armoryTitle}</span>
          <div class="armory-header-right">
            <div class="credits-pill inline"><span>${tr.levelLabel}</span><b id="shop-lv-val">1</b></div>
            <div class="credits-pill inline"><span>${tr.creditsLabel}</span><b id="shop-jt-val">0 ${tr.currencyJt}</b></div>
            <div class="credits-pill inline crystal"><span>${tr.crystalsLabel}</span><b id="shop-cry-val">0 ◈</b></div>
            <button class="shop-mini-btn" id="shop-swap-btn" type="button"></button>
            <button class="shop-ad-btn" id="shop-ad-btn" type="button">${tr.adBoostShopBtn}</button>
            <button class="hud-icon-btn" id="arm-close" type="button">${tr.close}</button>
          </div>
        </div>
        <div class="shop-cat-tabs" id="shop-cat-tabs"></div>
        <div class="shop-layout v2">
          <div class="shop-weapon-grid" id="shop-weapon-list"></div>
          <div class="armory-detail shop-detail-col">
            <div class="shop-preview-box v2">
              <canvas id="shop-preview-canvas"></canvas>
              <div class="shop-preview-hint">${tr.previewHint}</div>
            </div>
            <div id="shop-detail-panel"></div>
          </div>
        </div>
        <div class="shop-loadout-bar" id="shop-loadout-bar"></div>
      </div>
    `;

    this.armoryEl.querySelector('#arm-close')!.addEventListener('click', () => {
      this.playUiClick();
      this.closeArmory();
    });

    this.armoryEl.querySelector('#shop-swap-btn')!.addEventListener('click', () => {
      const gained = this.engine.saves.convertCrystalsToJt(1);
      if (gained > 0) {
        this.engine.audio.unlock();
        this.engine.audio.playPickup();
        this.updateArmoryDynamic();
      }
    });

    this.armoryEl.querySelector('#shop-ad-btn')!.addEventListener('click', () => {
      this.playUiClick();
      this.openAdBoostModal('shop');
    });
  }

  private updateArmoryDynamic(): void {
    if (!this.armoryOpen) return;
    const lang = this.engine.settings.get().language;
    const tr = getTranslations(lang);
    const credits = this.engine.saves.getCredits();
    const crystals = this.engine.saves.getCrystals();
    const lv = this.engine.saves.getLevel();

    const lvEl = this.armoryEl.querySelector('#shop-lv-val');
    if (lvEl) lvEl.textContent = String(lv);
    const jtEl = this.armoryEl.querySelector('#shop-jt-val');
    if (jtEl) jtEl.textContent = `${credits} ${tr.currencyJt}`;
    const cryEl = this.armoryEl.querySelector('#shop-cry-val');
    if (cryEl) cryEl.textContent = `${crystals} ◈`;

    const swapBtn = this.armoryEl.querySelector<HTMLButtonElement>('#shop-swap-btn');
    if (swapBtn) {
      swapBtn.textContent = tr.exchangeBtn(1, CRYSTAL_TO_JT_RATE);
      swapBtn.disabled = crystals < 1;
    }

    // Category tabs
    const catTabsEl = this.armoryEl.querySelector('#shop-cat-tabs')!;
    catTabsEl.innerHTML = CATEGORY_ORDER.map((cat) => {
      const count = WEAPON_CATALOG.filter((w) => w.category === cat).length;
      const active = cat === this.activeShopCat ? 'active' : '';
      return `<button type="button" class="settings-tab ${active}" data-shop-cat="${cat}">${CATEGORY_LABELS[cat][lang]} (${count})</button>`;
    }).join('');
    catTabsEl.querySelectorAll<HTMLButtonElement>('[data-shop-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.activeShopCat = btn.dataset.shopCat as WeaponCategory;
        const firstInCat = WEAPON_CATALOG.find((w) => w.category === this.activeShopCat);
        if (firstInCat) {
          this.selectedWeaponId = firstInCat.id;
          this.preview3d?.setWeapon(this.selectedWeaponId);
        }
        this.updateArmoryDynamic();
      });
    });

    // 2-Column weapon grid with white silhouettes + Tier badge (matches mockup)
    const listEl = this.armoryEl.querySelector('#shop-weapon-list')!;
    const guns = WEAPON_CATALOG.filter((w) => w.category === this.activeShopCat);
    listEl.innerHTML = guns
      .map((g) => {
        const owned = this.engine.saves.isWeaponOwned(g.id);
        const equipped = this.engine.saves.isWeaponEquipped(g.id);
        const active = g.id === this.selectedWeaponId ? 'active' : '';
        const statusCls = equipped ? 'eq' : owned ? 'owned' : '';
        const footRight = equipped ? 'SLOT' : owned ? tr.ownedTag : `${g.priceJt} ${tr.currencyJt}`;
        const sil = buildWeaponSilhouetteSvg(g);
        return `
          <button type="button" class="armory-wcard ${active}" data-arm-w="${g.id}">
            <div class="armory-wcard-top">
              <span class="armory-wcard-name">${g.shortName[lang]}</span>
              <span class="armory-tier-badge ${g.tier >= 4 ? 't4' : ''}">${tr.tierBadge(g.tier)}</span>
            </div>
            <div class="armory-wcard-sil">${sil}</div>
            <div class="armory-wcard-foot">
              <span class="armory-wcard-meta">${g.code}</span>
              <span class="armory-wcard-price ${statusCls}">${footRight}</span>
            </div>
          </button>
        `;
      })
      .join('');
    listEl.querySelectorAll<HTMLButtonElement>('[data-arm-w]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.selectedWeaponId = parseInt(btn.dataset.armW!, 10);
        this.preview3d?.setWeapon(this.selectedWeaponId);
        this.updateArmoryDynamic();
      });
    });

    // Detail panel with horizontal stat bars + right action column
    const wid = this.selectedWeaponId;
    const entry = getWeaponCatalogEntry(wid);
    const owned = this.engine.saves.isWeaponOwned(wid);
    const equipped = this.engine.saves.isWeaponEquipped(wid);
    const upgrades = this.engine.saves.getWeaponUpgrades(wid);
    const eff = getEffectiveWeaponStats(wid, upgrades, lang, this.engine.saves.getPlayerBonuses());
    const dmgTotal = Math.round(eff.damagePerPellet * eff.pellets);
    const dmgText = eff.pellets > 1 ? `${eff.damagePerPellet}×${eff.pellets}` : `${eff.damagePerPellet}`;
    const rpm = Math.round(60 / Math.max(0.05, eff.fireCooldown + eff.pumpDelay * 0.65));

    const dmgPct = Math.min(100, Math.round((dmgTotal / 180) * 100));
    const rpmPct = Math.min(100, Math.round((rpm / 950) * 100));
    const accPct = Math.max(18, Math.min(100, Math.round((1 - (eff.spreadPercent - 5) / 4.8) * 100)));
    const magPct = Math.min(100, Math.round((eff.magSize / 100) * 100));
    const relPct = Math.max(18, Math.min(100, Math.round((1 - eff.reloadTime / 4.2) * 100)));
    const penPct = Math.min(100, Math.round((eff.penetrationPower / 4.2) * 100));

    const ctaHtml = !owned
      ? `
        <button type="button" class="btn shop-btn-amber" id="shop-buy-jt" ${credits < entry.priceJt ? 'disabled' : ''}>
          ${tr.buyWithJt} ${entry.priceJt} ${tr.currencyJt}
        </button>
        <button type="button" class="btn shop-btn-cyan" id="shop-buy-cry" ${crystals < entry.crystalPrice ? 'disabled' : ''}>
          ${tr.buyWithCrystals} ${entry.crystalPrice} ◈
        </button>
      `
      : `
        <button type="button" class="btn ${equipped ? 'shop-btn-cyan muted' : 'shop-btn-cyan'}" id="shop-equip-btn">
          ${equipped ? tr.unequipSlot : tr.equipSlot} (${this.engine.saves.getEquippedSlots().length}/8)
        </button>
      `;

    const tracksHtml = owned
      ? UPGRADE_TRACKS.map((track) => {
          const lvTrack = upgrades[track];
          const isMax = lvTrack >= MAX_UPGRADE_LEVEL;
          const cost = getUpgradeCost(lvTrack);
          const canBuy = !isMax && credits >= cost;
          let pips = '';
          for (let i = 0; i < MAX_UPGRADE_LEVEL; i++) {
            pips += `<span class="armory-pip ${i < lvTrack ? 'filled' : ''}"></span>`;
          }
          const btnText = isMax
            ? tr.maxLevel
            : canBuy
            ? `${tr.buyUpgrade} · ${cost} ${tr.currencyJt}`
            : `${cost} ${tr.currencyJt}`;
          return `
            <div class="armory-track">
              <span class="armory-track-name">${this.getTrackLabel(track, tr)}</span>
              <span class="armory-pips">${pips}<span class="armory-lv-num">${lvTrack}/${MAX_UPGRADE_LEVEL}</span></span>
              <button
                type="button"
                class="armory-buy-btn ${isMax ? 'max' : ''}"
                data-arm-buy="${track}"
                title="${!isMax && !canBuy ? tr.notEnoughCredits : ''}"
                ${!canBuy ? 'disabled' : ''}
              >${btnText}</button>
            </div>
          `;
        }).join('')
      : `<div class="shop-desc-box">${entry.desc[lang]}</div>`;

    const detailEl = this.armoryEl.querySelector('#shop-detail-panel')!;
    detailEl.innerHTML = `
      <div class="armory-detail-head">
        <div>
          <div class="armory-detail-title">${entry.name[lang]}</div>
          <div class="shop-sub-code">${entry.code} · ${CATEGORY_LABELS[entry.category][lang]} · ${tr.tierBadge(entry.tier)}</div>
        </div>
        <span class="armory-detail-mode">${eff.hasOpticalScope ? 'OPTIC' : eff.isAuto ? 'AUTO' : eff.shellByShell ? 'PUMP' : 'SEMI'}</span>
      </div>
      <div class="shop-stats-split">
        <div class="shop-stat-bars">
          <div class="shop-stat-bar-row"><label>${tr.statDamage}</label><div class="shop-stat-bar-track"><div class="shop-stat-bar-fill" style="width:${dmgPct}%"></div></div><span>${dmgText}</span></div>
          <div class="shop-stat-bar-row"><label>${tr.statRpm}</label><div class="shop-stat-bar-track"><div class="shop-stat-bar-fill" style="width:${rpmPct}%"></div></div><span>${rpm}</span></div>
          <div class="shop-stat-bar-row"><label>${tr.statSpread}</label><div class="shop-stat-bar-track"><div class="shop-stat-bar-fill" style="width:${accPct}%"></div></div><span>${eff.spreadPercent.toFixed(1)}%</span></div>
          <div class="shop-stat-bar-row"><label>${tr.statMag}</label><div class="shop-stat-bar-track"><div class="shop-stat-bar-fill" style="width:${magPct}%"></div></div><span>${eff.magSize}</span></div>
          <div class="shop-stat-bar-row"><label>${tr.statReload}</label><div class="shop-stat-bar-track"><div class="shop-stat-bar-fill" style="width:${relPct}%"></div></div><span>${eff.reloadTime.toFixed(2)}s</span></div>
          <div class="shop-stat-bar-row"><label>${tr.statPen}</label><div class="shop-stat-bar-track"><div class="shop-stat-bar-fill" style="width:${penPct}%"></div></div><span>${eff.penetrationPower}</span></div>
        </div>
        <div class="shop-cta-col">
          ${ctaHtml}
        </div>
      </div>
      <div class="armory-tracks">${tracksHtml}</div>
    `;

    detailEl.querySelector('#shop-buy-jt')?.addEventListener('click', () => {
      if (this.engine.saves.buyWeapon(wid, 'jt')) {
        this.engine.refreshWeaponStats();
        this.engine.audio.unlock();
        this.engine.audio.playPickup();
        this.updateArmoryDynamic();
      }
    });
    detailEl.querySelector('#shop-buy-cry')?.addEventListener('click', () => {
      if (this.engine.saves.buyWeapon(wid, 'crystal')) {
        this.engine.refreshWeaponStats();
        this.engine.audio.unlock();
        this.engine.audio.playPickup();
        this.updateArmoryDynamic();
      }
    });
    detailEl.querySelector('#shop-equip-btn')?.addEventListener('click', () => {
      this.playUiClick();
      if (this.engine.saves.toggleEquipWeapon(wid)) {
        this.engine.refreshWeaponStats();
        this.updateArmoryDynamic();
      }
    });
    detailEl.querySelectorAll<HTMLButtonElement>('[data-arm-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const track = btn.dataset.armBuy as UpgradeTrack;
        const lvTrack = this.engine.saves.getWeaponUpgrades(wid)[track];
        const cost = getUpgradeCost(lvTrack);
        if (cost <= 0) return;
        const ok = this.engine.saves.upgradeWeaponStat(wid, track, cost);
        if (ok) {
          this.engine.refreshWeaponStats();
          this.engine.audio.unlock();
          this.engine.audio.playPickup();
          this.updateArmoryDynamic();
        }
      });
    });

    // Bottom 8-slot loadout strip
    const slots = this.engine.saves.getEquippedSlots();
    const loadoutEl = this.armoryEl.querySelector('#shop-loadout-bar')!;
    const slotsHtml = Array.from({ length: 8 }, (_, idx) => {
      const slotWid = slots[idx];
      if (slotWid === undefined) {
        return `<div class="shop-slot empty"><span>${idx + 1}</span><b>—</b></div>`;
      }
      const g = getWeaponCatalogEntry(slotWid);
      const sel = slotWid === wid ? 'active' : '';
      return `
        <button type="button" class="shop-slot ${sel}" data-slot-wid="${slotWid}">
          <span>${idx + 1}</span>
          <b>${g.shortName[lang]}</b>
        </button>
      `;
    }).join('');
    loadoutEl.innerHTML = `<div class="shop-loadout-title">${tr.inSlotsLabel}</div><div class="shop-slots-row">${slotsHtml}</div>`;
    loadoutEl.querySelectorAll<HTMLButtonElement>('[data-slot-wid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        const id = parseInt(btn.dataset.slotWid!, 10);
        this.selectedWeaponId = id;
        this.activeShopCat = getWeaponCatalogEntry(id).category;
        this.preview3d?.setWeapon(id);
        this.updateArmoryDynamic();
      });
    });
  }

  // ==================== SURVIVOR CAMP & SQUAD MODAL ====================

  private openCampModal(): void {
    if (this.editor.isOpen()) return;
    this.campOpen = true;
    this.renderCampModal();
    this.campEl.style.display = 'flex';
    this.syncOverlayBlock();
  }

  private closeCampModal(): void {
    this.campOpen = false;
    this.campEl.style.display = 'none';
    this.syncOverlayBlock();
    this.renderMainMenu();
  }

  private renderCampModal(): void {
    const lang = this.engine.settings.get().language;
    const tr = getTranslations(lang);
    const camp = this.engine.saves.getCampState();
    const credits = this.engine.saves.getCredits();
    const crystals = this.engine.saves.getCrystals();
    const supplies = this.engine.saves.getAvailableSupplies();
    const hasSupplies = supplies.jt > 0 || supplies.crystals > 0;
    const compStates = this.engine.saves.getCompanionStates();
    const deployedCount = this.engine.saves.getDeployedCompanions().length;

    const moduleDefs: Array<{
      key: CampModuleKey;
      name: { ru: string; en: string };
      desc: (lv: number) => string;
    }> = [
      {
        key: 'walls',
        name: { ru: 'Частокол и баррикады', en: 'Palisade & Barricades' },
        desc: (lv) =>
          lang === 'en'
            ? `Camp fortification Lv.${lv}/${CAMP_MAX_LEVEL} · Turret armor +${lv * 18}%`
            : `Укрепление периметра ур.${lv}/${CAMP_MAX_LEVEL} · Броня баз +${lv * 18}%`,
      },
      {
        key: 'turrets',
        name: { ru: 'Сторожевые турели', en: 'Sentinel Turrets' },
        desc: (lv) =>
          lang === 'en'
            ? `Active turrets: ${Math.min(4, Math.max(1, lv))} · Auto-fire +${lv * 15}% DMG`
            : `Активно турелей: ${Math.min(4, Math.max(1, lv))} · Урон +${lv * 15}%`,
      },
      {
        key: 'workbench',
        name: { ru: 'Оружейный верстак', en: 'Field Workbench' },
        desc: (lv) =>
          lang === 'en'
            ? `Global weapon bonus: +${(lv - 1) * 3}% DMG & reload speed`
            : `Бонус всем стволам: +${(lv - 1) * 3}% урон и перезарядка`,
      },
      {
        key: 'medbay',
        name: { ru: 'Полевой медпункт', en: 'Refuge Medbay' },
        desc: (lv) =>
          lang === 'en'
            ? `Max HP +${(lv - 1) * 10} · Post-wave recovery`
            : `Макс. HP +${(lv - 1) * 10} · Восстановление в лагере`,
      },
      {
        key: 'generator',
        name: { ru: 'Дизель-генератор', en: 'Supply Generator' },
        desc: (lv) =>
          lang === 'en'
            ? `Passive tokens & crystal yield ×${(1 + (lv - 1) * 0.45).toFixed(2)}`
            : `Добыча припасов убежища ×${(1 + (lv - 1) * 0.45).toFixed(2)}`,
      },
    ];

    const modulesHtml = moduleDefs
      .map((m) => {
        const curLv = camp[m.key];
        const isMax = curLv >= CAMP_MAX_LEVEL;
        const cost = this.engine.saves.getCampUpgradeCost(m.key, curLv);
        const canAfford = !isMax && credits >= cost.jt && crystals >= cost.crystals;
        let pips = '';
        for (let i = 0; i < CAMP_MAX_LEVEL; i++) {
          pips += `<span class="armory-pip ${i < curLv ? 'filled' : ''}"></span>`;
        }
        return `
          <div class="camp-mod-card">
            <div>
              <div class="camp-mod-head">
                <span>${m.name[lang]}</span>
                <span class="armory-pips">${pips}</span>
              </div>
              <div class="camp-mod-desc">${m.desc(curLv)}</div>
            </div>
            <button type="button" class="armory-buy-btn ${isMax ? 'max' : ''}" data-camp-upg="${m.key}" ${!canAfford ? 'disabled' : ''}>
              ${isMax ? tr.maxLevel : `${tr.buyUpgrade} · ${cost.jt} ${tr.currencyJt} + ${cost.crystals} ◈`}
            </button>
          </div>
        `;
      })
      .join('');

    const squadHtml = COMPANION_CATALOG.map((c) => {
      const st = compStates.find((x) => x.id === c.id)!;
      const canToggle = st.recruited && (st.deployed || deployedCount < MAX_DEPLOYED_COMPANIONS);
      const statusBtn = !st.recruited
        ? `<span class="armory-wcard-meta">${tr.notRecruitedTag} (${lang === 'en' ? `Zone 0${c.unlockZone}` : `Зона 0${c.unlockZone}`})</span>`
        : `<button type="button" class="armory-buy-btn ${st.deployed ? 'max' : ''}" data-comp-toggle="${c.id}" ${!canToggle ? 'disabled' : ''}>
             ${st.deployed ? tr.deployedTag : `${tr.deployBtn} (${tr.stationedTag})`}
           </button>`;
      return `
        <div class="companion-card ${st.recruited ? '' : 'locked'}" style="border-left-color:${c.accentColor}">
          <div>
            <div class="companion-head">
              <span class="companion-name">${c.name[lang]}</span>
              <span class="companion-role">${c.title[lang]}</span>
            </div>
            <div class="camp-mod-desc">${c.bonusDesc[lang]}</div>
            ${st.recruited ? `<div class="armory-wcard-meta" style="margin-top:4px">${tr.levelLabel} ${st.level} · ${tr.statKills}: ${st.kills}</div>` : ''}
          </div>
          ${statusBtn}
        </div>
      `;
    }).join('');

    this.campEl.innerHTML = `
      <div class="modal-card camp-card">
        <div class="modal-header">
          <span class="modal-title">${tr.campModalTitle}</span>
          <div class="armory-header-right">
            <div class="credits-pill inline"><span>${tr.creditsLabel}</span><b>${credits} ${tr.currencyJt}</b></div>
            <div class="credits-pill inline crystal"><span>${tr.crystalsLabel}</span><b>${crystals} ◈</b></div>
            <button class="hud-icon-btn" id="camp-close" type="button">${tr.close}</button>
          </div>
        </div>
        <div class="camp-scroll">
          <div class="camp-top-banner">
            <div>
              <div style="font-family:var(--display);font-size:17px;color:#edf2f6">${lang === 'en' ? `Refuge Defense Victories: ${camp.defenseWins}` : `Успешных оборон лагеря: ${camp.defenseWins}`}</div>
              <div class="camp-mod-desc">${lang === 'en' ? 'Stationed companions generate tokens & crystals passively between runs.' : 'Оставшиеся в убежище спутники добывают жетоны и кристаллы между вылазками.'}</div>
            </div>
            <div class="camp-banner-actions">
              <button type="button" class="btn" id="camp-claim-btn" ${!hasSupplies ? 'disabled' : ''}>
                ${hasSupplies ? tr.claimSuppliesBtn(supplies.jt, supplies.crystals) : tr.suppliesEmptyBtn}
              </button>
              <button type="button" class="btn primary" id="camp-defense-btn">
                ${tr.campDefenseLaunch}
              </button>
            </div>
          </div>

          <div class="camp-section-title">${lang === 'en' ? 'BASE FORTIFICATIONS & MODULES' : 'ПОСТРОЙКИ И ОБОРОНА ЛАГЕРЯ'}</div>
          <div class="camp-modules-grid">${modulesHtml}</div>

          <div class="camp-section-title">${tr.squadSectionTitle} (${deployedCount}/${MAX_DEPLOYED_COMPANIONS})</div>
          <div class="squad-grid">${squadHtml}</div>
        </div>
      </div>
    `;

    this.campEl.querySelector('#camp-close')!.addEventListener('click', () => {
      this.playUiClick();
      this.closeCampModal();
    });
    this.campEl.querySelector('#camp-claim-btn')?.addEventListener('click', () => {
      const gained = this.engine.saves.claimCampSupplies();
      if (gained.jt > 0 || gained.crystals > 0) {
        this.engine.audio.unlock();
        this.engine.audio.playPickup();
        this.renderCampModal();
      }
    });
    this.campEl.querySelector('#camp-defense-btn')!.addEventListener('click', () => {
      this.playUiClick();
      this.closeCampModal();
      this.engine.startCampDefense();
    });
    this.campEl.querySelectorAll<HTMLButtonElement>('[data-camp-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mod = btn.dataset.campUpg as CampModuleKey;
        if (this.engine.saves.upgradeCampModule(mod)) {
          this.engine.audio.unlock();
          this.engine.audio.playPickup();
          this.engine.refreshWeaponStats();
          this.renderCampModal();
        }
      });
    });
    this.campEl.querySelectorAll<HTMLButtonElement>('[data-comp-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.compToggle as (typeof COMPANION_CATALOG)[number]['id'];
        this.playUiClick();
        if (this.engine.saves.toggleDeployCompanion(cid)) {
          this.renderCampModal();
        }
      });
    });
  }

  // ==================== SURVIVAL ZONES MAP MODAL ====================

  private openZonesModal(): void {
    if (this.editor.isOpen()) return;
    this.zonesOpen = true;
    this.renderZonesModal();
    this.zonesEl.style.display = 'flex';
    this.syncOverlayBlock();
  }

  private closeZonesModal(): void {
    this.zonesOpen = false;
    this.zonesEl.style.display = 'none';
    this.syncOverlayBlock();
    this.renderMainMenu();
  }

  private renderZonesModal(): void {
    const lang = this.engine.settings.get().language;
    const tr = getTranslations(lang);
    const save = this.engine.saves.getData();
    const playerLv = this.engine.saves.getLevel();

    const cardsHtml = SURVIVAL_ZONES.map((z) => {
      const unlocked = this.engine.saves.isStageUnlocked(z.id);
      const selected = z.id === this.selectedStageId;
      const recLv = z.recommendedLevel ?? 1;
      const isHard = playerLv < recLv;
      const rec = save.stages[z.id];
      const recLine = rec?.completed && rec.bestTimeSec !== null
        ? `<div class="armory-wcard-meta" style="color:var(--green)">✓ ${formatTime(rec.bestTimeSec)} · ${rec.bestKills} ${tr.statKills}</div>`
        : !unlocked && z.unlockHint
        ? `<div class="armory-wcard-meta" style="color:#ff9c94">${z.unlockHint[lang]}</div>`
        : `<div class="armory-wcard-meta">${z.goalSummary[lang]}</div>`;

      return `
        <div class="zone-card ${selected ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
          <div>
            <div class="zone-head">
              <span class="zone-code">${z.code}</span>
              <span class="zone-rec-badge ${isHard ? 'hard' : ''}">${tr.levelLabel} ${recLv}+</span>
            </div>
            <div class="zone-title">${z.name[lang]}</div>
            <div class="zone-sub">${z.subtitle[lang]}</div>
            <div style="margin-top:6px">${recLine}</div>
          </div>
          <button type="button" class="btn ${selected ? 'primary' : ''}" style="padding:8px 12px;font-size:13px;justify-content:center" data-zone-go="${z.id}" ${!unlocked ? 'disabled' : ''}>
            ${unlocked ? tr.play : tr.opLockedHint}
          </button>
        </div>
      `;
    }).join('');

    this.zonesEl.innerHTML = `
      <div class="modal-card zones-card">
        <div class="modal-header">
          <span class="modal-title">${tr.zonesModalTitle}</span>
          <div class="armory-header-right">
            <div class="credits-pill inline"><span>${tr.levelLabel}</span><b>${playerLv}</b></div>
            <button class="hud-icon-btn" id="zones-close" type="button">${tr.close}</button>
          </div>
        </div>
        <div class="zones-scroll">
          <div class="zones-grid">${cardsHtml}</div>
        </div>
      </div>
    `;

    this.zonesEl.querySelector('#zones-close')!.addEventListener('click', () => {
      this.playUiClick();
      this.closeZonesModal();
    });
    this.zonesEl.querySelectorAll<HTMLButtonElement>('[data-zone-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zid = parseInt(btn.dataset.zoneGo!, 10);
        if (!this.engine.saves.isStageUnlocked(zid)) return;
        this.playUiClick();
        this.selectedStageId = zid;
        this.engine.saves.setLastStage(zid);
        this.closeZonesModal();
        this.engine.startStage(zid);
      });
    });
  }

  private openAdBoostModal(context: 'victory' | 'shop'): void {
    if (this.adOpen) return;
    const tr = getTranslations(this.engine.settings.get().language);
    this.adOpen = true;
    this.adEl.style.display = 'flex';
    this.syncOverlayBlock();

    const durationMs = 2800;
    const started = performance.now();

    this.adEl.innerHTML = `
      <div class="modal-card ad-modal-card">
        <div class="brand-tag">${tr.adModalTitle}</div>
        <h3 class="ad-modal-heading">${tr.adModalBody}</h3>
        <div class="ad-progress-track"><div class="ad-progress-fill" id="ad-fill" style="width:0%"></div></div>
        <div class="ad-countdown" id="ad-countdown">3s</div>
      </div>
    `;

    const fillEl = this.adEl.querySelector<HTMLElement>('#ad-fill');
    const countEl = this.adEl.querySelector<HTMLElement>('#ad-countdown');

    if (this.adIntervalId !== null) window.clearInterval(this.adIntervalId);
    this.adIntervalId = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (countEl) {
        const rem = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
        countEl.textContent = rem > 0 ? `${rem}s` : tr.adClaimedTag;
      }
      if (elapsed >= durationMs) {
        if (this.adIntervalId !== null) {
          window.clearInterval(this.adIntervalId);
          this.adIntervalId = null;
        }
        if (context === 'victory') {
          this.engine.claimVictoryAdBonus();
        } else {
          this.engine.claimShopAdBonus();
        }
        this.adOpen = false;
        this.adEl.style.display = 'none';
        this.syncOverlayBlock();
        if (this.armoryOpen) this.updateArmoryDynamic();
        if (this.victoryEl.style.display === 'flex' && this.lastHud) {
          this.renderVictory(this.lastHud);
        }
        this.renderMainMenu();
      }
    }, 60);
  }

  private openStoryModal(): void {
    if (this.editor.isOpen()) return;
    this.storyOpen = true;
    this.renderStoryModal();
    this.storyEl.style.display = 'flex';
    this.syncOverlayBlock();
  }

  private closeStoryModal(): void {
    this.storyOpen = false;
    this.storyEl.style.display = 'none';
    this.syncOverlayBlock();
  }

  private renderStoryModal(): void {
    const lang = this.engine.settings.get().language;
    const tr = getTranslations(lang);
    const isRaid = this.storyTab === 'raid';

    const dossierText = isRaid
      ? lang === 'en'
        ? 'Acts I–II — Refuge Camp «North-4», Opytnaya Shallow Mine & Staroe Abandoned Village. Scavenge caches, mine crystals, and rescue Vector & Doc.'
        : 'Акты I–II — Убежище «Север-4», верхняя шахта «Опытная» и заброшенный посёлок «Старое». Ищите тайники с оружием, кристаллы и спасайте Вектора и Дока.'
      : lang === 'en'
        ? 'Acts III–IV — Krasnaya Ruin Soviet Apartment City, Deep Black Seam 400m with Stalkers & Tyrants, and Snow Mountain Citadel Visota.'
        : 'Акты III–IV — Панельный город «Красные Руины», глубокая шахта «Чёрный Пласт 400м» с Тиранами и заснеженная горная цитадель «Высота».';

    const scenes = Object.values(CUTSCENES).filter((c) => c.side === this.storyTab);
    const sceneCards = scenes
      .map(
        (c) => `
          <div class="cutscene-card">
            <span class="cutscene-card-chapter">${c.chapter[lang]}</span>
            <span class="cutscene-card-title">${c.title[lang]}</span>
            <button type="button" class="armory-buy-btn" data-play-cs="${c.id}">${tr.playCutscene}</button>
          </div>
        `
      )
      .join('');

    this.storyEl.innerHTML = `
      <div class="modal-card story-card">
        <div class="modal-header">
          <span class="modal-title">${tr.storyTitle}</span>
          <button class="hud-icon-btn" id="sty-close" type="button">${tr.close}</button>
        </div>
        <div class="story-tabs">
          <button type="button" class="settings-tab ${isRaid ? 'active' : ''}" data-sty-tab="raid">${tr.storyRaidTab}</button>
          <button type="button" class="settings-tab ${!isRaid ? 'active' : ''}" data-sty-tab="specops">${tr.storySpecopsTab}</button>
        </div>
        <div class="story-body">
          <div class="story-dossier-box ${isRaid ? '' : 'offices-side'}">${dossierText}</div>
          <div class="cutscene-list">${sceneCards}</div>
        </div>
      </div>
    `;

    this.storyEl.querySelector('#sty-close')!.addEventListener('click', () => {
      this.playUiClick();
      this.closeStoryModal();
    });
    this.storyEl.querySelectorAll<HTMLButtonElement>('[data-sty-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.storyTab = btn.dataset.styTab as 'raid' | 'specops';
        this.renderStoryModal();
      });
    });
    this.storyEl.querySelectorAll<HTMLButtonElement>('[data-play-cs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        const csId = btn.dataset.playCs!;
        this.closeStoryModal();
        this.engine.playCutscene(csId);
      });
    });
  }

  private renderCutsceneOverlay(cs: CutsceneStateView | null): void {
    if (!cs || !cs.active) {
      if (this.cutsceneEl.style.display !== 'none') {
        this.cutsceneEl.style.display = 'none';
      }
      return;
    }
    const tr = getTranslations(this.engine.settings.get().language);
    this.cutsceneEl.style.display = 'flex';
    const pct = Math.round(((cs.shotIndex + cs.progress) / Math.max(1, cs.shotCount)) * 100);
    this.cutsceneEl.innerHTML = `
      <div class="cs-bar top">
        <div>
          <div class="cs-chapter">${cs.chapter}</div>
          <div class="cs-title">${cs.title}</div>
        </div>
        <button class="cs-skip-btn" id="cs-skip" type="button">${tr.skipCutscene}</button>
      </div>
      <div class="cs-bar bottom">
        <div class="cs-speaker">${cs.speaker}</div>
        <div class="cs-text">${cs.text}</div>
        <div class="cs-progress-track"><div class="cs-progress-fill" style="width:${pct}%"></div></div>
      </div>
    `;
    this.cutsceneEl.querySelector('#cs-skip')?.addEventListener('click', () => {
      this.playUiClick();
      this.engine.skipCutscene();
    });
  }

  private refreshCrosshairPreview(): void {
    const preview = this.settingsEl.querySelector<HTMLElement>('#ch-preview-reticle');
    if (preview) {
      this.applyCrosshairDom(preview, this.engine.settings.get().crosshair);
    }
  }

  private renderSettingsModal(): void {
    const s = this.engine.settings.get();
    const tr = getTranslations(s.language);
    const ch = s.crosshair;

    const tabs: Array<{ id: SettingsTab; label: string }> = [
      { id: 'graphics', label: tr.tabGraphics },
      { id: 'crosshair', label: tr.tabCrosshair },
      { id: 'controls', label: tr.tabControls },
      { id: 'audio', label: tr.tabAudio },
      { id: 'game', label: tr.tabGame },
    ];

    const seg = <T extends string | number>(
      attr: string,
      options: Array<{ v: T; label: string }>,
      current: T
    ) =>
      `<div class="seg-group">${options
        .map(
          (o) =>
            `<button type="button" class="seg-btn ${o.v === current ? 'active' : ''}" data-${attr}="${o.v}">${o.label}</button>`
        )
        .join('')}</div>`;

    const toggle = (id: string, checked: boolean) =>
      `<button type="button" class="toggle-btn ${checked ? 'active' : ''}" id="${id}">${checked ? tr.on : tr.off}</button>`;

    let bodyHtml = '';

    if (this.activeTab === 'graphics') {
      const presetBadge = s.preset === 'custom' ? `<span class="preset-custom-tag">${tr.presetCustom}</span>` : '';
      bodyHtml = `
        <div class="setting-row stack">
          <div class="setting-label-row"><span>${tr.presetLabel}</span>${presetBadge}</div>
          ${seg<GraphicsPreset>(
            'preset',
            [
              { v: 'low', label: tr.presetLow },
              { v: 'medium', label: tr.presetMedium },
              { v: 'high', label: tr.presetHigh },
              { v: 'ultra', label: tr.presetUltra },
            ],
            s.preset
          )}
        </div>
        <div class="setting-row">
          <span>${tr.pixelRatioLabel} <b id="v-dpr">${Math.round(s.pixelRatioScale * 100)}%</b></span>
          <input type="range" id="s-dpr" min="0.55" max="1.0" step="0.05" value="${s.pixelRatioScale}" />
        </div>
        <div class="setting-row stack">
          <span>${tr.shadowsLabel}</span>
          ${seg<ShadowQuality>(
            'shadow',
            [
              { v: 'off', label: tr.shadowOff },
              { v: 'low', label: tr.shadowLow },
              { v: 'medium', label: tr.shadowMed },
              { v: 'high', label: tr.shadowHigh },
            ],
            s.shadowQuality
          )}
        </div>
        <div class="setting-row stack">
          <span>${tr.weatherDensityLabel}</span>
          ${seg<WeatherDensity>(
            'weather',
            [
              { v: 0.25, label: '25%' },
              { v: 0.5, label: '50%' },
              { v: 0.75, label: '75%' },
              { v: 1.0, label: '100%' },
            ],
            s.weatherDensity
          )}
        </div>
        <div class="setting-row stack">
          <span>${tr.decalLimitLabel}</span>
          ${seg<DecalLimit>(
            'decal',
            [
              { v: 'low', label: tr.decalLow },
              { v: 'medium', label: tr.decalMed },
              { v: 'high', label: tr.decalHigh },
              { v: 'ultra', label: tr.decalUltra },
            ],
            s.decalLimit
          )}
        </div>
      `;
    } else if (this.activeTab === 'crosshair') {
      const swatchesHtml = CROSSHAIR_SWATCHES.map(
        (hex) =>
          `<button type="button" class="ch-swatch ${ch.color.toLowerCase() === hex ? 'active' : ''}" data-ch-color="${hex}" aria-label="${hex}" style="background:${hex}"></button>`
      ).join('');
      bodyHtml = `
        <div class="ch-preview-box">
          <div class="ch-preview-label">${tr.chPreviewLabel}</div>
          <div class="ch-preview-reticle" id="ch-preview-reticle">
            <div class="ch-dot"></div>
            <div class="ch-line" data-dir="t"></div>
            <div class="ch-line" data-dir="b"></div>
            <div class="ch-line" data-dir="l"></div>
            <div class="ch-line" data-dir="r"></div>
          </div>
        </div>
        <div class="setting-row">
          <span>${tr.chColorLabel}</span>
          <div class="ch-swatches">
            ${swatchesHtml}
            <input type="color" class="ch-color-input" id="s-ch-color" value="${ch.color}" />
          </div>
        </div>
        <div class="setting-row">
          <span>${tr.chThicknessLabel} <b id="v-ch-thick">${ch.thickness} px</b></span>
          <input type="range" id="s-ch-thick" min="1" max="6" step="1" value="${ch.thickness}" />
        </div>
        <div class="setting-row">
          <span>${tr.chLengthLabel} <b id="v-ch-len">${ch.length} px</b></span>
          <input type="range" id="s-ch-len" min="3" max="22" step="1" value="${ch.length}" />
        </div>
        <div class="setting-row">
          <span>${tr.chGapLabel} <b id="v-ch-gap">${ch.gap} px</b></span>
          <input type="range" id="s-ch-gap" min="2" max="16" step="1" value="${ch.gap}" />
        </div>
        <div class="setting-row">
          <span>${tr.chOpacityLabel} <b id="v-ch-op">${Math.round(ch.opacity * 100)}%</b></span>
          <input type="range" id="s-ch-op" min="0.25" max="1.0" step="0.05" value="${ch.opacity}" />
        </div>
        <div class="setting-row">
          <span>${tr.chDotLabel}</span>
          ${toggle('s-ch-dot', ch.dot)}
        </div>
        <div class="setting-row">
          <span>${tr.chDotSizeLabel} <b id="v-ch-dotsz">${ch.dotSize} px</b></span>
          <input type="range" id="s-ch-dotsz" min="2" max="8" step="1" value="${ch.dotSize}" />
        </div>
        <div class="setting-row">
          <span>${tr.chOutlineLabel}</span>
          ${toggle('s-ch-outline', ch.outline)}
        </div>
        <div class="setting-row">
          <span>${tr.chDynamicLabel}</span>
          ${toggle('s-ch-dynamic', ch.dynamic)}
        </div>
        <div class="setting-cta-wrap">
          <button type="button" class="btn" style="width:100%;justify-content:center" id="s-ch-reset">${tr.chResetBtn}</button>
        </div>
      `;
    } else if (this.activeTab === 'controls') {
      bodyHtml = `
        <div class="setting-row">
          <span>${tr.fovLabel} <b id="v-fov">${s.fov}°</b></span>
          <input type="range" id="s-fov" min="65" max="95" step="1" value="${s.fov}" />
        </div>
        <div class="setting-row">
          <span>${tr.lookSensLabel} <b id="v-look">${s.lookSensitivity.toFixed(1)}</b></span>
          <input type="range" id="s-look" min="0.3" max="2.5" step="0.1" value="${s.lookSensitivity}" />
        </div>
        <div class="setting-row">
          <span>${tr.adsSensLabel} <b id="v-ads">${s.adsSensitivity.toFixed(1)}</b></span>
          <input type="range" id="s-ads" min="0.2" max="2.0" step="0.1" value="${s.adsSensitivity}" />
        </div>
        <div class="setting-row">
          <span>${tr.headBobLabel} <b id="v-bob">${Math.round(s.headBob * 100)}%</b></span>
          <input type="range" id="s-bob" min="0" max="1" step="0.05" value="${s.headBob}" />
        </div>
        <div class="setting-row">
          <span>${tr.invertYLabel}</span>
          ${toggle('s-inverty', s.invertY)}
        </div>
        <div class="setting-row">
          <span>${tr.aimAssistLabel}</span>
          ${toggle('s-assist', s.aimAssist)}
        </div>
        <div class="setting-row">
          <span>${tr.showTouchDeskLabel}</span>
          ${toggle('s-touchdesk', s.showTouchOnDesktop)}
        </div>
        <div class="setting-cta-wrap">
          <button type="button" class="btn primary edit-hud-btn" id="s-edit-hud">
            <span>${tr.editHudBtn}</span>
            <span class="btn-meta">HUD</span>
          </button>
        </div>
      `;
    } else if (this.activeTab === 'audio') {
      bodyHtml = `
        <div class="setting-row">
          <span>${tr.masterVolLabel} <b id="v-master">${Math.round(s.masterVolume * 100)}%</b></span>
          <input type="range" id="s-master" min="0" max="1" step="0.05" value="${s.masterVolume}" />
        </div>
        <div class="setting-row">
          <span>${tr.sfxVolLabel} <b id="v-sfx">${Math.round(s.sfxVolume * 100)}%</b></span>
          <input type="range" id="s-sfx" min="0" max="1" step="0.05" value="${s.sfxVolume}" />
        </div>
        <div class="setting-row">
          <span>${tr.ambienceVolLabel} <b id="v-amb">${Math.round(s.ambienceVolume * 100)}%</b></span>
          <input type="range" id="s-amb" min="0" max="1" step="0.05" value="${s.ambienceVolume}" />
        </div>
        <div class="setting-row">
          <span>${tr.uiVolLabel} <b id="v-ui">${Math.round(s.uiVolume * 100)}%</b></span>
          <input type="range" id="s-ui" min="0" max="1" step="0.05" value="${s.uiVolume}" />
        </div>
      `;
    } else {
      const devActive = this.engine.saves.isDevMode();
      const statusMsg = this.devFeedback
        ? `<div class="dev-code-status ${this.devFeedback.ok ? 'ok' : 'err'}" id="s-dev-status">${this.devFeedback.text}</div>`
        : devActive
        ? `<div class="dev-code-status ok" id="s-dev-status">${tr.devCodeActive}</div>`
        : `<div class="dev-code-status" id="s-dev-status"></div>`;

      bodyHtml = `
        <div class="setting-row stack">
          <span>${tr.languageLabel}</span>
          ${seg<Language>(
            'lang',
            [
              { v: 'ru', label: 'RU · Русский' },
              { v: 'en', label: 'EN · English' },
            ],
            s.language
          )}
        </div>
        <div class="setting-row stack">
          <span>${tr.fpsLimitLabel}</span>
          ${seg<FpsLimit>(
            'fpslimit',
            [
              { v: 30, label: '30' },
              { v: 60, label: '60' },
              { v: 90, label: '90' },
              { v: 120, label: '120' },
              { v: 144, label: '144' },
              { v: 0, label: tr.fpsAuto },
            ],
            s.fpsLimit
          )}
        </div>
        <div class="setting-row stack">
          <span>${tr.fpsOverlayLabel}</span>
          ${seg<FpsOverlayMode>(
            'fpsov',
            [
              { v: 'off', label: tr.fpsOff },
              { v: 'fps', label: tr.fpsOnly },
              { v: 'fps_ms', label: tr.fpsAndMs },
            ],
            s.fpsOverlay
          )}
        </div>
        <div class="setting-row stack dev-code-block">
          <label for="s-dev-code" class="setting-label-row">
            <span>${tr.devCodeTitle}</span>
            <span class="dev-code-hint">${tr.devCodeHint}</span>
          </label>
          <div class="dev-code-row">
            <input
              type="text"
              id="s-dev-code"
              class="dev-code-input"
              inputmode="numeric"
              maxlength="4"
              autocomplete="off"
              placeholder="${tr.devCodePlaceholder}"
              value=""
            />
            <button type="button" class="seg-btn dev-apply-btn" id="s-dev-apply">${tr.devCodeApply}</button>
            ${devActive ? `<button type="button" class="seg-btn dev-reset-btn" id="s-dev-reset">${tr.devCodeReset}</button>` : ''}
          </div>
          ${statusMsg}
        </div>
        <div class="setting-cta-wrap">
          <button type="button" class="btn danger" style="width:100%;justify-content:center" id="s-reset-all">${tr.resetSettingsBtn}</button>
        </div>
      `;
    }

    this.settingsEl.innerHTML = `
      <div class="modal-card settings-card">
        <div class="modal-header">
          <span class="modal-title">${tr.settingsTitle}</span>
          <button class="hud-icon-btn settings-done-btn" id="set-close" type="button">${tr.done}</button>
        </div>
        <div class="settings-tabs">
          ${tabs
            .map(
              (tb) =>
                `<button type="button" class="settings-tab ${tb.id === this.activeTab ? 'active' : ''}" data-tab="${tb.id}">${tb.label}</button>`
            )
            .join('')}
        </div>
        <div class="settings-body">${bodyHtml}</div>
      </div>
    `;

    this.refreshCrosshairPreview();

    this.settingsEl.querySelector('#set-close')!.addEventListener('click', () => {
      this.playUiClick();
      this.closeSettings();
    });

    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.activeTab = btn.dataset.tab as SettingsTab;
        this.renderSettingsModal();
      });
    });

    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.applyPreset(btn.dataset.preset as Exclude<GraphicsPreset, 'custom'>);
      });
    });
    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-shadow]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.update({ shadowQuality: btn.dataset.shadow as ShadowQuality });
      });
    });
    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.update({ weatherDensity: parseFloat(btn.dataset.weather!) as WeatherDensity });
      });
    });
    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-decal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.update({ decalLimit: btn.dataset.decal as DecalLimit });
      });
    });
    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.update({ language: btn.dataset.lang as Language });
      });
    });
    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-fpslimit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.update({ fpsLimit: parseInt(btn.dataset.fpslimit!, 10) as FpsLimit });
      });
    });
    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-fpsov]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.update({ fpsOverlay: btn.dataset.fpsov as FpsOverlayMode });
      });
    });

    this.settingsEl.querySelectorAll<HTMLButtonElement>('[data-ch-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playUiClick();
        this.engine.settings.updateCrosshair({ color: btn.dataset.chColor! });
      });
    });
    const chColorPicker = this.settingsEl.querySelector<HTMLInputElement>('#s-ch-color');
    chColorPicker?.addEventListener('input', () => {
      this.suppressModalRebuild = true;
      try {
        this.engine.settings.updateCrosshair({ color: chColorPicker.value });
      } finally {
        this.suppressModalRebuild = false;
      }
      this.refreshCrosshairPreview();
    });

    const bindToggle = (id: string, cb: () => void) => {
      const el = this.settingsEl.querySelector(id);
      el?.addEventListener('click', () => {
        this.playUiClick();
        cb();
      });
    };
    bindToggle('#s-ch-dot', () => this.engine.settings.updateCrosshair({ dot: !ch.dot }));
    bindToggle('#s-ch-outline', () => this.engine.settings.updateCrosshair({ outline: !ch.outline }));
    bindToggle('#s-ch-dynamic', () => this.engine.settings.updateCrosshair({ dynamic: !ch.dynamic }));
    bindToggle('#s-ch-reset', () => this.engine.settings.resetCrosshair());
    bindToggle('#s-inverty', () => this.engine.settings.update({ invertY: !s.invertY }));
    bindToggle('#s-assist', () => this.engine.settings.update({ aimAssist: !s.aimAssist }));
    bindToggle('#s-touchdesk', () => this.engine.settings.update({ showTouchOnDesktop: !s.showTouchOnDesktop }));
    bindToggle('#s-edit-hud', () => this.openHudEditor());
    bindToggle('#s-reset-all', () => this.engine.settings.resetAll());

    const bindRange = (id: string, valId: string, fmt: (v: number) => string, apply: (v: number) => void) => {
      const input = this.settingsEl.querySelector(id) as HTMLInputElement | null;
      const valEl = this.settingsEl.querySelector(valId);
      if (!input) return;
      input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        if (valEl) valEl.textContent = fmt(v);
        this.suppressModalRebuild = true;
        try {
          apply(v);
        } finally {
          this.suppressModalRebuild = false;
        }
        this.refreshCrosshairPreview();
        if (this.engine.settings.get().preset === 'custom') {
          this.settingsEl.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('active'));
          const labelRow = this.settingsEl.querySelector('.setting-label-row');
          if (labelRow && !labelRow.querySelector('.preset-custom-tag')) {
            const tag = document.createElement('span');
            tag.className = 'preset-custom-tag';
            tag.textContent = getTranslations(this.engine.settings.get().language).presetCustom;
            labelRow.appendChild(tag);
          }
        }
      });
    };

    bindRange('#s-dpr', '#v-dpr', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.update({ pixelRatioScale: v }));
    bindRange('#s-ch-thick', '#v-ch-thick', (v) => `${Math.round(v)} px`, (v) => this.engine.settings.updateCrosshair({ thickness: v }));
    bindRange('#s-ch-len', '#v-ch-len', (v) => `${Math.round(v)} px`, (v) => this.engine.settings.updateCrosshair({ length: v }));
    bindRange('#s-ch-gap', '#v-ch-gap', (v) => `${Math.round(v)} px`, (v) => this.engine.settings.updateCrosshair({ gap: v }));
    bindRange('#s-ch-op', '#v-ch-op', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.updateCrosshair({ opacity: v }));
    bindRange('#s-ch-dotsz', '#v-ch-dotsz', (v) => `${Math.round(v)} px`, (v) => this.engine.settings.updateCrosshair({ dotSize: v }));

    bindRange('#s-fov', '#v-fov', (v) => `${Math.round(v)}°`, (v) => this.engine.settings.update({ fov: v }));
    bindRange('#s-look', '#v-look', (v) => v.toFixed(1), (v) => this.engine.settings.update({ lookSensitivity: v }));
    bindRange('#s-ads', '#v-ads', (v) => v.toFixed(1), (v) => this.engine.settings.update({ adsSensitivity: v }));
    bindRange('#s-bob', '#v-bob', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.update({ headBob: v }));
    bindRange('#s-master', '#v-master', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.update({ masterVolume: v }));
    bindRange('#s-sfx', '#v-sfx', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.update({ sfxVolume: v }));
    bindRange('#s-amb', '#v-amb', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.update({ ambienceVolume: v }));
    bindRange('#s-ui', '#v-ui', (v) => `${Math.round(v * 100)}%`, (v) => this.engine.settings.update({ uiVolume: v }));

    const devInput = this.settingsEl.querySelector<HTMLInputElement>('#s-dev-code');
    const applyDev = () => {
      if (!devInput) return;
      const curTr = getTranslations(this.engine.settings.get().language);
      const code = devInput.value.replace(/\D/g, '').slice(0, 4);
      devInput.value = code;
      if (this.engine.saves.activateDevCode(code)) {
        this.engine.refreshWeaponStats();
        this.engine.audio.unlock();
        this.engine.audio.playPickup();
        this.devFeedback = { text: curTr.devCodeActive, ok: true };
        this.renderMainMenu();
        this.renderSettingsModal();
        if (this.armoryOpen) this.updateArmoryDynamic();
        if (this.campOpen) this.renderCampModal();
        if (this.zonesOpen) this.renderZonesModal();
      } else {
        this.playUiClick();
        this.devFeedback = { text: curTr.devCodeInvalid, ok: false };
        this.renderSettingsModal();
      }
    };
    this.settingsEl.querySelector('#s-dev-apply')?.addEventListener('click', applyDev);
    devInput?.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        applyDev();
      }
    });
    this.settingsEl.querySelector('#s-dev-reset')?.addEventListener('click', () => {
      this.playUiClick();
      this.engine.saves.deactivateDevMode();
      this.devFeedback = null;
      this.renderMainMenu();
      this.renderSettingsModal();
      if (this.armoryOpen) this.updateArmoryDynamic();
    });
  }

  private renderVictory(h: HudState): void {
    const tr = getTranslations(this.engine.settings.get().language);
    const bd = h.lastVictoryBreakdown;
    const xpPart = bd?.xpEarned ? ` · +${bd.xpEarned} XP (${tr.levelLabel} ${h.playerLevel})` : '';
    const rewardHtml =
      h.lastVictoryReward > 0
        ? `<div class="victory-reward">+${h.lastVictoryReward} ${tr.currencyJt}${h.crystalsRunEarned > 0 ? ` · +${h.crystalsRunEarned} ◈` : ''}${xpPart}</div>`
        : '';
    const pctHtml =
      bd && (h.modeKind === 'raid' || h.modeKind === 'contract' || h.modeKind === 'defense')
        ? `<div class="victory-raid-progress">${tr.raidProgressHint(bd.percentOfAvgWeapon)}</div>`
        : '';
    const adBtnHtml =
      bd && !h.victoryAdClaimed
        ? `<button class="btn shop-ad-cta" id="v-ad-boost" type="button"><span>${tr.adBoostVictoryBtn(bd.adBonusJt, bd.adBonusCrystals)}</span><span class="btn-meta">+55%</span></button>`
        : bd && h.victoryAdClaimed
        ? `<div class="victory-ad-done">${tr.adClaimedTag}</div>`
        : '';

    this.victoryEl.innerHTML = `
      <div class="modal-card" style="max-width:480px;text-align:center">
        <div class="brand-tag" style="color:var(--green)">${h.stageCode} · ${h.stageName}</div>
        <h2 class="game-title" style="font-size:38px">${h.victoryTitle}</h2>
        ${rewardHtml}
        ${pctHtml}
        <div class="stats-grid">
          <div class="stat-box"><label>${tr.statTime}</label><span>${formatTime(h.elapsedSec)}</span></div>
          <div class="stat-box"><label>${tr.statKills}</label><span>${h.kills}/${h.totalEnemies}</span></div>
          <div class="stat-box"><label>${tr.statAccuracy}</label><span>${h.accuracy}%</span></div>
          <div class="stat-box"><label>${tr.statHeadWall}</label><span>${h.headshots} / ${h.wallbangs}</span></div>
        </div>
        <div class="menu-actions" style="width:100%">
          ${adBtnHtml}
          ${h.hasNextStage ? `<button class="btn primary" id="v-next" type="button"><span>${tr.nextStage}</span><span class="btn-meta">→ ${String(h.stageId + 1).padStart(2, '0')}</span></button>` : ''}
          <button class="btn" id="v-armory" type="button"><span>${tr.armoryBtn}</span><span class="btn-meta">${h.credits} ${tr.currencyJt} · ${h.crystals} ◈</span></button>
          <button class="btn ${h.hasNextStage ? '' : 'primary'}" id="v-replay" type="button">${tr.replaySector}</button>
          <button class="btn" id="v-menu" type="button">${tr.toMenu}</button>
        </div>
      </div>
    `;
    this.victoryEl.querySelector('#v-ad-boost')?.addEventListener('click', () => {
      this.playUiClick();
      this.openAdBoostModal('victory');
    });
    this.victoryEl.querySelector('#v-next')?.addEventListener('click', () => {
      this.playUiClick();
      this.engine.nextStage();
    });
    this.victoryEl.querySelector('#v-armory')!.addEventListener('click', () => {
      this.playUiClick();
      this.openArmory();
    });
    this.victoryEl.querySelector('#v-replay')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.restartStage();
    });
    this.victoryEl.querySelector('#v-menu')!.addEventListener('click', () => {
      this.playUiClick();
      this.engine.returnToMenu();
    });
  }

  private handleMode(mode: GameMode): void {
    document.body.dataset.state =
      mode === 'menu'
        ? 'title'
        : mode === 'playing'
        ? 'playing'
        : mode === 'paused'
        ? 'paused'
        : 'gameover';

    this.menuEl.style.display = mode === 'menu' ? 'flex' : 'none';
    this.hudEl.style.display = mode === 'playing' ? 'block' : 'none';
    this.pauseEl.style.display = mode === 'paused' ? 'flex' : 'none';
    this.deadEl.style.display = mode === 'dead' ? 'flex' : 'none';
    this.victoryEl.style.display = mode === 'victory' ? 'flex' : 'none';
    if (mode !== 'playing') {
      this.touchVisible = false;
      this.touch.setVisible(false);
    }

    if (mode === 'menu') {
      const saveLast = this.engine.saves.getData().lastStage;
      if (this.engine.saves.isStageUnlocked(saveLast)) {
        this.selectedStageId = saveLast;
      }
      this.applyLanguageAndLayout();
    }
    if (mode === 'victory' && this.lastHud) {
      this.renderVictory(this.lastHud);
    }
  }

  private updateHud(h: HudState): void {
    this.lastHud = h;
    const c = this.hudCache;
    const s = this.engine.settings.get();
    const tr = getTranslations(s.language);
    const chCfg = s.crosshair;

    const sectorText = `${h.stageCode} · ${h.stageName}`;
    if (c.sector !== sectorText) {
      c.sector = sectorText;
      this.hudSector.textContent = sectorText;
    }
    if (c.obj !== h.objectiveTitle) {
      c.obj = h.objectiveTitle;
      this.hudObj.textContent = h.objectiveTitle;
    }
    if (c.subObj !== h.objectiveSub) {
      c.subObj = h.objectiveSub;
      this.hudSubObj.textContent = h.objectiveSub;
    }
    const timerText = formatTime(h.elapsedSec);
    if (c.timer !== timerText) {
      c.timer = timerText;
      this.hudTimer.textContent = timerText;
    }
    const killsText = `${h.kills}/${h.totalEnemies}`;
    if (c.kills !== killsText) {
      c.kills = killsText;
      this.hudKills.textContent = killsText;
    }
    if (c.credits !== h.credits) {
      c.credits = h.credits;
      this.hudCredits.textContent = `${h.credits} ${tr.currencyJt}`;
    }
    if (c.crystals !== h.crystals || h.modeKind === 'raid') {
      c.crystals = h.crystals;
      this.hudCrystals.textContent =
        h.crystalsRequired > 0
          ? `${h.crystalsRunEarned}/${h.crystalsRequired} ◈ (${h.crystals})`
          : `${h.crystals} ◈`;
    }

    // Boss bar
    const bossKey = h.bossInfo ? `${h.bossInfo.name}:${h.bossInfo.hp}/${h.bossInfo.maxHp}` : '';
    if (c.bossKey !== bossKey) {
      c.bossKey = bossKey;
      if (h.bossInfo) {
        this.hudBossBar.style.display = 'block';
        this.hudBossName.textContent = h.bossInfo.name;
        this.hudBossHp.textContent = `${h.bossInfo.hp} / ${h.bossInfo.maxHp}`;
        const pct = Math.max(0, Math.min(100, Math.round((h.bossInfo.hp / Math.max(1, h.bossInfo.maxHp)) * 100)));
        this.hudBossFill.style.width = `${pct}%`;
      } else {
        this.hudBossBar.style.display = 'none';
      }
    }

    // Full-screen optical scope overlay
    const scopeActive = h.scopeOverlay.active && h.mode === 'playing';
    if (c.scopeActive !== scopeActive || c.scopeType !== h.scopeOverlay.scopeType) {
      c.scopeActive = scopeActive;
      c.scopeType = h.scopeOverlay.scopeType;
      this.hudScopeOverlay.style.display = scopeActive ? 'flex' : 'none';
      if (scopeActive) {
        this.hudScopeReticle.innerHTML = buildScopeReticleSvg(h.scopeOverlay.scopeType);
      }
    }
    if (scopeActive) {
      this.hudScopeReticle.style.transform = `translate3d(${h.scopeOverlay.swayX.toFixed(1)}px, ${h.scopeOverlay.swayY.toFixed(1)}px, 0)`;
    }

    if (c.hpVal !== h.hp) {
      c.hpVal = h.hp;
      this.hudHpVal.textContent = String(h.hp);
    }
    const hpPct = Math.round(Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100)));
    if (c.hpPct !== hpPct) {
      c.hpPct = hpPct;
      this.hudHpFill.style.width = `${hpPct}%`;
      this.hudHpGhost.style.width = `${hpPct}%`;
    }
    const hpColor = h.hp < 35 ? 'var(--red)' : h.hp < 65 ? 'var(--amber)' : 'var(--text)';
    if (c.hpColor !== hpColor) {
      c.hpColor = hpColor;
      this.hudHpFill.style.background = hpColor;
    }

    // Solo player level & crouch status
    const lvKey = `${h.playerLevel}:${Math.floor(h.playerXp / 10)}`;
    if (c.lvKey !== lvKey) {
      c.lvKey = lvKey;
      this.hudLvPill.textContent = `${tr.levelLabel} ${h.playerLevel} · ${h.playerXp}/${h.xpNext}`;
    }
    const crouchShow = h.crouching ? 'inline-block' : 'none';
    if (c.crouchShow !== crouchShow) {
      c.crouchShow = crouchShow;
      this.hudCrouchPill.style.display = crouchShow;
    }

    // Deployed squad HUD
    const squadKey =
      h.companionsHud.length > 0
        ? `${h.squadOrder}|${h.companionsHud.map((m) => `${m.name}:${m.hp}:${m.downed ? 1 : 0}`).join(',')}`
        : '';
    if (c.squadKey !== squadKey) {
      c.squadKey = squadKey;
      if (h.companionsHud.length > 0) {
        const orderLabel = h.squadOrder === 'hold' ? tr.squadHudHold : tr.squadHudFollow;
        const rows = h.companionsHud
          .map((m) => {
            const pct = Math.max(0, Math.min(100, Math.round((m.hp / Math.max(1, m.maxHp)) * 100)));
            return `
              <div class="hud-squad-member ${m.downed ? 'downed' : ''}">
                <span>${m.name}</span>
                <div class="hud-squad-hp-bg"><div class="hud-squad-hp-fill" style="width:${pct}%"></div></div>
                <span>${m.downed ? '0' : m.hp}</span>
              </div>
            `;
          })
          .join('');
        this.hudSquadBox.innerHTML = `<div class="hud-squad-order"><span>[G] ${tr.touchSquad}</span><b>${orderLabel}</b></div>${rows}`;
        this.hudSquadBox.style.display = 'flex';
      } else {
        this.hudSquadBox.style.display = 'none';
      }
    }

    const hordeKey = h.hordeWave > 0 ? `${h.hordeWave}:${h.hordeAlive}:${h.hordeTargetWaves}` : '';
    if (c.hordeKey !== hordeKey) {
      c.hordeKey = hordeKey;
      if (h.hordeWave > 0) {
        this.hudHordeBadge.style.display = 'flex';
        const waveCap = h.hordeTargetWaves > 0 ? `/${h.hordeTargetWaves}` : '';
        this.hudHordeBadge.textContent = `${tr.hordeWaveLabel} ${h.hordeWave}${waveCap} · ${tr.hordeAliveLabel} ${h.hordeAlive}`;
      } else {
        this.hudHordeBadge.style.display = 'none';
      }
    }

    const streakKey = h.streakTitle && h.killStreak >= 2 ? `${h.streakTitle}:${h.killStreak}` : '';
    if (c.streakKey !== streakKey) {
      c.streakKey = streakKey;
      if (streakKey) {
        this.hudStreak.style.display = 'block';
        this.hudStreak.textContent = `${h.streakTitle} ×${h.killStreak}`;
      } else {
        this.hudStreak.style.display = 'none';
      }
    }

    const weaponText = h.reloading ? `${h.weaponName} · ${tr.reloadingTag}` : h.weaponName;
    if (c.weapon !== weaponText) {
      c.weapon = weaponText;
      this.hudWeapon.textContent = weaponText;
    }
    if (c.mag !== h.mag) {
      c.mag = h.mag;
      this.hudMag.textContent = String(h.mag);
    }
    if (c.res !== h.reserve) {
      c.res = h.reserve;
      this.hudRes.textContent = `/ ${h.reserve}`;
    }

    const pipsKey = `${h.weaponId}:${h.mag}:${h.magSize}`;
    if (c.pipsKey !== pipsKey) {
      c.pipsKey = pipsKey;
      const entry = getWeaponCatalogEntry(h.weaponId);
      if (h.magSize > 12) {
        const pct = Math.max(0, Math.min(100, Math.round((h.mag / h.magSize) * 100)));
        const low = pct <= 25 ? 'low' : '';
        this.hudPips.innerHTML = `<div class="mag-bar"><div class="mag-bar-fill ${low}" style="width:${pct}%"></div></div>`;
      } else {
        let pipsHtml = '';
        for (let i = 0; i < h.magSize; i++) {
          const full = i < h.mag;
          pipsHtml += `<span class="shell-pip ${full ? 'full' : ''} ${entry.category !== 'shotgun' ? 'brass' : ''}"></span>`;
        }
        this.hudPips.innerHTML = pipsHtml;
      }
    }

    const hotbarKey = `${h.weaponId}:${h.equippedSlots.join(',')}`;
    if (c.hotbarKey !== hotbarKey) {
      c.hotbarKey = hotbarKey;
      this.hudHotbar.innerHTML = h.equippedSlots
        .map((wid, idx) => {
          const g = getWeaponCatalogEntry(wid);
          const act = wid === h.weaponId ? 'active' : '';
          return `<span class="hotbar-slot ${act}"><b>${idx + 1}</b><span>${g.shortName[s.language]}</span></span>`;
        })
        .join('');
    }

    const flashText = this.touchVisible ? tr.pillFlash : tr.pillFlashKey;
    if (c.flashText !== flashText) {
      c.flashText = flashText;
      this.hudFlashPill.textContent = flashText;
    }
    const flashCls = `pill ${h.flashlightOn ? 'active' : ''}`;
    if (c.flashCls !== flashCls) {
      c.flashCls = flashCls;
      this.hudFlashPill.className = flashCls;
    }
    const keyShow = h.requiresKeycard ? 'inline-block' : 'none';
    if (c.keyShow !== keyShow) {
      c.keyShow = keyShow;
      this.hudKeyPill.style.display = keyShow;
    }
    const keyCls = `pill ${h.hasKeycard ? 'ok' : ''}`;
    if (c.keyCls !== keyCls) {
      c.keyCls = keyCls;
      this.hudKeyPill.className = keyCls;
    }
    const powerShow = h.breakersRequired > 0 ? 'inline-block' : 'none';
    if (c.powerShow !== powerShow) {
      c.powerShow = powerShow;
      this.hudPowerPill.style.display = powerShow;
    }
    const powerText = h.breakersRequired > 1 ? `${tr.pillPower} ${h.breakersDone}/${h.breakersRequired}` : tr.pillPower;
    if (c.powerText !== powerText) {
      c.powerText = powerText;
      this.hudPowerPill.textContent = powerText;
    }
    const powerCls = `pill ${h.hasBreaker ? 'ok' : ''}`;
    if (c.powerCls !== powerCls) {
      c.powerCls = powerCls;
      this.hudPowerPill.className = powerCls;
    }

    const hideForScope = scopeActive || (h.ads && !h.reloading && getWeaponCatalogEntry(h.weaponId).scopeType !== 'none');
    const chVis = hideForScope ? '0' : String(chCfg.opacity);
    if (c.chVis !== chVis) {
      c.chVis = chVis;
      this.hudCh.style.opacity = chVis;
    }

    const gap = chCfg.dynamic
      ? Math.max(chCfg.gap, Math.min(28, chCfg.gap + Math.max(0, h.crosshairSpread - 8)))
      : chCfg.gap;
    if (c.gap !== gap) {
      c.gap = gap;
      const len = chCfg.length;
      for (const el of this.chLines) {
        const d = el.dataset.dir;
        if (d === 't') el.style.top = `${-gap - len}px`;
        if (d === 'b') el.style.top = `${gap}px`;
        if (d === 'l') el.style.left = `${-gap - len}px`;
        if (d === 'r') el.style.left = `${gap}px`;
      }
    }

    const promptMode = h.interactPrompt && h.mode === 'playing' ? (this.touch.visible ? 'touch' : 'desk') : 'none';
    const promptText = h.interactPrompt ?? '';
    const promptKeyShow = h.isTouch ? 'none' : 'inline-block';
    if (c.promptMode !== promptMode || c.promptText !== promptText || c.promptKeyShow !== promptKeyShow) {
      c.promptMode = promptMode;
      c.promptText = promptText;
      c.promptKeyShow = promptKeyShow;
      if (promptMode === 'touch') {
        this.hudPrompt.style.display = 'none';
        this.touch.setInteractPrompt(promptText);
      } else if (promptMode === 'desk') {
        this.hudPromptKey.style.display = promptKeyShow;
        this.hudPromptText.textContent = promptText;
        this.hudPrompt.style.display = 'flex';
        this.touch.setInteractPrompt(null);
      } else {
        this.hudPrompt.style.display = 'none';
        this.touch.setInteractPrompt(null);
      }
    }

    this.renderCutsceneOverlay(h.cutscene);
    const inCutscene = Boolean(h.cutscene?.active);
    if (h.mode === 'playing') {
      this.hudEl.style.display = inCutscene ? 'none' : 'block';
    }

    const lockHintShow =
      h.mode === 'playing' &&
      !inCutscene &&
      !h.isTouch &&
      !h.pointerLocked &&
      !this.touch.visible &&
      !this.settingsOpen &&
      !this.armoryOpen &&
      !this.campOpen &&
      !this.zonesOpen &&
      !this.storyOpen &&
      !this.adOpen &&
      !this.editor.isOpen()
        ? 'block'
        : 'none';
    if (c.lockHintShow !== lockHintShow) {
      c.lockHintShow = lockHintShow;
      this.hudLockHint.style.display = lockHintShow;
    }
  }

  private flashHitmarker(isKill: boolean, isHeadshot = false): void {
    this.chHit.classList.toggle('kill', isKill);
    this.chHit.classList.toggle('headshot', isHeadshot);
    this.chHit.style.opacity = '1';
    this.chHit.style.transform = isHeadshot ? 'scale(1.22)' : 'scale(1)';
    window.clearTimeout(this.hitTimeout);
    this.hitTimeout = window.setTimeout(() => {
      this.chHit.style.opacity = '0';
      this.chHit.style.transform = 'scale(1)';
    }, isHeadshot ? 210 : isKill ? 170 : 95);
  }

  private showToast(title: string, text: string | null): void {
    if (!text) {
      this.hudToast.style.display = 'none';
      return;
    }
    this.hudToastTitle.textContent = title;
    this.hudToastText.textContent = text;
    this.hudToast.style.display = 'block';
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onWindowKeyDown);
    if (this.adIntervalId !== null) window.clearInterval(this.adIntervalId);
    this.preview3d?.dispose();
    this.unsubscribeSettings?.();
  }
}
