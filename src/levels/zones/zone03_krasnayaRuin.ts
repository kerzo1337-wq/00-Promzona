import { LevelDefinition } from '../types';
import { buildMultiStoryAssaultBuilding } from '../buildingHelpers';
import { addMinePropsRow, crystalNode, spawnZombiePack } from '../raids/mineHelpers';

const boxes: LevelDefinition['boxes'] = [];
const floors: LevelDefinition['floors'] = [];
const indoorZones: LevelDefinition['indoorZones'] = [];
const props: LevelDefinition['props'] = [];
const lamps: LevelDefinition['lamps'] = [];
const enemies: LevelDefinition['enemies'] = [];
const interactables: LevelDefinition['interactables'] = [];

// Cracked urban asphalt boulevard + sidewalks & grass patches
floors.push(
  { minX: -50, maxX: 50, minZ: -74, maxZ: 52, y: 0, surface: 'concrete', mat: 'asphalt' },
  { minX: -48, maxX: -12, minZ: -68, maxZ: 48, y: 0.03, surface: 'concrete', mat: 'concrete' },
  { minX: 12, maxX: 48, minZ: -68, maxZ: 48, y: 0.03, surface: 'concrete', mat: 'concrete' }
);

// 3 Enterable Multi-Story Soviet Panel Buildings (matching city/village mockup)
buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
  cx: -26,
  cz: 14,
  w: 16,
  d: 14,
  stories: 3,
  storyHeight: 3.5,
  wallMat: 'soviet_panel',
  floorMat: 'soviet_panel',
  trimMat: 'metal_rust',
  roofWalkable: true,
  groundDoors: ['east', 'south'],
});

buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
  cx: 26,
  cz: -8,
  w: 16,
  d: 15,
  stories: 3,
  storyHeight: 3.5,
  wallMat: 'soviet_panel',
  floorMat: 'concrete',
  trimMat: 'metal_rust',
  roofWalkable: true,
  groundDoors: ['west', 'south'],
});

buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
  cx: -24,
  cz: -38,
  w: 16,
  d: 13,
  stories: 2,
  storyHeight: 3.6,
  wallMat: 'soviet_panel',
  floorMat: 'concrete',
  trimMat: 'metal_dark',
  roofWalkable: true,
  groundDoors: ['east', 'north'],
});

// Concrete perimeter enclosing city block
props.push(
  { kind: 'concrete_fence', x: -49, y: 0, z: -10, length: 118, rotationY: Math.PI * 0.5 },
  { kind: 'concrete_fence', x: 49, y: 0, z: -10, length: 118, rotationY: Math.PI * 0.5 },
  // Ruined Soviet Gas Station +PAZ Bus + GAZ Trucks + Zhiguli Cars + Crooked Streetlamps
  { kind: 'gas_station', x: 4, y: 0, z: 20, length: 13 },
  { kind: 'wrecked_bus', x: -4.2, y: 0, z: -2, rotationY: 0.35 },
  { kind: 'wrecked_truck', x: 6.8, y: 0, z: -24, rotationY: -0.5 },
  { kind: 'wrecked_car', x: -5.5, y: 0, z: 34, rotationY: -0.28, color: '#87483e' },
  { kind: 'wrecked_car', x: 5.2, y: 0, z: -42, rotationY: 0.52, color: '#4c5f6b' },
  { kind: 'streetlamp_crooked', x: -10.5, y: 0, z: 26, rotationY: 0.2 },
  { kind: 'streetlamp_crooked', x: 10.5, y: 0, z: 6, rotationY: -Math.PI * 0.9 },
  { kind: 'streetlamp_crooked', x: -10.5, y: 0, z: -24, rotationY: 0.1 },
  { kind: 'streetlamp_crooked', x: 10.5, y: 0, z: -48, rotationY: -Math.PI },
  // Sandbag checkpoints & campfires
  { kind: 'sandbag_wall', x: -2.2, y: 0, z: 10, length: 4.4 },
  { kind: 'campfire', x: 0.5, y: 0, z: 8.5 },
  { kind: 'fbs_block', x: 4.5, y: 0, z: -12, length: 3.0 },
  { kind: 'fbs_block', x: -3.5, y: 0, z: -30, length: 3.0 },
  { kind: 'sandbag_wall', x: 0, y: 0, z: -50, length: 5.4 },
  { kind: 'campfire', x: 5.5, y: 0, z: -52 },
  { kind: 'birch_tree', x: -13.5, y: 0, z: -14, scale: 1.05 },
  { kind: 'pine_tree', x: 14.5, y: 0, z: 34, scale: 1.1 },
  { kind: 'sign_board', x: 0, y: 3.8, z: -69, length: 4.6, height: 0.85, text: 'ШАХТА «ЧЁРНЫЙ ПЛАСТ»', color: '#e69d3c' }
);

// Exit Tunnel Gate to Deep Mines
boxes.push(
  { x: -26, y: 2.5, z: -70, w: 44, h: 5.0, d: 1.0, material: 'concrete', surface: 'concrete' },
  { x: 26, y: 2.5, z: -70, w: 44, h: 5.0, d: 1.0, material: 'concrete', surface: 'concrete' },
  { id: 'z3_exit_gate', x: 0, y: 2.2, z: -70, w: 8.0, h: 4.4, d: 0.7, material: 'metal_rust', surface: 'metal' }
);

addMinePropsRow(props, lamps, [
  [4, 20, '#ff9848'],
  [-3, -2, '#ffd69a'],
  [0, -48, '#ffb25c'],
  [0, -68, '#45e6ff'],
]);

// Interactables: Keycard on Admin 2F, Weapon Caches (AK-74M & SKS-D), 2 Companions (Grom & Voron)
interactables.push(
  { id: 'z3_ammo1', kind: 'ammo_rifle', x: -3.5, y: 0, z: 38, prompt: 'Патроны 5.45', amount: 45 },
  {
    id: 'z3_npc_sapper',
    kind: 'survivor_npc',
    x: 11.5,
    y: 0,
    z: 18,
    prompt: 'Завербовать спутника: Гром',
    companionId: 'sapper',
  },
  {
    id: 'z3_cache_ak74',
    kind: 'weapon_cache',
    x: -26,
    y: 3.55,
    z: 14,
    prompt: 'Тайник 2 эт.: АК-74М',
    weaponId: 25,
  },
  {
    id: 'z3_keycard',
    kind: 'keycard',
    x: 24,
    y: 3.55,
    z: -8,
    prompt: 'Ключ-карта спуска в шахту',
  },
  {
    id: 'z3_cache_sks',
    kind: 'weapon_cache',
    x: 24,
    y: 7.05,
    z: -8,
    prompt: 'Тайник крыши: СКС-Д',
    weaponId: 36,
  },
  {
    id: 'z3_npc_sniper',
    kind: 'survivor_npc',
    x: -24,
    y: 3.65,
    z: -38,
    prompt: 'Завербовать спутника: Ворон',
    companionId: 'sniper',
  },
  crystalNode('z3_crys1', 38, -28, 3),
  { id: 'z3_brk1', kind: 'breaker', x: -16.5, y: 1.15, z: 14, prompt: 'Включить подстанцию запада' },
  { id: 'z3_brk2', kind: 'breaker', x: 16.5, y: 1.15, z: -8, prompt: 'Запустить лифт спуска' },
  { id: 'z3_med1', kind: 'medkit', x: 4, y: 0, z: 22, prompt: 'Аптечка на АЗС', amount: 50 },
  { id: 'z3_med2', kind: 'medkit', x: -15, y: 0, z: -40, prompt: 'Аптечка отряда', amount: 55 },
  { id: 'z3_ammo2', kind: 'ammo_sniper', x: -24, y: 3.65, z: -34, prompt: 'Винтовочные 7.62', amount: 24 },
  { id: 'z3_exit', kind: 'exit_gate', x: 4.8, y: 1.3, z: -69.2, prompt: 'Открыть спуск в Чёрный Пласт' }
);

// Enemies: Heavy street zombie packs + Marauder Gunners & Snipers in buildings
spawnZombiePack(enemies, 'z3_street', 'initial', [
  [-4, 24, 'z_shambler', 0],
  [7, 16, 'z_walker', -0.4],
  [-19, 13, 'z_walker', 0.2],
  [-28, 12, 'raider_gunner', 0.6],
  [3, 4, 'raider_scav', Math.PI],
  [-6, -4, 'z_runner', 0.2],
  [5, -10, 'z_spitter', -0.2],
  [24, -8, 'raider_heavy', -Math.PI * 0.5],
  [26, -12, 'raider_gunner', -Math.PI * 0.4],
  [-3, -24, 'z_stalker', 0],
  [7, -34, 'raider_gunner', Math.PI],
  [-22, -38, 'z_armored', 0.3],
  [0, -54, 'raider_heavy', Math.PI],
  [-6, -58, 'z_runner', 0],
]);

// Building 2F roof threats
enemies.push(
  { id: 'z3_roof1', kind: 'raider_gunner', x: -26, y: 7.05, z: 14, yaw: 1.2, wave: 'initial' },
  { id: 'z3_roof2', kind: 'raider_gunner', x: 26, y: 7.05, z: -8, yaw: -1.4, wave: 'initial' }
);

spawnZombiePack(enemies, 'z3_reinf', 'breaker_reinforce', [
  [-5, -45, 'z_stalker', 0],
  [6, -48, 'z_armored', 0],
  [-2, -62, 'raider_heavy', Math.PI],
  [4, -60, 'z_runner', 0],
]);

export const ZONE_03_KRASNAYA_RUIN: LevelDefinition = {
  id: 3,
  zoneId: 3,
  code: 'З-03',
  modeKind: 'zone',
  recommendedLevel: 3,
  minLevel: 2,
  envType: 'outdoor',
  name: { ru: 'Красные Руины', en: 'Krasnaya Ruin Mini-City' },
  subtitle: { ru: 'Разбитые хрущёвки, АЗС и война с мародёрами', en: 'Soviet panel blocks, gas station & raider war' },
  goalSummary: {
    ru: 'Завербуй сапёра Грома и снайпера Ворона, найди АК-74М и ключ-карту спуска к глубоким шахтам',
    en: 'Recruit Sapper Grom & Sniper Voron, loot AK-74M & shaft keycard to enter the deep mines',
  },
  weatherLabel: { ru: 'Дождь · Сумрак', en: 'Overcast Rain' },
  timeLabel: { ru: '19:45', en: '19:45' },
  weatherIcon: '🌧️',
  spawn: { x: 0, y: 0.05, z: 45, yaw: 0 },
  menuCamera: { centerX: 0, centerY: 16, centerZ: 4, radius: 44, height: 22, lookX: 0, lookY: 3.0, lookZ: -2 },
  bounds: { minX: -50, maxX: 50, minZ: -74, maxZ: 52 },
  skybox: {
    timeOfDay: 'dusk',
    zenithColor: '#121b26',
    midColor: '#273545',
    horizonColor: '#4e5963',
    groundColor: '#14191e',
    cloudColor: '#566473',
    cloudOpacity: 0.72,
    smog: 0.45,
    horizon: 'city_skyline',
    horizonColorTint: '#202830',
  },
  lighting: {
    hemiSky: '#68829c',
    hemiGround: '#24272b',
    hemiIntensity: 1.02,
    dirColor: '#a6c0db',
    dirIntensity: 1.15,
    dirPos: [-24, 30, -18],
    exposure: 1.2,
    fogColor: '#232c36',
    fogDensity: 0.015,
  },
  weather: { type: 'rain', intensity: 0.65, windX: -0.6, windZ: 0.25 },
  floors,
  indoorZones,
  boxes,
  doors: [],
  interactables,
  props,
  barrels: [
    { id: 'z3_exp1', x: 1.5, y: 0, z: 20, explosive: true },
    { id: 'z3_exp2', x: 7.2, y: 0, z: 20, explosive: true },
    { id: 'z3_exp3', x: -3.2, y: 0, z: -12, explosive: true },
    { id: 'z3_exp4', x: 3.5, y: 0, z: -53, explosive: true },
  ],
  enemies,
  lamps,
  exitZone: { minX: -5, maxX: 5, minZ: -74, maxZ: -69.5, gateId: 'z3_exit_gate', gateOpenHeight: 4.5 },
  objectives: {
    requireKeycard: true,
    requiredBreakers: 2,
    requiresTerminalUnlock: false,
    keycardLabel: { ru: 'Найти ключ-карту (2 эт. справа)', en: 'Find shaft keycard (East Admin 2F)' },
    breakerLabel: { ru: 'Активировать оба щитка питания', en: 'Activate both city power breakers' },
    exitLabel: { ru: 'Спуститься в Глубокий Пласт', en: 'Enter Deep Black Seam mines' },
  },
  ammoBonus: { rifle: 40, sniper: 16, shotgun: 16 },
  introToast: {
    title: { ru: 'КРАСНЫЕ РУИНЫ', en: 'KRASNAYA RUIN' },
    body: {
      ru: 'Зачисти проспект и многоэтажки, спаси Грома и Ворона, забери ключ-карту на 2 этаже.',
      en: 'Clear the avenue and Soviet blocks, recruit Grom & Voron, and grab the 2F keycard.',
    },
  },
  victoryTitle: { ru: 'Красные Руины зачищены', en: 'Krasnaya Ruin Cleared' },
};
