import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 02 — ШТУРМОВОЙ БАСТИОН «СЕВЕР-А»
 * Open tactical courtyard + walkable 4-story Assault Tower with interior stairs,
 * firing windows on floors 2 & 3, and rooftop sniper deck.
 */
export const MAP_02_BASTION_TOWER: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    // Perimeter walls
    { x: 0, y: 2.6, z: 34, w: 68, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 2.6, z: -38, w: 68, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: -34, y: 2.6, z: -2, w: 0.8, h: 5.2, d: 72, material: 'concrete', surface: 'concrete' },
    { x: 34, y: 2.6, z: -2, w: 0.8, h: 5.2, d: 72, material: 'concrete', surface: 'concrete' },
    // Courtyard tactical cover containers & walls
    { x: -16, y: 1.4, z: 16, w: 6.4, h: 2.8, d: 2.6, material: 'container_olive', surface: 'metal' },
    { x: 15, y: 1.4, z: 14, w: 2.6, h: 2.8, d: 7.0, material: 'container_rust', surface: 'metal' },
    { x: -20, y: 1.4, z: -4, w: 2.6, h: 2.8, d: 7.2, material: 'container_blue', surface: 'metal' },
    { x: 20, y: 1.4, z: -12, w: 6.6, h: 2.8, d: 2.6, material: 'container_olive', surface: 'metal' },
    { x: -14, y: 1.4, z: -22, w: 5.8, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
    // North extraction blast gate
    { id: 'm2_exit_gate', x: 0, y: 2.2, z: -37.2, w: 6.4, h: 4.4, d: 0.5, material: 'hazard', surface: 'metal' },
  ];
  const floors: FloorDef[] = [
    { minX: -34, maxX: 34, minZ: -38, maxZ: 34, y: 0, surface: 'asphalt', mat: 'asphalt' },
  ];
  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: -18, y: 6.5, z: 12, color: '#ffe4b8', intensity: 16, distance: 26, kind: 'flood' },
    { x: 18, y: 6.5, z: 12, color: '#ffe4b8', intensity: 16, distance: 26, kind: 'flood' },
    { x: 0, y: 6.5, z: -28, color: '#ffae48', intensity: 18, distance: 26, kind: 'flood' },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'fbs_block', x: -5, y: 0, z: 22, length: 3.2, rotationY: 0.1 },
    { kind: 'fbs_block', x: 6, y: 0, z: 19, length: 3.0, rotationY: -0.15 },
    { kind: 'fbs_block', x: -8, y: 0, z: 5, length: 3.2 },
    { kind: 'fbs_block', x: 9, y: 0, z: -2, length: 3.2, rotationY: 0.4 },
    { kind: 'sandbag_wall', x: 0, y: 0, z: -18, length: 4.2 },
    { kind: 'pallet_stack', x: -24, y: 0, z: 10 },
    { kind: 'cable_reel', x: 24, y: 0, z: 2 },
    { kind: 'sign_board', x: 0, y: 5.2, z: -36.6, length: 4.8, height: 0.9, text: 'БАСТИОН «СЕВЕР-А»', color: '#e69d3c' },
  ];

  // Central 4-story Assault Building (Ground, 2F, 3F, 4F Rooftop)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 0,
    cz: -4,
    w: 16,
    d: 14,
    stories: 4,
    storyHeight: 3.6,
    wallMat: 'brick',
    floorMat: 'concrete',
    trimMat: 'metal_dark',
    roofWalkable: true,
    groundDoors: ['south', 'north', 'west'],
    withPartitions: true,
  });

  // Side 2-story Guard Annex (East)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 23,
    cz: 18,
    w: 10,
    d: 10,
    stories: 2,
    storyHeight: 3.5,
    wallMat: 'concrete',
    floorMat: 'tile',
    roofWalkable: true,
    groundDoors: ['west'],
    withPartitions: false,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm2_1', kind: 'guard', x: -8, y: 0, z: 12, yaw: 0.2, patrol: [{ x: -8, z: 12 }, { x: -2, z: 14 }], wave: 'initial' },
    { id: 'm2_2', kind: 'guard', x: 10, y: 0, z: 10, yaw: -0.3, wave: 'initial' },
    { id: 'm2_3', kind: 'breacher', x: -3, y: 0.05, z: -3, yaw: 0.1, wave: 'initial' },
    { id: 'm2_4', kind: 'rifleman', x: 2, y: 0.05, z: -6, yaw: -0.2, wave: 'initial' },
    { id: 'm2_5', kind: 'rifleman', x: -3, y: 3.6, z: -2, yaw: 0, wave: 'initial' },
    { id: 'm2_6', kind: 'guard', x: 2, y: 3.6, z: -5, yaw: 0.2, wave: 'initial' },
    { id: 'm2_7', kind: 'rifleman', x: -2, y: 7.2, z: -2, yaw: 0, wave: 'initial' },
    { id: 'm2_8', kind: 'heavy', x: 0, y: 10.8, z: -4, yaw: 0, wave: 'initial' },
    { id: 'm2_9', kind: 'rifleman', x: 22, y: 3.5, z: 17, yaw: 0.6, wave: 'initial' },
    { id: 'm2_10', kind: 'breacher', x: -18, y: 0, z: -14, yaw: 0.4, wave: 'initial' },
    { id: 'm2_r1', kind: 'breacher', x: -6, y: 0, z: -28, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm2_r2', kind: 'rifleman', x: 6, y: 0, z: -28, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm2_r3', kind: 'heavy', x: 0, y: 0, z: -32, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 2,
    code: '02',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Штурмовой бастион «Север-А»', en: 'Assault Bastion «North-A»' },
    subtitle: { ru: '4-этажное здание штурма · Крыша · Двор', en: '4-Story Assault Tower · Rooftop · Yard' },
    goalSummary: {
      ru: 'Зачисти 4 этажа бастиона, забери ключ-шифр на 3-м этаже, включи рубильник на крыше и открой ворота.',
      en: 'Clear all 4 floors of the bastion, grab the 3F cipher card, flip the rooftop breaker, and breach the gate.',
    },
    weatherLabel: { ru: 'Ясное утро · Легкая дымка', en: 'Crisp Morning · Light Haze' },
    timeLabel: { ru: 'Утро', en: 'Morning' },
    weatherIcon: 'CLEAR',
    spawn: { x: 0, y: 0, z: 29, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 4, centerZ: -2, radius: 28, height: 11, lookX: 0, lookY: 5, lookZ: -6 },
    bounds: { minX: -34, maxX: 34, minZ: -38, maxZ: 34 },
    skybox: {
      timeOfDay: 'morning',
      zenithColor: '#2d537a',
      midColor: '#6b8fae',
      horizonColor: '#d9c6a8',
      groundColor: '#2b2a27',
      cloudColor: '#f2ece0',
      cloudOpacity: 0.55,
      sunDir: [0.55, 0.35, -0.75],
      sunColor: '#ffe8bf',
      sunSize: 0.14,
      stars: 0,
      smog: 0.25,
      horizon: 'towers',
    },
    lighting: {
      hemiSky: '#a6c2de',
      hemiGround: '#4a4035',
      hemiIntensity: 1.15,
      dirColor: '#ffebc2',
      dirIntensity: 1.85,
      dirPos: [26, 30, -24],
      exposure: 1.24,
      fogColor: '#8d9ba8',
      fogDensity: 0.0075,
      dryGround: true,
    },
    weather: { type: 'clear', intensity: 0.2, indoorDust: true },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm2_key', kind: 'keycard', x: -3.5, y: 7.25, z: -6.0, prompt: 'Взять шифр-карту на 3-м этаже' },
      { id: 'm2_brk', kind: 'breaker', x: -3.5, y: 11.4, z: -4.0, prompt: 'Рубильник питания ворот (Крыша)' },
      { id: 'm2_ammo1', kind: 'ammo_rifle', x: -15, y: 0.1, z: 13.5, prompt: 'Патроны 5.45 (+30)', amount: 30 },
      { id: 'm2_ammo2', kind: 'ammo_shotgun', x: 2.5, y: 3.7, z: -8.5, prompt: 'Патроны 12К (+12)', amount: 12 },
      { id: 'm2_med1', kind: 'medkit', x: -5.5, y: 0.1, z: -8.0, prompt: 'Аптечка (+50 HP)', amount: 50 },
      { id: 'm2_med2', kind: 'medkit', x: 2.0, y: 7.3, z: -8.5, prompt: 'Аптечка (+50 HP)', amount: 50 },
      { id: 'm2_exit', kind: 'exit_gate', x: 4.5, y: 1.1, z: -35.8, prompt: 'Открыть северный шлюз' },
    ],
    props,
    barrels: [
      { id: 'm2_b1', x: -7, y: 0, z: 10, explosive: true },
      { id: 'm2_b2', x: 8, y: 0, z: 7, explosive: true },
      { id: 'm2_b3', x: -2, y: 0.05, z: -1, explosive: true },
      { id: 'm2_b4', x: 14, y: 0, z: -18, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -38, maxZ: -35, gateId: 'm2_exit_gate', gateOpenHeight: 5.0 },
    objectives: {
      requireKeycard: true,
      requiredBreakers: 1,
      requiresTerminalUnlock: true,
      keycardLabel: { ru: 'Найди шифр-карту на 3-м этаже бастиона', en: 'Find cipher keycard on 3F of Bastion' },
      breakerLabel: { ru: 'Включи рубильник на крыше бастиона', en: 'Flip breaker on Bastion rooftop' },
    },
    ammoBonus: { rifle: 30, shotgun: 12 },
    introToast: {
      title: { ru: 'Операция 02 · Бастион «Север-А»', en: 'Op 02 · Bastion North-A' },
      body: { ru: 'Штурмуй 4-этажное здание: лестница внутри справа. Стрелки держат окна и крышу.', en: 'Storm the 4-story tower: interior stairs on the east side. Watch upper windows.' },
    },
    victoryTitle: { ru: 'БАСТИОН «СЕВЕР-А» ЗАЧИЩЕН!', en: 'BASTION NORTH-A CLEARED!' },
  };
})();
