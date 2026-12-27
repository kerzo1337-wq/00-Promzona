import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 06 — ГОРНЫЙ ПЕРЕВАЛ И ДОЗОРНЫЙ КОМПЛЕКС
 * Crisp snow valley with pine forest flanks, timber cabins, sandbagged pillboxes,
 * and a 3-story Command Observatory.
 */
export const MAP_06_ALPINE_COMPLEX: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    { x: 0, y: 2.8, z: 38, w: 76, h: 5.6, d: 1.0, material: 'rock', surface: 'concrete' },
    { x: 0, y: 2.8, z: -40, w: 76, h: 5.6, d: 1.0, material: 'rock', surface: 'concrete' },
    { x: -38, y: 2.8, z: -1, w: 1.0, h: 5.6, d: 78, material: 'rock', surface: 'concrete' },
    { x: 38, y: 2.8, z: -1, w: 1.0, h: 5.6, d: 78, material: 'rock', surface: 'concrete' },
    { x: -16, y: 1.4, z: 12, w: 6.0, h: 2.8, d: 2.6, material: 'container_olive', surface: 'metal' },
    { x: 16, y: 1.4, z: 8, w: 2.6, h: 2.8, d: 6.4, material: 'container_blue', surface: 'metal' },
    { id: 'm6_exit_gate', x: 0, y: 2.2, z: -39.2, w: 6.8, h: 4.4, d: 0.5, material: 'hazard', surface: 'metal' },
  ];
  const floors: FloorDef[] = [
    { minX: -38, maxX: 38, minZ: -40, maxZ: 38, y: 0, surface: 'dirt', mat: 'dirt' },
    // Snow road through valley
    { minX: -7, maxX: 7, minZ: -38, maxZ: 36, y: 0.04, surface: 'asphalt', mat: 'concrete' },
  ];
  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: -10, y: 6.2, z: 16, color: '#ffe6c0', intensity: 15, distance: 24, kind: 'flood' },
    { x: 12, y: 6.2, z: -10, color: '#bfe2ff', intensity: 15, distance: 24, kind: 'flood' },
    { x: 0, y: 6.2, z: -32, color: '#ffad54', intensity: 17, distance: 24, kind: 'flood' },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'pine_tree', x: -28, y: 0, z: 22, scale: 1.1 },
    { kind: 'pine_tree', x: -30, y: 0, z: 4, scale: 1.25 },
    { kind: 'pine_tree', x: -28, y: 0, z: -20, scale: 1.15 },
    { kind: 'pine_tree', x: 28, y: 0, z: 20, scale: 1.2 },
    { kind: 'pine_tree', x: 30, y: 0, z: -4, scale: 1.1 },
    { kind: 'pine_tree', x: 28, y: 0, z: -24, scale: 1.3 },
    { kind: 'boulder', x: -18, y: 0, z: -2, scale: 1.4 },
    { kind: 'boulder', x: 20, y: 0, z: -18, scale: 1.5 },
    { kind: 'wood_cabin', x: -24, y: 0, z: 24, rotationY: 0.3 },
    { kind: 'campfire', x: -18, y: 0, z: 24 },
    { kind: 'sandbag_wall', x: -4, y: 0, z: 16, length: 4.0 },
    { kind: 'sandbag_wall', x: 4, y: 0, z: -24, length: 4.2 },
    { kind: 'log_pile', x: 20, y: 0, z: 22 },
    { kind: 'sign_board', x: 0, y: 5.2, z: -38.6, length: 4.8, height: 0.9, text: 'ПЕРЕВАЛ-6', color: '#8ad4ff' },
  ];

  // 3-story Command Observatory (Center-North)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 0,
    cz: -10,
    w: 18,
    d: 14,
    stories: 3,
    storyHeight: 3.6,
    wallMat: 'concrete',
    floorMat: 'wood',
    trimMat: 'metal_dark',
    roofWalkable: true,
    groundDoors: ['south', 'north', 'west', 'east'],
    withPartitions: true,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm6_1', kind: 'guard', x: -10, y: 0, z: 14, yaw: 0.3, wave: 'initial' },
    { id: 'm6_2', kind: 'breacher', x: 10, y: 0, z: 10, yaw: -0.3, wave: 'initial' },
    { id: 'm6_3', kind: 'rifleman', x: -5, y: 3.6, z: -8, yaw: 0, wave: 'initial' },
    { id: 'm6_4', kind: 'rifleman', x: 5, y: 3.6, z: -12, yaw: 0, wave: 'initial' },
    { id: 'm6_5', kind: 'heavy', x: 0, y: 7.2, z: -10, yaw: 0, wave: 'initial' },
    { id: 'm6_6', kind: 'breacher', x: -2, y: 0.05, z: -10, yaw: 0, wave: 'initial' },
    { id: 'm6_7', kind: 'rifleman', x: 18, y: 0, z: -14, yaw: 0.4, wave: 'initial' },
    { id: 'm6_8', kind: 'guard', x: -16, y: 0, z: -16, yaw: -0.4, wave: 'initial' },
    { id: 'm6_r1', kind: 'heavy', x: -6, y: 0, z: -31, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm6_r2', kind: 'breacher', x: 6, y: 0, z: -31, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 6,
    code: '06',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Горный перевал и дозор', en: 'Alpine Pass & Observatory' },
    subtitle: { ru: 'Снегопад · Хвойный лес · 3-этажная застава', en: 'Snowfall · Pine Forest · 3-Story Observatory' },
    goalSummary: {
      ru: 'Уничтожь глушилку на западном фланге, забери карту доступа на 2-м этаже заставы и открой горный тоннель.',
      en: 'Disable the west jammer (optional), grab the keycard on 2F of the observatory, and flip the rooftop breaker.',
    },
    weatherLabel: { ru: 'Снегопад · Морозная дымка', en: 'Snowfall · Frost Haze' },
    timeLabel: { ru: 'День · Метель', en: 'Day · Snow' },
    weatherIcon: 'SNOW',
    spawn: { x: 0, y: 0, z: 31, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 4, centerZ: -6, radius: 28, height: 10, lookX: 0, lookY: 4, lookZ: -10 },
    bounds: { minX: -38, maxX: 38, minZ: -40, maxZ: 38 },
    skybox: {
      timeOfDay: 'morning',
      zenithColor: '#486580',
      midColor: '#8ba4b8',
      horizonColor: '#c8d6e0',
      groundColor: '#3a424a',
      cloudColor: '#e2ebf2',
      cloudOpacity: 0.85,
      sunDir: [0.4, 0.45, -0.7],
      sunColor: '#e8f2fa',
      sunSize: 0.1,
      stars: 0,
      smog: 0.2,
      horizon: 'forest_cranes',
    },
    lighting: {
      hemiSky: '#c6d8e8',
      hemiGround: '#545c62',
      hemiIntensity: 1.18,
      dirColor: '#eef6ff',
      dirIntensity: 1.5,
      dirPos: [20, 28, -20],
      exposure: 1.24,
      fogColor: '#98aab8',
      fogDensity: 0.011,
      dryGround: true,
    },
    weather: { type: 'light_snow', intensity: 0.9, windX: 1.3, windZ: 0.5 },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm6_jam', kind: 'jammer', x: -24, y: 0, z: -8, prompt: 'Отключить горную глушилку' },
      { id: 'm6_key', kind: 'keycard', x: -4, y: 3.68, z: -12, prompt: 'Взять шифр-карту на 2-м этаже' },
      { id: 'm6_brk', kind: 'breaker', x: 2, y: 8.1, z: -10, prompt: 'Включить привод тоннеля (Крыша)' },
      { id: 'm6_ammo1', kind: 'ammo_sniper', x: -18, y: 0.1, z: 20, prompt: 'Патроны 7.62×54 (+12)', amount: 12 },
      { id: 'm6_ammo2', kind: 'ammo_rifle', x: 4, y: 3.7, z: -7, prompt: 'Патроны 5.45 (+35)', amount: 35 },
      { id: 'm6_med1', kind: 'medkit', x: 16, y: 0.1, z: -2, prompt: 'Аптечка (+55 HP)', amount: 55 },
      { id: 'm6_exit', kind: 'exit_gate', x: 4.8, y: 1.1, z: -37.8, prompt: 'Открыть горный тоннель' },
    ],
    props,
    barrels: [
      { id: 'm6_b1', x: -7, y: 0, z: 12, explosive: true },
      { id: 'm6_b2', x: 8, y: 0, z: 4, explosive: true },
      { id: 'm6_b3', x: -12, y: 0, z: -22, explosive: true },
      { id: 'm6_b4', x: 10, y: 0, z: -26, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -40, maxZ: -37, gateId: 'm6_exit_gate', gateOpenHeight: 5.0 },
    objectives: {
      requireKeycard: true,
      requiredBreakers: 1,
      requiresTerminalUnlock: true,
      keycardLabel: { ru: 'Возьми карту на 2-м этаже заставы', en: 'Take keycard on 2F of the observatory' },
      breakerLabel: { ru: 'Включи привод тоннеля на крыше заставы', en: 'Flip tunnel breaker on observatory rooftop' },
    },
    ammoBonus: { sniper: 12, rifle: 35 },
    introToast: {
      title: { ru: 'Операция 06 · Горный перевал', en: 'Op 06 · Alpine Pass' },
      body: { ru: 'Штурмуй снежную заставу по центральной дороге или лесным тропам по флангам.', en: 'Advance through the snow pass via the center road or pine forest flanks.' },
    },
    victoryTitle: { ru: 'ПЕРЕВАЛ ОЧИЩЕН!', en: 'ALPINE PASS SECURED!' },
  };
})();
