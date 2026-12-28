import { LevelDefinition } from '../types';
import { addStaircase } from '../buildingHelpers';
import { addMinePropsRow, addMineTimberArch, addMuddyMineRails, buildCorridorShell, crystalNode, spawnZombiePack } from '../raids/mineHelpers';

const boxes: LevelDefinition['boxes'] = [];
const floors: LevelDefinition['floors'] = [];
const indoorZones: LevelDefinition['indoorZones'] = [];
const props: LevelDefinition['props'] = [];
const lamps: LevelDefinition['lamps'] = [];
const enemies: LevelDefinition['enemies'] = [];
const interactables: LevelDefinition['interactables'] = [];

// 1. Entry Sorting Drift (x: -14..14, z: 32..54)
buildCorridorShell(boxes, floors, {
  x1: -14,
  z1: 32,
  x2: 14,
  z2: 54,
  height: 5.2,
  openNorth: true,
  floorMat: 'mud',
  wallMat: 'rock',
});

// 2. Grand Two-Tier Cavern Hall (x: -34..34, z: -26..32, height 10.6m)
buildCorridorShell(boxes, floors, {
  x1: -34,
  z1: -26,
  x2: 34,
  z2: 32,
  height: 10.6,
  openNorth: true,
  openSouth: true,
  openWest: true,
  openEast: true,
  floorMat: 'mud',
  wallMat: 'rock',
});

// Flanking West Ore Stope (x: -54..-34, z: -12..14)
buildCorridorShell(boxes, floors, {
  x1: -54,
  z1: -12,
  x2: -34,
  z2: 14,
  height: 5.2,
  openEast: true,
  floorMat: 'rock',
  wallMat: 'rock',
});

// Flanking East Pump Stope (x: 34..54, z: -16..12)
buildCorridorShell(boxes, floors, {
  x1: 34,
  z1: -16,
  x2: 54,
  z2: 12,
  height: 5.2,
  openWest: true,
  floorMat: 'grating',
  wallMat: 'rock',
});

// 3. Tyrant Vault Arena (x: -24..24, z: -74..-26, height 11.4m)
buildCorridorShell(boxes, floors, {
  x1: -24,
  z1: -74,
  x2: 24,
  z2: -26,
  height: 11.4,
  openSouth: true,
  floorMat: 'concrete',
  wallMat: 'rock',
});

indoorZones.push({ minX: -56, maxX: 56, minZ: -76, maxZ: 56, minY: 0, maxY: 12 });

// Elevated Metal Grating Catwalks (2 tiers in Grand Cavern + Boss Vault Balcony)
const catY = 3.7;
floors.push(
  // West elevated catwalk & bridge
  { minX: -32, maxX: -22, minZ: -20, maxZ: 24, y: catY, surface: 'metal', mat: 'grating', thickness: 0.24 },
  // East elevated catwalk & bridge
  { minX: 22, maxX: 32, minZ: -20, maxZ: 24, y: catY, surface: 'metal', mat: 'grating', thickness: 0.24 },
  // Cross-cavern elevated steel overpass
  { minX: -22, maxX: 22, minZ: -6, maxZ: 2, y: catY, surface: 'metal', mat: 'grating', thickness: 0.26 },
  // Boss arena sniper perch
  { minX: -22, maxX: -12, minZ: -62, maxZ: -34, y: catY, surface: 'metal', mat: 'grating', thickness: 0.24 }
);

// Stairs up to catwalks
addStaircase(floors, { xMin: -28, xMax: -23, zMin: 16, zMax: 24, yFrom: 0, yTo: catY, dir: 'north', mat: 'grating', surface: 'metal' });
addStaircase(floors, { xMin: 23, xMax: 28, zMin: 16, zMax: 24, yFrom: 0, yTo: catY, dir: 'north', mat: 'grating', surface: 'metal' });
addStaircase(floors, { xMin: -21, xMax: -15, zMin: -34, zMax: -26, yFrom: 0, yTo: catY, dir: 'north', mat: 'grating', surface: 'metal' });

// Catwalk steel support legs & safety beams
for (const cx of [-22, 22]) {
  for (const cz of [-16, 0, 16]) {
    boxes.push({ x: cx, y: catY * 0.5, z: cz, w: 0.34, h: catY, d: 0.34, material: 'metal_rust', surface: 'metal' });
  }
}

// Timber arches & sweeping minecart rails
addMuddyMineRails(boxes, -3.5, -52, 48);
addMuddyMineRails(boxes, 6.5, -24, 28);
for (let z = 34; z <= 50; z += 7) addMineTimberArch(boxes, 0, z, 15, 5.0, 'x');
for (let z = -20; z <= 22; z += 14) addMineTimberArch(boxes, 0, z, 28, 9.6, 'x');

// Rock pillars in Cavern & Tyrant Vault
for (const [px, pz] of [[-12, 14], [12, 14], [-12, -16], [12, -16], [-11, -46], [11, -46], [0, -58]]) {
  boxes.push({ x: px, y: 5.0, z: pz, w: 3.4, h: 10.0, d: 3.4, material: 'rock', surface: 'concrete' });
}

props.push(
  { kind: 'minecart', x: -3.5, y: 0, z: 36, rotationY: Math.PI * 0.5 },
  { kind: 'minecart', x: -3.5, y: 0, z: 8, rotationY: Math.PI * 0.5 },
  { kind: 'minecart', x: 6.5, y: 0, z: -12, rotationY: Math.PI * 0.5, color: '#58b4ff' },
  { kind: 'minecart', x: -3.5, y: 0, z: -38, rotationY: Math.PI * 0.5 },
  { kind: 'crane_gantry', x: 0, y: 0, z: 4, length: 24, height: 8.8 },
  { kind: 'generator_prop', x: 42, y: 0, z: -8 },
  { kind: 'generator_prop', x: -42, y: 0, z: 4 },
  { kind: 'sandbag_wall', x: -4, y: 0, z: 22, length: 4.5 },
  { kind: 'sandbag_wall', x: 5, y: 0, z: -32, length: 4.2 },
  // Glowing cyan crystal clusters embedded on cavern rock faces
  { kind: 'crystal_cluster', x: -48, y: 0, z: 2, scale: 1.8 },
  { kind: 'crystal_cluster', x: -46, y: 0, z: -8, scale: 1.5 },
  { kind: 'crystal_cluster', x: 48, y: 0, z: 4, scale: 1.6 },
  { kind: 'crystal_cluster', x: 20, y: 0, z: -56, scale: 1.9, color: '#ff5268' },
  { kind: 'crystal_cluster', x: -20, y: 0, z: -64, scale: 1.8, color: '#ff5268' }
);

// North Hoist Lift Exit Gate
boxes.push({
  id: 'z4_exit_gate',
  x: 0,
  y: 2.3,
  z: -73.4,
  w: 6.8,
  h: 4.6,
  d: 0.6,
  material: 'metal_rust',
  surface: 'metal',
});

// Mine lamps (cyan crystal glow + sodium bulbs)
addMinePropsRow(props, lamps, [
  [0, 44, '#ff9a44'],
  [-16, 16, '#ffb25c'],
  [16, 16, '#ffb25c'],
  [0, 2, '#45e6ff'],
  [-42, 0, '#45e6ff'],
  [42, -2, '#45e6ff'],
  [0, -48, '#ff5c5c'],
  [0, -68, '#44ff88'],
]);

// Interactables: 2 Weapon Caches (Saiga-12K & RPK-74), Companion #5 (Molot), 6 Crystal Veins, 2 Breakers
interactables.push(
  { id: 'z4_ammo1', kind: 'ammo_shotgun', x: -5, y: 0, z: 48, prompt: 'Патроны 12к', amount: 20 },
  { id: 'z4_med1', kind: 'medkit', x: 5, y: 0, z: 46, prompt: 'Шахтёрская аптечка', amount: 55 },
  {
    id: 'z4_cache_saiga',
    kind: 'weapon_cache',
    x: -49,
    y: 0,
    z: 6,
    prompt: 'Тайник: Сайга-12К',
    weaponId: 14,
  },
  {
    id: 'z4_cache_rpk',
    kind: 'weapon_cache',
    x: 27,
    y: catY,
    z: -4,
    prompt: 'Тайник настила: РПК-74',
    weaponId: 44,
  },
  {
    id: 'z4_npc_heavy',
    kind: 'survivor_npc',
    x: 45,
    y: 0,
    z: -5,
    prompt: 'Завербовать спутника: Молот',
    companionId: 'heavy',
  },
  crystalNode('z4_crys1', -46, -6, 2),
  crystalNode('z4_crys2', -44, 9, 2),
  crystalNode('z4_crys3', 46, 7, 2),
  crystalNode('z4_crys4', 20, -20, 2),
  crystalNode('z4_crys5', -18, -54, 2, 0xff546a),
  { id: 'z4_brk1', kind: 'breaker', x: -49, y: 1.15, z: -2, prompt: 'Включить гидропривод (Запад)' },
  { id: 'z4_brk2', kind: 'breaker', x: 49, y: 1.15, z: -8, prompt: 'Снять блокировку ствола (Восток)' },
  { id: 'z4_ammo2', kind: 'ammo_lmg', x: 25, y: catY, z: 6, prompt: 'Короб 5.45/7.62', amount: 65 },
  { id: 'z4_med2', kind: 'medkit', x: -16, y: catY, z: -40, prompt: 'Реанимационный пакет', amount: 60 },
  { id: 'z4_exit', kind: 'exit_gate', x: 4.5, y: 1.3, z: -72.8, prompt: 'Запустить грузовой подъёмник' }
);

// Enemies: Shamblers, Armored, Spitter, Stalkers + Boss Tyrant Prototype
spawnZombiePack(enemies, 'z4_cav', 'initial', [
  [-6, 26, 'z_shambler', 0],
  [7, 22, 'z_walker', 0.2],
  [-26, 8, 'z_walker', 0.4],
  [26, 6, 'z_runner', -0.4],
  [-40, 2, 'z_armored', 0.5],
  [-44, -6, 'z_spitter', 0.4],
  [40, 4, 'z_stalker', -0.5],
  [43, -8, 'z_armored', -0.4],
  [0, -14, 'z_runner', 0],
  [-16, -24, 'z_spitter', 0.2],
  [16, -24, 'z_stalker', -0.2],
]);

// Boss Tyrant + Vault Escorts
enemies.push(
  { id: 'z4_boss_tyrant', kind: 'boss_tyrant', x: 0, y: 0, z: -50, yaw: 0, wave: 'initial' },
  { id: 'z4_vault_esc1', kind: 'z_runner', x: -14, y: 0, z: -46, yaw: 0.2, wave: 'breaker_reinforce' },
  { id: 'z4_vault_esc2', kind: 'z_spitter', x: 14, y: 0, z: -46, yaw: -0.2, wave: 'breaker_reinforce' },
  { id: 'z4_vault_esc3', kind: 'z_armored', x: 0, y: 0, z: -64, yaw: 0, wave: 'breaker_reinforce' }
);

export const ZONE_04_DEEP_BLACK_SEAM: LevelDefinition = {
  id: 4,
  zoneId: 4,
  code: 'З-04',
  modeKind: 'zone',
  recommendedLevel: 4,
  minLevel: 3,
  envType: 'indoor',
  name: { ru: 'Глубокий Пласт 400м', en: 'Deep Black Seam 400m' },
  subtitle: { ru: 'Многоярусные настилы, жилы кристаллов и Тиран-04', en: 'Two-tier catwalks, crystal seams & Tyrant-04' },
  goalSummary: {
    ru: 'Завербуй штурмовика Молота, добудь 4 кристалла, запитай 2 шлюза и уничтожь босса Тиран-Прототип',
    en: 'Recruit heavy trooper Molot, mine 4 crystals, power 2 bulkheads and destroy Prototype Tyrant',
  },
  weatherLabel: { ru: 'Глубина -400м · Сырость', en: 'Depth -400m · Damp' },
  timeLabel: { ru: 'ПОД ЗЕМЛЁЙ', en: 'UNDERGROUND' },
  weatherIcon: '⛏️',
  bossTitle: { ru: 'ТИРАН-04 «ПРОТОТИП»', en: 'TYRANT-04 PROTOTYPE' },
  spawn: { x: 0, y: 0.05, z: 50, yaw: 0 },
  menuCamera: { centerX: 0, centerY: 6.5, centerZ: 4, radius: 24, height: 8, lookX: 0, lookY: 2.5, lookZ: -12 },
  bounds: { minX: -56, maxX: 56, minZ: -76, maxZ: 56 },
  skybox: {
    timeOfDay: 'underground',
    zenithColor: '#05080c',
    midColor: '#0a1118',
    horizonColor: '#0e1922',
    groundColor: '#06090c',
    cloudColor: '#0e161d',
    cloudOpacity: 0,
    horizon: 'none',
  },
  lighting: {
    hemiSky: '#2e5166',
    hemiGround: '#1a1410',
    hemiIntensity: 1.05,
    dirColor: '#58829c',
    dirIntensity: 0.65,
    dirPos: [0, 20, 10],
    exposure: 1.24,
    fogColor: '#0a1219',
    fogDensity: 0.019,
  },
  weather: { type: 'indoor_dust', intensity: 0.48, indoorDust: true },
  floors,
  indoorZones,
  boxes,
  doors: [],
  interactables,
  props,
  barrels: [
    { id: 'z4_exp1', x: -8, y: 0, z: 10, explosive: true },
    { id: 'z4_exp2', x: 8, y: 0, z: -10, explosive: true },
    { id: 'z4_exp3', x: -6, y: 0, z: -42, explosive: true },
    { id: 'z4_exp4', x: 7, y: 0, z: -56, explosive: true },
  ],
  enemies,
  lamps,
  exitZone: { minX: -5, maxX: 5, minZ: -76, maxZ: -71.5, gateId: 'z4_exit_gate', gateOpenHeight: 4.8 },
  objectives: {
    requireKeycard: false,
    requiredBreakers: 2,
    requiresTerminalUnlock: false,
    requiredCrystals: 4,
    requireBossKill: true,
    breakerLabel: { ru: 'Включить шлюзы в западном и восточном штреках', en: 'Power west & east drift bulkheads' },
    exitLabel: { ru: 'Подняться на лифте к горному хребту', en: 'Take hoist lift up to mountain ridge' },
  },
  ammoBonus: { rifle: 45, lmg: 60, shotgun: 18 },
  introToast: {
    title: { ru: 'ГЛУБОКИЙ ПЛАСТ 400М', en: 'DEEP BLACK SEAM 400M' },
    body: {
      ru: 'Собери 4 кристалла, спаси Молота на востоке и приготовься к бою с Тираном-04!',
      en: 'Mine 4 crystals, rescue Molot in the east pump drift, and prepare to fight Tyrant-04!',
    },
  },
  victoryTitle: { ru: 'Тиран-04 уничтожен!', en: 'Tyrant-04 Destroyed!' },
};
