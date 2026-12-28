import { SurfaceType } from '../core/Physics';

export type EnemyKind =
  | 'z_shambler'
  | 'z_walker'
  | 'z_runner'
  | 'z_spitter'
  | 'z_armored'
  | 'z_stalker'
  | 'boss_tyrant'
  | 'boss_goliath'
  | 'boss_brood'
  | 'raider_scav'
  | 'raider_gunner'
  | 'raider_heavy'
  | 'guard'
  | 'breacher'
  | 'rifleman'
  | 'heavy';

export interface BoxPropDef {
  id?: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  material:
    | 'concrete'
    | 'brick'
    | 'wall_interior'
    | 'drywall'
    | 'container_olive'
    | 'container_rust'
    | 'container_blue'
    | 'metal_rust'
    | 'metal_dark'
    | 'wood'
    | 'tile'
    | 'glass'
    | 'hazard'
    | 'mud'
    | 'rock'
    | 'timber'
    | 'grating'
    | 'snow_rock'
    | 'soviet_panel'
    | 'cabin_log'
    | 'palisade_wood'
    | 'asphalt';
  surface: SurfaceType;
  penetrable?: boolean;
  penetrationFactor?: number;
  blocksMovement?: boolean;
  blocksSight?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  texScale?: number;
  rotationY?: number;
}

export interface DoorDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  axis: 'x' | 'z';
  material: 'wood' | 'metal_rust';
  locked?: boolean;
  requiresItem?: string;
  label?: string;
}

export interface InteractableDef {
  id: string;
  kind:
    | 'note'
    | 'radio'
    | 'keycard'
    | 'breaker'
    | 'ammo_shotgun'
    | 'ammo_pistol'
    | 'ammo_rifle'
    | 'ammo_smg'
    | 'ammo_sniper'
    | 'ammo_saiga'
    | 'ammo_lmg'
    | 'ammo_vss'
    | 'medkit'
    | 'jammer'
    | 'crystal_vein'
    | 'drill_core'
    | 'weapon_cache'
    | 'survivor_npc'
    | 'zone_portal'
    | 'supply_crate'
    | 'exit_gate';
  x: number;
  y: number;
  z: number;
  prompt: string;
  title?: string;
  text?: string;
  amount?: number;
  color?: number;
  rotationY?: number;
  weaponId?: number;
  companionId?: string;
  targetZoneId?: number;
}

export interface EnemySpawnDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  patrol?: Array<{ x: number; z: number }>;
  wave?: string;
}

export interface SectorTriggerDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  wave: string;
  title?: LocalizedText;
  body?: LocalizedText;
}

export interface LampDef {
  x: number;
  y: number;
  z: number;
  color: number | string;
  intensity: number;
  distance: number;
  flicker?: boolean;
  kind: 'flood' | 'fluorescent' | 'beacon' | 'bulb';
  poweredByBreaker?: boolean;
}

export type MapEnvType = 'outdoor' | 'mixed' | 'indoor';

export type WeatherType =
  | 'clear'
  | 'overcast_dust'
  | 'heavy_fog'
  | 'light_snow'
  | 'blizzard'
  | 'rain'
  | 'thunderstorm'
  | 'indoor_dust'
  | 'sand_haze';

export type TimeOfDay = 'dawn' | 'morning' | 'noon' | 'sunset' | 'dusk' | 'night' | 'underground';

export type HorizonType = 'industrial' | 'forest_cranes' | 'towers' | 'city_skyline' | 'none';

export interface LocalizedText {
  ru: string;
  en: string;
}

export interface SkyboxConfig {
  timeOfDay: TimeOfDay;
  zenithColor: string;
  midColor: string;
  horizonColor: string;
  groundColor: string;
  cloudColor: string;
  cloudOpacity: number;
  sunDir?: [number, number, number];
  sunColor?: string;
  sunSize?: number;
  moon?: boolean;
  stars?: number; // 0..1
  smog?: number; // 0..1
  horizon: HorizonType;
  horizonColorTint?: string;
}

export interface LightingConfig {
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  dirPos: [number, number, number];
  exposure: number;
  fogColor: string;
  fogDensity: number;
  /** Optional override for asphalt roughness to keep dry outdoor maps crisp and matte */
  dryGround?: boolean;
  ambientBoost?: number;
}

export interface FloorDef {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  surface: SurfaceType;
  mat:
    | 'asphalt'
    | 'concrete'
    | 'tile'
    | 'metal_dark'
    | 'wood'
    | 'grass'
    | 'dirt'
    | 'mud'
    | 'rock'
    | 'timber'
    | 'grating'
    | 'snow'
    | 'snow_rock'
    | 'soviet_panel';
  /** If true, renders underside/thickness so elevated catwalks look solid from below */
  thickness?: number;
}

export interface IndoorZoneDef {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export type PropKind =
  | 'concrete_fence'
  | 'fbs_block'
  | 'watchtower'
  | 'electrical_panel'
  | 'office_desk'
  | 'office_chair'
  | 'filing_cabinet'
  | 'blinds_partition'
  | 'server_rack'
  | 'steel_shelf'
  | 'vent_duct'
  | 'pipe_run'
  | 'fuel_tank'
  | 'railcar'
  | 'turbine'
  | 'blast_frame'
  | 'lamp_post'
  | 'pallet_stack'
  | 'oil_drum'
  | 'helipad'
  | 'control_console'
  | 'sign_board'
  | 'crane_gantry'
  | 'hvac_unit'
  | 'cable_reel'
  | 'pine_tree'
  | 'birch_tree'
  | 'log_pile'
  | 'boulder'
  | 'sandbag_wall'
  | 'wood_cabin'
  | 'forest_fence'
  | 'campfire'
  | 'palisade_wall'
  | 'tent'
  | 'workbench_prop'
  | 'generator_prop'
  | 'wrecked_car'
  | 'wrecked_bus'
  | 'wrecked_truck'
  | 'tractor'
  | 'gas_station'
  | 'ruined_house'
  | 'ruined_church'
  | 'stone_well'
  | 'minecart'
  | 'crystal_cluster'
  | 'mountain_cliff'
  | 'snow_pine'
  | 'bunker_pillbox'
  | 'streetlamp_crooked';

export interface PropInstanceDef {
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  rotationY?: number;
  scale?: number;
  length?: number;
  height?: number;
  color?: string;
  text?: string;
  collide?: boolean;
  penetrable?: boolean;
  walkable?: boolean;
}

export interface BarrelDef {
  id: string;
  x: number;
  y: number;
  z: number;
  explosive: boolean;
  color?: string;
}

export interface ExitZoneDef {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  gateId?: string;
  gateOpenHeight?: number;
}

export interface LevelObjectiveConfig {
  requireKeycard: boolean;
  requiredBreakers: number;
  requiresTerminalUnlock: boolean;
  keycardLabel?: LocalizedText;
  breakerLabel?: LocalizedText;
  exitLabel?: LocalizedText;
  optionalJammerLabel?: LocalizedText;
  holdoutSec?: number;
  requireBossKill?: boolean;
  requiredCrystals?: number;
}

export interface MapWeatherConfig {
  type: WeatherType;
  intensity: number;
  windX?: number;
  windZ?: number;
  lightningInterval?: [number, number];
  indoorDust?: boolean;
}

export interface LevelDefinition {
  id: number;
  zoneId?: number;
  code: string;
  modeKind?: 'campaign' | 'raid' | 'contract' | 'zone' | 'defense';
  recommendedLevel?: number;
  minLevel?: number;
  isCampDefense?: boolean;
  unlockHint?: LocalizedText;
  envType: MapEnvType;
  name: LocalizedText;
  subtitle: LocalizedText;
  goalSummary: LocalizedText;
  weatherLabel: LocalizedText;
  timeLabel: LocalizedText;
  weatherIcon: string;
  bossTitle?: LocalizedText;
  spawn: { x: number; y: number; z: number; yaw: number };
  menuCamera?: {
    centerX: number;
    centerY: number;
    centerZ: number;
    radius: number;
    height: number;
    lookX: number;
    lookY: number;
    lookZ: number;
  };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  skybox: SkyboxConfig;
  lighting: LightingConfig;
  weather: MapWeatherConfig;
  floors: FloorDef[];
  indoorZones: IndoorZoneDef[];
  boxes: BoxPropDef[];
  doors: DoorDef[];
  interactables: InteractableDef[];
  props: PropInstanceDef[];
  barrels: BarrelDef[];
  enemies: EnemySpawnDef[];
  campTurrets?: Array<{ x: number; y: number; z: number; yaw?: number }>;
  sectorTriggers?: SectorTriggerDef[];
  lamps: LampDef[];
  exitZone: ExitZoneDef;
  objectives: LevelObjectiveConfig;
  ammoBonus?: {
    shotgun?: number;
    pistol?: number;
    rifle?: number;
    smg?: number;
    sniper?: number;
    lmg?: number;
    vss?: number;
  };
  introToast: { title: LocalizedText; body: LocalizedText };
  victoryTitle: LocalizedText;
  horde?: {
    maxAlive: number;
    waveIntervalSec: number;
    baseWaveSize: number;
    spawnPoints: Array<{ x: number; y: number; z: number }>;
    targetWaves?: number;
    bossWaveEvery?: number;
  };
  itemLabels?: Record<
    string,
    {
      ru: string;
      en: string;
      touchRu?: string;
      touchEn?: string;
      titleRu?: string;
      titleEn?: string;
      textRu?: string;
      textEn?: string;
    }
  >;
  doorLabels?: Record<string, LocalizedText>;
}
