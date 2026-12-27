import { BoxPropDef, EnemySpawnDef, FloorDef, InteractableDef, LampDef, LevelDefinition, PropInstanceDef } from '../types';
import { addMinePropsRow, addMineTimberArch, addMuddyMineRails, buildCorridorShell, crystalNode, spawnZombiePack } from './mineHelpers';

/**
 * RAID 101 — ЗАБРОШЕННЫЙ ШТРЕК «ГРЯЗЬ-9»
 * Narrow muddy timber-braced mine shaft with relentless continuous zombie horde waves,
 * dark side crosscuts, barrel choke traps, and glowing crystal veins.
 */
export const RAID_01_MUD_SHAFT: LevelDefinition = (() => {
  const boxes: BoxPropDef[] = [];
  const floors: FloorDef[] = [];
  const props: PropInstanceDef[] = [];
  const lamps: LampDef[] = [];
  const interactables: InteractableDef[] = [];
  const enemies: EnemySpawnDef[] = [];

  // 1. Entry Lift Niche (narrow timbered muddy landing X:-4.5..4.5, Z:42..54)
  buildCorridorShell(boxes, floors, { x1: -4.5, z1: 42, x2: 4.5, z2: 54, height: 4.3, openNorth: true, floorMat: 'mud' });
  boxes.push(
    { x: -3.6, y: 2.15, z: 42, w: 1.8, h: 4.3, d: 1.2, material: 'rock', surface: 'concrete' },
    { x: 3.6, y: 2.15, z: 42, w: 1.8, h: 4.3, d: 1.2, material: 'rock', surface: 'concrete' }
  );

  // 2. Long Narrow Main Haulage Drift (width 5.4m, X:-2.7..2.7, Z:-28..42)
  buildCorridorShell(boxes, floors, { x1: -2.7, z1: -28, x2: 2.7, z2: 42, height: 4.1, openNorth: true, openSouth: true, floorMat: 'mud' });
  addMuddyMineRails(boxes, 0, -26, 50);
  for (let z = -24; z <= 40; z += 4.5) {
    addMineTimberArch(boxes, 0, z, 5.1, 4.0, 'x');
  }

  // Side West Drift 1 (Z: 12..18, X: -22..-2.7)
  buildCorridorShell(boxes, floors, { x1: -22, z1: 12, x2: -2.7, z2: 18, height: 4.0, openEast: true, floorMat: 'mud' });
  for (let x = -20; x <= -5; x += 4.5) addMineTimberArch(boxes, x, 15, 5.6, 3.9, 'z');
  boxes.push(
    { x: -2.7, y: 2.05, z: 28, w: 1.4, h: 4.1, d: 24, material: 'rock', surface: 'concrete' },
    { x: -2.7, y: 2.05, z: -2, w: 1.4, h: 4.1, d: 28, material: 'rock', surface: 'concrete' }
  );

  // Side East Drift 1 (Z: -4..2, X: 2.7..24)
  buildCorridorShell(boxes, floors, { x1: 2.7, z1: -4, x2: 24, z2: 2, height: 4.0, openWest: true, floorMat: 'mud' });
  for (let x = 6; x <= 21; x += 4.5) addMineTimberArch(boxes, x, -1, 5.6, 3.9, 'z');
  boxes.push(
    { x: 2.7, y: 2.05, z: 22, w: 1.4, h: 4.1, d: 38, material: 'rock', surface: 'concrete' },
    { x: 2.7, y: 2.05, z: -16, w: 1.4, h: 4.1, d: 24, material: 'rock', surface: 'concrete' }
  );

  // Side West Drift 2 (Z: -20..-14, X: -24..-2.7)
  buildCorridorShell(boxes, floors, { x1: -24, z1: -20, x2: -2.7, z2: -14, height: 4.0, openEast: true, floorMat: 'mud' });
  for (let x = -21; x <= -6; x += 4.5) addMineTimberArch(boxes, x, -17, 5.6, 3.9, 'z');

  // 3. Collapsed North Sump & Extraction Lift Pocket (X: -8..8, Z: -44..-28)
  buildCorridorShell(boxes, floors, { x1: -8, z1: -44, x2: 8, z2: -28, height: 4.6, openSouth: true, floorMat: 'mud' });
  boxes.push(
    { x: -5.4, y: 2.3, z: -28, w: 5.4, h: 4.6, d: 1.4, material: 'rock', surface: 'concrete' },
    { x: 5.4, y: 2.3, z: -28, w: 5.4, h: 4.6, d: 1.4, material: 'rock', surface: 'concrete' },
    { id: 'r1_exit_gate', x: 0, y: 2.1, z: -43.2, w: 4.8, h: 4.2, d: 0.7, material: 'hazard', surface: 'metal' }
  );

  // Dim flickering industrial tunnel lamps
  addMinePropsRow(props, lamps, [
    [0, 48, '#ffb05c'],
    [0, 32, '#ff8e38'],
    [0, 16, '#ff8e38'],
    [-12, 15, '#4ee8d8'],
    [0, 0, '#ff8e38'],
    [14, -1, '#4ee8d8'],
    [0, -16, '#ff8e38'],
    [-14, -17, '#4ee8d8'],
    [0, -34, '#ff6838'],
  ]);

  props.push(
    { kind: 'boulder', x: -1.8, y: 0, z: 24, scale: 0.8 },
    { kind: 'boulder', x: 1.9, y: 0, z: 6, scale: 0.85 },
    { kind: 'sandbag_wall', x: 0, y: 0, z: -31, length: 3.4 },
    { kind: 'pallet_stack', x: -3.2, y: 0, z: 46 }
  );

  interactables.push(
    crystalNode('r1c1', -20, 15, 2, 0x3ef0d0),
    crystalNode('r1c2', 21, -1, 2, 0x3ef0d0),
    crystalNode('r1c3', -21, -17, 2, 0x3ef0d0),
    crystalNode('r1c4', -5, -36, 2, 0x3ef0d0),
    crystalNode('r1c5', 5, -36, 2, 0x3ef0d0),
    { id: 'r1_ammo1', kind: 'ammo_shotgun', x: 2.2, y: 0, z: 46, prompt: 'Патроны 12К (+16)', amount: 16 },
    { id: 'r1_ammo2', kind: 'ammo_rifle', x: -1.8, y: 0, z: 14, prompt: 'Патроны 5.45 (+45)', amount: 45 },
    { id: 'r1_ammo3', kind: 'ammo_lmg', x: 1.8, y: 0, z: -12, prompt: 'Боезапас (+60)', amount: 60 },
    { id: 'r1_med1', kind: 'medkit', x: -1.8, y: 0, z: 18, prompt: 'Аптечка (+50 HP)', amount: 50 },
    { id: 'r1_med2', kind: 'medkit', x: 5.5, y: 0, z: -32, prompt: 'Аптечка (+60 HP)', amount: 60 },
    { id: 'r1_exit', kind: 'exit_gate', x: 3.8, y: 1.1, z: -41.5, prompt: 'Вызвать клеть на поверхность' }
  );

  // Initial dense tunnel swarm right down the shaft (100% zombies!)
  spawnZombiePack(enemies, 'r1_init', 'initial', [
    [0, 31, 'z_walker'],
    [-1.2, 27, 'z_runner'],
    [1.2, 25, 'z_runner'],
    [0, 19, 'z_walker'],
    [-10, 15, 'z_runner'],
    [-16, 15, 'z_spitter'],
    [0, 11, 'z_armored'],
    [-1.1, 6, 'z_walker'],
    [1.1, 3, 'z_runner'],
    [9, -1, 'z_runner'],
    [17, -1, 'z_stalker'],
    [0, -8, 'z_walker'],
    [0, -14, 'z_armored'],
    [-12, -17, 'z_stalker'],
    [-18, -17, 'z_spitter'],
    [0, -24, 'z_runner'],
    [-3, -34, 'z_walker'],
    [3, -34, 'z_runner'],
    [0, -39, 'z_armored'],
  ]);

  return {
    id: 101,
    code: 'Ш1',
    modeKind: 'raid',
    envType: 'indoor',
    name: { ru: 'Заброшенный штрек «Грязь-9»', en: 'Muddy Shaft «Silt-9»' },
    subtitle: { ru: 'Узкая грязная шахта · Бесконечная орда зомби · ◈', en: 'Narrow Muddy Tunnel · Continuous Zombie Horde · ◈' },
    goalSummary: {
      ru: 'Пробейся сквозь непрерывную орду по узким грязным штрекам, добудь 4 жилы ◈ и уйди в лифтовую клеть.',
      en: 'Fight through relentless zombie waves in narrow muddy tunnels, mine 4 ◈ veins, and extract.',
    },
    weatherLabel: { ru: 'Сырая грязь · Подземный штрек', en: 'Wet Mud · Collapsed Drift' },
    timeLabel: { ru: 'Глубина -240 м', en: 'Depth -240 m' },
    weatherIcon: 'HORDE',
    bossTitle: { ru: 'ПОДЗЕМНЫЙ ГОЛИАФ', en: 'TUNNEL GOLIATH' },
    spawn: { x: 0, y: 0, z: 50, yaw: 0 },
    menuCamera: { centerX: 0, centerY: 1.8, centerZ: 34, radius: 3.5, height: 1.6, lookX: 0, lookY: 1.6, lookZ: 10 },
    bounds: { minX: -26, maxX: 26, minZ: -45, maxZ: 55 },
    skybox: {
      timeOfDay: 'underground',
      zenithColor: '#0e0c0b',
      midColor: '#171210',
      horizonColor: '#0a0807',
      groundColor: '#050404',
      cloudColor: '#1a1410',
      cloudOpacity: 0,
      horizon: 'none',
    },
    lighting: {
      hemiSky: '#584434',
      hemiGround: '#1a130d',
      hemiIntensity: 0.72,
      dirColor: '#ff9c48',
      dirIntensity: 0.28,
      dirPos: [0, 12, 10],
      exposure: 1.24,
      fogColor: '#16110d',
      fogDensity: 0.036,
    },
    weather: { type: 'indoor_dust', intensity: 0.85, indoorDust: true },
    floors,
    indoorZones: [{ minX: -26, maxX: 26, minZ: -45, maxZ: 55, minY: -1, maxY: 6 }],
    boxes,
    doors: [],
    interactables,
    props,
    barrels: [
      { id: 'r1b1', x: 1.5, y: 0, z: 24, explosive: true },
      { id: 'r1b2', x: -1.5, y: 0, z: 12, explosive: true },
      { id: 'r1b3', x: -12, y: 0, z: 15, explosive: true },
      { id: 'r1b4', x: 1.5, y: 0, z: -2, explosive: true },
      { id: 'r1b5', x: 11, y: 0, z: -1, explosive: true },
      { id: 'r1b6', x: -1.5, y: 0, z: -18, explosive: true },
      { id: 'r1b7', x: 0, y: 0, z: -32, explosive: true },
    ],
    enemies,
    lamps,
    exitZone: { minX: -4, maxX: 4, minZ: -44, maxZ: -39, gateId: 'r1_exit_gate', gateOpenHeight: 4.5 },
    objectives: { requireKeycard: false, requiredBreakers: 0, requiresTerminalUnlock: true, requiredCrystals: 4 },
    ammoBonus: { shotgun: 24, rifle: 45 },
    horde: {
      maxAlive: 22,
      waveIntervalSec: 8.5,
      baseWaveSize: 7,
      bossWaveEvery: 4,
      spawnPoints: [
        { x: -19, y: 0, z: 15 },
        { x: 20, y: 0, z: -1 },
        { x: -20, y: 0, z: -17 },
        { x: 0, y: 0, z: -36 },
        { x: 0, y: 0, z: 46 },
        { x: 0, y: 0, z: 8 },
      ],
    },
    introToast: {
      title: { ru: 'Штрек «Грязь-9» · ОРДА', en: 'Muddy Shaft · HORDE' },
      body: { ru: 'Узкие штреки кишат заражёнными, волны идут непрерывно! Стреляй в бочки и собирай жилы ◈.', en: 'Narrow muddy shafts swarm with continuous zombie waves! Shoot red barrels and mine 4 ◈.' },
    },
    victoryTitle: { ru: 'ПРОРЫВ ИЗ ШТРЕКА «ГРЯЗЬ-9»!', en: 'ESCAPED SILT-9 SHAFT!' },
  };
})();
