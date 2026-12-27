import { LevelDefinition } from './types';
import { MAP_01_WEST_YARD } from './map01_westYard';
import { MAP_02_BASTION_TOWER } from './map02_bastionTower';
import { MAP_03_FUEL_TERMINAL } from './map03_fuelTerminal';
import { MAP_04_RAIL_HUB } from './map04_railHub';
import { MAP_05_BARRACKS_YARD } from './map05_barracksYard';
import { MAP_06_ALPINE_COMPLEX } from './map06_alpineComplex';
import { MAP_07_TURBINE_WORKS } from './map07_turbineWorks';
import { MAP_08_CITADEL_ASSAULT } from './map08_citadelAssault';
import { RAID_01_MUD_SHAFT } from './raids/raid01_mudShaft';
import { RAID_02_BLACK_SEAM } from './raids/raid02_blackSeam';
import { RAID_03_DEEP_STOPE } from './raids/raid03_deepStope';
import { CONTRACT_201_DRILL_QUARTZ, CONTRACT_202_DRILL_AMBER } from './raids/contracts';

export const CAMPAIGN_LEVELS: LevelDefinition[] = [
  MAP_01_WEST_YARD,
  MAP_02_BASTION_TOWER,
  MAP_03_FUEL_TERMINAL,
  MAP_04_RAIL_HUB,
  MAP_05_BARRACKS_YARD,
  MAP_06_ALPINE_COMPLEX,
  MAP_07_TURBINE_WORKS,
  MAP_08_CITADEL_ASSAULT,
];

export const RAID_LEVELS: LevelDefinition[] = [
  RAID_01_MUD_SHAFT,
  RAID_02_BLACK_SEAM,
  RAID_03_DEEP_STOPE,
];

export const CONTRACT_LEVELS: LevelDefinition[] = [
  CONTRACT_201_DRILL_QUARTZ,
  CONTRACT_202_DRILL_AMBER,
];

export const LEVELS: LevelDefinition[] = CAMPAIGN_LEVELS;
export const ALL_LEVELS: LevelDefinition[] = [...CAMPAIGN_LEVELS, ...RAID_LEVELS, ...CONTRACT_LEVELS];

export function getLevelsByMode(mode: 'campaign' | 'raid' | 'contract'): LevelDefinition[] {
  if (mode === 'raid') return RAID_LEVELS;
  if (mode === 'contract') return CONTRACT_LEVELS;
  return CAMPAIGN_LEVELS;
}

export function getLevelById(id: number): LevelDefinition {
  return ALL_LEVELS.find((l) => l.id === id) ?? CAMPAIGN_LEVELS[0];
}
