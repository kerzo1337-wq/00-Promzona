import { LevelDefinition } from '../types';
import { addMinePropsRow, addMineTimberArch, addMuddyMineRails, buildCorridorShell, crystalNode, spawnZombiePack } from '../raids/mineHelpers';

const boxes: LevelDefinition['boxes'] = [];
const floors: LevelDefinition['floors'] = [];
const indoorZones: LevelDefinition['indoorZones'] = [];
const props: LevelDefinition['props'] = [];
const lamps: LevelDefinition['lamps'] = [];
const enemies: LevelDefinition['enemies'] = [];
const interactables: LevelDefinition['interactables'] = [];

// 1. SOUTH: SURVIVOR CAMP "УБЕЖИЩЕ" (x: -24..24, z: 16..44)
floors.push(
  { minX: -40, maxX: 40, minZ: -44, maxZ: 48, y: 0, surface: 'dirt', mat: 'grass' },
  // Dirt courtyard inside camp & trail north
  { minX: -18, maxX: 18, minZ: 17, maxZ: 40, y: 0.02, surface: 'dirt', mat: 'dirt' },
  { minX: -5.5, maxX: 5.5, minZ: -40, maxZ: 17, y: 0.03, surface: 'dirt', mat: 'mud' }
);

// Palisade fort perimeter with 8m North gateway
props.push(
  { kind: 'palisade_wall', x: -13.5, y: 0, z: 16, length: 17, height: 3.4 },
  { kind: 'palisade_wall', x: 13.5, y: 0, z: 16, length: 17, height: 3.4 },
  { kind: 'palisade_wall', x: 0, y: 0, z: 42, length: 44, height: 3.4 },
  { kind: 'palisade_wall', x: -22, y: 0, z: 29, length: 26, height: 3.4, rotationY: Math.PI * 0.5 },
  { kind: 'palisade_wall', x: 22, y: 0, z: 29, length: 26, height: 3.4, rotationY: Math.PI * 0.5 },
  // 4 Corner watchtowers
  { kind: 'watchtower', x: -19, y: 0, z: 19, height: 3.8 },
  { kind: 'watchtower', x: 19, y: 0, z: 19, height: 3.8 },
  { kind: 'watchtower', x: -19, y: 0, z: 39, height: 3.8 },
  { kind: 'watchtower', x: 19, y: 0, z: 39, height: 3.8 },
  // Living & Crafting camp interior
  { kind: 'tent', x: -12, y: 0, z: 33, length: 5.2, scale: 1.05, rotationY: 0.2 },
  { kind: 'tent', x: -12, y: 0, z: 24, length: 4.8, color: '#584e3d', rotationY: -0.15 },
  { kind: 'tent', x: 12, y: 0, z: 33, length: 5.0, color: '#465242', rotationY: -0.22 },
  { kind: 'workbench_prop', x: 9.5, y: 0, z: 24, rotationY: Math.PI },
  { kind: 'generator_prop', x: 14.5, y: 0, z: 25.5, rotationY: -Math.PI * 0.5 },
  { kind: 'campfire', x: 0, y: 0, z: 28 },
  { kind: 'log_pile', x: -5.5, y: 0, z: 35, length: 3.8, rotationY: 0.3 },
  { kind: 'sandbag_wall', x: -3.8, y: 0, z: 15.2, length: 3.6 },
  { kind: 'sandbag_wall', x: 3.8, y: 0, z: 15.2, length: 3.6 },
  { kind: 'sign_board', x: -6.2, y: 2.6, z: 16.3, length: 3.4, height: 0.72, text: 'УБЕЖИЩЕ · СЕВЕР-4', color: '#e69d3c' }
);

// Gate concrete pillars
boxes.push(
  { x: -4.8, y: 2.0, z: 16, w: 0.9, h: 4.0, d: 0.9, material: 'palisade_wood', surface: 'wood' },
  { x: 4.8, y: 2.0, z: 16, w: 0.9, h: 4.0, d: 0.9, material: 'palisade_wood', surface: 'wood' }
);

// 2. PINE TRAIL & CHECKPOINT (z: -20..16)
props.push(
  { kind: 'wrecked_truck', x: -11, y: 0, z: 2, rotationY: 0.45 },
  { kind: 'wrecked_car', x: 8.5, y: 0, z: 7, rotationY: -0.62, color: '#5b6659' },
  { kind: 'sandbag_wall', x: 2.5, y: 0, z: 4, length: 4.0, rotationY: 0.12 },
  { kind: 'sandbag_wall', x: -2.6, y: 0, z: -8, length: 3.8, rotationY: -0.18 },
  { kind: 'wood_cabin', x: 14, y: 0, z: -10, length: 6.4, height: 3.2, rotationY: -0.35 },
  { kind: 'boulder', x: -16, y: 0, z: -14, scale: 1.5 },
  { kind: 'boulder', x: 18, y: 0, z: -24, scale: 1.6 }
);

const treeCoords: Array<[number, number, 'pine_tree' | 'birch_tree', number]> = [
  [-28, 12, 'pine_tree', 1.15],
  [-32, -2, 'pine_tree', 1.3],
  [-25, -16, 'birch_tree', 1.05],
  [-33, -28, 'pine_tree', 1.2],
  [27, 10, 'pine_tree', 1.2],
  [31, -4, 'birch_tree', 1.1],
  [28, -18, 'pine_tree', 1.3],
  [34, -30, 'pine_tree', 1.15],
  [-18, 9, 'birch_tree', 0.95],
  [17, 12, 'pine_tree', 1.0],
  [-20, -25, 'pine_tree', 1.1],
  [21, -28, 'birch_tree', 1.0],
];
for (const [tx, tz, kind, sc] of treeCoords) {
  props.push({ kind, x: tx, y: 0, z: tz, scale: sc });
}

// 3. QUARRY & OPYTNAYA MINE ENTRANCE (z: -42..-20)
props.push(
  { kind: 'crane_gantry', x: 0, y: 0, z: -31, length: 18, height: 7.5 },
  { kind: 'minecart', x: -2.2, y: 0, z: -26, rotationY: Math.PI * 0.5 },
  { kind: 'minecart', x: -2.2, y: 0, z: -34, rotationY: Math.PI * 0.5 },
  { kind: 'pallet_stack', x: 10.5, y: 0, z: -27 },
  { kind: 'oil_drum', x: 7.2, y: 0, z: -33, color: '#6b3e2e' },
  { kind: 'oil_drum', x: -8.5, y: 0, z: -32 },
  { kind: 'sign_board', x: 6.2, y: 2.8, z: -40.5, length: 3.4, height: 0.7, text: 'ШАХТА «ОПЫТНАЯ»', color: '#45e6ff' }
);

// Timber shed near quarry storing PP-19 cache
boxes.push(
  { x: -16, y: 1.7, z: -34, w: 6.5, h: 3.4, d: 0.28, material: 'timber', surface: 'wood', penetrable: true },
  { x: -19, y: 1.7, z: -30.5, w: 0.28, h: 3.4, d: 7.0, material: 'timber', surface: 'wood', penetrable: true },
  { x: -16, y: 3.5, z: -30.5, w: 6.8, h: 0.3, d: 7.4, material: 'wood', surface: 'wood', castShadow: false }
);

// 4. UNDERGROUND MINE DRIFT & CRYSTAL STOPE (z: -74..-40)
buildCorridorShell(boxes, floors, {
  x1: -11,
  z1: -74,
  x2: 11,
  z2: -40,
  height: 4.8,
  openSouth: true,
  openWest: true,
  floorMat: 'mud',
  wallMat: 'rock',
});
indoorZones.push({ minX: -12, maxX: 12, minZ: -74, maxZ: -40, minY: 0, maxY: 5 });

// West Crystal Side Stope
buildCorridorShell(boxes, floors, {
  x1: -26,
  z1: -66,
  x2: -11,
  z2: -46,
  height: 4.4,
  openEast: true,
  floorMat: 'rock',
  wallMat: 'rock',
});
indoorZones.push({ minX: -26, maxX: -11, minZ: -66, maxZ: -46, minY: 0, maxY: 5 });

addMuddyMineRails(boxes, -2.2, -71, -22);
for (let z = -43; z >= -70; z -= 6.5) {
  addMineTimberArch(boxes, 0, z, 11.5, 4.6, 'x');
}

props.push(
  { kind: 'minecart', x: -2.2, y: 0, z: -55, rotationY: Math.PI * 0.5 },
  { kind: 'crystal_cluster', x: -23, y: 0, z: -52, scale: 1.4 },
  { kind: 'crystal_cluster', x: -22, y: 0, z: -63, scale: 1.2 },
  { kind: 'crystal_cluster', x: 8.5, y: 0, z: -60, scale: 1.3 },
  { kind: 'boulder', x: 5.2, y: 0, z: -52, scale: 0.9 },
  { kind: 'sandbag_wall', x: -5.5, y: 0, z: -48, length: 3.4, rotationY: 0.3 }
);

// Exit blast bulkhead gate at North end
boxes.push({
  id: 'z1_exit_gate',
  x: 0,
  y: 2.1,
  z: -73.4,
  w: 6.2,
  h: 4.2,
  d: 0.55,
  material: 'metal_rust',
  surface: 'metal',
});

// Lamps (Camp floodlights + mine bulbs)
lamps.push(
  { x: -16, y: 7.2, z: 22, color: '#ffad54', intensity: 16, distance: 28, kind: 'flood' },
  { x: 16, y: 7.2, z: 22, color: '#ffad54', intensity: 16, distance: 28, kind: 'flood' },
  { x: 0, y: 4.2, z: -38, color: '#ff9642', intensity: 15, distance: 18, kind: 'beacon' },
  { x: -19, y: 3.8, z: -55, color: '#45e6ff', intensity: 13, distance: 15, kind: 'bulb' }
);
addMinePropsRow(props, lamps, [
  [0, -45, '#ff9c48'],
  [0, -56, '#ff9c48'],
  [0, -68, '#45e6ff'],
]);

// Interactables: Supplies, Rescuable Companion, Found Weapon Cache, Crystals, Breaker, Exit
interactables.push(
  { id: 'z1_ammo1', kind: 'ammo_smg', x: 8.5, y: 0.95, z: 23.6, prompt: 'Боеприпасы ПП', amount: 45 },
  { id: 'z1_med1', kind: 'medkit', x: -10.5, y: 0, z: 30, prompt: 'Аптечка лагеря', amount: 45 },
  {
    id: 'z1_note1',
    kind: 'note',
    x: 0,
    y: 0.6,
    z: 19,
    prompt: 'Записка разведчика',
    title: 'СВОДКА РАЗВЕДКИ',
    text: 'На трассе у грузовика зажат наш разведчик Вектор. В сарае у карьера бросили рабочий ПП-19 «Витязь». Внутри шахты «Опытная» есть кристаллы и рубильник подъёмника.',
  },
  {
    id: 'z1_npc_scout',
    kind: 'survivor_npc',
    x: -12.6,
    y: 0,
    z: 4.2,
    prompt: 'Завербовать спутника: Вектор',
    companionId: 'scout',
  },
  {
    id: 'z1_cache_pp19',
    kind: 'weapon_cache',
    x: -16.5,
    y: 0,
    z: -30.5,
    prompt: 'Тайник: ПП-19 «Витязь»',
    weaponId: 16,
  },
  crystalNode('z1_crys1', -21.5, -51, 2),
  crystalNode('z1_crys2', -19.5, -62, 2),
  crystalNode('z1_crys3', 8.5, -59, 2),
  { id: 'z1_breaker', kind: 'breaker', x: -15.5, y: 1.15, z: -47, prompt: 'Запустить рубильник шахты' },
  { id: 'z1_ammo2', kind: 'ammo_rifle', x: 6.2, y: 0, z: -44, prompt: 'Ящик патронов', amount: 40 },
  { id: 'z1_med2', kind: 'medkit', x: -7.5, y: 0, z: -58, prompt: 'Полевая аптечка', amount: 45 },
  { id: 'z1_exit', kind: 'exit_gate', x: 3.6, y: 1.3, z: -72.8, prompt: 'Открыть гермоворота' }
);

// Enemies: Shamblers, Walkers, Scavengers + Mine Wave
spawnZombiePack(enemies, 'z1_trail', 'initial', [
  [-4, 10, 'z_shambler', 0.2],
  [5, 8, 'z_shambler', -0.4],
  [-8, 3, 'z_walker', 0.3],
  [-13.5, 0.5, 'z_walker', -0.2],
  [9, -3, 'raider_scav', Math.PI * 0.85],
  [4.5, -9, 'raider_scav', Math.PI],
  [-4, -18, 'z_shambler', 0.1],
  [7, -23, 'z_walker', -0.3],
  [-12, -29, 'z_walker', 0.2],
  [3, -36, 'z_runner', 0],
]);

spawnZombiePack(enemies, 'z1_mine', 'initial', [
  [-5, -47, 'z_shambler', 0.2],
  [5, -51, 'z_walker', -0.3],
  [-18, -55, 'z_walker', 0.5],
  [2, -62, 'z_runner', 0],
  [-6, -68, 'z_armored', 0.1],
]);

spawnZombiePack(enemies, 'z1_reinf', 'breaker_reinforce', [
  [-3, -52, 'z_runner', 0],
  [4, -58, 'z_walker', 0],
  [0, -66, 'z_runner', 0],
]);

export const ZONE_01_REFUGE_AND_MINE: LevelDefinition = {
  id: 1,
  zoneId: 1,
  code: 'З-01',
  modeKind: 'zone',
  recommendedLevel: 1,
  minLevel: 1,
  envType: 'mixed',
  name: { ru: 'Убежище и Опытная шахта', en: 'Refuge Camp & Opytnaya Mine' },
  subtitle: { ru: 'Стартовый лагерь выживших и первые штреки', en: 'Starter survivor camp & mine drifts' },
  goalSummary: {
    ru: 'Спаси разведчика Вектора, забери тайник в карьере, добудь 2 кристалла и запитай рубильник шахты',
    en: 'Rescue scout Vektor, loot quarry cache, mine 2 crystals and power the mine breaker',
  },
  weatherLabel: { ru: 'Пасмурно · Сумерки', en: 'Overcast Dusk' },
  timeLabel: { ru: '18:10', en: '18:10' },
  weatherIcon: '🌫️',
  spawn: { x: 0, y: 0.05, z: 32, yaw: 0 },
  menuCamera: { centerX: 0, centerY: 11, centerZ: 14, radius: 34, height: 15, lookX: 0, lookY: 1.8, lookZ: 24 },
  bounds: { minX: -40, maxX: 40, minZ: -76, maxZ: 48 },
  skybox: {
    timeOfDay: 'sunset',
    zenithColor: '#1d2d3d',
    midColor: '#485a6a',
    horizonColor: '#c48d5e',
    groundColor: '#1c241d',
    cloudColor: '#d09d74',
    cloudOpacity: 0.58,
    sunDir: [-0.55, 0.24, -0.8],
    sunColor: '#ffb870',
    sunSize: 1.15,
    smog: 0.28,
    horizon: 'forest_cranes',
    horizonColorTint: '#2a332b',
  },
  lighting: {
    hemiSky: '#8ba4bd',
    hemiGround: '#2f3228',
    hemiIntensity: 1.05,
    dirColor: '#ffd4a0',
    dirIntensity: 1.35,
    dirPos: [-22, 26, -18],
    exposure: 1.18,
    fogColor: '#3c454e',
    fogDensity: 0.014,
    dryGround: true,
  },
  weather: { type: 'overcast_dust', intensity: 0.35, windX: 0.4, windZ: 0.2 },
  floors,
  indoorZones,
  boxes,
  doors: [],
  interactables,
  props,
  barrels: [
    { id: 'z1_exp1', x: 6.8, y: 0, z: -7.5, explosive: true },
    { id: 'z1_exp2', x: -3.2, y: 0, z: -34, explosive: true },
    { id: 'z1_exp3', x: 4.5, y: 0, z: -61, explosive: true },
  ],
  enemies,
  campTurrets: [
    { x: -19, y: 4.05, z: 19, yaw: 0 },
    { x: 19, y: 4.05, z: 19, yaw: 0 },
  ],
  lamps,
  exitZone: { minX: -5, maxX: 5, minZ: -76, maxZ: -71.5, gateId: 'z1_exit_gate', gateOpenHeight: 4.4 },
  objectives: {
    requireKeycard: false,
    requiredBreakers: 1,
    requiresTerminalUnlock: false,
    requiredCrystals: 2,
    breakerLabel: { ru: 'Запитать рубильник в шахте', en: 'Power the mine breaker' },
    exitLabel: { ru: 'Открыть северный выход шахты', en: 'Open north mine bulkhead' },
  },
  ammoBonus: { smg: 30, pistol: 16, rifle: 24 },
  introToast: {
    title: { ru: 'ЛАГЕРЬ «УБЕЖИЩЕ»', en: 'REFUGE CAMP' },
    body: {
      ru: 'Выйди через северные ворота, спаси разведчика на дороге и спустись в шахту «Опытная».',
      en: 'Head through the north gate, rescue the scout on the road, and enter Opytnaya Mine.',
    },
  },
  victoryTitle: { ru: 'Опытная шахта пройдена', en: 'Opytnaya Mine Cleared' },
};
