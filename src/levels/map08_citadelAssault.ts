import { BoxPropDef, EnemySpawnDef, FloorDef, IndoorZoneDef, LampDef, LevelDefinition, PropInstanceDef } from './types';
import { buildMultiStoryAssaultBuilding } from './buildingHelpers';

/**
 * MAP 08 — ЦИТАДЕЛЬ «СЕВЕР-4» (ФИНАЛ КАМПАНИИ)
 * Grand multi-building assault finale: twin 2-story flank wings + massive 4-story Central Citadel
 * topped with an illuminated Helipad Holdout (45s counterattack defense + extraction).
 */
export const MAP_08_CITADEL_ASSAULT: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [
    { x: 0, y: 3.0, z: 42, w: 88, h: 6.0, d: 1.0, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 3.0, z: -46, w: 88, h: 6.0, d: 1.0, material: 'concrete', surface: 'concrete' },
    { x: -44, y: 3.0, z: -2, w: 1.0, h: 6.0, d: 88, material: 'concrete', surface: 'concrete' },
    { x: 44, y: 3.0, z: -2, w: 1.0, h: 6.0, d: 88, material: 'concrete', surface: 'concrete' },
    { x: -16, y: 1.4, z: 20, w: 6.6, h: 2.8, d: 2.6, material: 'container_olive', surface: 'metal' },
    { x: 16, y: 1.4, z: 20, w: 6.6, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
  ];
  const floors: FloorDef[] = [
    { minX: -44, maxX: 44, minZ: -46, maxZ: 42, y: 0, surface: 'asphalt', mat: 'asphalt' },
  ];
  const indoorZones: IndoorZoneDef[] = [];
  const lamps: LampDef[] = [
    { x: -18, y: 7.0, z: 22, color: '#ff9d48', intensity: 18, distance: 28, kind: 'flood' },
    { x: 18, y: 7.0, z: 22, color: '#ff9d48', intensity: 18, distance: 28, kind: 'flood' },
    { x: 0, y: 7.0, z: -34, color: '#ff4838', intensity: 20, distance: 30, kind: 'beacon', flicker: true },
  ];
  const props: PropInstanceDef[] = [
    { kind: 'fbs_block', x: -5, y: 0, z: 28, length: 3.6 },
    { kind: 'fbs_block', x: 5, y: 0, z: 28, length: 3.6 },
    { kind: 'sandbag_wall', x: 0, y: 0, z: 14, length: 5.0 },
    { kind: 'helipad', x: 0, y: 10.82, z: -12, scale: 7.4 },
    { kind: 'sign_board', x: 0, y: 3.2, z: 4, length: 5.4, height: 1.0, text: 'ЦИТАДЕЛЬ «СЕВЕР-4»', color: '#ff4d38' },
  ];

  // Central 4-Story Command Citadel (Ground, 2F, 3F, 4F Helipad Roof at y=10.8)
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 0,
    cz: -12,
    w: 22,
    d: 20,
    stories: 4,
    storyHeight: 3.6,
    wallMat: 'concrete',
    floorMat: 'concrete',
    trimMat: 'metal_dark',
    roofWalkable: true,
    groundDoors: ['south', 'west', 'east', 'north'],
    withPartitions: true,
  });

  // Twin 2-story flanking guard wings
  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: -28,
    cz: 2,
    w: 12,
    d: 14,
    stories: 2,
    storyHeight: 3.6,
    wallMat: 'brick',
    floorMat: 'concrete',
    roofWalkable: true,
    groundDoors: ['east', 'south'],
    withPartitions: false,
  });

  buildMultiStoryAssaultBuilding(boxes, floors, indoorZones, lamps, props, {
    cx: 28,
    cz: 2,
    w: 12,
    d: 14,
    stories: 2,
    storyHeight: 3.6,
    wallMat: 'brick',
    floorMat: 'concrete',
    roofWalkable: true,
    groundDoors: ['west', 'south'],
    withPartitions: false,
  });

  const enemies: EnemySpawnDef[] = [
    { id: 'm8_1', kind: 'guard', x: -8, y: 0, z: 16, yaw: 0.2, wave: 'initial' },
    { id: 'm8_2', kind: 'breacher', x: 8, y: 0, z: 16, yaw: -0.2, wave: 'initial' },
    { id: 'm8_3', kind: 'rifleman', x: -26, y: 3.6, z: 2, yaw: -1.1, wave: 'initial' },
    { id: 'm8_4', kind: 'rifleman', x: 26, y: 3.6, z: 2, yaw: 1.1, wave: 'initial' },
    { id: 'm8_5', kind: 'breacher', x: -4, y: 0.05, z: -10, yaw: 0, wave: 'initial' },
    { id: 'm8_6', kind: 'heavy', x: 4, y: 0.05, z: -14, yaw: 0, wave: 'initial' },
    { id: 'm8_7', kind: 'rifleman', x: -4, y: 3.6, z: -10, yaw: 0, wave: 'initial' },
    { id: 'm8_8', kind: 'breacher', x: 3, y: 3.6, z: -14, yaw: 0, wave: 'initial' },
    { id: 'm8_9', kind: 'heavy', x: -3, y: 7.2, z: -12, yaw: 0, wave: 'initial' },
    { id: 'm8_10', kind: 'rifleman', x: 4, y: 7.2, z: -10, yaw: 0, wave: 'initial' },
    { id: 'm8_11', kind: 'heavy', x: 0, y: 10.8, z: -14, yaw: 0, wave: 'initial' },
    // Holdout waves assaulting the roof / stairs when extraction beacon activates!
    { id: 'm8_w1', kind: 'breacher', x: 8, y: 7.2, z: -12, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm8_w2', kind: 'rifleman', x: -6, y: 7.2, z: -16, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm8_w3', kind: 'heavy', x: 8, y: 3.6, z: -12, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'm8_w4', kind: 'breacher', x: 6, y: 10.8, z: -4, yaw: 0, wave: 'breaker_reinforce' },
  ];

  return {
    id: 8,
    code: '08',
    modeKind: 'campaign',
    envType: 'mixed',
    name: { ru: 'Цитадель «Север-4» · Финал', en: 'Citadel «North-4» · Finale' },
    subtitle: { ru: 'Ночная буря · 4 этажа · Эвакуация с вертолётом', en: 'Night Storm · 4-Story Citadel · Helipad Defense' },
    goalSummary: {
      ru: 'Прорвись в 4-этажную Цитадель, добудь коды штаба на 3-м этаже, запусти маяк на крыше и удержи вертолётную площадку 45 сек.',
      en: 'Assault the 4-story Citadel, grab HQ codes on 3F, trigger the rooftop beacon, and hold the helipad for 45s.',
    },
    weatherLabel: { ru: 'Ночная гроза · Шквал', en: 'Night Thunderstorm' },
    timeLabel: { ru: 'Ночь', en: 'Night' },
    weatherIcon: 'FINALE',
    spawn: { x: 0, y: 0, z: 36, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 6, centerZ: -10, radius: 34, height: 14, lookX: 0, lookY: 6, lookZ: -12 },
    bounds: { minX: -44, maxX: 44, minZ: -46, maxZ: 42 },
    skybox: {
      timeOfDay: 'night',
      zenithColor: '#090e18',
      midColor: '#152032',
      horizonColor: '#3a3442',
      groundColor: '#0c1016',
      cloudColor: '#252e3d',
      cloudOpacity: 0.92,
      stars: 0.35,
      moon: true,
      smog: 0.45,
      horizon: 'towers',
    },
    lighting: {
      hemiSky: '#4e6888',
      hemiGround: '#241e1a',
      hemiIntensity: 0.95,
      dirColor: '#88b4e8',
      dirIntensity: 1.1,
      dirPos: [-24, 28, -24],
      exposure: 1.28,
      fogColor: '#18202c',
      fogDensity: 0.011,
      dryGround: false,
    },
    weather: { type: 'thunderstorm', intensity: 1.0, windX: 2.2, windZ: 1.0, lightningInterval: [7, 13] },
    floors,
    indoorZones,
    boxes,
    doors: [],
    interactables: [
      { id: 'm8_key', kind: 'keycard', x: -5, y: 7.28, z: -14, prompt: 'Забрать коды штаба (3-й этаж)' },
      { id: 'm8_brk1', kind: 'breaker', x: -28, y: 4.5, z: 2, prompt: 'Рубильник Западного крыла' },
      { id: 'm8_brk2', kind: 'breaker', x: 28, y: 4.5, z: 2, prompt: 'Рубильник Восточного крыла' },
      { id: 'm8_ammo1', kind: 'ammo_lmg', x: 0, y: 0.1, z: 12, prompt: 'Боекомплект штурма (+80)', amount: 80 },
      { id: 'm8_ammo2', kind: 'ammo_rifle', x: -4, y: 10.9, z: -17, prompt: 'Патроны 5.45 на крыше (+45)', amount: 45 },
      { id: 'm8_med1', kind: 'medkit', x: 4, y: 3.7, z: -16, prompt: 'Аптечка (+65 HP)', amount: 65 },
      { id: 'm8_med2', kind: 'medkit', x: 4, y: 10.9, z: -17, prompt: 'Аптечка на крыше (+75 HP)', amount: 75 },
      { id: 'm8_exit', kind: 'exit_gate', x: 0, y: 11.9, z: -19, prompt: 'Активировать маяк эвакуации (Крыша)' },
    ],
    props,
    barrels: [
      { id: 'm8_b1', x: -7, y: 0, z: 12, explosive: true },
      { id: 'm8_b2', x: 7, y: 0, z: 12, explosive: true },
      { id: 'm8_b3', x: -5, y: 0.05, z: -6, explosive: true },
      { id: 'm8_b4', x: 5, y: 0.05, z: -6, explosive: true },
      { id: 'm8_b5', x: 0, y: 10.8, z: -5, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -6, maxX: 6, minZ: -18, maxZ: -6, minY: 10.4, maxY: 14.0 },
    objectives: {
      requireKeycard: true,
      requiredBreakers: 2,
      requiresTerminalUnlock: true,
      holdoutSec: 45,
      keycardLabel: { ru: 'Возьми коды штаба на 3-м этаже Цитадели', en: 'Take HQ codes on 3F of Citadel' },
      breakerLabel: { ru: 'Включи рубильники на обоих боковых крыльях', en: 'Flip breakers on both side wing rooftops' },
    },
    ammoBonus: { lmg: 80, rifle: 45, shotgun: 16 },
    introToast: {
      title: { ru: 'ФИНАЛ · Цитадель «Север-4»', en: 'FINALE · Citadel North-4' },
      body: { ru: 'Подними рубильники на боковых крыльях, забери коды на 3-м этаже и вызывай эвакуацию на крыше!', en: 'Flip both side wing breakers, grab 3F HQ codes, and trigger rooftop extraction!' },
    },
    victoryTitle: { ru: 'ОПЕРАЦИЯ «СЕВЕР-4» ВЫПОЛНЕНА!', en: 'OPERATION NORTH-4 COMPLETE!' },
  };
})();
