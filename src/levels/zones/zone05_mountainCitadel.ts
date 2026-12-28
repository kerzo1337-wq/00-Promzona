import { LevelDefinition } from '../types';
import { addStaircase } from '../buildingHelpers';
import { addMinePropsRow, crystalNode, spawnZombiePack } from '../raids/mineHelpers';

const boxes: LevelDefinition['boxes'] = [];
const floors: LevelDefinition['floors'] = [];
const indoorZones: LevelDefinition['indoorZones'] = [];
const props: LevelDefinition['props'] = [];
const lamps: LevelDefinition['lamps'] = [];
const enemies: LevelDefinition['enemies'] = [];
const interactables: LevelDefinition['interactables'] = [];

// 3 Alpine Elevation Tiers connected by wide snowy switchback ramps:
// Tier 1: Lower Valley y = 0 (z: 22..56)
// Tier 2: Middle Bunker Terrace y = 4.4 (z: -12..22)
// Tier 3: Citadel Peak Courtyard & Helipad Arena y = 8.8 (z: -74..-12)
const yMid = 4.4;
const yTop = 8.8;

floors.push(
  { minX: -48, maxX: 48, minZ: 22, maxZ: 56, y: 0, surface: 'dirt', mat: 'snow' },
  { minX: -46, maxX: 46, minZ: -12, maxZ: 22, y: yMid, surface: 'concrete', mat: 'snow', thickness: 4.4 },
  { minX: -42, maxX: 42, minZ: -74, maxZ: -12, y: yTop, surface: 'concrete', mat: 'snow_rock', thickness: 8.8 },
  // Helipad concrete courtyard center on Citadel Peak
  { minX: -18, maxX: 18, minZ: -64, maxZ: -32, y: yTop + 0.03, surface: 'concrete', mat: 'concrete' }
);

// Wide switchback climbing ramps (West flank -> Mid terrace, East flank -> Citadel peak)
addStaircase(floors, { xMin: -24, xMax: -14, zMin: 22, zMax: 35, yFrom: 0, yTo: yMid, dir: 'north', mat: 'snow_rock', surface: 'concrete' });
addStaircase(floors, { xMin: 14, xMax: 24, zMin: -12, zMax: 4, yFrom: yMid, yTo: yTop, dir: 'north', mat: 'snow_rock', surface: 'concrete' });
// Alternate central assault ramp on Peak approach
addStaircase(floors, { xMin: -7, xMax: 7, zMin: -12, zMax: 2, yFrom: yMid, yTo: yTop, dir: 'north', mat: 'concrete', surface: 'concrete' });

// Rugged Mountain Cliffs & Snow Pines framing all flanks
const cliffSpots: Array<[number, number, number, number]> = [
  [-42, 42, 0, 1.4],
  [42, 40, 0, 1.5],
  [-44, 6, yMid, 1.5],
  [44, 2, yMid, 1.6],
  [-40, -32, yTop, 1.6],
  [40, -36, yTop, 1.6],
  [-28, -68, yTop, 1.7],
  [28, -68, yTop, 1.7],
  [0, -75, yTop, 1.9],
];
for (const [cx, cy, ch, sc] of cliffSpots) {
  props.push({ kind: 'mountain_cliff', x: cx, y: ch, z: cy, scale: sc });
}

const snowPines: Array<[number, number, number, number]> = [
  [-32, 44, 0, 1.15],
  [-30, 30, 0, 1.25],
  [28, 42, 0, 1.2],
  [33, 29, 0, 1.1],
  [-6, 36, 0, 1.0],
  [-34, 14, yMid, 1.2],
  [-32, -4, yMid, 1.1],
  [32, 12, yMid, 1.15],
  [-30, -24, yTop, 1.05],
  [31, -22, yTop, 1.15],
];
for (const [px, pz, py, sc] of snowPines) {
  props.push({ kind: 'snow_pine', x: px, y: py, z: pz, scale: sc });
}

// Lower Valley Wrecked Convoy & Pillboxes
props.push(
  { kind: 'wrecked_truck', x: -6, y: 0, z: 42, rotationY: 0.4 },
  { kind: 'wrecked_car', x: 7.5, y: 0, z: 36, rotationY: -0.5, color: '#6b757d' },
  { kind: 'sandbag_wall', x: -2, y: 0, z: 31, length: 4.5 },
  { kind: 'campfire', x: -9, y: 0, z: 46 },
  { kind: 'bunker_pillbox', x: 22, y: yMid, z: 12, rotationY: Math.PI },
  { kind: 'bunker_pillbox', x: -22, y: yMid, z: 2, rotationY: Math.PI * 0.85 },
  { kind: 'sandbag_wall', x: 0, y: yMid, z: 8, length: 5.0 },
  { kind: 'wrecked_bus', x: -6, y: yMid, z: -2, rotationY: 0.25 },
  { kind: 'sign_board', x: 9.5, y: yMid + 2.2, z: 4, length: 3.8, height: 0.78, text: 'ЦИТАДЕЛЬ «ВЫСОТА»', color: '#ff5252' }
);

// Upper Citadel Fortifications & Helipad Arena (y = 8.8)
props.push(
  { kind: 'concrete_fence', x: -22, y: yTop, z: -13, length: 24, height: 3.0 },
  { kind: 'concrete_fence', x: 22, y: yTop, z: -13, length: 24, height: 3.0 },
  { kind: 'watchtower', x: -16, y: yTop, z: -22, height: 3.6 },
  { kind: 'watchtower', x: 16, y: yTop, z: -22, height: 3.6 },
  { kind: 'bunker_pillbox', x: -24, y: yTop, z: -42, rotationY: Math.PI * 0.5 },
  { kind: 'bunker_pillbox', x: 24, y: yTop, z: -42, rotationY: -Math.PI * 0.5 },
  { kind: 'helipad', x: 0, y: yTop + 0.04, z: -48, scale: 8.0 },
  { kind: 'fbs_block', x: -9, y: yTop, z: -36, length: 3.2 },
  { kind: 'fbs_block', x: 9, y: yTop, z: -36, length: 3.2 },
  { kind: 'generator_prop', x: 20, y: yTop, z: -26 },
  { kind: 'crane_gantry', x: 0, y: yTop, z: -64, length: 20, height: 7.4 }
);

// Citadel Stone Armory Room on West peak (-24, yTop, -30)
boxes.push(
  { x: -24, y: yTop + 1.8, z: -30, w: 6.4, h: 3.6, d: 0.35, material: 'concrete', surface: 'concrete' },
  { x: -24, y: yTop + 1.8, z: -36, w: 6.4, h: 3.6, d: 0.35, material: 'concrete', surface: 'concrete' },
  { x: -27, y: yTop + 1.8, z: -33, w: 0.35, h: 3.6, d: 6.0, material: 'concrete', surface: 'concrete' },
  { x: -24, y: yTop + 3.7, z: -33, w: 6.8, h: 0.35, d: 6.6, material: 'snow_rock', surface: 'concrete' }
);

// Floodlights & alpine beacons
lamps.push(
  { x: -16, y: 6.5, z: 32, color: '#9cd2ff', intensity: 16, distance: 26, kind: 'flood' },
  { x: 18, y: yMid + 6.5, z: 6, color: '#ffae52', intensity: 16, distance: 28, kind: 'flood' },
  { x: -14, y: yTop + 7.2, z: -42, color: '#ff6644', intensity: 18, distance: 32, kind: 'flood' },
  { x: 14, y: yTop + 7.2, z: -42, color: '#45e6ff', intensity: 18, distance: 32, kind: 'flood' }
);
addMinePropsRow(props, lamps, [
  [0, -48, '#ffd480'],
]);

// Interactables: AWP .338 + PKM Caches, 2 Citadel Breakers, Final Helipad Extraction
interactables.push(
  { id: 'z5_ammo1', kind: 'ammo_sniper', x: -5, y: 0, z: 48, prompt: 'Боеприпасы .338', amount: 24 },
  { id: 'z5_med1', kind: 'medkit', x: -10, y: 0, z: 44, prompt: 'Аптечка альпиниста', amount: 55 },
  {
    id: 'z5_cache_awp',
    kind: 'weapon_cache',
    x: 22,
    y: yMid,
    z: 8,
    prompt: 'Тайник бункера: AWP .338',
    weaponId: 42,
  },
  { id: 'z5_brk1', kind: 'breaker', x: -20, y: yMid + 1.15, z: -2, prompt: 'Отключить турели хребта' },
  {
    id: 'z5_cache_pkm',
    kind: 'weapon_cache',
    x: -24,
    y: yTop,
    z: -33,
    prompt: 'Тайник Цитадели: ПКМ',
    weaponId: 47,
  },
  { id: 'z5_ammo2', kind: 'ammo_lmg', x: -22, y: yTop, z: -31.5, prompt: 'Лента 7.62×54 ПКМ', amount: 120 },
  { id: 'z5_med2', kind: 'medkit', x: 18, y: yTop, z: -24, prompt: 'Штурмовой стимулятор', amount: 70 },
  { id: 'z5_brk2', kind: 'breaker', x: 20, y: yTop + 1.15, z: -29, prompt: 'Включить маяк эвакуации' },
  crystalNode('z5_crys1', 30, -28, 3),
  { id: 'z5_exit', kind: 'exit_gate', x: 0, y: yTop + 1.2, z: -61, prompt: 'Вызвать эвакуацию с «Высоты»' }
);

// Enemies across all 3 elevation tiers + APEX TYRANT on Peak Helipad!
spawnZombiePack(enemies, 'z5_low', 'initial', [
  [-8, 34, 'z_shambler', 0],
  [5, 32, 'z_walker', 0.2],
  [-18, 28, 'z_runner', 0.3],
]);
enemies.push(
  { id: 'z5_mid1', kind: 'raider_gunner', x: 14, y: yMid, z: 12, yaw: 2.2, wave: 'initial' },
  { id: 'z5_mid2', kind: 'raider_heavy', x: 0, y: yMid, z: 4, yaw: Math.PI, wave: 'initial' },
  { id: 'z5_mid3', kind: 'z_stalker', x: -16, y: yMid, z: 2, yaw: 0.4, wave: 'initial' },
  { id: 'z5_mid4', kind: 'z_armored', x: 6, y: yMid, z: -6, yaw: 0, wave: 'initial' },
  { id: 'z5_top1', kind: 'raider_heavy', x: -14, y: yTop, z: -26, yaw: 0.3, wave: 'initial' },
  { id: 'z5_top2', kind: 'raider_gunner', x: 14, y: yTop, z: -26, yaw: -0.3, wave: 'initial' },
  { id: 'z5_top3', kind: 'z_spitter', x: -18, y: yTop, z: -48, yaw: 0.4, wave: 'initial' },
  { id: 'z5_top4', kind: 'z_armored', x: 16, y: yTop, z: -48, yaw: -0.4, wave: 'initial' },
  // FINAL APEX TYRANT BOSS!
  { id: 'z5_apex_tyrant', kind: 'boss_tyrant', x: 0, y: yTop, z: -50, yaw: 0, wave: 'initial' },
  // Breaker / Beacon Reinforcements
  { id: 'z5_reinf1', kind: 'z_runner', x: -12, y: yTop, z: -54, yaw: 0, wave: 'breaker_reinforce' },
  { id: 'z5_reinf2', kind: 'z_stalker', x: 12, y: yTop, z: -54, yaw: 0, wave: 'breaker_reinforce' },
  { id: 'z5_reinf3', kind: 'raider_heavy', x: 0, y: yTop, z: -62, yaw: 0, wave: 'breaker_reinforce' }
);

export const ZONE_05_MOUNTAIN_CITADEL: LevelDefinition = {
  id: 5,
  zoneId: 5,
  code: 'З-05',
  modeKind: 'zone',
  recommendedLevel: 5,
  minLevel: 4,
  envType: 'outdoor',
  name: { ru: 'Хребет и Цитадель «Высота»', en: 'Mountain Ridge & Citadel Visota' },
  subtitle: { ru: 'Заснеженный серпантин, доты и финальный штурм Апекс-Тирана', en: 'Snow switchbacks, bunkers & Apex Tyrant finale' },
  goalSummary: {
    ru: 'Поднимись со своим отрядом на хребет, собери легендарные стволы, запитай 2 узла и срази Апекс-Тирана на вертолётной площадке',
    en: 'Ascend the snowy switchbacks with your squad, loot heavy arms, power 2 breakers and defeat Apex Tyrant on the helipad',
  },
  weatherLabel: { ru: 'Горный снег · Мороз', en: 'Mountain Snow · Crisp' },
  timeLabel: { ru: '10:20', en: '10:20' },
  weatherIcon: '❄️',
  bossTitle: { ru: 'АПЕКС-ТИРАН «ВЫСОТА»', en: 'APEX TYRANT VISOTA' },
  spawn: { x: 0, y: 0.05, z: 51, yaw: 0 },
  menuCamera: { centerX: 0, centerY: 18, centerZ: -20, radius: 46, height: 26, lookX: 0, lookY: 9.0, lookZ: -46 },
  bounds: { minX: -48, maxX: 48, minZ: -74, maxZ: 56 },
  skybox: {
    timeOfDay: 'morning',
    zenithColor: '#284a6e',
    midColor: '#6b92b5',
    horizonColor: '#dbe7f2',
    groundColor: '#8d9aa6',
    cloudColor: '#f2f7fc',
    cloudOpacity: 0.65,
    sunDir: [-0.55, 0.42, -0.72],
    sunColor: '#fff0d6',
    sunSize: 1.0,
    horizon: 'towers',
    horizonColorTint: '#485a6c',
  },
  lighting: {
    hemiSky: '#c4def5',
    hemiGround: '#54606b',
    hemiIntensity: 1.18,
    dirColor: '#fff2de',
    dirIntensity: 1.55,
    dirPos: [-28, 38, -22],
    exposure: 1.18,
    fogColor: '#9fb4c8',
    fogDensity: 0.0085,
    dryGround: true,
  },
  weather: { type: 'light_snow', intensity: 0.72, windX: 0.9, windZ: 0.35 },
  floors,
  indoorZones,
  boxes,
  doors: [],
  interactables,
  props,
  barrels: [
    { id: 'z5_exp1', x: -12, y: yTop, z: -38, explosive: true },
    { id: 'z5_exp2', x: 12, y: yTop, z: -38, explosive: true },
    { id: 'z5_exp3', x: 0, y: yTop, z: -56, explosive: true },
  ],
  enemies,
  lamps,
  exitZone: { minX: -7, maxX: 7, minZ: -55, maxZ: -41, minY: yTop - 0.5, maxY: yTop + 4 },
  objectives: {
    requireKeycard: false,
    requiredBreakers: 2,
    requiresTerminalUnlock: false,
    requireBossKill: true,
    holdoutSec: 30,
    breakerLabel: { ru: 'Запитать 2 узла обороны Цитадели', en: 'Power both Citadel defense breakers' },
    exitLabel: { ru: 'Убей Апекс-Тирана и вызови вертолёт на «H»', en: 'Defeat Apex Tyrant & call evac on Helipad H' },
  },
  ammoBonus: { sniper: 24, lmg: 100, rifle: 50 },
  introToast: {
    title: { ru: 'ХРЕБЕТ И ЦИТАДЕЛЬ', en: 'MOUNTAIN CITADEL VISOTA' },
    body: {
      ru: 'Прорывайся вверх по серпантину со спутниками — наверху ждёт Апекс-Тиран!',
      en: 'Push up the snowy switchbacks with your squad — Apex Tyrant awaits on the summit!',
    },
  },
  victoryTitle: { ru: 'Цитадель «Высота» покорена!', en: 'Citadel Visota Conquered!' },
};
