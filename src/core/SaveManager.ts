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

export type CompanionRole = 'scout' | 'medic' | 'sapper' | 'sniper' | 'heavy';

export interface CompanionDefinition {
  id: CompanionRole;
  name: { ru: string; en: string };
  title: { ru: string; en: string };
  bonusDesc: { ru: string; en: string };
  weaponId: WeaponId;
  maxHp: number;
  damage: number;
  fireCooldown: number;
  range: number;
  speed: number;
  unlockZone: number;
  accentColor: string;
}

export const COMPANION_CATALOG: CompanionDefinition[] = [
  {
    id: 'scout',
    name: { ru: 'Вектор', en: 'Vector' },
    title: { ru: 'Разведчик', en: 'Scout' },
    bonusDesc: { ru: '+8% скорость передвижения отряда', en: '+8% squad movement speed' },
    weaponId: 16, // PP-19 Vityaz
    maxHp: 170,
    damage: 16,
    fireCooldown: 0.16,
    range: 28,
    speed: 5.6,
    unlockZone: 1,
    accentColor: '#4fe3ff',
  },
  {
    id: 'medic',
    name: { ru: 'Док', en: 'Doc' },
    title: { ru: 'Полевой медик', en: 'Field Medic' },
    bonusDesc: { ru: 'Лечит игрока рядом (+4 HP/сек)', en: 'Regenerates nearby player (+4 HP/s)' },
    weaponId: 11, // M590
    maxHp: 195,
    damage: 24,
    fireCooldown: 0.55,
    range: 22,
    speed: 4.9,
    unlockZone: 2,
    accentColor: '#66e690',
  },
  {
    id: 'sapper',
    name: { ru: 'Гром', en: 'Thunder' },
    title: { ru: 'Инженер-сапёр', en: 'Combat Sapper' },
    bonusDesc: { ru: '+25% урон турелей и +12% урон отряда', en: '+25% turret & +12% squad DPS' },
    weaponId: 25, // AK-74M
    maxHp: 215,
    damage: 21,
    fireCooldown: 0.19,
    range: 34,
    speed: 4.8,
    unlockZone: 3,
    accentColor: '#e69d3c',
  },
  {
    id: 'sniper',
    name: { ru: 'Ворон', en: 'Raven' },
    title: { ru: 'Снайпер', en: 'Sharpshooter' },
    bonusDesc: { ru: 'Высокий урон по боссам и мародёрам', en: 'Precision heavy damage vs bosses' },
    weaponId: 38, // VSS Vintorez
    maxHp: 165,
    damage: 44,
    fireCooldown: 0.52,
    range: 52,
    speed: 4.7,
    unlockZone: 3,
    accentColor: '#b39cff',
  },
  {
    id: 'heavy',
    name: { ru: 'Молот', en: 'Hammer' },
    title: { ru: 'Пулемётчик', en: 'Heavy Gunner' },
    bonusDesc: { ru: 'Тяжёлый подавляющий огонь + броня', en: 'Heavy suppressive fire + armor' },
    weaponId: 47, // PKM
    maxHp: 290,
    damage: 24,
    fireCooldown: 0.14,
    range: 36,
    speed: 4.3,
    unlockZone: 4,
    accentColor: '#ff7052',
  },
];

export const MAX_DEPLOYED_COMPANIONS = 4;

export interface CompanionSaveState {
  id: CompanionRole;
  recruited: boolean;
  deployed: boolean;
  xp: number;
  level: number;
  kills: number;
}

export type CampModuleKey = 'walls' | 'turrets' | 'workbench' | 'medbay' | 'generator';

export interface CampState {
  walls: number; // 1..5
  turrets: number; // 0..5
  workbench: number; // 1..5
  medbay: number; // 1..5
  generator: number; // 1..5
  defenseWins: number;
  lastSupplyClaimMs: number;
}

export const CAMP_MAX_LEVEL = 5;

export interface PlayerBonuses {
  level: number;
  maxHpBonus: number;
  damageMult: number;
  reloadSpeedMult: number;
  moveSpeedMult: number;
}

export interface SaveData {
  version: number;
  devMode: boolean;
  unlockedStage: number; // 1..MAX_STAGES
  unlockedZones: number[];
  lastStage: number;
  credits: number; // ЖТ (Жетоны)
  crystals: number; // ◈ (Кристаллы)
  xp: number;
  level: number;
  ownedWeapons: number[];
  foundWeapons: number[];
  equippedSlots: number[];
  raidsCompleted: Record<number, number>;
  adBonusesClaimed: number;
  weaponUpgrades: Record<number, WeaponUpgradeLevels>;
  cutscenesSeen: Record<string, boolean>;
  stages: Record<number, StageRecord>;
  companions: Record<CompanionRole, CompanionSaveState>;
  camp: CampState;
  settings: GameSettings;
}

const SAVE_KEY = 'promzona_survival_v4';
const LEGACY_SAVE_KEY = 'promzona_progress_v3';

export const DEV_MODE_CODE = '4829';
export const MAX_STAGES = 6;
const STARTER_CREDITS = 900;
const STARTER_CRYSTALS = 6;

export function xpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(160 + (safe - 1) * 95 + (safe - 1) * (safe - 1) * 18);
}

function makeEmptyStages(): Record<number, StageRecord> {
  const rec: Record<number, StageRecord> = {};
  for (let i = 1; i <= MAX_STAGES; i++) {
    rec[i] = { completed: false, bestTimeSec: null, bestAccuracy: null, bestKills: 0 };
  }
  return rec;
}

function makeDefaultCompanions(allUnlocked = false): Record<CompanionRole, CompanionSaveState> {
  const rec = {} as Record<CompanionRole, CompanionSaveState>;
  for (let i = 0; i < COMPANION_CATALOG.length; i++) {
    const c = COMPANION_CATALOG[i];
    rec[c.id] = {
      id: c.id,
      recruited: allUnlocked,
      deployed: allUnlocked && i < MAX_DEPLOYED_COMPANIONS,
      xp: 0,
      level: allUnlocked ? 3 : 1,
      kills: 0,
    };
  }
  return rec;
}

function makeDefaultCamp(maxed = false): CampState {
  return {
    walls: maxed ? CAMP_MAX_LEVEL : 1,
    turrets: maxed ? CAMP_MAX_LEVEL : 1,
    workbench: maxed ? CAMP_MAX_LEVEL : 1,
    medbay: maxed ? CAMP_MAX_LEVEL : 1,
    generator: maxed ? CAMP_MAX_LEVEL : 1,
    defenseWins: 0,
    lastSupplyClaimMs: Date.now() - 45_000,
  };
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

function clampLv(v: unknown, max = MAX_UPGRADE_LEVEL): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(max, Math.floor(v)));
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
  version: 10,
  devMode: false,
  unlockedStage: 1,
  unlockedZones: [1, 6],
  lastStage: 1,
  credits: STARTER_CREDITS,
  crystals: STARTER_CRYSTALS,
  xp: 0,
  level: 1,
  ownedWeapons: [...DEFAULT_OWNED_WEAPONS],
  foundWeapons: [],
  equippedSlots: [...DEFAULT_LOADOUT_SLOTS],
  raidsCompleted: {},
  adBonusesClaimed: 0,
  weaponUpgrades: makeEmptyUpgrades(),
  cutscenesSeen: {},
  stages: makeEmptyStages(),
  companions: makeDefaultCompanions(false),
  camp: makeDefaultCamp(false),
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
          if (stages[i].completed && i < 6 && i > highestCleared) {
            highestCleared = i;
          }
        }
      }

      const devMode = Boolean(parsed.devMode);
      const rawUnlocked =
        typeof parsed.unlockedStage === 'number' && Number.isFinite(parsed.unlockedStage)
          ? Math.floor(parsed.unlockedStage)
          : 1;
      const fromClears = highestCleared >= 1 ? Math.min(5, highestCleared + 1) : 1;
      const unlockedStage = devMode
        ? MAX_STAGES
        : Math.max(1, Math.min(MAX_STAGES, Math.max(rawUnlocked, fromClears)));

      const unlockedSet = new Set<number>([1, 6]);
      if (Array.isArray(parsed.unlockedZones)) {
        for (const z of parsed.unlockedZones) {
          if (typeof z === 'number' && Number.isInteger(z) && z >= 1 && z <= MAX_STAGES) {
            unlockedSet.add(z);
          }
        }
      }
      for (let z = 1; z <= Math.min(5, unlockedStage); z++) {
        unlockedSet.add(z);
      }
      if (devMode) {
        for (let z = 1; z <= MAX_STAGES; z++) unlockedSet.add(z);
      }

      const credits =
        typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0
          ? Math.floor(parsed.credits)
          : STARTER_CREDITS;

      const crystals =
        typeof parsed.crystals === 'number' && Number.isFinite(parsed.crystals) && parsed.crystals >= 0
          ? Math.floor(parsed.crystals)
          : STARTER_CRYSTALS;

      const level =
        typeof parsed.level === 'number' && Number.isFinite(parsed.level) && parsed.level >= 1
          ? Math.min(50, Math.floor(parsed.level))
          : 1;
      const xp =
        typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0
          ? Math.floor(parsed.xp)
          : 0;

      let ownedWeapons = sanitizeWeaponList(parsed.ownedWeapons, DEFAULT_OWNED_WEAPONS);
      for (const defId of DEFAULT_OWNED_WEAPONS) {
        if (!ownedWeapons.includes(defId)) ownedWeapons.push(defId);
      }
      if (devMode) {
        ownedWeapons = makeAllWeaponIds();
      }

      const foundWeapons = sanitizeWeaponList(parsed.foundWeapons, []);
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

      const companions = makeDefaultCompanions(devMode);
      if (parsed.companions && typeof parsed.companions === 'object' && !devMode) {
        for (const c of COMPANION_CATALOG) {
          const prev = parsed.companions[c.id];
          if (!prev) continue;
          companions[c.id] = {
            id: c.id,
            recruited: Boolean(prev.recruited),
            deployed: Boolean(prev.recruited && prev.deployed),
            xp: typeof prev.xp === 'number' && Number.isFinite(prev.xp) ? Math.max(0, Math.floor(prev.xp)) : 0,
            level: typeof prev.level === 'number' && Number.isFinite(prev.level) ? Math.max(1, Math.floor(prev.level)) : 1,
            kills: typeof prev.kills === 'number' && Number.isFinite(prev.kills) ? Math.max(0, Math.floor(prev.kills)) : 0,
          };
        }
      }

      const camp = makeDefaultCamp(devMode);
      if (parsed.camp && typeof parsed.camp === 'object' && !devMode) {
        camp.walls = Math.max(1, clampLv(parsed.camp.walls, CAMP_MAX_LEVEL) || 1);
        camp.turrets = clampLv(parsed.camp.turrets ?? 1, CAMP_MAX_LEVEL);
        camp.workbench = Math.max(1, clampLv(parsed.camp.workbench, CAMP_MAX_LEVEL) || 1);
        camp.medbay = Math.max(1, clampLv(parsed.camp.medbay, CAMP_MAX_LEVEL) || 1);
        camp.generator = Math.max(1, clampLv(parsed.camp.generator, CAMP_MAX_LEVEL) || 1);
        camp.defenseWins = Math.max(0, Math.floor(parsed.camp.defenseWins ?? 0));
        camp.lastSupplyClaimMs =
          typeof parsed.camp.lastSupplyClaimMs === 'number' ? parsed.camp.lastSupplyClaimMs : camp.lastSupplyClaimMs;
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
      const safeLast = unlockedSet.has(rawLast) ? rawLast : 1;

      return {
        version: 10,
        devMode,
        unlockedStage,
        unlockedZones: Array.from(unlockedSet).sort((a, b) => a - b),
        lastStage: safeLast,
        credits,
        crystals,
        xp,
        level,
        ownedWeapons,
        foundWeapons,
        equippedSlots,
        raidsCompleted,
        adBonusesClaimed:
          typeof parsed.adBonusesClaimed === 'number' && Number.isFinite(parsed.adBonusesClaimed)
            ? Math.max(0, Math.floor(parsed.adBonusesClaimed))
            : 0,
        weaponUpgrades,
        cutscenesSeen,
        stages,
        companions,
        camp,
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
    this.data.unlockedZones = [1, 2, 3, 4, 5, 6];
    this.data.level = Math.max(this.data.level, 10);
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
    this.data.companions = makeDefaultCompanions(true);
    this.data.camp = {
      ...this.data.camp,
      walls: CAMP_MAX_LEVEL,
      turrets: CAMP_MAX_LEVEL,
      workbench: CAMP_MAX_LEVEL,
      medbay: CAMP_MAX_LEVEL,
      generator: CAMP_MAX_LEVEL,
    };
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
    if (stageId <= 1 || stageId === 6) return true;
    return this.data.unlockedZones.includes(stageId) || stageId <= this.data.unlockedStage;
  }

  public setLastStage(stageId: number): void {
    if (!this.isStageUnlocked(stageId)) return;
    this.data.lastStage = Math.max(1, Math.min(MAX_STAGES, stageId));
    this.save();
  }

  public getLevel(): number {
    return this.data.level;
  }

  public getXp(): number {
    return this.data.xp;
  }

  public getPlayerBonuses(): PlayerBonuses {
    const lv = Math.max(1, this.data.level);
    const medbayLv = this.data.camp.medbay;
    const wbLv = this.data.camp.workbench;
    return {
      level: lv,
      maxHpBonus: (lv - 1) * 10 + (medbayLv - 1) * 10,
      damageMult: 1 + (lv - 1) * 0.04 + (wbLv - 1) * 0.03,
      reloadSpeedMult: 1 + (lv - 1) * 0.03 + (wbLv - 1) * 0.025,
      moveSpeedMult: 1 + Math.min(0.24, (lv - 1) * 0.018),
    };
  }

  public addXp(amount: number): { leveledUp: boolean; newLevel: number } {
    const safe = Math.max(0, Math.floor(amount));
    this.data.xp += safe;
    let leveledUp = false;
    while (this.data.level < 50) {
      const req = xpForNextLevel(this.data.level);
      if (this.data.xp < req) break;
      this.data.xp -= req;
      this.data.level += 1;
      leveledUp = true;
      // Solo leveling progressively opens outer zones
      if (this.data.level >= 2 && !this.data.unlockedZones.includes(2)) this.data.unlockedZones.push(2);
      if (this.data.level >= 4 && !this.data.unlockedZones.includes(3)) this.data.unlockedZones.push(3);
      if (this.data.level >= 6 && !this.data.unlockedZones.includes(4)) this.data.unlockedZones.push(4);
      if (this.data.level >= 8 && !this.data.unlockedZones.includes(5)) this.data.unlockedZones.push(5);
    }
    this.save();
    return { leveledUp, newLevel: this.data.level };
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

  public unlockFoundWeapon(id: WeaponId): boolean {
    if (id < 0 || id >= WEAPON_COUNT) return false;
    const alreadyOwned = this.data.ownedWeapons.includes(id);
    if (!alreadyOwned) {
      this.data.ownedWeapons.push(id);
    }
    if (!this.data.foundWeapons.includes(id)) {
      this.data.foundWeapons.push(id);
    }
    if (this.data.equippedSlots.length < MAX_LOADOUT_SLOTS && !this.data.equippedSlots.includes(id)) {
      this.data.equippedSlots.push(id);
    }
    this.save();
    return !alreadyOwned;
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

  // ==================== COMPANIONS (MAX 5 RECRUITED, 4 DEPLOYED) ====================

  public getCompanionStates(): CompanionSaveState[] {
    return COMPANION_CATALOG.map((c) => this.data.companions[c.id]);
  }

  public getRecruitedCompanions(): CompanionSaveState[] {
    return this.getCompanionStates().filter((c) => c.recruited);
  }

  public getDeployedCompanions(): CompanionSaveState[] {
    return this.getCompanionStates().filter((c) => c.recruited && c.deployed).slice(0, MAX_DEPLOYED_COMPANIONS);
  }

  public recruitCompanion(id: CompanionRole): boolean {
    const st = this.data.companions[id];
    if (!st || st.recruited) return false;
    st.recruited = true;
    if (this.getDeployedCompanions().length < MAX_DEPLOYED_COMPANIONS) {
      st.deployed = true;
    }
    this.save();
    return true;
  }

  public toggleDeployCompanion(id: CompanionRole): boolean {
    const st = this.data.companions[id];
    if (!st || !st.recruited) return false;
    if (st.deployed) {
      st.deployed = false;
    } else {
      if (this.getDeployedCompanions().length >= MAX_DEPLOYED_COMPANIONS) {
        return false;
      }
      st.deployed = true;
    }
    this.save();
    return true;
  }

  public addCompanionXp(id: CompanionRole, xpGain: number, killInc = 0): boolean {
    const st = this.data.companions[id];
    if (!st || !st.recruited) return false;
    st.xp += Math.max(0, Math.floor(xpGain));
    st.kills += Math.max(0, Math.floor(killInc));
    let leveled = false;
    while (st.level < 10 && st.xp >= st.level * 120) {
      st.xp -= st.level * 120;
      st.level += 1;
      leveled = true;
    }
    this.save();
    return leveled;
  }

  // ==================== SURVIVOR CAMP / SHELTER ====================

  public getCampState(): CampState {
    return this.data.camp;
  }

  public getCampUpgradeCost(mod: CampModuleKey, currentLv: number): { jt: number; crystals: number } {
    const lv = Math.max(0, Math.min(CAMP_MAX_LEVEL, currentLv));
    if (lv >= CAMP_MAX_LEVEL) return { jt: 0, crystals: 0 };
    const jtBase: Record<CampModuleKey, number> = {
      walls: 320,
      turrets: 420,
      workbench: 380,
      medbay: 340,
      generator: 360,
    };
    return {
      jt: Math.round(jtBase[mod] * (1 + lv * 0.55)),
      crystals: lv >= 2 ? lv : 1,
    };
  }

  public upgradeCampModule(mod: CampModuleKey): boolean {
    const cur = this.data.camp[mod];
    if (cur >= CAMP_MAX_LEVEL) return false;
    const cost = this.getCampUpgradeCost(mod, cur);
    if (!this.data.devMode) {
      if (this.data.credits < cost.jt || this.data.crystals < cost.crystals) return false;
      this.data.credits -= cost.jt;
      this.data.crystals -= cost.crystals;
    }
    this.data.camp[mod] = cur + 1;
    this.save();
    return true;
  }

  public getAvailableSupplies(): { jt: number; crystals: number } {
    const elapsedMin = Math.max(0, (Date.now() - this.data.camp.lastSupplyClaimMs) / 60_000);
    const stationed = this.getRecruitedCompanions().length;
    const genMult = 1 + (this.data.camp.generator - 1) * 0.45;
    const rateJt = (18 + stationed * 8) * genMult;
    const capJt = 220 + this.data.camp.generator * 90;
    const jt = Math.min(capJt, Math.floor(elapsedMin * rateJt));
    const crystals = Math.min(6, Math.floor((elapsedMin * this.data.camp.generator) / 4));
    return { jt, crystals };
  }

  public claimCampSupplies(): { jt: number; crystals: number } {
    const avail = this.getAvailableSupplies();
    if (avail.jt <= 0 && avail.crystals <= 0) return { jt: 0, crystals: 0 };
    this.data.credits += avail.jt;
    this.data.crystals += avail.crystals;
    this.data.camp.lastSupplyClaimMs = Date.now();
    this.save();
    return avail;
  }

  public recordCampDefenseWin(): void {
    this.data.camp.defenseWins += 1;
    this.save();
  }

  // ==================== CUTSCENES & STAGES ====================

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
      stageId === 6 ? 'defense' : 'zone',
      timeSec,
      accuracy,
      kills,
      0,
      false
    ).totalJt;
  }

  public recordMissionComplete(
    stageId: number,
    modeKind: 'campaign' | 'raid' | 'contract' | 'zone' | 'defense',
    timeSec: number,
    accuracy: number,
    kills: number,
    crystalsMined: number,
    bossDefeated: boolean
  ): RaidRewardBreakdown {
    const breakdown = computeRaidReward(modeKind, stageId, crystalsMined, bossDefeated);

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

    if (stageId >= 1 && stageId < 5) {
      const next = stageId + 1;
      this.data.unlockedStage = Math.max(this.data.unlockedStage, next);
      if (!this.data.unlockedZones.includes(next)) {
        this.data.unlockedZones.push(next);
      }
      this.data.lastStage = next;
    } else if (stageId === 6) {
      this.data.camp.defenseWins += 1;
    } else {
      this.data.lastStage = stageId;
    }

    if (modeKind === 'raid' || modeKind === 'defense') {
      this.data.raidsCompleted[stageId] = (this.data.raidsCompleted[stageId] ?? 0) + 1;
    }

    this.data.credits += breakdown.totalJt;
    this.addXp(breakdown.xpEarned);

    // Reward deployed companions with XP & kills share
    const deployed = this.getDeployedCompanions();
    if (deployed.length > 0) {
      const perXp = Math.max(30, Math.round(breakdown.xpEarned * 0.45));
      for (const comp of deployed) {
        this.addCompanionXp(comp.id, perXp, Math.floor(kills / Math.max(2, deployed.length * 2)));
      }
    }

    this.save();
    return breakdown;
  }

  public reset(): void {
    this.data = structuredClone(DEFAULT_SAVE);
    this.save();
  }
}
