import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 04 — ЖЕЛЕЗНОДОРОЖНЫЙ УЗЕЛ «МАГИСТРАЛЬ»
 * Walkable hollow railcars across twin steel tracks + 3-story Signal Dispatch Building
 * in misty dawn light.
 */
export const MAP_04_RAIL_HUB: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    { x: 0, y: 2.6, z: 38, w: 72, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 2.6, z: -40, w: 72, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: -36, y: 2.6, z: -1, w: 0.8, h: 5.2, d: 78, material: 'concrete', surface: 'concrete' },
    { x: 36, y: 2.6, z: -1, w: 0.8, h: 5.2, d: 78, material: 'concrete', surface: 'concrete' },
    // Steel rail tracks running N-S
    { x: -11.2, y: 0.04, z: -1, w: 0.14, h: 0.08, d: 74, material: 'metal_rust', surface: 'metal', blocksMovement: false },
    { x: -8.8, y: 0.04, z: -1, w: 0.14, h: 0.08, d: 74, material: 'metal_rust', surface: 'metal', blocksMovement: false },
    { x: 8.8, y: 0.04, z: -1, w: 0.14, h: 0.08, d: 74, material: 'metal_rust', surface: 'metal', blocksMovement: false },
    { x: 11.2, y: 0.04, z: -1, w: 0.14, h: 0.08, d: 74, material: 'metal_rust', surface: 'metal', blocksMovement: false },
    { id: 'm4_exit_gate', x: 0, y: 2.2, z: -39.2, w: 6.8, h: 4.4, d: 0.5, material: 'hazard', surface: 'metal' },
  ];
  const floors: FloorDef[] = [
    { minX: -36, maxX: 36, minZ: -40, maxZ: 38, y: 0, surface: 'asphalt', mat: 'dirt' },
    // Boarding platforms
    { minX: -6, maxX: 6, minZ: -20, maxZ: 22, y: 0.45, surface: 'concrete', mat: 'concrete', thickness: 0.45 },
    { minX: -6, maxX: 6, minZ: 22, maxZ: 24, y: 0.22, surface: 'concrete', mat: 'concrete', thickness: 0.22 },
  ];
  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: -14, y: 6.5, z: 16, color: '#ffd99e', intensity: 16, distance: 26, kind: 'flood' },
    { x: 14, y: 6.5, z: -8, color: '#ffd99e', intensity: 16, distance: 26, kind: 'flood' },
    { x: 0, y: 6.5, z: -30, color: '#ffae48', intensity: 18, distance: 26, kind: 'flood' },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'railcar', x: -10, y: 0, z: 14, rotationY: Math.PI * 0.5, walkable: false },
    { kind: 'railcar', x: -10, y: 0, z: -4, rotationY: Math.PI * 0.5, walkable: false },
    { kind: 'railcar', x: 10, y: 0, z: 6, rotationY: Math.PI * 0.5, walkable: false },
    { kind: 'railcar', x: 10, y: 0, z: -14, rotationY: Math.PI * 0.5, walkable: false },
    { kind: 'crane_gantry', x: 0, y: 0, z: -22, length: 28, height: 8.4 },
    { kind: 'fbs_block', x: 0, y: 0.45, z: 12, length: 3.4 },
    { kind: 'fbs_block', x: 0, y: 0.45, z: -4, length: 3.4 },
    { kind: 'pallet_stack', x: -20, y: 0, z: 18 },
    { kind: 'sign_board', x: 0, y: 5.2, z: -38.6, length: 4.8, height: 0.9, text: 'ДЕПО «МАГИСТРАЛЬ»', color: '#e69d3c' },
  ];

  // 3-story Signal Dispatch Tower (West side)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: -24,
    cz: -8,
    w: 13,
    d: 14,
    stories: 3,
    storyHeight: 3.6,
    wallMat: 'brick',
    floorMat: 'concrete',
    roofWalkable: true,
    groundDoors: ['east', 'south'],
    withPartitions: true,
  });

  // 2-story East Cargo Depot
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 24,
    cz: 16,
    w: 12,
    d: 12,
    stories: 2,
    storyHeight: 3.6,
    wallMat: 'concrete',
    floorMat: 'concrete',
    roofWalkable: true,
    groundDoors: ['west', 'north'],
    withPartitions: true,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm4_1', kind: 'guard', x: -2, y: 0.45, z: 10, yaw: 0, wave: 'initial' },
    { id: 'm4_2', kind: 'breacher', x: 3, y: 0.45, z: -2, yaw: -0.2, wave: 'initial' },
    { id: 'm4_3', kind: 'rifleman', x: -22, y: 3.6, z: -8, yaw: -1.4, wave: 'initial' },
    { id: 'm4_4', kind: 'heavy', x: -24, y: 7.2, z: -8, yaw: -1.4, wave: 'initial' },
    { id: 'm4_5', kind: 'guard', x: 22, y: 0.05, z: 16, yaw: 1.4, wave: 'initial' },
    { id: 'm4_6', kind: 'rifleman', x: 24, y: 3.6, z: 16, yaw: 1.2, wave: 'initial' },
    { id: 'm4_7', kind: 'breacher', x: 0, y: 0, z: -26, yaw: 0, wave: 'initial' },
    { id: 'm4_8', kind: 'rifleman', x: 16, y: 0, z: -26, yaw: 0.4, wave: 'initial' },
    { id: 'm4_r1', kind: 'heavy', x: -5, y: 0, z: -32, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm4_r2', kind: 'breacher', x: 5, y: 0, z: -32, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 4,
    code: '04',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Ж/Д узел «Магистраль»', en: 'Rail Hub «Magistral»' },
    subtitle: { ru: 'Рассвет · Вагоны · 3-этажная диспетчерская', en: 'Dawn · Freight Yard · 3-Story Signal Tower' },
    goalSummary: {
      ru: 'Зачисти грузовые пути, забери карту диспетчера на 3-м этаже башни и подай питание на стрелочный шлюз.',
      en: 'Clear the rail yard, take the dispatch keycard on 3F of the west tower, and power the gate.',
    },
    weatherLabel: { ru: 'Рассвет · Утренний туман', en: 'Dawn · Morning Fog' },
    timeLabel: { ru: 'Рассвет', en: 'Dawn' },
    weatherIcon: 'DAWN',
    spawn: { x: 0, y: 0, z: 32, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 4, centerZ: -2, radius: 28, height: 10, lookX: -6, lookY: 4, lookZ: -6 },
    bounds: { minX: -36, maxX: 36, minZ: -40, maxZ: 38 },
    skybox: {
      timeOfDay: 'dawn',
      zenithColor: '#253954',
      midColor: '#697c94',
      horizonColor: '#e0a779',
      groundColor: '#202226',
      cloudColor: '#f2ccb0',
      cloudOpacity: 0.72,
      sunDir: [-0.6, 0.2, -0.78],
      sunColor: '#ffc086',
      sunSize: 0.16,
      stars: 0.08,
      smog: 0.35,
      horizon: 'forest_cranes',
    },
    lighting: {
      hemiSky: '#98adc4',
      hemiGround: '#3d342c',
      hemiIntensity: 1.1,
      dirColor: '#ffc48a',
      dirIntensity: 1.65,
      dirPos: [-28, 20, -28],
      exposure: 1.24,
      fogColor: '#6e7682',
      fogDensity: 0.011,
      dryGround: true,
    },
    weather: { type: 'heavy_fog', intensity: 0.55, windX: 0.4, windZ: 0.2 },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm4_key', kind: 'keycard', x: -24, y: 7.28, z: -10, prompt: 'Взять ключ-карту (3-й этаж башни)' },
      { id: 'm4_brk', kind: 'breaker', x: 24, y: 4.5, z: 16, prompt: 'Включить стрелочный привод (Крыша склада)' },
      { id: 'm4_ammo1', kind: 'ammo_sniper', x: -22, y: 3.7, z: -6, prompt: 'Патроны 7.62×54 (+10)', amount: 10 },
      { id: 'm4_ammo2', kind: 'ammo_smg', x: 22, y: 0.1, z: 18, prompt: 'Патроны 9×19 (+35)', amount: 35 },
      { id: 'm4_med1', kind: 'medkit', x: 0, y: 0.5, z: -10, prompt: 'Аптечка (+50 HP)', amount: 50 },
      { id: 'm4_exit', kind: 'exit_gate', x: 4.8, y: 1.1, z: -37.8, prompt: 'Открыть магистральный шлюз' },
    ],
    props,
    barrels: [
      { id: 'm4_b1', x: -3, y: 0.45, z: 4, explosive: true },
      { id: 'm4_b2', x: 16, y: 0, z: 0, explosive: true },
      { id: 'm4_b3', x: -16, y: 0, z: -18, explosive: true },
      { id: 'm4_b4', x: 3, y: 0, z: -27, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -40, maxZ: -37, gateId: 'm4_exit_gate', gateOpenHeight: 5.0 },
    objectives: {
      requireKeycard: true,
      requiredBreakers: 1,
      requiresTerminalUnlock: true,
      keycardLabel: { ru: 'Возьми карту на 3-м этаже западной башни', en: 'Take keycard on 3F of west signal tower' },
      breakerLabel: { ru: 'Включи привод на крыше восточного депо', en: 'Flip breaker on east depot rooftop' },
    },
    ammoBonus: { sniper: 10, smg: 35 },
    introToast: {
      title: { ru: 'Операция 04 · Ж/Д Узел', en: 'Op 04 · Rail Hub' },
      body: { ru: 'Пути прикрыты стрелками из западной башни. Обойди между вагонами.', en: 'Rail tracks are watched by the west signal tower. Flank between freight cars.' },
    },
    victoryTitle: { ru: 'МАГИСТРАЛЬНЫЙ УЗЕЛ ОТКРЫТ!', en: 'RAIL HUB CLEARED!' },
  };
})();
