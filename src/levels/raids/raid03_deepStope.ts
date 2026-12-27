import { BoxPropDef, EnemySpawnDef, FloorDef, InteractableDef, LampDef, LevelDefinition, PropInstanceDef } from '../types';
import { addMinePropsRow, addMineTimberArch, addMuddyMineRails, buildCorridorShell, crystalNode, spawnZombiePack } from './mineHelpers';

/**
 * RAID 103 — ЗАБОЙ «ГНИЛАЯ ЖИЛА» (Экстремальная орда в узком лабиринте)
 */
export const RAID_03_DEEP_STOPE: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [];
  const floors: FloorDef[] = [];
  const props: PropInstanceDef[] = [];
  const lamps: LampDef[] = [];
  const interactables: InteractableDef[] = [];
  const enemies: EnemySpawnDef[] = [];

  // Narrow serpentine muddy mine tunnel
  buildCorridorShell(boxes, floors, { x1: -2.8, z1: 18, x2: 2.8, z2: 46, height: 4.0, openNorth: true, floorMat: 'mud' });
  addMuddyMineRails(boxes, 0, 20, 44);
  for (let z = 21; z <= 42; z += 4.2) addMineTimberArch(boxes, 0, z, 5.2, 3.9, 'x');

  // West bend (X: -20..2.8, Z: 12..18)
  buildCorridorShell(boxes, floors, { x1: -20, z1: 12, x2: 2.8, z2: 18, height: 4.0, openNorth: true, openSouth: true, floorMat: 'mud' });
  for (let x = -17; x <= -3; x += 4.5) addMineTimberArch(boxes, x, 15, 5.4, 3.9, 'z');
  boxes.push(
    { x: -11.4, y: 2.0, z: 18, w: 17.2, h: 4.0, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: -5.6, y: 2.0, z: 12, w: 16.8, h: 4.0, d: 1.4, material: 'rock', surface: 'concrete' }
  );

  // Northbound West shaft (X: -20..-14, Z: -14..12)
  buildCorridorShell(boxes, floors, { x1: -20, z1: -14, x2: -14, z2: 12, height: 4.0, openNorth: true, openSouth: true, floorMat: 'mud' });
  for (let z = -10; z <= 10; z += 4.5) addMineTimberArch(boxes, -17, z, 5.4, 3.9, 'x');

  // East bend (X: -20..20, Z: -20..-14)
  buildCorridorShell(boxes, floors, { x1: -20, z1: -20, x2: 20, z2: -14, height: 4.0, openNorth: true, openSouth: true, floorMat: 'mud' });
  for (let x = -12; x <= 16; x += 5.0) addMineTimberArch(boxes, x, -17, 5.4, 3.9, 'z');
  boxes.push(
    { x: 3, y: 2.0, z: -14, w: 34, h: 4.0, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: -3, y: 2.0, z: -20, w: 34, h: 4.0, d: 1.4, material: 'rock', surface: 'concrete' }
  );

  // East final shaft -> Extraction Vault (X: 14..20, Z: -42..-20)
  buildCorridorShell(boxes, floors, { x1: 14, z1: -42, x2: 20, z2: -20, height: 4.3, openSouth: true, floorMat: 'mud' });
  for (let z = -38; z <= -22; z += 4.5) addMineTimberArch(boxes, 17, z, 5.4, 4.1, 'x');
  boxes.push({ id: 'r3_exit_gate', x: 17, y: 2.1, z: -41.2, w: 5.0, h: 4.2, d: 0.7, material: 'hazard', surface: 'metal' });

  addMinePropsRow(props, lamps, [
    [0, 38, '#ff9848'],
    [0, 22, '#ff6838'],
    [-12, 15, '#4ee8d8'],
    [-17, 0, '#ff9848'],
    [-17, -16, '#4ee8d8'],
    [2, -17, '#ff6838'],
    [17, -26, '#4ee8d8'],
    [17, -38, '#ff4e38'],
  ]);

  interactables.push(
    crystalNode('r3c1', -1.8, 22, 2, 0x3ef0d0),
    crystalNode('r3c2', -18.5, 14, 2, 0x3ef0d0),
    crystalNode('r3c3', -18.5, -4, 3, 0xffaa38),
    crystalNode('r3c4', -18.5, -18.5, 3, 0xffaa38),
    crystalNode('r3c5', 4, -18.5, 2, 0x3ef0d0),
    crystalNode('r3c6', 18.5, -30, 3, 0x3ef0d0),
    { id: 'r3_ammo1', kind: 'ammo_lmg', x: 1.5, y: 0, z: 40, prompt: 'Лента ПКМ (+90)', amount: 90 },
    { id: 'r3_ammo2', kind: 'ammo_shotgun', x: -16, y: 0, z: 8, prompt: 'Патроны 12К (+20)', amount: 20 },
    { id: 'r3_ammo3', kind: 'ammo_rifle', x: 4, y: 0, z: -15.5, prompt: 'Патроны 5.45 (+60)', amount: 60 },
    { id: 'r3_med1', kind: 'medkit', x: -15, y: 0, z: 0, prompt: 'Аптечка (+65 HP)', amount: 65 },
    { id: 'r3_med2', kind: 'medkit', x: 15.5, y: 0, z: -24, prompt: 'Аптечка (+65 HP)', amount: 65 },
    { id: 'r3_exit', kind: 'exit_gate', x: 14.8, y: 1.1, z: -39.8, prompt: 'Активировать аварийный лифт' }
  );

  spawnZombiePack(enemies, 'r3_init', 'initial', [
    [0, 30, 'z_runner'],
    [-1, 27, 'z_walker'],
    [0, 24, 'z_walker'],
    [-4, 15, 'z_runner'],
    [-8, 15, 'z_runner'],
    [-16, 14, 'z_armored'],
    [-17, 9, 'z_walker'],
    [-17, 4, 'z_stalker'],
    [-17, -1, 'z_runner'],
    [-17, -6, 'z_runner'],
    [-17, -15, 'z_spitter'],
    [-8, -17, 'z_walker'],
    [-2, -17, 'z_runner'],
    [2, -17, 'z_armored'],
    [12, -17, 'z_runner'],
    [17, -21, 'z_walker'],
    [17, -24, 'z_stalker'],
    [17, -34, 'boss_goliath'],
  ]);

  return {
    id: 103,
    code: 'Ш3',
    modeKind: 'raid',
    envType: 'indoor',
    name: { ru: 'Забой «Гнилая жила»', en: 'Deep Stope «Rot Vein»' },
    subtitle: { ru: 'Экстремальная орда · Узкий серпантин · Босс + 6 ◈', en: 'Extreme Horde · Narrow Serpentine · Boss + 6 ◈' },
    goalSummary: {
      ru: 'Прорвись через серпантин узких грязных забоев, собери 6 кристаллов ◈ и уничтожь Голиафа у лифта.',
      en: 'Push through the narrow muddy serpentine stope, mine 6 ◈ veins, and slay Goliath at the lift.',
    },
    weatherLabel: { ru: 'Глубокий забой · Слизь и споры', en: 'Deep Stope · Mud & Spores' },
    timeLabel: { ru: 'Глубина -580 м', en: 'Depth -580 m' },
    weatherIcon: 'HORDE',
    bossTitle: { ru: 'ГОЛИАФ ЗАБОЯ', en: 'STOPE GOLIATH' },
    spawn: { x: 0, y: 0, z: 43, yaw: 0 },
    bounds: { minX: -22, maxX: 22, minZ: -44, maxZ: 48 },
    skybox: {
      timeOfDay: 'underground',
      zenithColor: '#090909',
      midColor: '#12100f',
      horizonColor: '#060505',
      groundColor: '#030303',
      cloudColor: '#0d0b0a',
      cloudOpacity: 0,
      horizon: 'none',
    },
    lighting: {
      hemiSky: '#4a3d32',
      hemiGround: '#140f0b',
      hemiIntensity: 0.7,
      dirColor: '#ff8a42',
      dirIntensity: 0.25,
      dirPos: [0, 12, 0],
      exposure: 1.24,
      fogColor: '#120e0b',
      fogDensity: 0.04,
    },
    weather: { type: 'indoor_dust', intensity: 0.95, indoorDust: true },
    floors,
    indoorZones: [{ minX: -22, maxX: 22, minZ: -44, maxZ: 48, minY: -1, maxY: 6 }],
    boxes,
    doors: [],
    interactables,
    props,
    barrels: [
      { id: 'r3b1', x: 1.4, y: 0, z: 24, explosive: true },
      { id: 'r3b2', x: -10, y: 0, z: 15, explosive: true },
      { id: 'r3b3', x: -17, y: 0, z: 0, explosive: true },
      { id: 'r3b4', x: -6, y: 0, z: -17, explosive: true },
      { id: 'r3b5', x: 10, y: 0, z: -17, explosive: true },
      { id: 'r3b6', x: 17, y: 0, z: -30, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: 14, maxX: 20, minZ: -42, maxZ: -37, gateId: 'r3_exit_gate', gateOpenHeight: 4.5 },
    objectives: { requireKeycard: false, requiredBreakers: 0, requiresTerminalUnlock: true, requireBossKill: true, requiredCrystals: 6 },
    ammoBonus: { lmg: 90, shotgun: 20, rifle: 60 },
    horde: {
      maxAlive: 28,
      waveIntervalSec: 7.5,
      baseWaveSize: 9,
      bossWaveEvery: 3,
      spawnPoints: [
        { x: 0, y: 0, z: 20 },
        { x: -17, y: 0, z: 15 },
        { x: -17, y: 0, z: -16 },
        { x: 0, y: 0, z: -17 },
        { x: 17, y: 0, z: -26 },
        { x: 0, y: 0, z: 40 },
      ],
    },
    introToast: {
      title: { ru: 'Забой «Гнилая жила» · ОРДА', en: 'Deep Stope · EXTREME HORDE' },
      body: { ru: 'Непрерывная волна до 28 зомби! Прорывайся вперёд, не задерживайся на одном месте.', en: 'Up to 28 continuous zombies! Keep pushing forward through the muddy stope.' },
    },
    victoryTitle: { ru: 'ЗАБОЙ «ГНИЛАЯ ЖИЛА» ПРОЙДЕН!', en: 'DEEP STOPE CONQUERED!' },
  };
})();
