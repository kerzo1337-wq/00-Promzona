import { WeaponId } from '../rendering/Viewmodel';
import {
  CRYSTAL_TO_JT_RATE,
  DEFAULT_LOADOUT_SLOTS,
  DEFAULT_OWNED_WEAPONS,
  getWeaponCatalogEntry,
  MAX_LOADOUT_SLOTS,
  WEAPON_COUNT,
} from '../gameplay/WeaponCatalog';
import {
  computeRaidReward,
  createZeroUpgrades,
  MAX_UPGRADE_LEVEL,
  RaidRewardBreakdown,
  UpgradeTrack,
  WeaponUpgradeLevels,
} from '../gameplay/Weapons';

export interface StageRecord {
  completed: boolean;
  bestTimeSec: number | null;
  bestAccuracy: number | null;
  bestKills: number;
}

export interface GameSettings {
  mouseSensitivity: number;
  touchSensitivity: number;
  volume: number;
  aimAssist: boolean;
  quality: 'auto' | 'high' | 'medium';
  showTouchOnDesktop: boolean;
}

export interface SaveData {
  version: number;
  devMode: boolean;
  unlockedStage: number; // 1..MAX_STAGES linear campaign progression
  lastStage: number;
  credits: number; // ЖТ (Жетоны)
  crystals: number; // ◈ (Кристаллы)
  ownedWeapons: number[];
  equippedSlots: number[];
  raidsCompleted: Record<number, number>;
  adBonusesClaimed: number;
  weaponUpgrades: Record<number, WeaponUpgradeLevels>;
  cutscenesSeen: Record<string, boolean>;
  stages: Record<number, StageRecord>;
  settings: GameSettings;
}

const SAVE_KEY = 'promzona_progress_v3';
const LEGACY_SAVE_KEY = 'promzona_progress_v2';

export const DEV_MODE_CODE = '4829';
export const MAX_STAGES = 8;
const STARTER_CREDITS = 500;
const STARTER_CRYSTALS = 4;

function makeEmptyStages(): Record<number, StageRecord> {
  const rec: Record<number, StageRecord> = {};
  for (let i = 1; i <= MAX_STAGES; i++) {
    rec[i] = { completed: false, bestTimeSec: null, bestAccuracy: null, bestKills: 0 };
  }
  return rec;
}

function makeEmptyUpgrades(): Record<number, WeaponUpgradeLevels> {
  const rec: Record<number, WeaponUpgradeLevels> = {};
  for (let i = 0; i < WEAPON_COUNT; i++) {
    rec[i] = createZeroUpgrades();
  }
  return rec;
}

function makeAllWeaponIds(): number[] {
  const arr: number[] = [];
  for (let i = 0; i < WEAPON_COUNT; i++) arr.push(i);
  return arr;
}

function clampLv(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(v)));
}

function sanitizeWeaponList(raw: unknown, fallback: number[]): number[] {
  if (!Array.isArray(raw)) return [...fallback];
  const set = new Set<number>();
  for (const item of raw) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 0 && item < WEAPON_COUNT) {
      set.add(item);
    }
  }
  return set.size > 0 ? Array.from(set) : [...fallback];
}

const DEFAULT_SAVE: SaveData = {
  version: 9,
  devMode: false,
  unlockedStage: 1,
  lastStage: 1,
  credits: STARTER_CREDITS,
  crystals: STARTER_CRYSTALS,
  ownedWeapons: [...DEFAULT_OWNED_WEAPONS],
  equippedSlots: [...DEFAULT_LOADOUT_SLOTS],
  raidsCompleted: {},
  adBonusesClaimed: 0,
  weaponUpgrades: makeEmptyUpgrades(),
  cutscenesSeen: {},
  stages: makeEmptyStages(),
  settings: {
    mouseSensitivity: 1.0,
    touchSensitivity: 1.0,
    volume: 0.78,
    aimAssist: true,
    quality: 'auto',
    showTouchOnDesktop: false,
  },
};

export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
      if (!raw) {
        return structuredClone(DEFAULT_SAVE);
      }
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const stages = makeEmptyStages();
      let highestCleared = 0;

      for (let i = 1; i <= MAX_STAGES; i++) {
        if (parsed.stages?.[i]) {
          stages[i] = { ...stages[i], ...parsed.stages[i] };
          if (stages[i].completed && i > highestCleared) {
            highestCleared = i;
          }
        }
      }

      const devMode = Boolean(parsed.devMode);
      const rawUnlocked =
        typeof parsed.unlockedStage === 'number' && Number.isFinite(parsed.unlockedStage)
          ? Math.floor(parsed.unlockedStage)
          : 1;
      const fromClears = highestCleared >= 1 ? Math.min(MAX_STAGES, highestCleared + 1) : 1;
      const unlockedStage = devMode
        ? MAX_STAGES
        : Math.max(1, Math.min(MAX_STAGES, Math.max(rawUnlocked, fromClears)));

      const credits =
        typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0
          ? Math.floor(parsed.credits)
          : STARTER_CREDITS;

      const crystals =
        typeof parsed.crystals === 'number' && Number.isFinite(parsed.crystals) && parsed.crystals >= 0
          ? Math.floor(parsed.crystals)
          : STARTER_CRYSTALS;

      let ownedWeapons = sanitizeWeaponList(parsed.ownedWeapons, DEFAULT_OWNED_WEAPONS);
      for (const defId of DEFAULT_OWNED_WEAPONS) {
        if (!ownedWeapons.includes(defId)) ownedWeapons.push(defId);
      }
      if (devMode) {
        ownedWeapons = makeAllWeaponIds();
      }

      const ownedSet = new Set(ownedWeapons);
      let equippedSlots = sanitizeWeaponList(parsed.equippedSlots, DEFAULT_LOADOUT_SLOTS).filter((id) =>
        ownedSet.has(id)
      );
      if (equippedSlots.length === 0) equippedSlots = [...DEFAULT_LOADOUT_SLOTS];
      if (equippedSlots.length > MAX_LOADOUT_SLOTS) {
        equippedSlots = equippedSlots.slice(0, MAX_LOADOUT_SLOTS);
      }

      const weaponUpgrades = makeEmptyUpgrades();
      if (parsed.weaponUpgrades && typeof parsed.weaponUpgrades === 'object') {
        for (const [k, u] of Object.entries(parsed.weaponUpgrades)) {
          const id = Number(k);
          if (!Number.isInteger(id) || id < 0 || id >= WEAPON_COUNT || !u) continue;
          weaponUpgrades[id] = {
            damage: clampLv(u.damage),
            fireRate: clampLv(u.fireRate),
            reload: clampLv(u.reload),
            mag: clampLv(u.mag),
            stability: clampLv(u.stability),
          };
        }
      }

      const raidsCompleted: Record<number, number> = {};
      if (parsed.raidsCompleted && typeof parsed.raidsCompleted === 'object') {
        for (const [k, v] of Object.entries(parsed.raidsCompleted)) {
          const id = Number(k);
          if (Number.isInteger(id) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
            raidsCompleted[id] = Math.floor(v);
          }
        }
      }

      const cutscenesSeen =
        parsed.cutscenesSeen && typeof parsed.cutscenesSeen === 'object'
          ? { ...parsed.cutscenesSeen }
          : {};

      const rawLast = typeof parsed.lastStage === 'number' ? Math.floor(parsed.lastStage) : 1;
      const safeLast =
        rawLast >= 100
          ? rawLast
          : Math.max(1, Math.min(unlockedStage, rawLast));

      return {
        version: 9,
        devMode,
        unlockedStage,
        lastStage: safeLast,
        credits,
        crystals,
        ownedWeapons,
        equippedSlots,
        raidsCompleted,
        adBonusesClaimed:
          typeof parsed.adBonusesClaimed === 'number' && Number.isFinite(parsed.adBonusesClaimed)
            ? Math.max(0, Math.floor(parsed.adBonusesClaimed))
            : 0,
        weaponUpgrades,
        cutscenesSeen,
        stages,
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings ?? {}),
        },
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  public save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private mode restrictions.
    }
  }

  public getData(): SaveData {
    return this.data;
  }

  public isDevMode(): boolean {
    return this.data.devMode;
  }

  public activateDevCode(code: string): boolean {
    if (code.trim() !== DEV_MODE_CODE) return false;
    this.data.devMode = true;
    this.data.unlockedStage = MAX_STAGES;
    this.data.ownedWeapons = makeAllWeaponIds();
    this.data.credits = Math.max(this.data.credits, 999999);
    this.data.crystals = Math.max(this.data.crystals, 9999);
    for (let i = 0; i < WEAPON_COUNT; i++) {
      this.data.weaponUpgrades[i] = {
        damage: MAX_UPGRADE_LEVEL,
        fireRate: MAX_UPGRADE_LEVEL,
        reload: MAX_UPGRADE_LEVEL,
        mag: MAX_UPGRADE_LEVEL,
        stability: MAX_UPGRADE_LEVEL,
      };
    }
    this.data.cutscenesSeen = {
      act1: true,
      act2: true,
      act3: true,
      act4: true,
    };
    this.save();
    return true;
  }

  public deactivateDevMode(): void {
    this.data.devMode = false;
    this.save();
  }

  public isStageUnlocked(stageId: number): boolean {
    if (this.data.devMode) return true;
    if (stageId >= 100) return true; // All mine raids & contracts available immediately
    if (stageId <= 1 || stageId === MAX_STAGES) return true;
    return stageId <= this.data.unlockedStage;
  }

  public setLastStage(stageId: number): void {
    if (!this.isStageUnlocked(stageId)) return;
    this.data.lastStage = stageId >= 100 ? stageId : Math.max(1, Math.min(MAX_STAGES, stageId));
    this.save();
  }

  public getCredits(): number {
    return this.data.credits;
  }

  public addCredits(amount: number): number {
    const safe = Math.max(0, Math.floor(amount));
    this.data.credits += safe;
    this.save();
    return this.data.credits;
  }

  public spendCredits(amount: number): boolean {
    if (this.data.devMode) return true;
    const safe = Math.max(0, Math.floor(amount));
    if (this.data.credits < safe) return false;
    this.data.credits -= safe;
    this.save();
    return true;
  }

  public getCrystals(): number {
    return this.data.crystals;
  }

  public addCrystals(amount: number): number {
    const safe = Math.max(0, Math.floor(amount));
    this.data.crystals += safe;
    this.save();
    return this.data.crystals;
  }

  public spendCrystals(amount: number): boolean {
    if (this.data.devMode) return true;
    const safe = Math.max(0, Math.floor(amount));
    if (this.data.crystals < safe) return false;
    this.data.crystals -= safe;
    this.save();
    return true;
  }

  public convertCrystalsToJt(crystalsAmount: number): number {
    const safe = Math.max(1, Math.floor(crystalsAmount));
    if (this.data.crystals < safe) return 0;
    const jtGain = safe * CRYSTAL_TO_JT_RATE;
    this.data.crystals -= safe;
    this.data.credits += jtGain;
    this.save();
    return jtGain;
  }

  public recordAdBonusClaimed(jtBonus: number, crystalsBonus: number): void {
    this.data.credits += Math.max(0, Math.floor(jtBonus));
    this.data.crystals += Math.max(0, Math.floor(crystalsBonus));
    this.data.adBonusesClaimed += 1;
    this.save();
  }

  public getOwnedWeapons(): number[] {
    return [...this.data.ownedWeapons];
  }

  public isWeaponOwned(id: WeaponId): boolean {
    if (this.data.devMode) return true;
    return this.data.ownedWeapons.includes(id);
  }

  public buyWeapon(id: WeaponId, currency: 'jt' | 'crystal'): boolean {
    if (id < 0 || id >= WEAPON_COUNT) return false;
    if (this.isWeaponOwned(id)) return true;
    const entry = getWeaponCatalogEntry(id);
    if (!this.data.devMode) {
      if (currency === 'crystal') {
        if (this.data.crystals < entry.crystalPrice) return false;
        this.data.crystals -= entry.crystalPrice;
      } else {
        if (this.data.credits < entry.priceJt) return false;
        this.data.credits -= entry.priceJt;
      }
    }
    this.data.ownedWeapons.push(id);
    if (this.data.equippedSlots.length < MAX_LOADOUT_SLOTS && !this.data.equippedSlots.includes(id)) {
      this.data.equippedSlots.push(id);
    }
    this.save();
    return true;
  }

  public getEquippedSlots(): number[] {
    return [...this.data.equippedSlots];
  }

  public isWeaponEquipped(id: WeaponId): boolean {
    return this.data.equippedSlots.includes(id);
  }

  public toggleEquipWeapon(id: WeaponId): boolean {
    if (!this.isWeaponOwned(id)) return false;
    const idx = this.data.equippedSlots.indexOf(id);
    if (idx >= 0) {
      if (this.data.equippedSlots.length <= 1) return false;
      this.data.equippedSlots.splice(idx, 1);
    } else if (this.data.equippedSlots.length < MAX_LOADOUT_SLOTS) {
      this.data.equippedSlots.push(id);
    } else {
      this.data.equippedSlots[MAX_LOADOUT_SLOTS - 1] = id;
    }
    this.save();
    return true;
  }

  public equipWeaponInSlot(id: WeaponId, slotIdx: number): boolean {
    if (!this.isWeaponOwned(id)) return false;
    if (slotIdx < 0 || slotIdx >= MAX_LOADOUT_SLOTS) return false;
    const existing = this.data.equippedSlots.indexOf(id);
    if (existing >= 0 && existing !== slotIdx) {
      const targetPrev = this.data.equippedSlots[slotIdx];
      this.data.equippedSlots[slotIdx] = id;
      if (targetPrev !== undefined) {
        this.data.equippedSlots[existing] = targetPrev;
      } else {
        this.data.equippedSlots.splice(existing, 1);
      }
    } else {
      while (this.data.equippedSlots.length <= slotIdx) {
        this.data.equippedSlots.push(id);
      }
      this.data.equippedSlots[slotIdx] = id;
    }
    this.save();
    return true;
  }

  public getWeaponUpgrades(id: WeaponId): WeaponUpgradeLevels {
    const u = this.data.weaponUpgrades[id];
    if (!u) {
      const z = createZeroUpgrades();
      this.data.weaponUpgrades[id] = z;
      return z;
    }
    return u;
  }

  public upgradeWeaponStat(id: WeaponId, track: UpgradeTrack, cost: number): boolean {
    if (!this.isWeaponOwned(id)) return false;
    const u = this.getWeaponUpgrades(id);
    if (u[track] >= MAX_UPGRADE_LEVEL) return false;
    if (!this.data.devMode) {
      if (this.data.credits < cost) return false;
      this.data.credits -= cost;
    }
    u[track] = Math.min(MAX_UPGRADE_LEVEL, u[track] + 1);
    this.save();
    return true;
  }

  public hasSeenCutscene(id: string): boolean {
    if (this.data.devMode) return true;
    return Boolean(this.data.cutscenesSeen[id]);
  }

  public markCutsceneSeen(id: string): void {
    this.data.cutscenesSeen[id] = true;
    this.save();
  }

  public getSettings(): GameSettings {
    return this.data.settings;
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
  }

  public recordStageComplete(stageId: number, timeSec: number, accuracy: number, kills: number): number {
    return this.recordMissionComplete(
      stageId,
      stageId >= 200 ? 'contract' : stageId >= 100 ? 'raid' : 'campaign',
      timeSec,
      accuracy,
      kills,
      0,
      false
    ).totalJt;
  }

  public recordMissionComplete(
    stageId: number,
    modeKind: 'campaign' | 'raid' | 'contract',
    timeSec: number,
    accuracy: number,
    kills: number,
    crystalsMined: number,
    bossDefeated: boolean
  ): RaidRewardBreakdown {
    const breakdown = computeRaidReward(modeKind, stageId, crystalsMined, bossDefeated);

    if (modeKind === 'campaign') {
      const prev = this.data.stages[stageId] ?? {
        completed: false,
        bestTimeSec: null,
        bestAccuracy: null,
        bestKills: 0,
      };
      this.data.stages[stageId] = {
        completed: true,
        bestTimeSec: prev.bestTimeSec === null ? timeSec : Math.min(prev.bestTimeSec, timeSec),
        bestAccuracy: prev.bestAccuracy === null ? accuracy : Math.max(prev.bestAccuracy, accuracy),
        bestKills: Math.max(prev.bestKills, kills),
      };
      if (stageId < MAX_STAGES) {
        this.data.unlockedStage = Math.max(this.data.unlockedStage, Math.min(MAX_STAGES, stageId + 1));
      }
      this.data.lastStage = stageId < MAX_STAGES ? stageId + 1 : stageId;
    } else {
      this.data.raidsCompleted[stageId] = (this.data.raidsCompleted[stageId] ?? 0) + 1;
      this.data.lastStage = stageId;
    }

    this.data.credits += breakdown.totalJt;
    this.save();
    return breakdown;
  }

  public reset(): void {
    this.data = structuredClone(DEFAULT_SAVE);
    this.save();
  }
}
