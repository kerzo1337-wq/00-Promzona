import { BoxPropDef, EnemySpawnDef, FloorDef, InteractableDef, LampDef, LevelDefinition, PropInstanceDef } from '../types';
import { addMinePropsRow, addMineTimberArch, addMuddyMineRails, buildCorridorShell, crystalNode, spawnZombiePack } from './mineHelpers';

/**
 * RAID 102 — ОБВАЛЕННЫЙ ГОРИЗОНТ «ЧЁРНЫЙ ШЛАМ»
 * Winding muddy cross-tunnels with dense relentless hordes, timber chokepoints, and 5 crystal veins.
 */
export const RAID_02_BLACK_SEAM: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [];
  const floors: FloorDef[] = [];
  const props: PropInstanceDef[] = [];
  const lamps: LampDef[] = [];
  const interactables: InteractableDef[] = [];
  const enemies: EnemySpawnDef[] = [];

  // South muddy entry shaft (X:-3..3, Z:28..48)
  buildCorridorShell(boxes, floors, { x1: -3, z1: 28, x2: 3, z2: 48, height: 4.1, openNorth: true, floorMat: 'mud' });
  addMuddyMineRails(boxes, 0, 29, 46);
  for (let z = 31; z <= 45; z += 4.5) addMineTimberArch(boxes, 0, z, 5.6, 4.0, 'x');

  // E-W Muddy Cross Haulage (X:-26..26, Z:22..28)
  buildCorridorShell(boxes, floors, { x1: -26, z1: 22, x2: 26, z2: 28, height: 4.2, openNorth: true, openSouth: true, floorMat: 'mud' });
  for (let x = -22; x <= 22; x += 5.5) addMineTimberArch(boxes, x, 25, 5.6, 4.1, 'z');
  boxes.push(
    { x: -14.5, y: 2.1, z: 28, w: 23, h: 4.2, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: 14.5, y: 2.1, z: 28, w: 23, h: 4.2, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: 0, y: 2.1, z: 22, w: 36, h: 4.2, d: 1.4, material: 'rock', surface: 'concrete' }
  );

  // Twin parallel N-S Narrow Muddy Galleries (West: -24..-18, East: 18..24, Z: -18..22)
  buildCorridorShell(boxes, floors, { x1: -24, z1: -18, x2: -18, z2: 22, height: 4.1, openNorth: true, openSouth: true, floorMat: 'mud' });
  buildCorridorShell(boxes, floors, { x1: 18, z1: -18, x2: 24, z2: 22, height: 4.1, openNorth: true, openSouth: true, floorMat: 'mud' });
  for (let z = -14; z <= 18; z += 5.0) {
    addMineTimberArch(boxes, -21, z, 5.6, 4.0, 'x');
    addMineTimberArch(boxes, 21, z, 5.6, 4.0, 'x');
  }

  // North Transverse Drift (X:-24..24, Z:-24..-18)
  buildCorridorShell(boxes, floors, { x1: -24, z1: -24, x2: 24, z2: -18, height: 4.2, openNorth: true, openSouth: true, floorMat: 'mud' });
  boxes.push(
    { x: 0, y: 2.1, z: -18, w: 36, h: 4.2, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: -15, y: 2.1, z: -24, w: 22, h: 4.2, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: 15, y: 2.1, z: -24, w: 22, h: 4.2, d: 1.4, material: 'rock', surface: 'concrete' }
  );

  // North Extraction Sump (X:-6..6, Z:-40..-24)
  buildCorridorShell(boxes, floors, { x1: -6, z1: -40, x2: 6, z2: -24, height: 4.6, openSouth: true, floorMat: 'mud' });
  boxes.push({ id: 'r2_exit_gate', x: 0, y: 2.1, z: -39.2, w: 4.8, h: 4.2, d: 0.7, material: 'hazard', surface: 'metal' });

  addMinePropsRow(props, lamps, [
    [0, 40, '#ff9848'],
    [0, 25, '#ff6838'],
    [-21, 14, '#4ee8d8'],
    [-21, -6, '#ff9848'],
    [21, 14, '#4ee8d8'],
    [21, -6, '#ff9848'],
    [0, -21, '#ff7840'],
    [0, -34, '#4ee8d8'],
  ]);

  interactables.push(
    crystalNode('r2c1', -24.5, 25, 2, 0x3ef0d0),
    crystalNode('r2c2', 24.5, 25, 2, 0x3ef0d0),
    crystalNode('r2c3', -21, 0, 2, 0xffaa38),
    crystalNode('r2c4', 21, 0, 2, 0xffaa38),
    crystalNode('r2c5', -10, -21, 2, 0x3ef0d0),
    crystalNode('r2c6', 10, -21, 2, 0x3ef0d0),
    { id: 'r2_ammo1', kind: 'ammo_shotgun', x: 1.6, y: 0, z: 42, prompt: 'Патроны 12К (+18)', amount: 18 },
    { id: 'r2_ammo2', kind: 'ammo_rifle', x: -21, y: 0, z: 12, prompt: 'Патроны 5.45 (+45)', amount: 45 },
    { id: 'r2_ammo3', kind: 'ammo_lmg', x: 21, y: 0, z: 12, prompt: 'Лента ПКМ (+75)', amount: 75 },
    { id: 'r2_med1', kind: 'medkit', x: -21, y: 0, z: -12, prompt: 'Аптечка (+55 HP)', amount: 55 },
    { id: 'r2_med2', kind: 'medkit', x: 21, y: 0, z: -12, prompt: 'Аптечка (+55 HP)', amount: 55 },
    { id: 'r2_exit', kind: 'exit_gate', x: 4.2, y: 1.1, z: -37.5, prompt: 'Запустить грузовой подъёмник' }
  );

  spawnZombiePack(enemies, 'r2_init', 'initial', [
    [0, 30, 'z_walker'],
    [-2, 26, 'z_runner'],
    [-8, 25, 'z_runner'],
    [8, 25, 'z_runner'],
    [-21, 18, 'z_walker'],
    [-21, 12, 'z_runner'],
    [-21, 6, 'z_armored'],
    [-21, -2, 'z_walker'],
    [-21, -8, 'z_stalker'],
    [21, 18, 'z_runner'],
    [21, 11, 'z_walker'],
    [21, 4, 'z_spitter'],
    [21, -3, 'z_runner'],
    [21, -10, 'z_armored'],
    [-12, -21, 'z_runner'],
    [12, -21, 'z_stalker'],
    [0, -21, 'z_armored'],
    [0, -31, 'z_walker'],
  ]);

  return {
    id: 102,
    code: 'Ш2',
    modeKind: 'raid',
    envType: 'indoor',
    name: { ru: 'Горизонт «Чёрный шлам»', en: 'Black Seam Horizon' },
    subtitle: { ru: 'Два параллельных грязных тоннеля · Плотная орда · ◈', en: 'Twin Muddy Galleries · Dense Horde · ◈' },
    goalSummary: {
      ru: 'Прорвись сквозь волны орды по параллельным тоннелям, собери 5 кристаллов ◈ и дойди до северного подъёмника.',
      en: 'Battle continuous waves across twin muddy tunnels, mine 5 ◈ crystals, and reach the north lift.',
    },
    weatherLabel: { ru: 'Грязь и вода · Завал', en: 'Mud & Seepage · Deep Seam' },
    timeLabel: { ru: 'Глубина -390 м', en: 'Depth -390 m' },
    weatherIcon: 'HORDE',
    bossTitle: { ru: 'МАТКА ШЛАМА', en: 'SLUDGE BROODMOTHER' },
    spawn: { x: 0, y: 0, z: 45, yaw: 0 },
    bounds: { minX: -28, maxX: 28, minZ: -42, maxZ: 50 },
    skybox: {
      timeOfDay: 'underground',
      zenithColor: '#0b0c0c',
      midColor: '#141312',
      horizonColor: '#080706',
      groundColor: '#040404',
      cloudColor: '#101010',
      cloudOpacity: 0,
      horizon: 'none',
    },
    lighting: {
      hemiSky: '#4e4236',
      hemiGround: '#16110c',
      hemiIntensity: 0.72,
      dirColor: '#ff9648',
      dirIntensity: 0.25,
      dirPos: [0, 12, 0],
      exposure: 1.24,
      fogColor: '#14110e',
      fogDensity: 0.038,
    },
    weather: { type: 'indoor_dust', intensity: 0.9, indoorDust: true },
    floors,
    indoorZones: [{ minX: -28, maxX: 28, minZ: -42, maxZ: 50, minY: -1, maxY: 6 }],
    boxes,
    doors: [],
    interactables,
    props,
    barrels: [
      { id: 'r2b1', x: 0, y: 0, z: 25, explosive: true },
      { id: 'r2b2', x: -21, y: 0, z: 10, explosive: true },
      { id: 'r2b3', x: -21, y: 0, z: -10, explosive: true },
      { id: 'r2b4', x: 21, y: 0, z: 10, explosive: true },
      { id: 'r2b5', x: 21, y: 0, z: -10, explosive: true },
      { id: 'r2b6', x: 0, y: 0, z: -21, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -40, maxZ: -35, gateId: 'r2_exit_gate', gateOpenHeight: 4.5 },
    objectives: { requireKeycard: false, requiredBreakers: 0, requiresTerminalUnlock: true, requiredCrystals: 5 },
    ammoBonus: { shotgun: 24, rifle: 45, lmg: 75 },
    horde: {
      maxAlive: 25,
      waveIntervalSec: 8.0,
      baseWaveSize: 8,
      bossWaveEvery: 3,
      spawnPoints: [
        { x: -21, y: 0, z: 20 },
        { x: 21, y: 0, z: 20 },
        { x: -21, y: 0, z: -16 },
        { x: 21, y: 0, z: -16 },
        { x: 0, y: 0, z: -34 },
        { x: 0, y: 0, z: 38 },
      ],
    },
    introToast: {
      title: { ru: 'Горизонт «Чёрный шлам»', en: 'Black Seam Horizon' },
      body: { ru: 'Твари лезут с обоих тоннелей. Каждые 3 волны выходит босс.', en: 'Hordes push from both muddy galleries. A boss joins every 3rd wave.' },
    },
    victoryTitle: { ru: 'ГОРИЗОНТ «ЧЁРНЫЙ ШЛАМ» ПРОЙДЕН!', en: 'BLACK SEAM CLEARED!' },
  };
})();
