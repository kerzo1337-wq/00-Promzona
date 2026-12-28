import { LocalizedText } from '../levels/types';

export type WeaponId = number; // 0..49

export type WeaponCategory =
  | 'pistol'
  | 'shotgun'
  | 'smg'
  | 'rifle'
  | 'sniper'
  | 'heavy';

export type ScopeType =
  | 'none'
  | 'reflex'
  | 'holo'
  | 'acog'
  | 'pso1'
  | 'mildot'
  | 'awp'
  | 'heavy_optic';

export type AudioFamily =
  | 'pistol'
  | 'shotgun'
  | 'auto_shotgun'
  | 'smg'
  | 'rifle'
  | 'carbine'
  | 'sniper'
  | 'dmr'
  | 'lmg';

export interface WeaponAudioProfile {
  family: AudioFamily;
  pitchMul: number; // 0.68 .. 1.38
  punchGain: number; // 0.35 .. 1.1
  crackFreq: number; // Hz 1100 .. 4400
  bodyFreq: number; // Hz 380 .. 1400
  tailSec: number; // 0.08 .. 0.48
  suppressed?: boolean;
  mechDelay?: number;
}

export interface WeaponBlueprint {
  bodyColor: string;
  accentColor: string;
  gripColor: string;
  stockStyle: 'none' | 'solid' | 'skeleton' | 'folding' | 'bullpup' | 'sniper_thumbhole' | 'lmg_heavy';
  barrelLength: number; // 0.14 .. 0.68
  barrelRadius: number;
  receiverLength: number;
  receiverHeight: number;
  receiverWidth: number;
  magStyle: 'pistol' | 'curved_ak' | 'straight_ar' | 'drum' | 'box_lmg' | 'helical' | 'p90_top' | 'tube' | 'sniper_short';
  handguardStyle: 'wood' | 'polymer' | 'quadrail' | 'pump' | 'vented' | 'ribbed';
  muzzleStyle: 'standard' | 'brake' | 'suppressor' | 'cone' | 'double_barrel';
  hasVerticalGrip?: boolean;
  hasBipod?: boolean;
  hasTopHandle?: boolean;
  hasSideRail?: boolean;
  /** Hand IK anchor tweaks */
  leftWristOffset: [number, number, number];
  leftPose: 'palmSupport' | 'vertGrip';
  reloadMagOffset: [number, number, number];
  boltOffset: [number, number, number];
  hipPos: [number, number, number];
  adsPos: [number, number, number];
  adsFov: number;
}

export type WeaponTier = 1 | 2 | 3 | 4;

export interface WeaponCatalogEntry {
  id: WeaponId;
  code: string;
  tier: WeaponTier;
  category: WeaponCategory;
  name: LocalizedText;
  shortName: LocalizedText;
  desc: LocalizedText;
  priceJt: number; // Currency in ЖТ (Жетоны)
  crystalPrice: number; // Optional alternative fast-unlock price in Crystals (◈)
  ownedByDefault?: boolean;
  magSize: number;
  initialReserve: number;
  damagePerPellet: number;
  pellets: number;
  headshotMult: number;
  /** Explicit ballistic spread percent in the 5%..9% range requested */
  spreadPercent: number;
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
  audio: WeaponAudioProfile;
  blueprint: WeaponBlueprint;
}

export const CATEGORY_ORDER: WeaponCategory[] = [
  'pistol',
  'shotgun',
  'smg',
  'rifle',
  'sniper',
  'heavy',
];

export const CATEGORY_LABELS: Record<WeaponCategory, LocalizedText> = {
  pistol: { ru: 'Пистолеты', en: 'Pistols' },
  shotgun: { ru: 'Дробовики', en: 'Shotguns' },
  smg: { ru: 'Пистолеты-пулемёты', en: 'SMGs' },
  rifle: { ru: 'Штурмовые', en: 'Assault Rifles' },
  sniper: { ru: 'Снайперские', en: 'Snipers & DMR' },
  heavy: { ru: 'Пулемёты', en: 'Heavy LMGs' },
};

/** Converts 5..9% spread rating into physical angular dispersion */
export function spreadPercentToHipRadians(pct: number, pellets: number): number {
  const clamped = Math.max(5.0, Math.min(9.0, pct));
  const base = clamped * 0.0095; // 5.0% -> 0.0475 rad, 9.0% -> 0.0855 rad
  return pellets > 1 ? base * 1.05 : base;
}

interface RawWeaponSeed {
  id: number;
  code: string;
  cat: WeaponCategory;
  ru: string;
  en: string;
  shortRu: string;
  shortEn: string;
  descRu: string;
  descEn: string;
  priceJt: number;
  crystalPrice: number;
  owned?: boolean;
  mag: number;
  res: number;
  dmg: number;
  pellets: number;
  hs: number;
  spreadPct: number; // 5.0..9.0
  cd: number;
  pump: number;
  rel: number;
  sbs: boolean;
  recP: number;
  recY: number;
  range: number;
  pen: number;
  auto: boolean;
  scope: ScopeType;
  audio: WeaponAudioProfile;
  bp: Partial<WeaponBlueprint> & Pick<WeaponBlueprint, 'bodyColor' | 'accentColor' | 'gripColor'>;
}

function defaultBlueprintFor(cat: WeaponCategory, scope: ScopeType, override: RawWeaponSeed['bp']): WeaponBlueprint {
  const isOptical = scope === 'pso1' || scope === 'mildot' || scope === 'awp' || scope === 'heavy_optic';
  const base: WeaponBlueprint =
    cat === 'pistol'
      ? {
          bodyColor: '#252a30',
          accentColor: '#3a414a',
          gripColor: '#3b2418',
          stockStyle: 'none',
          barrelLength: 0.14,
          barrelRadius: 0.011,
          receiverLength: 0.21,
          receiverHeight: 0.036,
          receiverWidth: 0.032,
          magStyle: 'pistol',
          handguardStyle: 'polymer',
          muzzleStyle: 'standard',
          leftWristOffset: [-0.03, -0.082, 0.088],
          leftPose: 'palmSupport',
          reloadMagOffset: [-0.012, -0.135, 0.055],
          boltOffset: [-0.025, 0.024, 0.04],
          hipPos: [0.19, -0.13, -0.31],
          adsPos: [0.0, -0.05, -0.29],
          adsFov: 50,
        }
      : cat === 'shotgun'
      ? {
          bodyColor: '#22262b',
          accentColor: '#5a3a22',
          gripColor: '#4e2f1d',
          stockStyle: 'solid',
          barrelLength: 0.44,
          barrelRadius: 0.017,
          receiverLength: 0.28,
          receiverHeight: 0.056,
          receiverWidth: 0.048,
          magStyle: 'tube',
          handguardStyle: 'pump',
          muzzleStyle: 'standard',
          leftWristOffset: [-0.026, -0.072, -0.248],
          leftPose: 'palmSupport',
          reloadMagOffset: [-0.025, -0.05, -0.04],
          boltOffset: [-0.028, -0.055, -0.22],
          hipPos: [0.21, -0.145, -0.18],
          adsPos: [0.0, -0.054, -0.18],
          adsFov: 52,
        }
      : cat === 'smg'
      ? {
          bodyColor: '#1f242a',
          accentColor: '#363d47',
          gripColor: '#1b1e23',
          stockStyle: 'folding',
          barrelLength: 0.21,
          barrelRadius: 0.012,
          receiverLength: 0.26,
          receiverHeight: 0.05,
          receiverWidth: 0.042,
          magStyle: 'curved_ak',
          handguardStyle: 'quadrail',
          muzzleStyle: 'standard',
          hasVerticalGrip: true,
          leftWristOffset: [-0.036, -0.072, -0.185],
          leftPose: 'vertGrip',
          reloadMagOffset: [-0.018, -0.135, -0.125],
          boltOffset: [0.042, 0.02, -0.06],
          hipPos: [0.195, -0.142, -0.24],
          adsPos: [0.0, -0.064, -0.21],
          adsFov: 48,
        }
      : cat === 'sniper'
      ? {
          bodyColor: '#2c362c',
          accentColor: '#485644',
          gripColor: '#1c2023',
          stockStyle: 'sniper_thumbhole',
          barrelLength: 0.54,
          barrelRadius: 0.014,
          receiverLength: 0.34,
          receiverHeight: 0.056,
          receiverWidth: 0.048,
          magStyle: 'sniper_short',
          handguardStyle: 'polymer',
          muzzleStyle: 'brake',
          hasBipod: true,
          leftWristOffset: [-0.03, -0.056, -0.228],
          leftPose: 'palmSupport',
          reloadMagOffset: [-0.015, -0.115, -0.105],
          boltOffset: [0.048, 0.024, 0.03],
          hipPos: [0.22, -0.155, -0.17],
          adsPos: [0.0, -0.088, -0.275],
          adsFov: scope === 'awp' ? 18 : scope === 'mildot' || scope === 'heavy_optic' ? 22 : scope === 'pso1' ? 28 : 36,
        }
      : cat === 'heavy'
      ? {
          bodyColor: '#25292e',
          accentColor: '#3f4742',
          gripColor: '#3a2b1d',
          stockStyle: 'lmg_heavy',
          barrelLength: 0.5,
          barrelRadius: 0.016,
          receiverLength: 0.36,
          receiverHeight: 0.068,
          receiverWidth: 0.062,
          magStyle: 'box_lmg',
          handguardStyle: 'vented',
          muzzleStyle: 'cone',
          hasBipod: true,
          hasTopHandle: true,
          leftWristOffset: [-0.046, -0.06, -0.245],
          leftPose: 'palmSupport',
          reloadMagOffset: [-0.035, -0.145, -0.13],
          boltOffset: [0.056, 0.022, -0.09],
          hipPos: [0.23, -0.168, -0.18],
          adsPos: [0.0, -0.074, -0.17],
          adsFov: 44,
        }
      : {
          bodyColor: '#262b30',
          accentColor: '#4c3825',
          gripColor: '#482818',
          stockStyle: 'solid',
          barrelLength: 0.36,
          barrelRadius: 0.013,
          receiverLength: 0.31,
          receiverHeight: 0.054,
          receiverWidth: 0.046,
          magStyle: 'curved_ak',
          handguardStyle: 'quadrail',
          muzzleStyle: 'brake',
          leftWristOffset: [-0.028, -0.052, -0.198],
          leftPose: 'palmSupport',
          reloadMagOffset: [-0.02, -0.14, -0.14],
          boltOffset: [0.045, 0.02, -0.07],
          hipPos: [0.2, -0.15, -0.22],
          adsPos: [0.0, -0.072, -0.2],
          adsFov: isOptical ? 30 : scope === 'acog' ? 36 : 46,
        };

  return {
    ...base,
    ...override,
  };
}

const RAW_WEAPONS: RawWeaponSeed[] = [
  // ==================== PISTOLS (0..7) ====================
  {
    id: 0, code: 'PM-9', cat: 'pistol', owned: true,
    ru: 'ПМ-9 «Грач-М»', en: 'PM-9 Grach', shortRu: 'ПМ-9', shortEn: 'PM-9',
    descRu: 'Табельный пистолет 9×18. Лёгкий и надёжный.', descEn: 'Service 9x18 sidearm. Compact and reliable.',
    priceJt: 0, crystalPrice: 0, mag: 8, res: 48, dmg: 32, pellets: 1, hs: 2.3, spreadPct: 5.4,
    cd: 0.2, pump: 0, rel: 1.05, sbs: false, recP: 0.022, recY: 0.009, range: 58, pen: 1, auto: false, scope: 'none',
    audio: { family: 'pistol', pitchMul: 1.0, punchGain: 0.56, crackFreq: 3800, bodyFreq: 1700, tailSec: 0.14 },
    bp: { bodyColor: '#252a30', accentColor: '#39414a', gripColor: '#5c261c' },
  },
  {
    id: 1, code: 'TT-33', cat: 'pistol',
    ru: 'ТТ-33 «Токарь»', en: 'TT-33 Tokarev', shortRu: 'ТТ-33', shortEn: 'TT-33',
    descRu: 'Высокая пробивная мощность 7.62×25.', descEn: 'High-velocity 7.62x25 armor-piercing round.',
    priceJt: 1150, crystalPrice: 32, mag: 8, res: 48, dmg: 41, pellets: 1, hs: 2.45, spreadPct: 5.8,
    cd: 0.22, pump: 0, rel: 1.12, sbs: false, recP: 0.027, recY: 0.01, range: 66, pen: 2, auto: false, scope: 'none',
    audio: { family: 'pistol', pitchMul: 1.14, punchGain: 0.68, crackFreq: 4200, bodyFreq: 2100, tailSec: 0.16 },
    bp: { bodyColor: '#1f2328', accentColor: '#4c525a', gripColor: '#231c18', barrelLength: 0.16 },
  },
  {
    id: 2, code: 'APS-9', cat: 'pistol',
    ru: 'АПС «Стечкин»', en: 'APS Stechkin', shortRu: 'АПС', shortEn: 'APS',
    descRu: 'Автоматический пистолет на 20 патронов.', descEn: 'Full-auto machine pistol with 20-round mag.',
    priceJt: 1650, crystalPrice: 46, mag: 20, res: 80, dmg: 25, pellets: 1, hs: 2.1, spreadPct: 6.9,
    cd: 0.095, pump: 0, rel: 1.28, sbs: false, recP: 0.018, recY: 0.012, range: 52, pen: 1, auto: true, scope: 'none',
    audio: { family: 'pistol', pitchMul: 1.22, punchGain: 0.52, crackFreq: 3500, bodyFreq: 1950, tailSec: 0.11 },
    bp: { bodyColor: '#2a3036', accentColor: '#49525c', gripColor: '#63291b', barrelLength: 0.17, receiverLength: 0.24 },
  },
  {
    id: 3, code: 'PYA-19', cat: 'pistol',
    ru: 'ПЯ «Ярыгин»', en: 'PYa Yarygin', shortRu: 'ПЯ 9×19', shortEn: 'PYa 9x19',
    descRu: 'Полимерная рамка, 18 патронов, коллиматор.', descEn: 'Modern 18-round tactical pistol with micro reflex.',
    priceJt: 1450, crystalPrice: 40, mag: 18, res: 72, dmg: 31, pellets: 1, hs: 2.25, spreadPct: 5.5,
    cd: 0.17, pump: 0, rel: 1.1, sbs: false, recP: 0.02, recY: 0.008, range: 60, pen: 2, auto: false, scope: 'reflex',
    audio: { family: 'pistol', pitchMul: 0.96, punchGain: 0.6, crackFreq: 3400, bodyFreq: 1600, tailSec: 0.13 },
    bp: { bodyColor: '#1b1e23', accentColor: '#373e47', gripColor: '#16181c', barrelLength: 0.15 },
  },
  {
    id: 4, code: 'OC-33', cat: 'pistol',
    ru: 'ОЦ-33 «Пернач»', en: 'OC-33 Pernach', shortRu: 'ОЦ-33', shortEn: 'OC-33',
    descRu: 'Штурмовой авто-пистолет повышенного темпа.', descEn: 'High-ROF tactical automatic sidearm.',
    priceJt: 1950, crystalPrice: 54, mag: 27, res: 108, dmg: 23, pellets: 1, hs: 2.05, spreadPct: 7.4,
    cd: 0.078, pump: 0, rel: 1.32, sbs: false, recP: 0.017, recY: 0.013, range: 50, pen: 1, auto: true, scope: 'none',
    audio: { family: 'pistol', pitchMul: 1.3, punchGain: 0.5, crackFreq: 3900, bodyFreq: 2200, tailSec: 0.1 },
    bp: { bodyColor: '#2c3238', accentColor: '#485058', gripColor: '#202429', barrelLength: 0.18 },
  },
  {
    id: 5, code: 'PSS-S', cat: 'pistol',
    ru: 'ПСС «Шёпот»', en: 'PSS Whisper', shortRu: 'ПСС ТИХ.', shortEn: 'PSS SUPP.',
    descRu: 'Бесшумный пистолет спецназа с глушителем.', descEn: 'Covert integrally suppressed spetsnaz sidearm.',
    priceJt: 2150, crystalPrice: 60, mag: 12, res: 60, dmg: 44, pellets: 1, hs: 2.55, spreadPct: 5.0,
    cd: 0.21, pump: 0, rel: 1.18, sbs: false, recP: 0.016, recY: 0.006, range: 64, pen: 2, auto: false, scope: 'reflex',
    audio: { family: 'dmr', pitchMul: 1.35, punchGain: 0.36, crackFreq: 2100, bodyFreq: 1100, tailSec: 0.08, suppressed: true },
    bp: { bodyColor: '#21262c', accentColor: '#36404a', gripColor: '#181c20', muzzleStyle: 'suppressor', barrelLength: 0.2 },
  },
  {
    id: 6, code: 'USP-45', cat: 'pistol',
    ru: 'USP-45 «Периметр»', en: 'USP-45 Tactical', shortRu: 'USP-45', shortEn: 'USP-45',
    descRu: 'Крупнокалиберный .45 с глушителем и прицелом.', descEn: 'Match-grade .45 tactical pistol with suppressor.',
    priceJt: 2350, crystalPrice: 65, mag: 12, res: 60, dmg: 49, pellets: 1, hs: 2.5, spreadPct: 5.2,
    cd: 0.22, pump: 0, rel: 1.16, sbs: false, recP: 0.024, recY: 0.008, range: 66, pen: 2, auto: false, scope: 'reflex',
    audio: { family: 'dmr', pitchMul: 1.15, punchGain: 0.44, crackFreq: 1950, bodyFreq: 980, tailSec: 0.09, suppressed: true },
    bp: { bodyColor: '#1c2026', accentColor: '#484f58', gripColor: '#15181c', muzzleStyle: 'suppressor', barrelLength: 0.21 },
  },
  {
    id: 7, code: 'RSH-12', cat: 'pistol',
    ru: 'РШ-12 «Кувалда»', en: 'RSh-12 Sledgehammer', shortRu: 'РШ-12', shortEn: 'RSH-12',
    descRu: 'Штурмовой револьвер калибра 12.7×55.', descEn: 'Brutal 12.7mm heavy assault revolver.',
    priceJt: 2850, crystalPrice: 78, mag: 5, res: 35, dmg: 92, pellets: 1, hs: 2.75, spreadPct: 6.2,
    cd: 0.44, pump: 0, rel: 1.68, sbs: false, recP: 0.062, recY: 0.018, range: 76, pen: 3, auto: false, scope: 'reflex',
    audio: { family: 'sniper', pitchMul: 1.1, punchGain: 0.92, crackFreq: 3100, bodyFreq: 780, tailSec: 0.28 },
    bp: { bodyColor: '#353a40', accentColor: '#69727c', gripColor: '#3f271a', magStyle: 'drum', barrelLength: 0.19, muzzleStyle: 'brake' },
  },

  // ==================== SHOTGUNS (8..15) ====================
  {
    id: 8, code: 'MP-133', cat: 'shotgun', owned: true,
    ru: 'МР-133 «Коршун»', en: 'MP-133 Pump 12ga', shortRu: 'МР-133', shortEn: 'MP-133',
    descRu: 'Помповое ружьё 12 калибра. Надёжная классика.', descEn: 'Dependable 12-gauge pump-action shotgun.',
    priceJt: 0, crystalPrice: 0, mag: 6, res: 30, dmg: 22, pellets: 7, hs: 1.75, spreadPct: 7.4,
    cd: 0.32, pump: 0.42, rel: 0.48, sbs: true, recP: 0.052, recY: 0.015, range: 44, pen: 1, auto: false, scope: 'none',
    audio: { family: 'shotgun', pitchMul: 1.0, punchGain: 0.95, crackFreq: 2400, bodyFreq: 950, tailSec: 0.36, mechDelay: 0.16 },
    bp: { bodyColor: '#23282e', accentColor: '#404750', gripColor: '#64381f', handguardStyle: 'pump' },
  },
  {
    id: 9, code: 'TOZ-34', cat: 'shotgun',
    ru: 'ТОЗ-34 «Егерь»', en: 'TOZ-34 Jaeger', shortRu: 'ТОЗ-34', shortEn: 'TOZ-34',
    descRu: 'Охотничья вертикалка на 2 мощных выстрела.', descEn: 'High-damage over-under double-barrel shotgun.',
    priceJt: 1350, crystalPrice: 38, mag: 2, res: 28, dmg: 32, pellets: 8, hs: 1.85, spreadPct: 8.1,
    cd: 0.22, pump: 0, rel: 0.65, sbs: true, recP: 0.068, recY: 0.02, range: 46, pen: 1, auto: false, scope: 'none',
    audio: { family: 'shotgun', pitchMul: 0.86, punchGain: 1.05, crackFreq: 2100, bodyFreq: 760, tailSec: 0.42 },
    bp: { bodyColor: '#2e2b29', accentColor: '#6d4024', gripColor: '#5c3119', muzzleStyle: 'double_barrel', barrelLength: 0.52 },
  },
  {
    id: 10, code: 'KS-23', cat: 'shotgun',
    ru: 'КС-23 «Дрозд»', en: 'KS-23 Carbine', shortRu: 'КС-23', shortEn: 'KS-23',
    descRu: 'Крупнокалиберная карабин-пушка 23 мм.', descEn: 'Massive 23mm special-purpose heavy shotgun.',
    priceJt: 2250, crystalPrice: 62, mag: 4, res: 24, dmg: 29, pellets: 9, hs: 1.8, spreadPct: 8.8,
    cd: 0.36, pump: 0.48, rel: 0.54, sbs: true, recP: 0.075, recY: 0.022, range: 40, pen: 2, auto: false, scope: 'none',
    audio: { family: 'shotgun', pitchMul: 0.72, punchGain: 1.1, crackFreq: 1700, bodyFreq: 560, tailSec: 0.46, mechDelay: 0.19 },
    bp: { bodyColor: '#262b2d', accentColor: '#4e555b', gripColor: '#4a3322', barrelRadius: 0.022, handguardStyle: 'pump' },
  },
  {
    id: 11, code: 'M590', cat: 'shotgun',
    ru: 'Моссберг М590 «Штурм»', en: 'Mossberg M590', shortRu: 'М590', shortEn: 'M590',
    descRu: 'Тактическая помпа на 8 зарядов с планкой.', descEn: '8-round tactical combat pump with heatshield.',
    priceJt: 1900, crystalPrice: 52, mag: 8, res: 40, dmg: 24, pellets: 7, hs: 1.78, spreadPct: 6.9,
    cd: 0.28, pump: 0.36, rel: 0.44, sbs: true, recP: 0.049, recY: 0.014, range: 46, pen: 1, auto: false, scope: 'reflex',
    audio: { family: 'shotgun', pitchMul: 1.06, punchGain: 0.94, crackFreq: 2650, bodyFreq: 1020, tailSec: 0.33, mechDelay: 0.14 },
    bp: { bodyColor: '#1d2126', accentColor: '#363d45', gripColor: '#191d22', handguardStyle: 'pump', muzzleStyle: 'brake' },
  },
  {
    id: 12, code: 'SPAS-12', cat: 'shotgun',
    ru: 'SPAS-12 «Спартанец»', en: 'SPAS-12 Combat', shortRu: 'SPAS-12', shortEn: 'SPAS-12',
    descRu: 'Легендарный штурмовой дробовик со щитком ствола.', descEn: 'Iconic dual-mode combat shotgun with folding stock.',
    priceJt: 2700, crystalPrice: 74, mag: 8, res: 40, dmg: 23, pellets: 8, hs: 1.78, spreadPct: 7.2,
    cd: 0.34, pump: 0, rel: 0.42, sbs: true, recP: 0.048, recY: 0.016, range: 46, pen: 1, auto: false, scope: 'none',
    audio: { family: 'auto_shotgun', pitchMul: 0.92, punchGain: 0.96, crackFreq: 2300, bodyFreq: 860, tailSec: 0.32 },
    bp: { bodyColor: '#1d2024', accentColor: '#3f464e', gripColor: '#1b1f24', stockStyle: 'folding', handguardStyle: 'vented', barrelLength: 0.46 },
  },
  {
    id: 13, code: 'XM1014', cat: 'shotgun',
    ru: 'XM1014 «Рысь»', en: 'XM1014 Tactical', shortRu: 'XM1014', shortEn: 'XM1014',
    descRu: 'Скорострельный полуавтоматический дробовик.', descEn: 'Fast gas-operated tactical semi-auto shotgun.',
    priceJt: 2950, crystalPrice: 82, mag: 7, res: 42, dmg: 21, pellets: 7, hs: 1.75, spreadPct: 7.5,
    cd: 0.23, pump: 0, rel: 0.4, sbs: true, recP: 0.042, recY: 0.015, range: 45, pen: 1, auto: false, scope: 'holo',
    audio: { family: 'auto_shotgun', pitchMul: 1.08, punchGain: 0.88, crackFreq: 2550, bodyFreq: 980, tailSec: 0.26 },
    bp: { bodyColor: '#25292e', accentColor: '#4c525a', gripColor: '#1e2226', stockStyle: 'solid', handguardStyle: 'polymer' },
  },
  {
    id: 14, code: 'SAIGA-12K', cat: 'shotgun',
    ru: 'Сайга-12К «Молот»', en: 'Saiga-12K Hammer', shortRu: 'САЙГА-12К', shortEn: 'SAIGA-12K',
    descRu: 'Автоматический дробовик на платформе АК с барабаном.', descEn: 'Full-auto AK-pattern combat shotgun with drum.',
    priceJt: 3300, crystalPrice: 92, mag: 10, res: 50, dmg: 20, pellets: 6, hs: 1.7, spreadPct: 8.2,
    cd: 0.24, pump: 0, rel: 1.9, sbs: false, recP: 0.044, recY: 0.018, range: 42, pen: 1, auto: true, scope: 'holo',
    audio: { family: 'auto_shotgun', pitchMul: 0.96, punchGain: 0.9, crackFreq: 2250, bodyFreq: 920, tailSec: 0.28 },
    bp: { bodyColor: '#1c2024', accentColor: '#363d44', gripColor: '#22262b', magStyle: 'drum', handguardStyle: 'vented' },
  },
  {
    id: 15, code: 'VEPR-12', cat: 'shotgun',
    ru: 'Вепрь-12 «Берсерк»', en: 'Vepr-12 Berserk', shortRu: 'ВЕПРЬ-12', shortEn: 'VEPR-12',
    descRu: 'Тяжёлый штурмовой дробовик с высоким темпом огня.', descEn: 'Heavy railed drum-fed auto shotgun.',
    priceJt: 3650, crystalPrice: 102, mag: 12, res: 60, dmg: 21, pellets: 7, hs: 1.72, spreadPct: 8.5,
    cd: 0.21, pump: 0, rel: 2.0, sbs: false, recP: 0.046, recY: 0.019, range: 44, pen: 2, auto: true, scope: 'reflex',
    audio: { family: 'auto_shotgun', pitchMul: 0.88, punchGain: 0.95, crackFreq: 2050, bodyFreq: 820, tailSec: 0.3 },
    bp: { bodyColor: '#272c31', accentColor: '#4e5862', gripColor: '#1f2328', magStyle: 'drum', handguardStyle: 'quadrail', muzzleStyle: 'brake' },
  },

  // ==================== SMGs (16..23) ====================
  {
    id: 16, code: 'PP-19', cat: 'smg',
    ru: 'ПП-19 «Витязь»', en: 'PP-19 Vityaz', shortRu: 'ПП-19', shortEn: 'PP-19',
    descRu: 'Компактный пистолет-пулемёт 9×19 с тактической рукоятью.', descEn: 'Compact 9x19 SMG with vertical foregrip.',
    priceJt: 1750, crystalPrice: 48, mag: 30, res: 120, dmg: 20, pellets: 1, hs: 1.95, spreadPct: 6.4,
    cd: 0.075, pump: 0, rel: 1.3, sbs: false, recP: 0.014, recY: 0.011, range: 52, pen: 1, auto: true, scope: 'reflex',
    audio: { family: 'smg', pitchMul: 1.0, punchGain: 0.52, crackFreq: 2250, bodyFreq: 950, tailSec: 0.1 },
    bp: { bodyColor: '#1d2228', accentColor: '#363d45', gripColor: '#161a1f', hasVerticalGrip: true },
  },
  {
    id: 17, code: 'MP5', cat: 'smg',
    ru: 'MP5 «Кобра»', en: 'MP5 Cobra', shortRu: 'MP5', shortEn: 'MP5',
    descRu: 'Классический ПП с мягкой отдачей и высокой кучностью.', descEn: 'Roller-delayed 9mm SMG with smooth recoil.',
    priceJt: 1950, crystalPrice: 54, mag: 30, res: 120, dmg: 21, pellets: 1, hs: 2.0, spreadPct: 5.5,
    cd: 0.072, pump: 0, rel: 1.28, sbs: false, recP: 0.012, recY: 0.009, range: 55, pen: 1, auto: true, scope: 'none',
    audio: { family: 'smg', pitchMul: 1.12, punchGain: 0.48, crackFreq: 2500, bodyFreq: 1120, tailSec: 0.095 },
    bp: { bodyColor: '#1c2026', accentColor: '#2d333a', gripColor: '#14171b', stockStyle: 'solid', handguardStyle: 'polymer' },
  },
  {
    id: 18, code: 'MP5SD', cat: 'smg',
    ru: 'MP5SD «Тень»', en: 'MP5SD Shadow', shortRu: 'MP5SD', shortEn: 'MP5SD',
    descRu: 'Интегрированный глушитель для тихой зачистки.', descEn: 'Integrally suppressed CQB tactical SMG.',
    priceJt: 2250, crystalPrice: 62, mag: 30, res: 120, dmg: 22, pellets: 1, hs: 2.1, spreadPct: 5.1,
    cd: 0.074, pump: 0, rel: 1.32, sbs: false, recP: 0.011, recY: 0.007, range: 56, pen: 1, auto: true, scope: 'holo',
    audio: { family: 'dmr', pitchMul: 1.42, punchGain: 0.34, crackFreq: 1650, bodyFreq: 780, tailSec: 0.075, suppressed: true },
    bp: { bodyColor: '#1c2025', accentColor: '#2f353d', gripColor: '#15181d', muzzleStyle: 'suppressor', barrelLength: 0.28 },
  },
  {
    id: 19, code: 'UMP-45', cat: 'smg',
    ru: 'UMP-45 «Бастион»', en: 'UMP-45 Bastion', shortRu: 'UMP-45', shortEn: 'UMP-45',
    descRu: 'Ударный калибр .45 ACP против бронированных целей.', descEn: 'Heavy-hitting .45 ACP tactical SMG.',
    priceJt: 2300, crystalPrice: 64, mag: 25, res: 100, dmg: 28, pellets: 1, hs: 2.05, spreadPct: 6.2,
    cd: 0.095, pump: 0, rel: 1.34, sbs: false, recP: 0.018, recY: 0.011, range: 56, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'smg', pitchMul: 0.78, punchGain: 0.66, crackFreq: 1850, bodyFreq: 720, tailSec: 0.13 },
    bp: { bodyColor: '#23272c', accentColor: '#3f464f', gripColor: '#181c20', magStyle: 'straight_ar', handguardStyle: 'quadrail' },
  },
  {
    id: 20, code: 'PP-90', cat: 'smg',
    ru: 'ПП-90 «Бизон»', en: 'PP-19 Bizon', shortRu: 'БИЗОН', shortEn: 'BIZON',
    descRu: 'Шнековый магазин на 64 патрона для затяжных атак.', descEn: '64-round helical magazine SMG for horde clearing.',
    priceJt: 2450, crystalPrice: 68, mag: 64, res: 192, dmg: 18, pellets: 1, hs: 1.9, spreadPct: 7.3,
    cd: 0.082, pump: 0, rel: 1.75, sbs: false, recP: 0.015, recY: 0.012, range: 50, pen: 1, auto: true, scope: 'none',
    audio: { family: 'smg', pitchMul: 1.05, punchGain: 0.5, crackFreq: 2300, bodyFreq: 990, tailSec: 0.1 },
    bp: { bodyColor: '#21262c', accentColor: '#434b54', gripColor: '#4f2818', magStyle: 'helical', hasVerticalGrip: false },
  },
  {
    id: 21, code: 'SR-2M', cat: 'smg',
    ru: 'СР-2 «Вереск»', en: 'SR-2M Veresk', shortRu: 'СР-2М', shortEn: 'SR-2M',
    descRu: 'Высокий темп и бронебойный патрон 9×21.', descEn: 'High-ROF 9x21 armor-piercing Russian PDW.',
    priceJt: 2550, crystalPrice: 70, mag: 30, res: 120, dmg: 23, pellets: 1, hs: 2.05, spreadPct: 6.6,
    cd: 0.064, pump: 0, rel: 1.25, sbs: false, recP: 0.016, recY: 0.012, range: 54, pen: 2, auto: true, scope: 'reflex',
    audio: { family: 'smg', pitchMul: 1.28, punchGain: 0.54, crackFreq: 2900, bodyFreq: 1280, tailSec: 0.09 },
    bp: { bodyColor: '#23282e', accentColor: '#464d56', gripColor: '#1b1f23', magStyle: 'straight_ar', hasVerticalGrip: true, barrelLength: 0.18 },
  },
  {
    id: 22, code: 'MP7', cat: 'smg',
    ru: 'MP7 «Стриж»', en: 'MP7 Swift', shortRu: 'MP7', shortEn: 'MP7',
    descRu: 'Ультрабыстрый PDW калибра 4.6×30.', descEn: 'Ultra-high cyclic PDW with sharp reflex dot.',
    priceJt: 2700, crystalPrice: 74, mag: 40, res: 160, dmg: 19, pellets: 1, hs: 2.1, spreadPct: 5.7,
    cd: 0.058, pump: 0, rel: 1.28, sbs: false, recP: 0.013, recY: 0.01, range: 58, pen: 2, auto: true, scope: 'reflex',
    audio: { family: 'smg', pitchMul: 1.38, punchGain: 0.46, crackFreq: 3300, bodyFreq: 1450, tailSec: 0.085 },
    bp: { bodyColor: '#1c2026', accentColor: '#3d454e', gripColor: '#161a1e', magStyle: 'pistol', hasVerticalGrip: true, barrelLength: 0.17 },
  },
  {
    id: 23, code: 'P90', cat: 'smg',
    ru: 'P90 «Улей»', en: 'P90 Hive', shortRu: 'P90', shortEn: 'P90',
    descRu: 'Футуристичный булл-пап на 50 патронов.', descEn: '50-round top-fed bullpup PDW built for swarms.',
    priceJt: 3050, crystalPrice: 84, mag: 50, res: 200, dmg: 20, pellets: 1, hs: 2.05, spreadPct: 5.4,
    cd: 0.062, pump: 0, rel: 1.6, sbs: false, recP: 0.012, recY: 0.009, range: 60, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'smg', pitchMul: 1.24, punchGain: 0.5, crackFreq: 2800, bodyFreq: 1180, tailSec: 0.09 },
    bp: { bodyColor: '#25292e', accentColor: '#4c535b', gripColor: '#1b1f23', stockStyle: 'bullpup', magStyle: 'p90_top', barrelLength: 0.2 },
  },

  // ==================== ASSAULT RIFLES (24..35) ====================
  {
    id: 24, code: 'AKS-74U', cat: 'rifle',
    ru: 'АКС-74У «Ксюха»', en: 'AKS-74U Krinkov', shortRu: 'АКС-74У', shortEn: 'AKS-74U',
    descRu: 'Короткий десантный автомат 5.45 мм.', descEn: 'Compact 5.45mm paratrooper carbine.',
    priceJt: 2100, crystalPrice: 58, mag: 30, res: 120, dmg: 26, pellets: 1, hs: 2.1, spreadPct: 6.5,
    cd: 0.102, pump: 0, rel: 1.5, sbs: false, recP: 0.019, recY: 0.011, range: 70, pen: 2, auto: true, scope: 'none',
    audio: { family: 'carbine', pitchMul: 1.0, punchGain: 0.68, crackFreq: 2900, bodyFreq: 840, tailSec: 0.15 },
    bp: { bodyColor: '#262b30', accentColor: '#6b3e22', gripColor: '#5c2618', stockStyle: 'folding', handguardStyle: 'wood', barrelLength: 0.26, muzzleStyle: 'cone' },
  },
  {
    id: 25, code: 'AK-74M', cat: 'rifle',
    ru: 'АК-74М «Север»', en: 'AK-74M North', shortRu: 'АК-74М', shortEn: 'AK-74M',
    descRu: 'Полноразмерный армейский автомат 5.45.', descEn: 'Full-length modernized 5.45 service rifle.',
    priceJt: 2450, crystalPrice: 68, mag: 30, res: 120, dmg: 29, pellets: 1, hs: 2.15, spreadPct: 5.8,
    cd: 0.098, pump: 0, rel: 1.52, sbs: false, recP: 0.018, recY: 0.01, range: 78, pen: 2, auto: true, scope: 'none',
    audio: { family: 'rifle', pitchMul: 0.96, punchGain: 0.72, crackFreq: 2700, bodyFreq: 780, tailSec: 0.16 },
    bp: { bodyColor: '#1f2328', accentColor: '#363b42', gripColor: '#25282c', stockStyle: 'solid', handguardStyle: 'polymer', barrelLength: 0.38 },
  },
  {
    id: 26, code: 'M4A1', cat: 'rifle',
    ru: 'M4A1 «Рейнджер»', en: 'M4A1 Ranger', shortRu: 'M4A1', shortEn: 'M4A1',
    descRu: 'Модульный карабин 5.56 с коллиматором и планками.', descEn: 'Modular 5.56 carbine with quad-rail & reflex sight.',
    priceJt: 2650, crystalPrice: 74, mag: 30, res: 120, dmg: 28, pellets: 1, hs: 2.15, spreadPct: 5.4,
    cd: 0.085, pump: 0, rel: 1.38, sbs: false, recP: 0.015, recY: 0.009, range: 78, pen: 2, auto: true, scope: 'reflex',
    audio: { family: 'carbine', pitchMul: 1.15, punchGain: 0.65, crackFreq: 3250, bodyFreq: 960, tailSec: 0.14 },
    bp: { bodyColor: '#252a30', accentColor: '#48505a', gripColor: '#1b1f23', magStyle: 'straight_ar', handguardStyle: 'quadrail', hasVerticalGrip: true, barrelLength: 0.34 },
  },
  {
    id: 27, code: 'M4A1-S', cat: 'rifle',
    ru: 'M4A1-S «Глухарь»', en: 'M4A1-S Phantom', shortRu: 'M4A1-S', shortEn: 'M4A1-S',
    descRu: 'Бесшумная версия M4A1 с повышенной точностью.', descEn: 'Suppressed matte-black M4A1 with tight dispersion.',
    priceJt: 3050, crystalPrice: 84, mag: 25, res: 125, dmg: 31, pellets: 1, hs: 2.25, spreadPct: 5.0,
    cd: 0.088, pump: 0, rel: 1.35, sbs: false, recP: 0.013, recY: 0.007, range: 84, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'dmr', pitchMul: 1.28, punchGain: 0.42, crackFreq: 1800, bodyFreq: 680, tailSec: 0.09, suppressed: true },
    bp: { bodyColor: '#191d22', accentColor: '#2e343c', gripColor: '#14171a', magStyle: 'straight_ar', muzzleStyle: 'suppressor', barrelLength: 0.42, hasVerticalGrip: true },
  },
  {
    id: 28, code: 'AK-12', cat: 'rifle',
    ru: 'АК-12 «Гранит»', en: 'AK-12 Granite', shortRu: 'АК-12', shortEn: 'AK-12',
    descRu: 'Тактический АК последнего поколения с голографом.', descEn: 'Modernized railed 5.45 AK-12 with holo sight.',
    priceJt: 2850, crystalPrice: 78, mag: 30, res: 120, dmg: 30, pellets: 1, hs: 2.2, spreadPct: 5.3,
    cd: 0.088, pump: 0, rel: 1.42, sbs: false, recP: 0.016, recY: 0.009, range: 82, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'rifle', pitchMul: 1.04, punchGain: 0.72, crackFreq: 2850, bodyFreq: 860, tailSec: 0.15 },
    bp: { bodyColor: '#1d2227', accentColor: '#3a424b', gripColor: '#1a1e23', handguardStyle: 'quadrail', barrelLength: 0.39 },
  },
  {
    id: 29, code: 'HK416', cat: 'rifle',
    ru: 'HK416 «Альфа»', en: 'HK416 Alpha', shortRu: 'HK416', shortEn: 'HK416',
    descRu: 'Элитный штурмовой карабин спецгрупп.', descEn: 'Gas-piston elite assault rifle built for precision.',
    priceJt: 3250, crystalPrice: 90, mag: 30, res: 150, dmg: 31, pellets: 1, hs: 2.22, spreadPct: 5.1,
    cd: 0.079, pump: 0, rel: 1.32, sbs: false, recP: 0.014, recY: 0.008, range: 84, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'carbine', pitchMul: 1.08, punchGain: 0.7, crackFreq: 3100, bodyFreq: 900, tailSec: 0.14 },
    bp: { bodyColor: '#38362e', accentColor: '#585343', gripColor: '#1f201e', magStyle: 'straight_ar', handguardStyle: 'quadrail', hasVerticalGrip: true, barrelLength: 0.36 },
  },
  {
    id: 30, code: 'FAMAS', cat: 'rifle',
    ru: 'FAMAS «Горн»', en: 'FAMAS Clarion', shortRu: 'FAMAS', shortEn: 'FAMAS',
    descRu: 'Скорострельный булл-пап с высокой плотностью огня.', descEn: 'High-ROF French bullpup rifle for rapid bursts.',
    priceJt: 2600, crystalPrice: 72, mag: 25, res: 125, dmg: 25, pellets: 1, hs: 2.08, spreadPct: 6.7,
    cd: 0.068, pump: 0, rel: 1.48, sbs: false, recP: 0.015, recY: 0.011, range: 74, pen: 2, auto: true, scope: 'none',
    audio: { family: 'carbine', pitchMul: 1.24, punchGain: 0.62, crackFreq: 3400, bodyFreq: 1050, tailSec: 0.12 },
    bp: { bodyColor: '#21252b', accentColor: '#3e444e', gripColor: '#181c20', stockStyle: 'bullpup', hasTopHandle: true, magStyle: 'straight_ar', barrelLength: 0.32 },
  },
  {
    id: 31, code: 'AUG-A3', cat: 'rifle',
    ru: 'AUG A3 «Сокол»', en: 'AUG A3 Falcon', shortRu: 'AUG A3', shortEn: 'AUG A3',
    descRu: 'Оливковый булл-пап с тактическим прицелом ACOG.', descEn: 'Tactical olive bullpup fitted with ACOG optic.',
    priceJt: 2950, crystalPrice: 82, mag: 30, res: 120, dmg: 29, pellets: 1, hs: 2.2, spreadPct: 5.2,
    cd: 0.086, pump: 0, rel: 1.46, sbs: false, recP: 0.014, recY: 0.008, range: 86, pen: 2, auto: true, scope: 'acog',
    audio: { family: 'rifle', pitchMul: 1.12, punchGain: 0.66, crackFreq: 2950, bodyFreq: 880, tailSec: 0.14 },
    bp: { bodyColor: '#3f4c36', accentColor: '#262b30', gripColor: '#2f3a29', stockStyle: 'bullpup', magStyle: 'straight_ar', hasVerticalGrip: true, barrelLength: 0.38 },
  },
  {
    id: 32, code: 'GROZA', cat: 'rifle',
    ru: 'ОЦ-14 «Гроза»', en: 'OC-14 Groza', shortRu: 'ГРОЗА', shortEn: 'GROZA',
    descRu: 'Компактный штурмовой булл-пап калибра 9×39.', descEn: 'Heavy 9x39 urban bullpup assault rifle.',
    priceJt: 3100, crystalPrice: 86, mag: 20, res: 100, dmg: 38, pellets: 1, hs: 2.25, spreadPct: 6.1,
    cd: 0.095, pump: 0, rel: 1.44, sbs: false, recP: 0.019, recY: 0.01, range: 74, pen: 3, auto: true, scope: 'reflex',
    audio: { family: 'carbine', pitchMul: 0.84, punchGain: 0.78, crackFreq: 2150, bodyFreq: 690, tailSec: 0.16 },
    bp: { bodyColor: '#23282e', accentColor: '#4c3e2b', gripColor: '#202429', stockStyle: 'bullpup', hasTopHandle: true, barrelLength: 0.25 },
  },
  {
    id: 33, code: 'AN-94', cat: 'rifle',
    ru: 'АН-94 «Абакан»', en: 'AN-94 Abakan', shortRu: 'АН-94', shortEn: 'AN-94',
    descRu: 'Сверхточный автомат со смещённым импульсом.', descEn: 'Hyper-accurate twin-pulse tactical assault rifle.',
    priceJt: 3350, crystalPrice: 92, mag: 30, res: 150, dmg: 33, pellets: 1, hs: 2.3, spreadPct: 5.0,
    cd: 0.086, pump: 0, rel: 1.48, sbs: false, recP: 0.013, recY: 0.007, range: 90, pen: 2, auto: true, scope: 'acog',
    audio: { family: 'rifle', pitchMul: 1.18, punchGain: 0.68, crackFreq: 3100, bodyFreq: 910, tailSec: 0.14 },
    bp: { bodyColor: '#1e2328', accentColor: '#3b434d', gripColor: '#24292e', handguardStyle: 'polymer', barrelLength: 0.4 },
  },
  {
    id: 34, code: 'AS-VAL', cat: 'rifle',
    ru: 'АС «Вал»', en: 'AS Val', shortRu: 'АС ВАЛ', shortEn: 'AS VAL',
    descRu: 'Бесшумный штурмовой автомат с бронебойным 9×39.', descEn: 'Integrally suppressed 9x39 armor-piercing rifle.',
    priceJt: 3450, crystalPrice: 96, mag: 20, res: 120, dmg: 37, pellets: 1, hs: 2.3, spreadPct: 5.2,
    cd: 0.082, pump: 0, rel: 1.38, sbs: false, recP: 0.014, recY: 0.007, range: 82, pen: 3, auto: true, scope: 'holo',
    audio: { family: 'dmr', pitchMul: 1.08, punchGain: 0.46, crackFreq: 1600, bodyFreq: 540, tailSec: 0.09, suppressed: true },
    bp: { bodyColor: '#20252a', accentColor: '#3e332c', gripColor: '#4c2d20', stockStyle: 'skeleton', muzzleStyle: 'suppressor', barrelLength: 0.4 },
  },
  {
    id: 35, code: 'SCAR-H', cat: 'rifle',
    ru: 'SCAR-H «Титан»', en: 'SCAR-H Titan', shortRu: 'SCAR-H', shortEn: 'SCAR-H',
    descRu: 'Тяжёлая боевая винтовка 7.62×51 с оптикой ACOG.', descEn: 'Heavy 7.62x51 NATO battle rifle with ACOG.',
    priceJt: 3850, crystalPrice: 108, mag: 20, res: 100, dmg: 45, pellets: 1, hs: 2.35, spreadPct: 5.7,
    cd: 0.125, pump: 0, rel: 1.56, sbs: false, recP: 0.025, recY: 0.011, range: 94, pen: 3, auto: true, scope: 'acog',
    audio: { family: 'lmg', pitchMul: 0.88, punchGain: 0.84, crackFreq: 2550, bodyFreq: 710, tailSec: 0.2 },
    bp: { bodyColor: '#8d7955', accentColor: '#66573d', gripColor: '#383226', magStyle: 'straight_ar', handguardStyle: 'quadrail', hasVerticalGrip: true, barrelLength: 0.42 },
  },

  // ==================== SNIPERS & DMRs (36..43 — TRUE FULL-SCREEN SCOPES!) ====================
  {
    id: 36, code: 'SKS-D', cat: 'sniper',
    ru: 'СКС-Д «Разведчик»', en: 'SKS-D Recon', shortRu: 'СКС-Д', shortEn: 'SKS-D',
    descRu: 'Полуавтоматический карабин с оптическим прицелом.', descEn: 'Semi-auto tactical marksman rifle with optical scope.',
    priceJt: 2400, crystalPrice: 66, mag: 10, res: 50, dmg: 64, pellets: 1, hs: 2.55, spreadPct: 5.3,
    cd: 0.26, pump: 0, rel: 1.65, sbs: false, recP: 0.032, recY: 0.008, range: 104, pen: 2, auto: false, scope: 'pso1',
    audio: { family: 'rifle', pitchMul: 0.85, punchGain: 0.82, crackFreq: 2800, bodyFreq: 740, tailSec: 0.22 },
    bp: { bodyColor: '#2a2e33', accentColor: '#643a20', gripColor: '#5a321a', handguardStyle: 'wood', barrelLength: 0.48 },
  },
  {
    id: 37, code: 'VSK-94', cat: 'sniper',
    ru: 'ВСК-94 «Сумрак»', en: 'VSK-94 Dusk', shortRu: 'ВСК-94', shortEn: 'VSK-94',
    descRu: 'Малогабаритная бесшумная снайперская винтовка ПСО-1.', descEn: 'Compact suppressed 9x39 marksman rifle with PSO-1.',
    priceJt: 3150, crystalPrice: 88, mag: 20, res: 80, dmg: 46, pellets: 1, hs: 2.45, spreadPct: 5.1,
    cd: 0.16, pump: 0, rel: 1.48, sbs: false, recP: 0.015, recY: 0.006, range: 96, pen: 2, auto: true, scope: 'pso1',
    audio: { family: 'dmr', pitchMul: 1.05, punchGain: 0.42, crackFreq: 1550, bodyFreq: 520, tailSec: 0.085, suppressed: true },
    bp: { bodyColor: '#1f242a', accentColor: '#363d45', gripColor: '#21262c', stockStyle: 'skeleton', muzzleStyle: 'suppressor', barrelLength: 0.42 },
  },
  {
    id: 38, code: 'VSS', cat: 'sniper',
    ru: 'ВСС «Винторез»', en: 'VSS Vintorez', shortRu: 'ВСС', shortEn: 'VSS',
    descRu: 'Легендарная бесшумная снайперская винтовка 9×39.', descEn: 'Iconic suppressed 9x39 spetsnaz sniper rifle.',
    priceJt: 3550, crystalPrice: 98, mag: 20, res: 80, dmg: 48, pellets: 1, hs: 2.55, spreadPct: 5.0,
    cd: 0.135, pump: 0, rel: 1.45, sbs: false, recP: 0.013, recY: 0.005, range: 100, pen: 3, auto: true, scope: 'pso1',
    audio: { family: 'dmr', pitchMul: 0.98, punchGain: 0.4, crackFreq: 1450, bodyFreq: 480, tailSec: 0.085, suppressed: true },
    bp: { bodyColor: '#1e2226', accentColor: '#563420', gripColor: '#522f1a', stockStyle: 'sniper_thumbhole', muzzleStyle: 'suppressor', barrelLength: 0.44 },
  },
  {
    id: 39, code: 'SVD', cat: 'sniper',
    ru: 'СВД «Драгун»', en: 'SVD Dragunov', shortRu: 'СВД', shortEn: 'SVD',
    descRu: 'Полуавтоматическая 7.62×54R с реальной сеткой ПСО-1.', descEn: 'Classic 7.62x54R semi-auto sniper with true PSO-1 optic.',
    priceJt: 4100, crystalPrice: 115, mag: 10, res: 50, dmg: 96, pellets: 1, hs: 2.8, spreadPct: 5.4,
    cd: 0.34, pump: 0, rel: 1.82, sbs: false, recP: 0.045, recY: 0.009, range: 124, pen: 3, auto: false, scope: 'pso1',
    audio: { family: 'sniper', pitchMul: 0.96, punchGain: 0.92, crackFreq: 3300, bodyFreq: 980, tailSec: 0.34 },
    bp: { bodyColor: '#25292e', accentColor: '#693c21', gripColor: '#5d341c', stockStyle: 'sniper_thumbhole', barrelLength: 0.6, muzzleStyle: 'brake' },
  },
  {
    id: 40, code: 'MK14', cat: 'sniper',
    ru: 'MK14 EBR «Ястреб»', en: 'MK14 EBR Hawk', shortRu: 'MK14 EBR', shortEn: 'MK14 EBR',
    descRu: 'Тактическая шасси-винтовка с прицелом Mil-Dot.', descEn: 'Chassis-mounted 7.62 marksman rifle with Mil-Dot.',
    priceJt: 4400, crystalPrice: 122, mag: 15, res: 60, dmg: 84, pellets: 1, hs: 2.75, spreadPct: 5.2,
    cd: 0.27, pump: 0, rel: 1.75, sbs: false, recP: 0.038, recY: 0.009, range: 122, pen: 3, auto: false, scope: 'mildot',
    audio: { family: 'sniper', pitchMul: 1.06, punchGain: 0.86, crackFreq: 3100, bodyFreq: 890, tailSec: 0.3 },
    bp: { bodyColor: '#373e46', accentColor: '#56606b', gripColor: '#1f2328', magStyle: 'straight_ar', handguardStyle: 'quadrail', barrelLength: 0.52 },
  },
  {
    id: 41, code: 'SV-98', cat: 'sniper',
    ru: 'СВ-98 «Зенит»', en: 'SV-98 Zenith', shortRu: 'СВ-98', shortEn: 'SV-98',
    descRu: 'Болтовая снайперская винтовка 7.62×54R высокой мощности.', descEn: 'Bolt-action 7.62x54R precision rifle with Mil-Dot.',
    priceJt: 4800, crystalPrice: 134, mag: 5, res: 35, dmg: 145, pellets: 1, hs: 3.1, spreadPct: 5.1,
    cd: 0.88, pump: 0.34, rel: 2.0, sbs: false, recP: 0.068, recY: 0.01, range: 135, pen: 3, auto: false, scope: 'mildot',
    audio: { family: 'sniper', pitchMul: 1.0, punchGain: 0.96, crackFreq: 3600, bodyFreq: 1150, tailSec: 0.42, mechDelay: 0.16 },
    bp: { bodyColor: '#3b4a35', accentColor: '#25292e', gripColor: '#1d2226', stockStyle: 'sniper_thumbhole', barrelLength: 0.58, muzzleStyle: 'brake' },
  },
  {
    id: 42, code: 'AWP', cat: 'sniper',
    ru: 'AWP «Гринч» .338', en: 'AWP Magnum .338', shortRu: 'AWP .338', shortEn: 'AWP .338',
    descRu: 'Мощнейшая болтовка .338 Lapua с чистым 10× прицелом.', descEn: 'Arctic .338 Magnum bolt-action with clean 10x optical scope.',
    priceJt: 5600, crystalPrice: 155, mag: 5, res: 30, dmg: 185, pellets: 1, hs: 3.4, spreadPct: 5.0,
    cd: 0.96, pump: 0.38, rel: 2.15, sbs: false, recP: 0.078, recY: 0.011, range: 148, pen: 4, auto: false, scope: 'awp',
    audio: { family: 'sniper', pitchMul: 0.82, punchGain: 1.08, crackFreq: 3900, bodyFreq: 1320, tailSec: 0.48, mechDelay: 0.18 },
    bp: { bodyColor: '#3f5938', accentColor: '#1f2328', gripColor: '#2a3b25', stockStyle: 'sniper_thumbhole', barrelLength: 0.62, muzzleStyle: 'brake' },
  },
  {
    id: 43, code: 'M82-50', cat: 'sniper',
    ru: 'М82 «Молот-50»', en: 'M82 Hammer .50', shortRu: 'М82 .50', shortEn: 'M82 .50',
    descRu: 'Крупнокалиберная антиматериальная винтовка .50 BMG.', descEn: '.50 BMG anti-materiel sniper penetrating heavy cover.',
    priceJt: 6500, crystalPrice: 180, mag: 5, res: 25, dmg: 235, pellets: 1, hs: 3.2, spreadPct: 5.9,
    cd: 1.05, pump: 0, rel: 2.35, sbs: false, recP: 0.09, recY: 0.014, range: 156, pen: 5, auto: false, scope: 'heavy_optic',
    audio: { family: 'sniper', pitchMul: 0.68, punchGain: 1.15, crackFreq: 2800, bodyFreq: 680, tailSec: 0.52 },
    bp: { bodyColor: '#262b30', accentColor: '#48505a', gripColor: '#1b1f23', magStyle: 'sniper_short', handguardStyle: 'vented', barrelLength: 0.68, muzzleStyle: 'brake', hasBipod: true },
  },

  // ==================== HEAVY LMGs (44..49) ====================
  {
    id: 44, code: 'RPK-74', cat: 'heavy',
    ru: 'РПК-74М «Град»', en: 'RPK-74M Hail', shortRu: 'РПК-74М', shortEn: 'RPK-74M',
    descRu: 'Ручной пулемёт на платформе АК с барабаном 75.', descEn: '75-round drum-fed squad automatic rifle.',
    priceJt: 3400, crystalPrice: 95, mag: 75, res: 225, dmg: 29, pellets: 1, hs: 2.05, spreadPct: 7.2,
    cd: 0.096, pump: 0, rel: 2.15, sbs: false, recP: 0.02, recY: 0.012, range: 84, pen: 2, auto: true, scope: 'none',
    audio: { family: 'lmg', pitchMul: 1.12, punchGain: 0.8, crackFreq: 2800, bodyFreq: 860, tailSec: 0.18 },
    bp: { bodyColor: '#21252b', accentColor: '#4c3822', gripColor: '#4a291a', magStyle: 'drum', barrelLength: 0.48 },
  },
  {
    id: 45, code: 'L86', cat: 'heavy',
    ru: 'L86 «Шквал»', en: 'L86 Squall', shortRu: 'L86 LSW', shortEn: 'L86 LSW',
    descRu: 'Булл-пап пулемёт поддержки с точным прицелом.', descEn: 'Bullpup light support weapon with reflex sight.',
    priceJt: 3750, crystalPrice: 105, mag: 60, res: 180, dmg: 31, pellets: 1, hs: 2.1, spreadPct: 6.4,
    cd: 0.088, pump: 0, rel: 2.05, sbs: false, recP: 0.018, recY: 0.011, range: 86, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'lmg', pitchMul: 1.18, punchGain: 0.78, crackFreq: 2950, bodyFreq: 920, tailSec: 0.17 },
    bp: { bodyColor: '#364531', accentColor: '#22262b', gripColor: '#2b3627', stockStyle: 'bullpup', magStyle: 'drum', barrelLength: 0.46 },
  },
  {
    id: 46, code: 'M249', cat: 'heavy',
    ru: 'M249 «Пила»', en: 'M249 SAW', shortRu: 'M249', shortEn: 'M249',
    descRu: 'Ленточный пулемёт 5.56 с коробом на 100 патронов.', descEn: '100-round belt-fed 5.56 SAW with high fire rate.',
    priceJt: 4300, crystalPrice: 120, mag: 100, res: 300, dmg: 26, pellets: 1, hs: 2.0, spreadPct: 8.0,
    cd: 0.076, pump: 0, rel: 2.5, sbs: false, recP: 0.019, recY: 0.014, range: 86, pen: 2, auto: true, scope: 'holo',
    audio: { family: 'lmg', pitchMul: 1.16, punchGain: 0.84, crackFreq: 3100, bodyFreq: 940, tailSec: 0.19 },
    bp: { bodyColor: '#24292e', accentColor: '#3f4940', gripColor: '#1b1f23', magStyle: 'box_lmg', handguardStyle: 'quadrail', barrelLength: 0.46 },
  },
  {
    id: 47, code: 'PKM', cat: 'heavy',
    ru: 'ПКМ «Буран»', en: 'PKM Buran', shortRu: 'ПКМ', shortEn: 'PKM',
    descRu: 'Классический ленточный пулемёт 7.62×54R.', descEn: 'Heavy 7.62x54R belt-fed machine gun.',
    priceJt: 4650, crystalPrice: 130, mag: 80, res: 240, dmg: 34, pellets: 1, hs: 2.05, spreadPct: 7.8,
    cd: 0.094, pump: 0, rel: 2.55, sbs: false, recP: 0.023, recY: 0.014, range: 92, pen: 3, auto: true, scope: 'none',
    audio: { family: 'lmg', pitchMul: 1.0, punchGain: 0.92, crackFreq: 2700, bodyFreq: 880, tailSec: 0.21 },
    bp: { bodyColor: '#262b2f', accentColor: '#563922', gripColor: '#4c2c1b', magStyle: 'box_lmg', barrelLength: 0.52 },
  },
  {
    id: 48, code: 'PKP', cat: 'heavy',
    ru: 'ПКП «Печенег»', en: 'PKP Pecheneg', shortRu: 'ПКП', shortEn: 'PKP',
    descRu: 'Тяжёлый штурмовой пулемёт с принудительным охлаждением.', descEn: 'Heavy shrouded 7.62 machine gun with holo sight.',
    priceJt: 5200, crystalPrice: 145, mag: 100, res: 300, dmg: 36, pellets: 1, hs: 2.1, spreadPct: 7.4,
    cd: 0.09, pump: 0, rel: 2.45, sbs: false, recP: 0.021, recY: 0.013, range: 96, pen: 3, auto: true, scope: 'holo',
    audio: { family: 'lmg', pitchMul: 0.92, punchGain: 0.96, crackFreq: 2500, bodyFreq: 800, tailSec: 0.23 },
    bp: { bodyColor: '#20252a', accentColor: '#3a424b', gripColor: '#1b1f23', magStyle: 'box_lmg', handguardStyle: 'vented', barrelLength: 0.54 },
  },
  {
    id: 49, code: 'KORD-M', cat: 'heavy',
    ru: 'КОРД-М «Вулкан»', en: 'KORD-M Vulcan', shortRu: 'КОРД-М', shortEn: 'KORD-M',
    descRu: 'Штурмовой крупнокалиберный комплекс против боссов.', descEn: 'Ultra-heavy industrial assault MG built for bosses.',
    priceJt: 6400, crystalPrice: 178, mag: 120, res: 360, dmg: 42, pellets: 1, hs: 2.15, spreadPct: 8.9,
    cd: 0.105, pump: 0, rel: 2.75, sbs: false, recP: 0.026, recY: 0.016, range: 104, pen: 4, auto: true, scope: 'acog',
    audio: { family: 'lmg', pitchMul: 0.74, punchGain: 1.08, crackFreq: 2100, bodyFreq: 610, tailSec: 0.28 },
    bp: { bodyColor: '#22262b', accentColor: '#694e2c', gripColor: '#1d2024', magStyle: 'box_lmg', handguardStyle: 'vented', barrelLength: 0.58, muzzleStyle: 'brake' },
  },
];

const TIER_ECONOMY_BY_ID: Record<number, [WeaponTier, number, number]> = {
  // Pistols (0..7)
  0: [1, 0, 0],
  1: [1, 450, 14],
  2: [2, 1100, 32],
  3: [1, 680, 20],
  4: [2, 1350, 38],
  5: [3, 1950, 54],
  6: [3, 2150, 60],
  7: [4, 3150, 88],
  // Shotguns (8..15)
  8: [1, 0, 0],
  9: [1, 650, 18],
  10: [3, 2100, 58],
  11: [2, 1250, 35],
  12: [3, 2350, 65],
  13: [3, 2600, 72],
  14: [4, 3250, 90],
  15: [4, 3600, 100],
  // SMGs (16..23)
  16: [1, 880, 25],
  17: [2, 1180, 34],
  18: [2, 1520, 42],
  19: [2, 1620, 45],
  20: [3, 2050, 56],
  21: [3, 2280, 64],
  22: [3, 2450, 68],
  23: [4, 3100, 86],
  // Assault Rifles (24..35)
  24: [1, 950, 28],
  25: [2, 1450, 40],
  26: [2, 1680, 48],
  27: [3, 2400, 66],
  28: [3, 2200, 62],
  29: [4, 3200, 88],
  30: [2, 1580, 44],
  31: [3, 2550, 70],
  32: [3, 2720, 75],
  33: [4, 3350, 92],
  34: [4, 3450, 96],
  35: [4, 3800, 106],
  // Snipers & DMR (36..43)
  36: [2, 1480, 42],
  37: [3, 2550, 70],
  38: [3, 2900, 80],
  39: [4, 3550, 98],
  40: [4, 3850, 108],
  41: [4, 4150, 115],
  42: [4, 4450, 124],
  43: [4, 4800, 134],
  // Heavy LMGs (44..49)
  44: [3, 2750, 76],
  45: [3, 2950, 82],
  46: [4, 3500, 96],
  47: [4, 3900, 108],
  48: [4, 4350, 120],
  49: [4, 4800, 135],
};

export const WEAPON_CATALOG: WeaponCatalogEntry[] = RAW_WEAPONS.map((r) => {
  const spreadHip = spreadPercentToHipRadians(r.spreadPct, r.pellets);
  const spreadAds =
    r.scope === 'awp' || r.scope === 'heavy_optic'
      ? 0.0012
      : r.scope === 'mildot'
      ? 0.0018
      : r.scope === 'pso1'
      ? 0.0032
      : r.pellets > 1
      ? spreadHip * 0.58
      : spreadHip * 0.28;
  const econ = TIER_ECONOMY_BY_ID[r.id] ?? [2, r.priceJt, r.crystalPrice];

  return {
    id: r.id,
    code: r.code,
    tier: econ[0],
    category: r.cat,
    name: { ru: r.ru, en: r.en },
    shortName: { ru: r.shortRu, en: r.shortEn },
    desc: { ru: r.descRu, en: r.descEn },
    priceJt: econ[1],
    crystalPrice: econ[2],
    ownedByDefault: r.owned,
    magSize: r.mag,
    initialReserve: r.res,
    damagePerPellet: r.dmg,
    pellets: r.pellets,
    headshotMult: r.hs,
    spreadPercent: r.spreadPct,
    spreadHip,
    spreadAds,
    spreadAirBonus: Math.max(0.024, spreadHip * 0.55),
    fireCooldown: r.cd,
    pumpDelay: r.pump,
    reloadTime: r.rel,
    shellByShell: r.sbs,
    recoilPitch: r.recP,
    recoilYaw: r.recY,
    maxRange: r.range,
    penetrationPower: r.pen,
    isAuto: r.auto,
    scopeType: r.scope,
    audio: r.audio,
    blueprint: defaultBlueprintFor(r.cat, r.scope, r.bp),
  };
});

export const WEAPON_COUNT = WEAPON_CATALOG.length; // 50
export const DEFAULT_OWNED_WEAPONS: WeaponId[] = [0, 8]; // PM-9 pistol + MP-133 pump shotgun
export const DEFAULT_LOADOUT_SLOTS: WeaponId[] = [8, 0]; // Slot 1 shotgun, Slot 2 pistol
export const MAX_LOADOUT_SLOTS = 8;

export function getWeaponCatalogEntry(id: WeaponId): WeaponCatalogEntry {
  return WEAPON_CATALOG[id] ?? WEAPON_CATALOG[0];
}

export function getWeaponTier(id: WeaponId): WeaponTier {
  return getWeaponCatalogEntry(id).tier;
}

export function isOpticalScope(scope: ScopeType): boolean {
  return scope === 'pso1' || scope === 'mildot' || scope === 'awp' || scope === 'heavy_optic';
}

/** Crystal-to-JT exchange rate and survival economy helpers */
export const CRYSTAL_TO_JT_RATE = 35;

/** Average cost of unlockable non-starter shop weapons in ЖТ */
export function getAverageShopWeaponPriceJt(): number {
  const paid = WEAPON_CATALOG.filter((w) => w.priceJt > 0);
  const sum = paid.reduce((acc, w) => acc + w.priceJt, 0);
  return Math.round(sum / Math.max(1, paid.length));
}

/** Crisp SVG vector weapon silhouette matching each firearm's geometry for shop & loadout cards */
export function buildWeaponSilhouetteSvg(entry: WeaponCatalogEntry): string {
  const bp = entry.blueprint;
  const hasScope = entry.scopeType !== 'none';
  const hasSupp = bp.muzzleStyle === 'suppressor';
  if (entry.category === 'pistol') {
    const barrel = hasSupp
      ? '<rect x="12" y="21" width="38" height="8" rx="1"/>'
      : bp.magStyle === 'drum'
      ? '<circle cx="80" cy="36" r="10"/><rect x="34" y="22" width="44" height="8" rx="1"/>'
      : '<rect x="38" y="22" width="40" height="8" rx="1"/>';
    const optic = hasScope ? '<rect x="64" y="16" width="12" height="5" rx="1"/>' : '';
    return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${optic}${barrel}<path d="M50 22h54v12H92l12 22H88l-10-20H50z"/></svg>`;
  }
  if (entry.category === 'shotgun') {
    const drum = bp.magStyle === 'drum' ? '<circle cx="88" cy="44" r="11"/>' : '';
    const stock = bp.stockStyle === 'folding'
      ? '<path d="M112 26l34-4v8l-34 4z"/>'
      : '<path d="M108 26l38 6v14l-18-2-20-10z"/>';
    const barrel = bp.muzzleStyle === 'double_barrel'
      ? '<rect x="12" y="21" width="68" height="5"/><rect x="12" y="27" width="68" height="5"/>'
      : '<rect x="14" y="22" width="68" height="5"/><rect x="26" y="28" width="54" height="4"/>';
    return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${barrel}<rect x="44" y="30" width="26" height="7" rx="2"/><rect x="78" y="22" width="34" height="12" rx="1"/>${stock}${drum}<path d="M98 34l8 16h-10l-7-16z"/></svg>`;
  }
  if (entry.category === 'smg') {
    const barrel = hasSupp
      ? '<rect x="10" y="23" width="42" height="8" rx="1"/>'
      : '<rect x="22" y="24" width="30" height="5"/>';
    const mag = bp.magStyle === 'helical'
      ? '<rect x="34" y="34" width="38" height="9" rx="4"/>'
      : bp.magStyle === 'p90_top'
      ? '<rect x="52" y="19" width="44" height="5" rx="1"/>'
      : '<path d="M68 35l-8 19h9l7-19z"/>';
    const optic = hasScope ? '<rect x="64" y="16" width="14" height="6" rx="1"/>' : '';
    return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${optic}${barrel}<rect x="48" y="22" width="56" height="13" rx="2"/><path d="M104 24l32 2v12l-10-1-2-7h-20z"/>${mag}<path d="M90 35l8 16h-9l-7-16z"/></svg>`;
  }
  if (entry.category === 'sniper') {
    const optic = '<rect x="64" y="12" width="34" height="7" rx="2"/><rect x="70" y="19" width="4" height="4"/><rect x="88" y="19" width="4" height="4"/>';
    const barrel = hasSupp
      ? '<rect x="8" y="23" width="56" height="7" rx="1"/>'
      : '<rect x="8" y="24" width="56" height="4"/><rect x="4" y="22" width="8" height="8" rx="1"/>';
    return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${optic}${barrel}<rect x="62" y="22" width="46" height="12" rx="1"/><path d="M108 24l40 5v15l-24-3-16-9z"/><path d="M80 34l-3 14h10l2-14z"/><path d="M98 34l7 15h-9l-6-15z"/></svg>`;
  }
  if (entry.category === 'heavy') {
    const optic = hasScope ? '<rect x="66" y="14" width="18" height="6" rx="1"/>' : '';
    const box = bp.magStyle === 'drum'
      ? '<circle cx="76" cy="44" r="11"/>'
      : '<rect x="64" y="35" width="22" height="16" rx="2"/>';
    return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${optic}<rect x="10" y="22" width="52" height="5"/><rect x="28" y="28" width="32" height="5"/><rect x="58" y="20" width="52" height="15" rx="1"/><path d="M110 23l38 4v14l-38-6z"/>${box}<path d="M96 35l8 16h-9l-7-16z"/><path d="M36 33l-10 14h5l8-14z"/></svg>`;
  }
  // Assault Rifles (bullpup or standard)
  if (bp.stockStyle === 'bullpup') {
    const optic = hasScope ? '<rect x="62" y="15" width="18" height="6" rx="1"/>' : '<rect x="66" y="16" width="28" height="5" rx="1"/>';
    return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${optic}<rect x="14" y="24" width="44" height="5"/><rect x="52" y="21" width="74" height="14" rx="2"/><path d="M126 22h14v18l-14-3z"/><path d="M108 35l-6 18h9l6-18z"/><path d="M74 35l7 16h-9l-6-16z"/></svg>`;
  }
  const barrel = hasSupp
    ? '<rect x="10" y="23" width="50" height="7" rx="1"/>'
    : '<rect x="14" y="24" width="46" height="4"/><rect x="10" y="23" width="7" height="6"/>';
  const optic = hasScope ? '<rect x="68" y="14" width="18" height="6" rx="1"/>' : '';
  const mag = bp.magStyle === 'curved_ak'
    ? '<path d="M74 34c-2 9-7 16-12 20h10c4-6 8-12 10-20z"/>'
    : '<path d="M72 34l-3 18h10l3-18z"/>';
  return `<svg viewBox="0 0 160 64" class="gun-sil-svg" aria-hidden="true">${optic}${barrel}<rect x="34" y="28" width="26" height="6" rx="1"/><rect x="58" y="21" width="50" height="13" rx="1"/><path d="M108 23l38 4v14l-38-7z"/>${mag}<path d="M96 34l7 16h-9l-6-16z"/></svg>`;
}
