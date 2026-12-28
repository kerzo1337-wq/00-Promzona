import {
  AudioFamily,
  CRYSTAL_TO_JT_RATE,
  DEFAULT_LOADOUT_SLOTS,
  getAverageShopWeaponPriceJt,
  getWeaponCatalogEntry,
  isOpticalScope,
  ScopeType,
  WEAPON_CATALOG,
  WEAPON_COUNT,
  WeaponAudioProfile,
  WeaponCategory,
  WeaponId,
} from './WeaponCatalog';

export type { WeaponId, WeaponCategory, ScopeType, AudioFamily, WeaponAudioProfile };

export interface WeaponStats {
  id: WeaponId;
  code: string;
  category: WeaponCategory;
  name: string;
  shortName: string;
  magSize: number;
  damagePerPellet: number;
  pellets: number;
  headshotMult: number;
  spreadPercent: number; // 5.0 .. 9.0 %
  spreadHip: number;
  spreadAds: number;
  spreadAirBonus: number;
  fireCooldown: number;
  pumpDelay: number;
  reloadTime: number;
  shellByShell: boolean;
  recoilPitch: number;
  recoilYaw: number;
  maxRange: number;
  penetrationPower: number;
  isAuto: boolean;
  scopeType: ScopeType;
  hasOpticalScope: boolean;
  adsFov: number;
  audio: WeaponAudioProfile;
}

export type UpgradeTrack = 'damage' | 'fireRate' | 'reload' | 'mag' | 'stability';

export interface WeaponUpgradeLevels {
  damage: number;
  fireRate: number;
  reload: number;
  mag: number;
  stability: number;
}

export const MAX_UPGRADE_LEVEL = 5;

export const UPGRADE_TRACKS: UpgradeTrack[] = [
  'damage',
  'fireRate',
  'reload',
  'mag',
  'stability',
];

export const WEAPON_IDS: WeaponId[] = WEAPON_CATALOG.map((w) => w.id);

export function createZeroUpgrades(): WeaponUpgradeLevels {
  return { damage: 0, fireRate: 0, reload: 0, mag: 0, stability: 0 };
}

export function getUpgradeCost(currentLevel: number): number {
  const table = [140, 240, 380, 560, 820];
  if (currentLevel < 0) return table[0];
  if (currentLevel >= MAX_UPGRADE_LEVEL) return 0;
  return table[currentLevel];
}

export function getWeaponStatsRecord(lang: 'ru' | 'en' = 'ru'): Record<WeaponId, WeaponStats> {
  const out: Record<WeaponId, WeaponStats> = {};
  for (const w of WEAPON_CATALOG) {
    out[w.id] = {
      id: w.id,
      code: w.code,
      category: w.category,
      name: w.name[lang],
      shortName: w.shortName[lang],
      magSize: w.magSize,
      damagePerPellet: w.damagePerPellet,
      pellets: w.pellets,
      headshotMult: w.headshotMult,
      spreadPercent: w.spreadPercent,
      spreadHip: w.spreadHip,
      spreadAds: w.spreadAds,
      spreadAirBonus: w.spreadAirBonus,
      fireCooldown: w.fireCooldown,
      pumpDelay: w.pumpDelay,
      reloadTime: w.reloadTime,
      shellByShell: w.shellByShell,
      recoilPitch: w.recoilPitch,
      recoilYaw: w.recoilYaw,
      maxRange: w.maxRange,
      penetrationPower: w.penetrationPower,
      isAuto: w.isAuto,
      scopeType: w.scopeType,
      hasOpticalScope: isOpticalScope(w.scopeType),
      adsFov: w.blueprint.adsFov,
      audio: w.audio,
    };
  }
  return out;
}

export const WEAPON_STATS: Record<WeaponId, WeaponStats> = getWeaponStatsRecord('ru');

export interface PlayerWeaponBonuses {
  damageMult?: number;
  reloadSpeedMult?: number;
}

export function getEffectiveWeaponStats(
  id: WeaponId,
  upgrades?: Partial<WeaponUpgradeLevels>,
  lang: 'ru' | 'en' = 'ru',
  playerBonuses?: PlayerWeaponBonuses
): WeaponStats {
  const entry = getWeaponCatalogEntry(id);
  const dmgLv = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, upgrades?.damage ?? 0));
  const rateLv = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, upgrades?.fireRate ?? 0));
  const relLv = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, upgrades?.reload ?? 0));
  const magLv = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, upgrades?.mag ?? 0));
  const stabLv = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, upgrades?.stability ?? 0));

  const dmgMult = (1 + dmgLv * 0.12) * (playerBonuses?.damageMult ?? 1);
  const rateMult = Math.max(0.55, 1 - rateLv * 0.07);
  const relMult = Math.max(0.42, (1 - relLv * 0.08) / Math.max(0.8, playerBonuses?.reloadSpeedMult ?? 1));
  const stabMult = Math.max(0.52, 1 - stabLv * 0.085);
  const magBonus = magLv === 0 ? 0 : Math.max(magLv, Math.round(entry.magSize * magLv * 0.15));

  return {
    id: entry.id,
    code: entry.code,
    category: entry.category,
    name: entry.name[lang],
    shortName: entry.shortName[lang],
    damagePerPellet: Math.round(entry.damagePerPellet * dmgMult * 10) / 10,
    pellets: entry.pellets,
    headshotMult: entry.headshotMult,
    fireCooldown: Math.max(0.045, entry.fireCooldown * rateMult),
    pumpDelay: entry.pumpDelay > 0 ? Math.max(0.18, entry.pumpDelay * rateMult) : 0,
    reloadTime: Math.max(0.24, entry.reloadTime * relMult),
    shellByShell: entry.shellByShell,
    magSize: entry.magSize + magBonus,
    spreadPercent: Math.round(entry.spreadPercent * stabMult * 10) / 10,
    spreadHip: entry.spreadHip * stabMult,
    spreadAds: entry.spreadAds * stabMult,
    spreadAirBonus: entry.spreadAirBonus * stabMult,
    recoilPitch: entry.recoilPitch * stabMult,
    recoilYaw: entry.recoilYaw * stabMult,
    maxRange: entry.maxRange,
    penetrationPower: entry.penetrationPower,
    isAuto: entry.isAuto,
    scopeType: entry.scopeType,
    hasOpticalScope: isOpticalScope(entry.scopeType),
    adsFov: entry.blueprint.adsFov,
    audio: entry.audio,
  };
}

export interface WeaponState {
  active: WeaponId;
  equippedSlots: WeaponId[];
  mag: Record<number, number>;
  reserve: Record<number, number>;
  fireTimer: number;
  pumpTimer: number;
  pendingPump: boolean;
  reloading: boolean;
  reloadTimer: number;
  kickCooldown: number;
}

export function createInitialWeaponState(equippedSlots: WeaponId[] = DEFAULT_LOADOUT_SLOTS): WeaponState {
  const slots = equippedSlots.length > 0 ? [...equippedSlots] : [...DEFAULT_LOADOUT_SLOTS];
  const mag: Record<number, number> = {};
  const reserve: Record<number, number> = {};
  for (let i = 0; i < WEAPON_COUNT; i++) {
    const w = WEAPON_CATALOG[i];
    mag[i] = w.magSize;
    reserve[i] = w.initialReserve;
  }
  return {
    active: slots[0],
    equippedSlots: slots,
    mag,
    reserve,
    fireTimer: 0,
    pumpTimer: 0,
    pendingPump: false,
    reloading: false,
    reloadTimer: 0,
    kickCooldown: 0,
  };
}

export interface RaidRewardBreakdown {
  baseJt: number;
  crystalsMined: number;
  crystalsBonusJt: number;
  totalJt: number;
  adBonusJt: number;
  adBonusCrystals: number;
  xpEarned: number;
  percentOfAvgWeapon: number;
}

export function computeRaidReward(
  modeKind: 'raid' | 'contract' | 'campaign' | 'zone' | 'defense',
  stageId: number,
  crystalsCollected: number,
  bossDefeated: boolean
): RaidRewardBreakdown {
  const avgPrice = getAverageShopWeaponPriceJt();
  const baseByZone: Record<number, number> = {
    1: 420,
    2: 520,
    3: 640,
    4: 780,
    5: 980,
    6: 560,
  };

  let baseJt = baseByZone[stageId] ?? (420 + stageId * 60);
  if (modeKind === 'raid') {
    baseJt = 540 + Math.max(0, stageId - 100) * 60;
  } else if (modeKind === 'defense') {
    baseJt = 560;
  }
  if (bossDefeated) baseJt += 140;

  const crystalsBonusJt = crystalsCollected * Math.round(CRYSTAL_TO_JT_RATE * 0.25);
  const totalJt = baseJt;
  const adBonusJt = Math.round(totalJt * 0.55);
  const adBonusCrystals = stageId >= 4 || modeKind === 'raid' ? 6 : 4;
  const xpEarned = Math.round(140 + stageId * 55 + crystalsCollected * 15 + (bossDefeated ? 160 : 0));
  const percentOfAvgWeapon = Math.round(((totalJt + crystalsCollected * CRYSTAL_TO_JT_RATE) / avgPrice) * 100);

  return {
    baseJt,
    crystalsMined: crystalsCollected,
    crystalsBonusJt,
    totalJt,
    adBonusJt,
    adBonusCrystals,
    xpEarned,
    percentOfAvgWeapon,
  };
}
