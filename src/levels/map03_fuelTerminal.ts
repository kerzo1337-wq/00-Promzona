import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { addStaircase, buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 03 — ТОПЛИВНЫЙ ТЕРМИНАЛ И ЭСТАКАДА
 * Multi-level refinery compound: giant fuel tanks, elevated steel grating catwalks,
 * red explosive barrel clusters, and a 3-story Refinery Control Building under rain.
 */
export const MAP_03_FUEL_TERMINAL: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    { x: 0, y: 2.6, z: 36, w: 74, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 2.6, z: -38, w: 74, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: -37, y: 2.6, z: -1, w: 0.8, h: 5.2, d: 74, material: 'concrete', surface: 'concrete' },
    { x: 37, y: 2.6, z: -1, w: 0.8, h: 5.2, d: 74, material: 'concrete', surface: 'concrete' },
    { x: -6, y: 1.4, z: 14, w: 6.8, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
    { x: 18, y: 1.4, z: 16, w: 2.6, h: 2.8, d: 6.6, material: 'container_blue', surface: 'metal' },
    { id: 'm3_exit_gate', x: 0, y: 2.2, z: -37.2, w: 6.6, h: 4.4, d: 0.5, material: 'hazard', surface: 'metal' },
  ];

  const floors: FloorDef[] = [
    { minX: -37, maxX: 37, minZ: -38, maxZ: 36, y: 0, surface: 'asphalt', mat: 'asphalt' },
    // Elevated refinery steel grating catwalk linking East yard to Control Building
    { minX: 8, maxX: 28, minZ: -16, maxZ: -12, y: 3.6, surface: 'metal', mat: 'grating', thickness: 0.22 },
    { minX: 24, maxX: 28, minZ: -12, maxZ: 6, y: 3.6, surface: 'metal', mat: 'grating', thickness: 0.22 },
  ];
  addStaircase(floors, { xMin: 24.4, xMax: 27.6, zMin: 6, zMax: 13.5, yFrom: 0, yTo: 3.6, dir: 'north', mat: 'grating' });

  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: -20, y: 6.4, z: 8, color: '#ffae48', intensity: 17, distance: 26, kind: 'flood' },
    { x: 20, y: 6.4, z: -6, color: '#78b8ff', intensity: 17, distance: 26, kind: 'flood' },
    { x: 0, y: 6.4, z: -28, color: '#ff7b3a', intensity: 18, distance: 26, kind: 'flood' },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'fuel_tank', x: -23, y: 0, z: 10, rotationY: 0 },
    { kind: 'fuel_tank', x: -23, y: 0, z: -6, rotationY: 0 },
    { kind: 'fuel_tank', x: 20, y: 0, z: -25, rotationY: Math.PI * 0.5 },
    { kind: 'pipe_run', x: -12, y: 3.8, z: -2, length: 18 },
    { kind: 'pipe_run', x: 16, y: 3.8, z: -20, length: 14 },
    { kind: 'fbs_block', x: 2, y: 0, z: 22, length: 3.4 },
    { kind: 'fbs_block', x: -12, y: 0, z: 2, length: 3.2, rotationY: 0.35 },
    { kind: 'fbs_block', x: 12, y: 0, z: -2, length: 3.2, rotationY: -0.25 },
    { kind: 'sign_board', x: 0, y: 5.2, z: -36.6, length: 4.8, height: 0.9, text: 'НЕФТЕБАЗА-3', color: '#ff6a38' },
  ];

  // 3-story Refinery Control Building (West-Center)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: -2,
    cz: -12,
    w: 16,
    d: 14,
    stories: 3,
    storyHeight: 3.6,
    wallMat: 'metal_dark',
    floorMat: 'grating',
    trimMat: 'metal_rust',
    roofWalkable: true,
    groundDoors: ['south', 'east', 'north'],
    withPartitions: true,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm3_1', kind: 'guard', x: -14, y: 0, z: 16, yaw: 0.2, wave: 'initial' },
    { id: 'm3_2', kind: 'breacher', x: 8, y: 0, z: 12, yaw: -0.3, wave: 'initial' },
    { id: 'm3_3', kind: 'guard', x: -16, y: 0, z: -12, yaw: 0.5, wave: 'initial' },
    { id: 'm3_4', kind: 'rifleman', x: 18, y: 3.6, z: -14, yaw: 0.2, wave: 'initial' },
    { id: 'm3_5', kind: 'breacher', x: -2, y: 0.05, z: -11, yaw: 0, wave: 'initial' },
    { id: 'm3_6', kind: 'rifleman', x: -4, y: 3.6, z: -12, yaw: 0, wave: 'initial' },
    { id: 'm3_7', kind: 'heavy', x: 0, y: 7.2, z: -12, yaw: 0, wave: 'initial' },
    { id: 'm3_8', kind: 'rifleman', x: 10, y: 0, z: -24, yaw: 0.1, wave: 'initial' },
    { id: 'm3_r1', kind: 'breacher', x: -6, y: 0, z: -30, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm3_r2', kind: 'heavy', x: 6, y: 0, z: -30, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 3,
    code: '03',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Топливный терминал и эстакада', en: 'Fuel Terminal & Catwalks' },
    subtitle: { ru: 'Дождь · Стальные эстакады · 3-этажная диспетчерская', en: 'Rain · Steel Catwalks · 3-Story Control House' },
    goalSummary: {
      ru: 'Отключи 2 насосных рубильника (в цеху и на эстакаде) и взорви прикрытие прорыва.',
      en: 'Flip 2 pump breakers (in the building and on the east catwalk) to unlock the exit.',
    },
    weatherLabel: { ru: 'Моросящий дождь · Лужи', en: 'Rain · Wet Asphalt' },
    timeLabel: { ru: 'Пасмурный день', en: 'Overcast Day' },
    weatherIcon: 'RAIN',
    spawn: { x: 0, y: 0, z: 30, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 4, centerZ: -6, radius: 28, height: 10, lookX: -2, lookY: 4, lookZ: -10 },
    bounds: { minX: -37, maxX: 37, minZ: -38, maxZ: 36 },
    skybox: {
      timeOfDay: 'noon',
      zenithColor: '#25313e',
      midColor: '#485664',
      horizonColor: '#76828d',
      groundColor: '#1b2025',
      cloudColor: '#5c6670',
      cloudOpacity: 0.9,
      sunDir: [0.3, 0.5, -0.5],
      sunColor: '#b7c7d6',
      sunSize: 0.08,
      stars: 0,
      smog: 0.45,
      horizon: 'industrial',
    },
    lighting: {
      hemiSky: '#7d92a8',
      hemiGround: '#2e3034',
      hemiIntensity: 1.05,
      dirColor: '#b8cde0',
      dirIntensity: 1.25,
      dirPos: [18, 28, -18],
      exposure: 1.22,
      fogColor: '#46525e',
      fogDensity: 0.011,
      dryGround: false,
    },
    weather: { type: 'rain', intensity: 0.85, windX: 1.6, windZ: 0.6, indoorDust: false },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm3_brk1', kind: 'breaker', x: -5.5, y: 3.7, z: -14.0, prompt: 'Рубильник А — 2-й этаж диспетчерской' },
      { id: 'm3_brk2', kind: 'breaker', x: 26.0, y: 4.5, z: -14.0, prompt: 'Рубильник Б — Восточная эстакада' },
      { id: 'm3_ammo1', kind: 'ammo_shotgun', x: 14, y: 0.1, z: 16, prompt: 'Патроны 12К (+12)', amount: 12 },
      { id: 'm3_ammo2', kind: 'ammo_rifle', x: -3, y: 7.3, z: -15, prompt: 'Патроны 5.45 (+30)', amount: 30 },
      { id: 'm3_med1', kind: 'medkit', x: -16, y: 0.1, z: 2, prompt: 'Аптечка (+50 HP)', amount: 50 },
      { id: 'm3_exit', kind: 'exit_gate', x: 5.0, y: 1.1, z: -35.8, prompt: 'Открыть ворота терминала' },
    ],
    props,
    barrels: [
      { id: 'm3_b1', x: -14, y: 0, z: 11, explosive: true },
      { id: 'm3_b2', x: -15, y: 0, z: -4, explosive: true },
      { id: 'm3_b3', x: 14, y: 0, z: -4, explosive: true },
      { id: 'm3_b4', x: 0, y: 0, z: -24, explosive: true },
      { id: 'm3_b5', x: 10, y: 0, z: -26, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -38, maxZ: -35, gateId: 'm3_exit_gate', gateOpenHeight: 5.0 },
    objectives: {
      requireKeycard: false,
      requiredBreakers: 2,
      requiresTerminalUnlock: true,
      breakerLabel: { ru: 'Включи оба насосных рубильника', en: 'Flip both pump breakers' },
    },
    ammoBonus: { shotgun: 12, rifle: 30 },
    introToast: {
      title: { ru: 'Операция 03 · Топливный терминал', en: 'Op 03 · Fuel Terminal' },
      body: { ru: 'Красные бочки у резервуаров сносят целые группы. Один рубильник на эстакаде, второй в цеху.', en: 'Explosive drums clear packs fast. Flip breakers in the control building and east catwalk.' },
    },
    victoryTitle: { ru: 'ТОПЛИВНЫЙ ТЕРМИНАЛ ЗАХВАЧЕН!', en: 'FUEL TERMINAL SECURED!' },
  };
})();
