import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { addStaircase, buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 07 — ТУРБИННЫЙ КОРПУС И РЕАКТОРНЫЙ БЛОК
 * Heavy industrial turbine hall courtyard with elevated walkways, turbines, gantry,
 * and a 4-story Reactor Control Tower.
 */
export const MAP_07_TURBINE_WORKS: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    { x: 0, y: 2.8, z: 38, w: 76, h: 5.6, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 2.8, z: -42, w: 76, h: 5.6, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: -38, y: 2.8, z: -2, w: 0.8, h: 5.6, d: 80, material: 'concrete', surface: 'concrete' },
    { x: 38, y: 2.8, z: -2, w: 0.8, h: 5.6, d: 80, material: 'concrete', surface: 'concrete' },
    { x: -20, y: 1.4, z: 16, w: 7.2, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
    { x: 20, y: 1.4, z: 14, w: 2.6, h: 2.8, d: 7.2, material: 'container_olive', surface: 'metal' },
    { id: 'm7_exit_gate', x: 0, y: 2.2, z: -41.2, w: 7.0, h: 4.4, d: 0.5, material: 'hazard', surface: 'metal' },
  ];
  const floors: FloorDef[] = [
    { minX: -38, maxX: 38, minZ: -42, maxZ: 38, y: 0, surface: 'concrete', mat: 'asphalt' },
    // Elevated west steel bridge looking over central turbine yard
    { minX: -28, maxX: -12, minZ: -18, maxZ: -14, y: 3.6, surface: 'metal', mat: 'grating', thickness: 0.22 },
  ];
  addStaircase(floors, { xMin: -28, xMax: -24.8, zMin: -14, zMax: -6.2, yFrom: 0, yTo: 3.6, dir: 'north', mat: 'grating' });

  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: -16, y: 6.5, z: 14, color: '#ff9d48', intensity: 17, distance: 26, kind: 'flood' },
    { x: 18, y: 6.5, z: 4, color: '#ffd080', intensity: 17, distance: 26, kind: 'flood' },
    { x: 0, y: 6.5, z: -30, color: '#ff6e3a', intensity: 19, distance: 28, kind: 'flood' },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'turbine', x: -18, y: 0, z: -2, rotationY: 0 },
    { kind: 'turbine', x: -18, y: 0, z: -26, rotationY: 0 },
    { kind: 'crane_gantry', x: -16, y: 0, z: -12, length: 24, height: 8.6 },
    { kind: 'fbs_block', x: -4, y: 0, z: 22, length: 3.4 },
    { kind: 'fbs_block', x: 6, y: 0, z: 18, length: 3.4, rotationY: -0.2 },
    { kind: 'fbs_block', x: -12, y: 0, z: 6, length: 3.2 },
    { kind: 'cable_reel', x: 14, y: 0, z: 4 },
    { kind: 'pallet_stack', x: -10, y: 0, z: -28 },
    { kind: 'sign_board', x: 0, y: 5.2, z: -40.6, length: 5.2, height: 0.9, text: 'ТУРБИННЫЙ ЦЕХ-7', color: '#ff9438' },
  ];

  // 4-story Reactor Control Tower (East-Center)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 12,
    cz: -12,
    w: 18,
    d: 16,
    stories: 4,
    storyHeight: 3.6,
    wallMat: 'metal_dark',
    floorMat: 'grating',
    trimMat: 'metal_rust',
    roofWalkable: true,
    groundDoors: ['south', 'west', 'north'],
    withPartitions: true,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm7_1', kind: 'guard', x: -10, y: 0, z: 14, yaw: 0.2, wave: 'initial' },
    { id: 'm7_2', kind: 'breacher', x: 10, y: 0, z: 12, yaw: -0.2, wave: 'initial' },
    { id: 'm7_3', kind: 'rifleman', x: -20, y: 3.6, z: -16, yaw: -0.9, wave: 'initial' },
    { id: 'm7_4', kind: 'breacher', x: 10, y: 0.05, z: -10, yaw: 0, wave: 'initial' },
    { id: 'm7_5', kind: 'rifleman', x: 10, y: 3.6, z: -12, yaw: 0.5, wave: 'initial' },
    { id: 'm7_6', kind: 'heavy', x: 12, y: 7.2, z: -10, yaw: 0.6, wave: 'initial' },
    { id: 'm7_7', kind: 'rifleman', x: 14, y: 10.8, z: -12, yaw: 0.4, wave: 'initial' },
    { id: 'm7_8', kind: 'heavy', x: -12, y: 0, z: -24, yaw: 0.3, wave: 'initial' },
    { id: 'm7_9', kind: 'breacher', x: 4, y: 0, z: -28, yaw: -0.2, wave: 'initial' },
    { id: 'm7_r1', kind: 'heavy', x: -5, y: 0, z: -34, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm7_r2', kind: 'rifleman', x: 5, y: 0, z: -34, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm7_r3', kind: 'breacher', x: 0, y: 0, z: -36, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 7,
    code: '07',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Турбинный корпус и реактор', en: 'Turbine Hall & Reactor Tower' },
    subtitle: { ru: 'Закат · 4-этажный блок управления · Турбины', en: 'Sunset · 4-Story Control Tower · Turbines' },
    goalSummary: {
      ru: 'Зачисти 4-этажный реакторный блок, забери ключ-карту на 3-м этаже, запусти 2 рубильника и открой шлюз.',
      en: 'Clear the 4-story reactor tower, grab the 3F keycard, flip 2 breakers, and breach the exit.',
    },
    weatherLabel: { ru: 'Пыльный закат · Жаркий ветер', en: 'Dusty Sunset · Warm Wind' },
    timeLabel: { ru: 'Закат', en: 'Sunset' },
    weatherIcon: 'SUNSET',
    spawn: { x: 0, y: 0, z: 32, yaw: 0 },
    menuCamera: { centerX: 2, centerY: 5, centerZ: -10, radius: 30, height: 12, lookX: 8, lookY: 5, lookZ: -12 },
    bounds: { minX: -38, maxX: 38, minZ: -42, maxZ: 38 },
    skybox: {
      timeOfDay: 'sunset',
      zenithColor: '#242338',
      midColor: '#664652',
      horizonColor: '#e08546',
      groundColor: '#1d1918',
      cloudColor: '#f2a568',
      cloudOpacity: 0.72,
      sunDir: [-0.7, 0.16, -0.68],
      sunColor: '#ff9648',
      sunSize: 0.17,
      stars: 0.08,
      smog: 0.55,
      horizon: 'industrial',
    },
    lighting: {
      hemiSky: '#a68278',
      hemiGround: '#3d2c22',
      hemiIntensity: 1.08,
      dirColor: '#ffa65c',
      dirIntensity: 1.7,
      dirPos: [-30, 18, -28],
      exposure: 1.24,
      fogColor: '#5c463e',
      fogDensity: 0.01,
      dryGround: true,
    },
    weather: { type: 'sand_haze', intensity: 0.65, windX: 1.5, windZ: 0.3 },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm7_key', kind: 'keycard', x: 8, y: 7.28, z: -14, prompt: 'Взять ключ-карту реактора (3-й этаж)' },
      { id: 'm7_brk1', kind: 'breaker', x: -20, y: 4.5, z: -16, prompt: 'Рубильник турбины (Западная эстакада)' },
      { id: 'm7_brk2', kind: 'breaker', x: 10, y: 11.7, z: -12, prompt: 'Рубильник охлаждения (4-й этаж · Крыша)' },
      { id: 'm7_ammo1', kind: 'ammo_lmg', x: -14, y: 0.1, z: 8, prompt: 'Лента ПКМ (+75)', amount: 75 },
      { id: 'm7_ammo2', kind: 'ammo_rifle', x: 8, y: 3.7, z: -15, prompt: 'Патроны 5.45 (+40)', amount: 40 },
      { id: 'm7_med1', kind: 'medkit', x: 10, y: 0.1, z: -16, prompt: 'Аптечка (+60 HP)', amount: 60 },
      { id: 'm7_med2', kind: 'medkit', x: 8, y: 10.9, z: -16, prompt: 'Аптечка (+60 HP)', amount: 60 },
      { id: 'm7_exit', kind: 'exit_gate', x: 5.0, y: 1.1, z: -39.8, prompt: 'Открыть реакторный шлюз' },
    ],
    props,
    barrels: [
      { id: 'm7_b1', x: -8, y: 0, z: 8, explosive: true },
      { id: 'm7_b2', x: 8, y: 0, z: 6, explosive: true },
      { id: 'm7_b3', x: -14, y: 0, z: -12, explosive: true },
      { id: 'm7_b4', x: 0, y: 0, z: -26, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -42, maxZ: -39, gateId: 'm7_exit_gate', gateOpenHeight: 5.0 },
    objectives: {
      requireKeycard: true,
      requiredBreakers: 2,
      requiresTerminalUnlock: true,
      keycardLabel: { ru: 'Возьми ключ-карту на 3-м этаже реакторной', en: 'Take reactor keycard on 3F' },
      breakerLabel: { ru: 'Включи рубильник на эстакаде и на 4-м этаже', en: 'Flip breakers on west catwalk and 4F roof' },
    },
    ammoBonus: { lmg: 75, rifle: 40 },
    introToast: {
      title: { ru: 'Операция 07 · Турбинный корпус', en: 'Op 07 · Turbine Hall' },
      body: { ru: 'Первый рубильник на западной эстакаде, карта и второй рубильник — на 3-м и 4-м этажах башни.', en: 'Flip breaker 1 on the west catwalk, then assault 3F & 4F of the reactor tower.' },
    },
    victoryTitle: { ru: 'ТУРБИННЫЙ КОРПУС ЗАХВАЧЕН!', en: 'TURBINE HALL CAPTURED!' },
  };
})();
