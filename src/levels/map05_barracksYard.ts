import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 05 — ГАРНИЗОННЫЙ ДВОР И КАЗАРМЫ (Act II trigger)
 * Twin 3-story facing assault barracks with balconies/windows facing a tight central courtyard.
 */
export const MAP_05_BARRACKS_YARD: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    { x: 0, y: 2.6, z: 36, w: 72, h: 5.2, d: 0.8, material: 'brick', surface: 'concrete' },
    { x: 0, y: 2.6, z: -40, w: 72, h: 5.2, d: 0.8, material: 'brick', surface: 'concrete' },
    { x: -36, y: 2.6, z: -2, w: 0.8, h: 5.2, d: 76, material: 'brick', surface: 'concrete' },
    { x: 36, y: 2.6, z: -2, w: 0.8, h: 5.2, d: 76, material: 'brick', surface: 'concrete' },
    { x: 0, y: 1.4, z: 12, w: 6.4, h: 2.8, d: 2.6, material: 'container_olive', surface: 'metal' },
    { x: 0, y: 1.4, z: -18, w: 6.4, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
    { id: 'm5_exit_gate', x: 0, y: 2.2, z: -39.2, w: 6.6, h: 4.4, d: 0.5, material: 'hazard', surface: 'metal' },
  ];
  const floors: FloorDef[] = [
    { minX: -36, maxX: 36, minZ: -40, maxZ: 36, y: 0, surface: 'asphalt', mat: 'asphalt' },
  ];
  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: 0, y: 6.8, z: 18, color: '#ffad54', intensity: 16, distance: 26, kind: 'flood' },
    { x: 0, y: 6.8, z: -6, color: '#ffad54', intensity: 16, distance: 26, kind: 'flood' },
    { x: 0, y: 6.8, z: -30, color: '#8ab8f2', intensity: 16, distance: 26, kind: 'flood' },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'sandbag_wall', x: -6, y: 0, z: 22, length: 4.0 },
    { kind: 'sandbag_wall', x: 6, y: 0, z: 22, length: 4.0 },
    { kind: 'fbs_block', x: -5, y: 0, z: -2, length: 3.2, rotationY: 0.2 },
    { kind: 'fbs_block', x: 5, y: 0, z: -6, length: 3.2, rotationY: -0.2 },
    { kind: 'pallet_stack', x: 0, y: 0, z: -25 },
    { kind: 'sign_board', x: 0, y: 5.2, z: -38.6, length: 4.8, height: 0.9, text: 'ГАРНИЗОН «СЕВЕР»', color: '#e69d3c' },
  ];

  // West 3-story Garrison Building
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: -19,
    cz: -2,
    w: 15,
    d: 22,
    stories: 3,
    storyHeight: 3.6,
    wallMat: 'brick',
    floorMat: 'concrete',
    roofWalkable: true,
    groundDoors: ['east', 'south', 'north'],
    withPartitions: true,
  });

  // East 3-story Garrison Building
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 19,
    cz: -2,
    w: 15,
    d: 22,
    stories: 3,
    storyHeight: 3.6,
    wallMat: 'concrete',
    floorMat: 'tile',
    roofWalkable: true,
    groundDoors: ['west', 'south', 'north'],
    withPartitions: true,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm5_1', kind: 'guard', x: -4, y: 0, z: 8, yaw: 0.2, wave: 'initial' },
    { id: 'm5_2', kind: 'breacher', x: 5, y: 0, z: 5, yaw: -0.2, wave: 'initial' },
    { id: 'm5_3', kind: 'rifleman', x: -16, y: 3.6, z: 0, yaw: -1.3, wave: 'initial' },
    { id: 'm5_4', kind: 'rifleman', x: 16, y: 3.6, z: -4, yaw: 1.3, wave: 'initial' },
    { id: 'm5_5', kind: 'heavy', x: -19, y: 7.2, z: -2, yaw: -1.0, wave: 'initial' },
    { id: 'm5_6', kind: 'breacher', x: 19, y: 0.05, z: -4, yaw: 1.2, wave: 'initial' },
    { id: 'm5_7', kind: 'rifleman', x: 19, y: 7.2, z: 0, yaw: 1.0, wave: 'initial' },
    { id: 'm5_8', kind: 'guard', x: -19, y: 0.05, z: -6, yaw: -1.1, wave: 'initial' },
    { id: 'm5_9', kind: 'breacher', x: 0, y: 0, z: -24, yaw: 0, wave: 'initial' },
    { id: 'm5_r1', kind: 'heavy', x: -6, y: 0, z: -32, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm5_r2', kind: 'rifleman', x: 6, y: 0, z: -32, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 5,
    code: '05',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Гарнизонный двор и казармы', en: 'Garrison Yard & Barracks' },
    subtitle: { ru: 'Два 3-этажных корпуса · Перекрёстный огонь · Гроза', en: 'Twin 3-Story Barracks · Crossfire · Storm' },
    goalSummary: {
      ru: 'Зачисти западный и восточный 3-этажные корпуса, включи оба рубильника на крышах и прорвись к выходу.',
      en: 'Clear both 3-story barracks wings, flip rooftop breakers on each building, and extract.',
    },
    weatherLabel: { ru: 'Сумерки · Предгрозовой ветер', en: 'Dusk · Storm Squall' },
    timeLabel: { ru: 'Поздний вечер', en: 'Late Dusk' },
    weatherIcon: 'STORM',
    spawn: { x: 0, y: 0, z: 30, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 5, centerZ: -2, radius: 26, height: 11, lookX: 0, lookY: 5, lookZ: -4 },
    bounds: { minX: -36, maxX: 36, minZ: -40, maxZ: 36 },
    skybox: {
      timeOfDay: 'dusk',
      zenithColor: '#162030',
      midColor: '#2d3b52',
      horizonColor: '#7a5b58',
      groundColor: '#15181c',
      cloudColor: '#3f4754',
      cloudOpacity: 0.9,
      sunDir: [-0.5, 0.14, -0.8],
      sunColor: '#e89564',
      sunSize: 0.1,
      stars: 0.15,
      smog: 0.5,
      horizon: 'city_skyline',
    },
    lighting: {
      hemiSky: '#6880a0',
      hemiGround: '#2e2624',
      hemiIntensity: 1.0,
      dirColor: '#e8a272',
      dirIntensity: 1.25,
      dirPos: [-24, 20, -24],
      exposure: 1.24,
      fogColor: '#2b323e',
      fogDensity: 0.011,
      dryGround: false,
    },
    weather: { type: 'thunderstorm', intensity: 0.8, windX: 2.0, windZ: 0.8, lightningInterval: [9, 17] },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm5_brk1', kind: 'breaker', x: -19, y: 8.1, z: -2, prompt: 'Рубильник Западного корпуса (Крыша)' },
      { id: 'm5_brk2', kind: 'breaker', x: 19, y: 8.1, z: -2, prompt: 'Рубильник Восточного корпуса (Крыша)' },
      { id: 'm5_ammo1', kind: 'ammo_rifle', x: -16, y: 0.1, z: 6, prompt: 'Патроны 5.45 (+35)', amount: 35 },
      { id: 'm5_ammo2', kind: 'ammo_lmg', x: 16, y: 3.7, z: 4, prompt: 'Лента ПКМ (+60)', amount: 60 },
      { id: 'm5_med1', kind: 'medkit', x: -16, y: 3.7, z: -8, prompt: 'Аптечка (+55 HP)', amount: 55 },
      { id: 'm5_med2', kind: 'medkit', x: 16, y: 0.1, z: -8, prompt: 'Аптечка (+55 HP)', amount: 55 },
      { id: 'm5_exit', kind: 'exit_gate', x: 4.8, y: 1.1, z: -37.8, prompt: 'Открыть ворота гарнизона' },
    ],
    props,
    barrels: [
      { id: 'm5_b1', x: -6, y: 0, z: 10, explosive: true },
      { id: 'm5_b2', x: 6, y: 0, z: 10, explosive: true },
      { id: 'm5_b3', x: -6, y: 0, z: -15, explosive: true },
      { id: 'm5_b4', x: 6, y: 0, z: -15, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -40, maxZ: -37, gateId: 'm5_exit_gate', gateOpenHeight: 5.0 },
    objectives: {
      requireKeycard: false,
      requiredBreakers: 2,
      requiresTerminalUnlock: true,
      breakerLabel: { ru: 'Включи рубильники на крышах обоих корпусов', en: 'Flip breakers on both barracks rooftops' },
    },
    ammoBonus: { rifle: 35, lmg: 60 },
    introToast: {
      title: { ru: 'Операция 05 · Гарнизонный двор', en: 'Op 05 · Garrison Barracks' },
      body: { ru: 'Улица простреливается из окон слева и справа. Зачищай корпуса поэтажно.', en: 'The courtyard is under crossfire from both 3-story buildings. Clear floor by floor.' },
    },
    victoryTitle: { ru: 'ГАРНИЗОН СИНДИКАТА ВЗЯТ!', en: 'GARRISON BARRACKS CAPTURED!' },
  };
})();
