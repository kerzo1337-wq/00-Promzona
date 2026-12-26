import { WeaponId } from '../rendering/Viewmodel';

export interface WeaponStats {
  id: WeaponId;
  name: string;
  shortName: string;
  magSize: number;
  damagePerPellet: number;
  pellets: number;
  headshotMult: number;
  spreadHip: number;
  spreadAds: number;
  fireCooldown: number;
  pumpDelay: number;
  reloadTime: number;
  shellByShell: boolean;
  recoilPitch: number;
  recoilYaw: number;
  maxRange: number;
  penetrationPower: number; // max thin walls it can pierce
  isAuto: boolean;
}

export const WEAPON_STATS: Record<WeaponId, WeaponStats> = {
  0: {
    id: 0,
    name: 'МР-133 · 12 КАЛИБР',
    shortName: '12К ПОМПА',
    magSize: 6,
    damagePerPellet: 23,
    pellets: 7,
    headshotMult: 1.75,
    spreadHip: 0.056,
    spreadAds: 0.028,
    fireCooldown: 0.32,
    pumpDelay: 0.42,
    reloadTime: 0.48, // per shell
    shellByShell: true,
    recoilPitch: 0.052,
    recoilYaw: 0.015,
    maxRange: 44,
    penetrationPower: 1,
    isAuto: false,
  },
  1: {
    id: 1,
    name: 'ПМ · 9×18 ММ',
    shortName: 'ПМ 9×18',
    magSize: 8,
    damagePerPellet: 34,
    pellets: 1,
    headshotMult: 2.35,
    spreadHip: 0.022,
    spreadAds: 0.006,
    fireCooldown: 0.21,
    pumpDelay: 0,
    reloadTime: 1.15,
    shellByShell: false,
    recoilPitch: 0.024,
    recoilYaw: 0.009,
    maxRange: 62,
    penetrationPower: 2,
    isAuto: false,
  },
};

export interface WeaponState {
  active: WeaponId;
  mag: [number, number];
  reserve: [number, number];
  fireTimer: number;
  pumpTimer: number;
  pendingPump: boolean;
  reloading: boolean;
  reloadTimer: number;
  kickCooldown: number;
}

export function createInitialWeaponState(): WeaponState {
  return {
    active: 0,
    mag: [6, 8],
    reserve: [24, 32],
    fireTimer: 0,
    pumpTimer: 0,
    pendingPump: false,
    reloading: false,
    reloadTimer: 0,
    kickCooldown: 0,
  };
}
