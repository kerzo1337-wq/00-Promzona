import { LevelDefinition } from '../types';
import { addMinePropsRow, crystalNode, spawnZombiePack } from '../raids/mineHelpers';

const boxes: LevelDefinition['boxes'] = [];
const floors: LevelDefinition['floors'] = [];
const indoorZones: LevelDefinition['indoorZones'] = [];
const props: LevelDefinition['props'] = [];
const lamps: LevelDefinition['lamps'] = [];
const enemies: LevelDefinition['enemies'] = [];
const interactables: LevelDefinition['interactables'] = [];

// Terrain: overgrown village meadow + muddy main street
floors.push(
  { minX: -48, maxX: 48, minZ: -68, maxZ: 48, y: 0, surface: 'dirt', mat: 'grass' },
  { minX: -6.5, maxX: 6.5, minZ: -64, maxZ: 46, y: 0.02, surface: 'dirt', mat: 'mud' },
  { minX: 4, maxX: 34, minZ: -26, maxZ: -12, y: 0.03, surface: 'dirt', mat: 'dirt' }
);

// Perimeter forest & fences
for (let z = -56; z <= 40; z += 14) {
  props.push({ kind: 'pine_tree', x: -40, y: 0, z, scale: 1.25 });
  props.push({ kind: 'birch_tree', x: 41, y: 0, z: z + 5, scale: 1.15 });
}
const extraTrees: Array<[number, number, 'pine_tree' | 'birch_tree', number]> = [
  [-28, 32, 'birch_tree', 1.1],
  [-31, 8, 'pine_tree', 1.2],
  [-29, -18, 'birch_tree', 1.05],
  [-32, -46, 'pine_tree', 1.3],
  [29, 28, 'pine_tree', 1.15],
  [33, 6, 'birch_tree', 1.1],
  [34, -38, 'pine_tree', 1.25],
  [12, 22, 'birch_tree', 0.95],
  [-13, -10, 'birch_tree', 1.0],
];
for (const [tx, tz, k, sc] of extraTrees) {
  props.push({ kind: k, x: tx, y: 0, z: tz, scale: sc });
}

// Traditional log izbas, ruined cottages & fences lining the village lane
props.push(
  { kind: 'wood_cabin', x: -17, y: 0, z: 26, length: 7.0, height: 3.4, rotationY: 0.08 },
  { kind: 'wood_cabin', x: 18, y: 0, z: 24, length: 6.8, height: 3.4, rotationY: -0.1 },
  { kind: 'ruined_house', x: -18, y: 0, z: 2, length: 7.6, height: 3.6, rotationY: 0.05 },
  { kind: 'wood_cabin', x: -17, y: 0, z: -24, length: 7.2, height: 3.5, rotationY: -0.05 },
  { kind: 'ruined_house', x: 17, y: 0, z: -42, length: 7.4, height: 3.5, rotationY: -0.2 },
  // Wooden fences along road
  { kind: 'forest_fence', x: -8.5, y: 0, z: 30, length: 8, rotationY: Math.PI * 0.5 },
  { kind: 'forest_fence', x: 8.5, y: 0, z: 28, length: 8, rotationY: Math.PI * 0.5 },
  { kind: 'forest_fence', x: -8.5, y: 0, z: -12, length: 9, rotationY: Math.PI * 0.5 },
  // Village square well & campfires
  { kind: 'stone_well', x: 1.5, y: 0, z: 6 },
  { kind: 'campfire', x: -4.2, y: 0, z: 12 },
  { kind: 'campfire', x: 11, y: 0, z: -14 },
  // Tractors & abandoned village trucks
  { kind: 'tractor', x: 14, y: 0, z: 8, rotationY: 2.4, color: '#9c362a' },
  { kind: 'tractor', x: -24, y: 0, z: -36, rotationY: 0.65, color: '#4c6642' },
  { kind: 'wrecked_truck', x: -3.2, y: 0, z: -22, rotationY: 1.35 },
  { kind: 'wrecked_car', x: 4.5, y: 0, z: -44, rotationY: -0.4, color: '#6b757d' },
  { kind: 'sandbag_wall', x: -3.5, y: 0, z: -8, length: 4.2, rotationY: 0.15 },
  { kind: 'sandbag_wall', x: 4.2, y: 0, z: -32, length: 4.0, rotationY: -0.2 },
  { kind: 'log_pile', x: 10, y: 0, z: 16, length: 4.5, rotationY: Math.PI * 0.5 },
  // Ruined Orthodox stone church overlooking east hill
  { kind: 'ruined_church', x: 24, y: 0, z: -18, rotationY: -Math.PI * 0.5 },
  { kind: 'boulder', x: 31, y: 0, z: -26, scale: 1.4 },
  { kind: 'boulder', x: 28, y: 0, z: -8, scale: 1.1 },
  { kind: 'sign_board', x: -7.2, y: 2.4, z: 36, length: 3.4, height: 0.72, text: 'ДЕРЕВНЯ СТАРОЕ', color: '#e69d3c' }
);

// Enterable timber barn/storehouse on East side (x: 11..22, z: -4..5) storing TOZ-34 cache
const barnCX = 16.5;
const barnCZ = 0.5;
const barnW = 10.5;
const barnD = 8.4;
floors.push({ minX: barnCX - barnW * 0.5, maxX: barnCX + barnW * 0.5, minZ: barnCZ - barnD * 0.5, maxZ: barnCZ + barnD * 0.5, y: 0.05, surface: 'wood', mat: 'wood' });
indoorZones.push({ minX: barnCX - barnW * 0.5, maxX: barnCX + barnW * 0.5, minZ: barnCZ - barnD * 0.5, maxZ: barnCZ + barnD * 0.5, minY: 0, maxY: 4.2 });
boxes.push(
  { x: barnCX, y: 1.9, z: barnCZ - barnD * 0.5, w: barnW, h: 3.8, d: 0.34, material: 'cabin_log', surface: 'wood', penetrable: true },
  { x: barnCX, y: 1.9, z: barnCZ + barnD * 0.5, w: barnW, h: 3.8, d: 0.34, material: 'cabin_log', surface: 'wood', penetrable: true },
  { x: barnCX + barnW * 0.5, y: 1.9, z: barnCZ, w: 0.34, h: 3.8, d: barnD, material: 'cabin_log', surface: 'wood', penetrable: true },
  // West face with 3.2m doorway
  { x: barnCX - barnW * 0.5, y: 1.9, z: barnCZ - 2.9, w: 0.34, h: 3.8, d: 2.6, material: 'cabin_log', surface: 'wood', penetrable: true },
  { x: barnCX - barnW * 0.5, y: 1.9, z: barnCZ + 2.9, w: 0.34, h: 3.8, d: 2.6, material: 'cabin_log', surface: 'wood', penetrable: true },
  { x: barnCX, y: 3.95, z: barnCZ, w: barnW + 0.6, h: 0.3, d: barnD + 0.6, material: 'wood', surface: 'wood', castShadow: false }
);

// Exit checkpoint gate at North road (z: -62)
boxes.push(
  { x: -16, y: 2.2, z: -62, w: 24, h: 4.4, d: 0.8, material: 'palisade_wood', surface: 'wood' },
  { x: 16, y: 2.2, z: -62, w: 24, h: 4.4, d: 0.8, material: 'palisade_wood', surface: 'wood' },
  { id: 'z2_exit_gate', x: 0, y: 2.1, z: -62, w: 8.0, h: 4.2, d: 0.6, material: 'metal_rust', surface: 'metal' }
);

// Lamps
addMinePropsRow(props, lamps, [
  [-6.2, 24, '#ffb564'],
  [6.2, 6, '#ffb564'],
  [16.5, 0.5, '#ffd498'],
  [16, -18, '#7ad6ff'],
  [-5, -36, '#ffb564'],
  [0, -58, '#44ff88'],
]);

// Interactables: Medic Companion, Found Weapon Caches (AKS-74U & TOZ-34), Breakers, Ammo, Medkits
interactables.push(
  { id: 'z2_ammo1', kind: 'ammo_shotgun', x: -8, y: 0, z: 34, prompt: 'Патроны 12к', amount: 18 },
  {
    id: 'z2_cache_toz',
    kind: 'weapon_cache',
    x: barnCX + 2.2,
    y: 0.05,
    z: barnCZ - 1.5,
    prompt: 'Тайник: ТОЗ-34',
    weaponId: 9,
  },
  {
    id: 'z2_npc_medic',
    kind: 'survivor_npc',
    x: 13.5,
    y: 0,
    z: -14.5,
    prompt: 'Завербовать спутника: Док',
    companionId: 'medic',
  },
  {
    id: 'z2_cache_aksu',
    kind: 'weapon_cache',
    x: -14,
    y: 0,
    z: -32,
    prompt: 'Тайник: АКС-74У',
    weaponId: 24,
  },
  crystalNode('z2_crys1', 26, -28, 3),
  { id: 'z2_brk1', kind: 'breaker', x: -13.5, y: 1.15, z: 4, prompt: 'Запустить сельский генератор' },
  { id: 'z2_brk2', kind: 'breaker', x: 16.5, y: 1.15, z: -22, prompt: 'Включить ретранслятор у церкви' },
  { id: 'z2_ammo2', kind: 'ammo_rifle', x: -2, y: 0, z: -18, prompt: 'Патроны 5.45', amount: 45 },
  { id: 'z2_med1', kind: 'medkit', x: 15, y: 0.05, z: 2.2, prompt: 'Аптечка в сарае', amount: 50 },
  { id: 'z2_med2', kind: 'medkit', x: -4.5, y: 0, z: -40, prompt: 'Аптечка медика', amount: 50 },
  { id: 'z2_exit', kind: 'exit_gate', x: 4.8, y: 1.25, z: -61.3, prompt: 'Открыть выезд к городу' }
);

// Enemies: Mixed village shamblers + marauders fighting around square and church
spawnZombiePack(enemies, 'z2_vlg', 'initial', [
  [-5, 22, 'z_shambler', 0.1],
  [5, 19, 'z_shambler', -0.2],
  [0, 11, 'z_walker', 0.4],
  [14, 2, 'z_walker', Math.PI],
  [-11, 2, 'raider_scav', 0.6],
  [6, -6, 'raider_gunner', Math.PI * 0.9],
  [15, -18, 'z_walker', -0.5],
  [18, -11, 'z_spitter', -0.8],
  [-10, -24, 'raider_scav', 0.2],
  [4, -30, 'z_runner', 0],
  [-6, -42, 'z_walker', 0.1],
  [8, -48, 'raider_gunner', Math.PI],
  [-2, -55, 'z_armored', 0],
]);

spawnZombiePack(enemies, 'z2_reinf', 'breaker_reinforce', [
  [-8, -28, 'z_runner', 0],
  [9, -24, 'z_spitter', 0],
  [2, -52, 'raider_gunner', Math.PI],
  [-3, -46, 'z_armored', 0],
]);

export const ZONE_02_STAROE_VILLAGE: LevelDefinition = {
  id: 2,
  zoneId: 2,
  code: 'З-02',
  modeKind: 'zone',
  recommendedLevel: 2,
  minLevel: 1,
  envType: 'outdoor',
  name: { ru: 'Посёлок Старое', en: 'Staroe Village' },
  subtitle: { ru: 'Деревянные избы, старая церковь и мародёры', en: 'Log cabins, ruined church & marauders' },
  goalSummary: {
    ru: 'Завербуй медика Дока у церкви, найди оружейные тайники, запусти 2 узла питания и прорвись к городу',
    en: 'Recruit medic Doc by the church, loot weapon caches, power 2 relays and break north to the city',
  },
  weatherLabel: { ru: 'Лёгкий туман · Рассвет', en: 'Misty Dawn' },
  timeLabel: { ru: '06:40', en: '06:40' },
  weatherIcon: '🌥️',
  spawn: { x: 0, y: 0.05, z: 40, yaw: 0 },
  menuCamera: { centerX: 4, centerY: 12, centerZ: 0, radius: 42, height: 17, lookX: 4, lookY: 2.2, lookZ: -4 },
  bounds: { minX: -48, maxX: 48, minZ: -66, maxZ: 48 },
  skybox: {
    timeOfDay: 'dawn',
    zenithColor: '#25394f',
    midColor: '#5c7288',
    horizonColor: '#d9b58e',
    groundColor: '#263022',
    cloudColor: '#e5cab0',
    cloudOpacity: 0.55,
    sunDir: [0.65, 0.28, -0.7],
    sunColor: '#ffcf92',
    sunSize: 1.0,
    horizon: 'forest_cranes',
    horizonColorTint: '#364133',
  },
  lighting: {
    hemiSky: '#a4bdd4',
    hemiGround: '#393d2d',
    hemiIntensity: 1.12,
    dirColor: '#ffddb0',
    dirIntensity: 1.45,
    dirPos: [26, 28, -22],
    exposure: 1.2,
    fogColor: '#5c6670',
    fogDensity: 0.011,
    dryGround: true,
  },
  weather: { type: 'heavy_fog', intensity: 0.45, windX: 0.3, windZ: 0.1 },
  floors,
  indoorZones,
  boxes,
  doors: [],
  interactables,
  props,
  barrels: [
    { id: 'z2_exp1', x: -3.2, y: 0, z: -10, explosive: true },
    { id: 'z2_exp2', x: 8.2, y: 0, z: -17, explosive: true },
    { id: 'z2_exp3', x: -3.5, y: 0, z: -42, explosive: true },
  ],
  enemies,
  lamps,
  exitZone: { minX: -5, maxX: 5, minZ: -66, maxZ: -61.5, gateId: 'z2_exit_gate', gateOpenHeight: 4.5 },
  objectives: {
    requireKeycard: false,
    requiredBreakers: 2,
    requiresTerminalUnlock: false,
    breakerLabel: { ru: 'Запустить генератор и ретранслятор', en: 'Power generator & church relay' },
    exitLabel: { ru: 'Открыть дорогу к Красным Руинам', en: 'Open road to Krasnaya Ruin' },
  },
  ammoBonus: { shotgun: 16, rifle: 30, smg: 30 },
  introToast: {
    title: { ru: 'ПОСЁЛОК СТАРОЕ', en: 'STAROE VILLAGE' },
    body: {
      ru: 'Зачисти главную улицу, завербуй медика Дока у разрушенной церкви и запусти питание.',
      en: 'Clear main street, recruit medic Doc near the ruined church, and restore relay power.',
    },
  },
  victoryTitle: { ru: 'Посёлок Старое освобождён', en: 'Staroe Village Cleared' },
};
