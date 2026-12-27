import { LevelDefinition } from '../types';
import { crystalNode, spawnZombiePack } from './mineHelpers';

/**
 * CONTRACT 201 — ОБОРОНА БУРА «КВАРЦ-3» (90 сек удержание буровой установки против волн зомби)
 */
export const CONTRACT_201_DRILL_QUARTZ: LevelDefinition = (() => {
  const enemies = [] as LevelDefinition['enemies'];
  spawnZombiePack(enemies, 'c1_init', 'initial', [
    [-12, -16, 'z_walker'],
    [12, -16, 'z_walker'],
    [-18, -6, 'z_runner'],
    [18, -6, 'z_runner'],
    [0, -24, 'z_spitter'],
    [-20, 8, 'z_walker'],
    [20, 8, 'z_walker'],
  ]);
  spawnZombiePack(enemies, 'c1_w2', 'specops_wave2', [
    [-24, -22, 'z_runner'],
    [24, -22, 'z_runner'],
    [-26, 0, 'z_stalker'],
    [26, 0, 'z_stalker'],
    [0, -28, 'z_armored'],
    [-14, -26, 'z_spitter'],
    [14, -26, 'z_spitter'],
    [-20, 18, 'z_runner'],
    [20, 18, 'z_runner'],
  ]);
  spawnZombiePack(enemies, 'c1_w3', 'specops_wave3', [
    [0, -30, 'z_armored'],
    [-26, -18, 'z_stalker'],
    [26, -18, 'z_stalker'],
    [-18, -28, 'z_runner'],
    [18, -28, 'z_runner'],
    [-24, 14, 'z_spitter'],
    [24, 14, 'z_spitter'],
    [-10, 26, 'z_runner'],
    [10, 26, 'z_runner'],
  ]);

  return {
    id: 201,
    code: 'K1',
    modeKind: 'contract',
    envType: 'outdoor',
    name: { ru: 'Оборона бура «Кварц-3»', en: 'Drill Defense «Quartz-3»' },
    subtitle: { ru: 'Контракт 90 сек · Волны орды · Премия ◈', en: '90s Holdout Contract · Horde Waves · ◈ Bonus' },
    goalSummary: {
      ru: 'Запусти буровую установку [E], удерживай площадку 90 сек против 3 волн и добудь кристаллы ◈.',
      en: 'Start the drill [E], hold the pad for 90s against 3 waves, and mine ◈ crystals.',
    },
    weatherLabel: { ru: 'Туманный вечер · Карьер', en: 'Foggy Dusk · Quarry' },
    timeLabel: { ru: 'Вечер', en: 'Evening' },
    weatherIcon: 'DRILL',
    spawn: { x: 0, y: 0, z: 18, yaw: 0 },
    bounds: { minX: -34, maxX: 34, minZ: -36, maxZ: 34 },
    skybox: {
      timeOfDay: 'dusk',
      zenithColor: '#1a2433',
      midColor: '#36465c',
      horizonColor: '#8f6246',
      groundColor: '#16171a',
      cloudColor: '#d09468',
      cloudOpacity: 0.65,
      stars: 0.25,
      horizon: 'industrial',
    },
    lighting: {
      hemiSky: '#748ea8',
      hemiGround: '#322b25',
      hemiIntensity: 1.0,
      dirColor: '#ffa868',
      dirIntensity: 1.4,
      dirPos: [-22, 18, -18],
      exposure: 1.24,
      fogColor: '#2a333f',
      fogDensity: 0.015,
      dryGround: true,
    },
    weather: { type: 'overcast_dust', intensity: 0.7 },
    floors: [
      { minX: -36, maxX: 36, minZ: -38, maxZ: 36, y: 0, surface: 'dirt', mat: 'mud' },
      { minX: -9, maxX: 9, minZ: -9, maxZ: 9, y: 0.08, surface: 'metal', mat: 'grating', thickness: 0.08 },
    ],
    indoorZones: [],
    boxes: [
      { x: 0, y: 2.2, z: -35, w: 70, h: 4.4, d: 1.4, material: 'rock', surface: 'concrete' },
      { x: 0, y: 2.2, z: 33, w: 70, h: 4.4, d: 1.4, material: 'rock', surface: 'concrete' },
      { x: -33, y: 2.2, z: -1, w: 1.4, h: 4.4, d: 70, material: 'rock', surface: 'concrete' },
      { x: 33, y: 2.2, z: -1, w: 1.4, h: 4.4, d: 70, material: 'rock', surface: 'concrete' },
    ],
    doors: [],
    interactables: [
      { id: 'c1_drill', kind: 'drill_core', x: 0, y: 0.08, z: 0, prompt: 'Запустить буровую установку' },
      { id: 'c1_ammo', kind: 'ammo_rifle', x: -6, y: 0.08, z: 6, prompt: 'Боезапас буровой', amount: 60 },
      { id: 'c1_med', kind: 'medkit', x: 6, y: 0.08, z: 6, prompt: 'Аптечка (+50 HP)', amount: 50 },
      crystalNode('c1c1', -24, -22, 2),
      crystalNode('c1c2', 24, -22, 2),
      crystalNode('c1c3', -26, 18, 2),
      crystalNode('c1c4', 26, 18, 2),
      { id: 'c1_exit', kind: 'exit_gate', x: 0, y: 1.2, z: 30, prompt: 'Завершить контракт (эвакуация)' },
    ],
    props: [
      { kind: 'sandbag_wall', x: -9, y: 0, z: -8 },
      { kind: 'sandbag_wall', x: 9, y: 0, z: -8 },
      { kind: 'sandbag_wall', x: -11, y: 0, z: 4, rotationY: Math.PI * 0.5 },
      { kind: 'sandbag_wall', x: 11, y: 0, z: 4, rotationY: Math.PI * 0.5 },
      { kind: 'boulder', x: -20, y: 0, z: -12, scale: 1.4 },
      { kind: 'boulder', x: 20, y: 0, z: -12, scale: 1.4 },
      { kind: 'fuel_tank', x: -22, y: 0, z: 22 },
    ],
    barrels: [
      { id: 'c1b1', x: -14, y: 0, z: -12, explosive: true },
      { id: 'c1b2', x: 14, y: 0, z: -12, explosive: true },
      { id: 'c1b3', x: 0, y: 0, z: -18, explosive: true },
    ],
    enemies,
    lamps: [
      { x: -10, y: 5.5, z: -10, color: '#ffae48', intensity: 18, distance: 24, kind: 'flood' },
      { x: 10, y: 5.5, z: -10, color: '#ffae48', intensity: 18, distance: 24, kind: 'flood' },
      { x: 0, y: 5.5, z: 12, color: '#62d4ff', intensity: 16, distance: 22, kind: 'flood' },
    ],
    exitZone: { minX: -5, maxX: 5, minZ: 28, maxZ: 32 },
    objectives: { requireKeycard: false, requiredBreakers: 0, requiresTerminalUnlock: true, holdoutSec: 90, requiredCrystals: 2 },
    horde: {
      maxAlive: 20,
      waveIntervalSec: 9.0,
      baseWaveSize: 6,
      spawnPoints: [
        { x: -26, y: 0, z: -24 },
        { x: 26, y: 0, z: -24 },
        { x: -26, y: 0, z: 0 },
        { x: 26, y: 0, z: 0 },
      ],
    },
    introToast: { title: { ru: 'Контракт: Бур «Кварц-3»', en: 'Contract: Drill «Quartz-3»' }, body: { ru: 'Подойдите к буру в центре и нажмите [E], чтобы начать добычу.', en: 'Approach the central drill and press [E] to start extraction.' } },
    victoryTitle: { ru: 'БУР ВЫПОЛНИЛ НОРМУ!', en: 'DRILL EXTRACTION COMPLETE!' },
  };
})();

/**
 * CONTRACT 202 — ГЛУБОКИЙ БУР «ЯНТАРЬ» (110 сек удержание подземного зала + Босс в финале)
 */
export const CONTRACT_202_DRILL_AMBER: LevelDefinition = (() => {
  const enemies = [] as LevelDefinition['enemies'];
  spawnZombiePack(enemies, 'c2_init', 'initial', [
    [-10, -14, 'z_runner'],
    [10, -14, 'z_runner'],
    [-16, 4, 'z_spitter'],
    [16, 4, 'z_spitter'],
    [0, -22, 'z_armored'],
  ]);
  spawnZombiePack(enemies, 'c2_w2', 'specops_wave2', [
    [-22, -20, 'z_stalker'],
    [22, -20, 'z_stalker'],
    [-18, 16, 'z_runner'],
    [18, 16, 'z_runner'],
    [0, -26, 'z_armored'],
    [-10, -24, 'z_spitter'],
    [10, -24, 'z_spitter'],
  ]);
  spawnZombiePack(enemies, 'c2_w3', 'specops_wave3', [
    [0, -28, 'boss_goliath'],
    [-20, -18, 'z_runner'],
    [20, -18, 'z_runner'],
    [-22, 12, 'z_stalker'],
    [22, 12, 'z_stalker'],
    [-10, 22, 'z_spitter'],
    [10, 22, 'z_spitter'],
  ]);

  return {
    id: 202,
    code: 'K2',
    modeKind: 'contract',
    envType: 'indoor',
    name: { ru: 'Глубокий бур «Янтарь»', en: 'Deep Drill «Amber»' },
    subtitle: { ru: 'Контракт 110 сек · Подземный зал · Охрана + Босс', en: '110s Contract · Underground · Horde + Boss' },
    goalSummary: {
      ru: 'Запусти глубокий бур [E], отбей 3 волны за 110 сек, убей Голиафа и добудь 3 жилы ◈.',
      en: 'Start the deep drill [E], hold 110s, defeat Goliath, and mine 3 ◈ veins.',
    },
    weatherLabel: { ru: 'Грязный забой · Споры', en: 'Muddy Stope · Spores' },
    timeLabel: { ru: 'Глубина -500 м', en: 'Depth -500 m' },
    weatherIcon: 'AMBER',
    bossTitle: { ru: 'ШТУРМОВОЙ ГОЛИАФ', en: 'SIEGE GOLIATH' },
    spawn: { x: 0, y: 0, z: 20, yaw: 0 },
    bounds: { minX: -30, maxX: 30, minZ: -34, maxZ: 30 },
    skybox: { timeOfDay: 'underground', zenithColor: '#0e0c0b', midColor: '#161210', horizonColor: '#090706', groundColor: '#050404', cloudColor: '#ffae38', cloudOpacity: 0, horizon: 'none' },
    lighting: { hemiSky: '#4a3d34', hemiGround: '#1a130e', hemiIntensity: 0.78, dirColor: '#ffae48', dirIntensity: 0.35, dirPos: [0, 20, 0], exposure: 1.28, fogColor: '#120e0b', fogDensity: 0.024 },
    weather: { type: 'indoor_dust', intensity: 0.85, indoorDust: true },
    floors: [
      { minX: -30, maxX: 30, minZ: -34, maxZ: 30, y: 0, surface: 'dirt', mat: 'mud' },
      { minX: -6, maxX: 6, minZ: -6, maxZ: 6, y: 0.06, surface: 'metal', mat: 'grating', thickness: 0.06 },
    ],
    indoorZones: [{ minX: -30, maxX: 30, minZ: -34, maxZ: 30, minY: -1, maxY: 9 }],
    boxes: [
      { x: 0, y: 7.5, z: -2, w: 62, h: 1.0, d: 66, material: 'rock', surface: 'concrete', castShadow: false },
      { x: 0, y: 3.7, z: -33, w: 62, h: 7.4, d: 1.4, material: 'rock', surface: 'concrete' },
      { x: 0, y: 3.7, z: 29, w: 62, h: 7.4, d: 1.4, material: 'rock', surface: 'concrete' },
      { x: -29, y: 3.7, z: -2, w: 1.4, h: 7.4, d: 64, material: 'rock', surface: 'concrete' },
      { x: 29, y: 3.7, z: -2, w: 1.4, h: 7.4, d: 64, material: 'rock', surface: 'concrete' },
      { x: -12, y: 3.7, z: -12, w: 2.6, h: 7.4, d: 2.6, material: 'timber', surface: 'wood' },
      { x: 12, y: 3.7, z: -12, w: 2.6, h: 7.4, d: 2.6, material: 'timber', surface: 'wood' },
    ],
    doors: [],
    interactables: [
      { id: 'c2_drill', kind: 'drill_core', x: 0, y: 0.06, z: 0, prompt: 'Запустить глубокий бур' },
      { id: 'c2_ammo', kind: 'ammo_lmg', x: -5, y: 0.06, z: 7, prompt: 'Боезапас', amount: 75 },
      { id: 'c2_med', kind: 'medkit', x: 5, y: 0.06, z: 7, prompt: 'Аптечка (+60 HP)', amount: 60 },
      crystalNode('c2c1', -24, -24, 3, 0xffaa38),
      crystalNode('c2c2', 24, -24, 3, 0xffaa38),
      crystalNode('c2c3', -24, 18, 2, 0x3ef0d0),
      crystalNode('c2c4', 24, 18, 2, 0x3ef0d0),
      { id: 'c2_exit', kind: 'exit_gate', x: 0, y: 1.2, z: 27, prompt: 'Подъем на поверхность' },
    ],
    props: [
      { kind: 'fbs_block', x: -8, y: 0, z: 6 },
      { kind: 'fbs_block', x: 8, y: 0, z: 6 },
      { kind: 'turbine', x: -20, y: 0, z: 0 },
      { kind: 'control_console', x: 20, y: 0, z: 0 },
    ],
    barrels: [
      { id: 'c2b1', x: -8, y: 0, z: -18, explosive: true },
      { id: 'c2b2', x: 8, y: 0, z: -18, explosive: true },
    ],
    enemies,
    lamps: [
      { x: 0, y: 5.5, z: 0, color: '#ffae48', intensity: 18, distance: 24, kind: 'bulb' },
      { x: -16, y: 5.5, z: -18, color: '#3ef0d0', intensity: 16, distance: 22, kind: 'bulb' },
      { x: 16, y: 5.5, z: -18, color: '#3ef0d0', intensity: 16, distance: 22, kind: 'bulb' },
    ],
    exitZone: { minX: -5, maxX: 5, minZ: 25, maxZ: 29 },
    objectives: { requireKeycard: false, requiredBreakers: 0, requiresTerminalUnlock: true, holdoutSec: 110, requireBossKill: true, requiredCrystals: 3 },
    horde: {
      maxAlive: 24,
      waveIntervalSec: 8.5,
      baseWaveSize: 7,
      bossWaveEvery: 4,
      spawnPoints: [
        { x: -24, y: 0, z: -26 },
        { x: 24, y: 0, z: -26 },
        { x: -24, y: 0, z: 14 },
        { x: 24, y: 0, z: 14 },
      ],
    },
    introToast: { title: { ru: 'Контракт: Глубокий бур', en: 'Contract: Deep Drill' }, body: { ru: 'Запустите бур [E] в центре зала и приготовьтесь к обороне.', en: 'Start the central drill [E] and brace for defense.' } },
    victoryTitle: { ru: 'ГЛУБОКАЯ ДОБЫЧА ЗАВЕРШЕНА!', en: 'DEEP EXTRACTION COMPLETE!' },
  };
})();
