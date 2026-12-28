import { LevelDefinition } from '../types';

const boxes: LevelDefinition['boxes'] = [];
const floors: LevelDefinition['floors'] = [];
const props: LevelDefinition['props'] = [];
const lamps: LevelDefinition['lamps'] = [];
const enemies: LevelDefinition['enemies'] = [];
const interactables: LevelDefinition['interactables'] = [];

// Forest Perimeter + Survivor Camp Courtyard
floors.push(
  { minX: -44, maxX: 44, minZ: -44, maxZ: 44, y: 0, surface: 'dirt', mat: 'grass' },
  { minX: -19, maxX: 19, minZ: -16, maxZ: 16, y: 0.02, surface: 'dirt', mat: 'dirt' }
);

// Palisade Fort Perimeter with North Gate opening (for waves to storm) & West breach gap
props.push(
  { kind: 'palisade_wall', x: -13.5, y: 0, z: -16, length: 17, height: 3.5 },
  { kind: 'palisade_wall', x: 13.5, y: 0, z: -16, length: 17, height: 3.5 },
  { kind: 'palisade_wall', x: -13.5, y: 0, z: 16, length: 17, height: 3.5 },
  { kind: 'palisade_wall', x: 13.5, y: 0, z: 16, length: 17, height: 3.5 },
  { kind: 'palisade_wall', x: -22, y: 0, z: 0, length: 24, height: 3.5, rotationY: Math.PI * 0.5 },
  { kind: 'palisade_wall', x: 22, y: 0, z: 0, length: 24, height: 3.5, rotationY: Math.PI * 0.5 },
  // 4 Corner Watchtowers with Sentinel Turrets
  { kind: 'watchtower', x: -19, y: 0, z: -13, height: 3.8 },
  { kind: 'watchtower', x: 19, y: 0, z: -13, height: 3.8 },
  { kind: 'watchtower', x: -19, y: 0, z: 13, height: 3.8 },
  { kind: 'watchtower', x: 19, y: 0, z: 13, height: 3.8 },
  // Camp facilities in Courtyard
  { kind: 'tent', x: -11, y: 0, z: 6, length: 5.0, rotationY: 0.2 },
  { kind: 'tent', x: 11, y: 0, z: 6, length: 4.8, color: '#4c5743', rotationY: -0.2 },
  { kind: 'workbench_prop', x: -9, y: 0, z: -4 },
  { kind: 'generator_prop', x: 10, y: 0, z: -5, rotationY: -Math.PI * 0.4 },
  { kind: 'campfire', x: 0, y: 0, z: 2 },
  { kind: 'sandbag_wall', x: -3.5, y: 0, z: -14.5, length: 3.6 },
  { kind: 'sandbag_wall', x: 3.5, y: 0, z: -14.5, length: 3.6 },
  { kind: 'sandbag_wall', x: 0, y: 0, z: 14.5, length: 4.2 },
  { kind: 'sign_board', x: 0, y: 2.8, z: -15.6, length: 4.2, height: 0.72, text: 'ОБОРОНА УБЕЖИЩА', color: '#ff5c4a' }
);

// Outer pine woods where horde approaches from
const woodCoords: Array<[number, number, 'pine_tree' | 'birch_tree' | 'boulder', number]> = [
  [-28, -26, 'pine_tree', 1.2],
  [28, -26, 'pine_tree', 1.25],
  [-32, -8, 'birch_tree', 1.1],
  [32, -6, 'pine_tree', 1.15],
  [-30, 18, 'pine_tree', 1.2],
  [30, 22, 'birch_tree', 1.1],
  [-12, -32, 'boulder', 1.3],
  [14, -30, 'boulder', 1.4],
  [-8, 30, 'pine_tree', 1.1],
  [10, 32, 'pine_tree', 1.2],
];
for (const [tx, tz, kind, sc] of woodCoords) {
  props.push({ kind, x: tx, y: 0, z: tz, scale: sc });
}

lamps.push(
  { x: -16, y: 7.4, z: -10, color: '#ffad54', intensity: 16, distance: 30, kind: 'flood' },
  { x: 16, y: 7.4, z: -10, color: '#ffad54', intensity: 16, distance: 30, kind: 'flood' },
  { x: -16, y: 7.4, z: 10, color: '#45e6ff', intensity: 14, distance: 26, kind: 'flood' },
  { x: 16, y: 7.4, z: 10, color: '#ffad54', intensity: 16, distance: 30, kind: 'flood' }
);

interactables.push(
  { id: 'z6_ammo1', kind: 'ammo_rifle', x: -8, y: 0.95, z: -4, prompt: 'Боеприпасы со станка', amount: 55 },
  { id: 'z6_ammo2', kind: 'ammo_shotgun', x: -9.5, y: 0.95, z: -4, prompt: 'Картечь 12к', amount: 24 },
  { id: 'z6_med1', kind: 'medkit', x: -10, y: 0, z: 7, prompt: 'Медпункт Убежища', amount: 60 },
  { id: 'z6_med2', kind: 'medkit', x: 10, y: 0, z: 7, prompt: 'Полевая аптечка', amount: 60 },
  { id: 'z6_ammo3', kind: 'ammo_lmg', x: 9, y: 0, z: -4.5, prompt: 'Патроны у генератора', amount: 80 }
);

// Wave 1 starts with immediate perimeter assault!
enemies.push(
  { id: 'z6_init1', kind: 'z_shambler', x: -3, y: 0, z: -26, yaw: Math.PI, wave: 'initial' },
  { id: 'z6_init2', kind: 'z_walker', x: 4, y: 0, z: -28, yaw: Math.PI, wave: 'initial' },
  { id: 'z6_init3', kind: 'raider_scav', x: -2, y: 0, z: 26, yaw: 0, wave: 'initial' },
  { id: 'z6_init4', kind: 'z_runner', x: 5, y: 0, z: 28, yaw: 0, wave: 'initial' }
);

export const ZONE_06_CAMP_DEFENSE: LevelDefinition = {
  id: 6,
  zoneId: 6,
  code: 'ОБ-06',
  modeKind: 'defense',
  isCampDefense: true,
  recommendedLevel: 1,
  minLevel: 1,
  envType: 'outdoor',
  name: { ru: 'Оборона Убежища', en: 'Refuge Camp Siege Defense' },
  subtitle: { ru: '5 волн ночного штурма — турели и спутники защищают периметр', en: '5 night siege waves — turrets & squad hold the fort' },
  goalSummary: {
    ru: 'Отбей 5 волн заражённых и мародёров вокруг своего лагеря, включая осадного Тирана',
    en: 'Survive 5 siege waves of infected and marauders around your camp, including Siege Tyrant',
  },
  weatherLabel: { ru: 'Гроза · Тревога', en: 'Night Storm · Alert' },
  timeLabel: { ru: '01:15', en: '01:15' },
  weatherIcon: '⛈️',
  bossTitle: { ru: 'ОСАДНЫЙ ТИРАН', en: 'SIEGE TYRANT' },
  spawn: { x: 0, y: 0.05, z: 0, yaw: 0 },
  menuCamera: { centerX: 0, centerY: 16, centerZ: 0, radius: 34, height: 18, lookX: 0, lookY: 2.0, lookZ: 0 },
  bounds: { minX: -44, maxX: 44, minZ: -44, maxZ: 44 },
  skybox: {
    timeOfDay: 'night',
    zenithColor: '#070e17',
    midColor: '#122030',
    horizonColor: '#243548',
    groundColor: '#0b1015',
    cloudColor: '#1f2c3a',
    cloudOpacity: 0.8,
    moon: true,
    stars: 0.45,
    horizon: 'forest_cranes',
    horizonColorTint: '#0e141a',
  },
  lighting: {
    hemiSky: '#56789c',
    hemiGround: '#241e18',
    hemiIntensity: 1.0,
    dirColor: '#9ec4eb',
    dirIntensity: 1.1,
    dirPos: [-20, 28, -16],
    exposure: 1.24,
    fogColor: '#131d28',
    fogDensity: 0.017,
  },
  weather: { type: 'thunderstorm', intensity: 0.85, windX: -1.1, windZ: 0.5, lightningInterval: [8, 16] },
  floors,
  indoorZones: [],
  boxes,
  doors: [],
  interactables,
  props,
  barrels: [
    { id: 'z6_exp1', x: -3.2, y: 0, z: -20, explosive: true },
    { id: 'z6_exp2', x: 3.2, y: 0, z: -20, explosive: true },
    { id: 'z6_exp3', x: 0, y: 0, z: 20, explosive: true },
  ],
  enemies,
  campTurrets: [
    { x: -19, y: 4.05, z: -13, yaw: 0 },
    { x: 19, y: 4.05, z: -13, yaw: 0 },
    { x: -19, y: 4.05, z: 13, yaw: Math.PI },
    { x: 19, y: 4.05, z: 13, yaw: Math.PI },
  ],
  lamps,
  exitZone: { minX: -999, maxX: -998, minZ: -999, maxZ: -998 },
  objectives: {
    requireKeycard: false,
    requiredBreakers: 0,
    requiresTerminalUnlock: false,
    exitLabel: { ru: 'Отрази все 5 волн штурма Убежища', en: 'Survive all 5 Camp Defense waves' },
  },
  ammoBonus: { rifle: 50, shotgun: 24, smg: 50 },
  horde: {
    maxAlive: 16,
    waveIntervalSec: 11,
    baseWaveSize: 6,
    targetWaves: 5,
    bossWaveEvery: 5,
    spawnPoints: [
      { x: 0, y: 0, z: -32 },
      { x: -24, y: 0, z: -28 },
      { x: 24, y: 0, z: -28 },
      { x: 0, y: 0, z: 32 },
      { x: -26, y: 0, z: 24 },
      { x: 26, y: 0, z: 24 },
    ],
  },
  introToast: {
    title: { ru: 'ОБОРОНА УБЕЖИЩА', en: 'CAMP SIEGE DEFENSE' },
    body: {
      ru: 'Удерживай периметр 5 волн! Спутники и сторожевые турели прикроют фланги.',
      en: 'Hold the camp perimeter for 5 waves! Turrets and recruited companions cover your flanks.',
    },
  },
  victoryTitle: { ru: 'Убежище отстояли!', en: 'Refuge Camp Defended!' },
};
