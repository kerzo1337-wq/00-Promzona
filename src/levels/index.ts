import { LevelDefinition } from './types';
import { ZONE_01_REFUGE_AND_MINE } from './zones/zone01_refugeAndMine';
import { ZONE_02_STAROE_VILLAGE } from './zones/zone02_staroeVillage';
import { ZONE_03_KRASNAYA_RUIN } from './zones/zone03_krasnayaRuin';
import { ZONE_04_DEEP_BLACK_SEAM } from './zones/zone04_deepBlackSeam';
import { ZONE_05_MOUNTAIN_CITADEL } from './zones/zone05_mountainCitadel';
import { ZONE_06_CAMP_DEFENSE } from './zones/zone06_campDefense';

export const SURVIVAL_ZONES: LevelDefinition[] = [
  ZONE_01_REFUGE_AND_MINE,
  ZONE_02_STAROE_VILLAGE,
  ZONE_03_KRASNAYA_RUIN,
  ZONE_04_DEEP_BLACK_SEAM,
  ZONE_05_MOUNTAIN_CITADEL,
  ZONE_06_CAMP_DEFENSE,
];

export const STORY_ZONES: LevelDefinition[] = SURVIVAL_ZONES.slice(0, 5);
export const DEFENSE_ZONES: LevelDefinition[] = [ZONE_06_CAMP_DEFENSE];

// Compatibility aliases for UI & test helpers
export const CAMPAIGN_LEVELS: LevelDefinition[] = STORY_ZONES;
export const RAID_LEVELS: LevelDefinition[] = [ZONE_04_DEEP_BLACK_SEAM];
export const CONTRACT_LEVELS: LevelDefinition[] = DEFENSE_ZONES;
export const LEVELS: LevelDefinition[] = SURVIVAL_ZONES;
export const ALL_LEVELS: LevelDefinition[] = SURVIVAL_ZONES;

export function getLevelsByMode(mode: 'campaign' | 'raid' | 'contract' | 'zone' | 'defense'): LevelDefinition[] {
  if (mode === 'defense' || mode === 'contract') return DEFENSE_ZONES;
  if (mode === 'raid') return [ZONE_01_REFUGE_AND_MINE, ZONE_04_DEEP_BLACK_SEAM];
  if (mode === 'zone') return SURVIVAL_ZONES;
  return STORY_ZONES;
}

export function getLevelById(id: number): LevelDefinition {
  return ALL_LEVELS.find((l) => l.id === id) ?? SURVIVAL_ZONES[0];
}
