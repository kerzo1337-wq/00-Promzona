import { LevelDefinition } from './types';

/**
 * MAP 01 — ЗАПАДНЫЙ ДВОР И КПП (Massively reworked ~1.9× larger yard)
 * WEATHER: Dry cool dusk / pre-sunset overcast_dust — ABSOLUTELY NO RAIN!
 * LAYOUT:
 *   - Expanded 2-room KPP guardhouse (SW) with rear corridor flanking route along concrete fence
 *   - Container maze flanking route (West) leading to jammer & north loading ramp
 *   - Central dry asphalt yard with FBS blocks, pallets, cable reels & loading ramp
 *   - Watchtower (West-Center) with stepped ramp stairs for vertical sightlines
 *   - Transformer substation (East) with 2 breakers to power Workshop №2 gate
 *   - North loading dock with massive Workshop №2 sliding blast gate
 */
export const MAP_01_WEST_YARD: LevelDefinition = {
  id: 1,
  code: '01',
  envType: 'outdoor',
  name: { ru: 'Западный двор и КПП', en: 'West Yard & Checkpoint' },
  subtitle: { ru: 'Сухой вечерний промдвор · 2 фланга · Вышка', en: 'Dry dusk industrial yard · 2 flanks · Tower' },
  goalSummary: {
    ru: 'Забери ключ-карту в КПП, включи 2 рубильника на подстанции и открой ворота Цеха №2.',
    en: 'Take the KPP keycard, flip 2 breakers at the substation, and open Hall No. 2 gate.',
  },
  weatherLabel: { ru: 'Сухо · Пыльный ветер', en: 'Dry · Dusty breeze' },
  timeLabel: { ru: 'Предзакатный вечер', en: 'Dusk / Sunset' },
  weatherIcon: 'DUSK',
  spawn: { x: 0, y: 0, z: 27, yaw: 0 },
  menuCamera: {
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    radius: 22,
    height: 5.2,
    lookX: -2,
    lookY: 1.8,
    lookZ: -8,
  },
  bounds: { minX: -36, maxX: 36, minZ: -38, maxZ: 32 },
  skybox: {
    timeOfDay: 'dusk',
    zenithColor: '#1a2740',
    midColor: '#364662',
    horizonColor: '#c97848',
    groundColor: '#1b1d22',
    cloudColor: '#d99564',
    cloudOpacity: 0.72,
    sunDir: [-0.65, 0.14, -0.74],
    sunColor: '#ffaa62',
    sunSize: 0.16,
    stars: 0.18,
    smog: 0.45,
    horizon: 'industrial',
    horizonColorTint: '#14171d',
  },
  lighting: {
    hemiSky: '#7d8fa8',
    hemiGround: '#3d332c',
    hemiIntensity: 1.05,
    dirColor: '#ffae6c',
    dirIntensity: 1.55,
    dirPos: [-32, 16, -28],
    exposure: 1.24,
    fogColor: '#383d4a',
    fogDensity: 0.0115,
    dryGround: true,
  },
  weather: {
    type: 'overcast_dust',
    intensity: 0.65,
    windX: 0.9,
    windZ: 0.25,
    indoorDust: true,
  },
  floors: [
    // Massive dry asphalt yard
    { minX: -38, maxX: 38, minZ: -40, maxZ: 34, y: 0, surface: 'asphalt', mat: 'asphalt' },
    // KPP 2-room concrete interior floor
    { minX: -22, maxX: -8, minZ: 10, maxZ: 21, y: 0.04, surface: 'tile', mat: 'tile' },
    // Transformer substation concrete floor
    { minX: 19, maxX: 31, minZ: -9, maxZ: 7, y: 0.04, surface: 'concrete', mat: 'concrete' },
    // North loading ramp platform
    { minX: -12, maxX: 12, minZ: -31, maxZ: -24, y: 0.6, surface: 'concrete', mat: 'concrete', thickness: 0.6 },
    // Stepped loading ramp access
    { minX: -3.2, maxX: 3.2, minZ: -24, maxZ: -22.2, y: 0.3, surface: 'concrete', mat: 'concrete', thickness: 0.3 },
    { minX: -12, maxX: -10, minZ: -24, maxZ: -22.2, y: 0.3, surface: 'concrete', mat: 'concrete', thickness: 0.3 },
    // Watchtower stepped stairs leading up to 3.6m deck (west-center)
    { minX: -7.5, maxX: -5.3, minZ: -0.5, maxZ: 1.2, y: 0.45, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    { minX: -7.5, maxX: -5.3, minZ: -2.0, maxZ: -0.5, y: 0.9, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    { minX: -7.5, maxX: -5.3, minZ: -3.5, maxZ: -2.0, y: 1.35, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    { minX: -7.5, maxX: -5.3, minZ: -5.0, maxZ: -3.5, y: 1.8, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    { minX: -7.5, maxX: -5.3, minZ: -6.5, maxZ: -5.0, y: 2.25, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    { minX: -7.5, maxX: -5.3, minZ: -8.0, maxZ: -6.5, y: 2.7, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    { minX: -7.5, maxX: -5.3, minZ: -9.5, maxZ: -8.0, y: 3.15, surface: 'metal', mat: 'metal_dark', thickness: 0.16 },
    // Watchtower upper deck
    { minX: -9.4, maxX: -5.6, minZ: -13.4, maxZ: -9.6, y: 3.6, surface: 'metal', mat: 'metal_dark', thickness: 0.24 },
  ],
  indoorZones: [
    { minX: -22, maxX: -8, minZ: 10, maxZ: 21, minY: 0, maxY: 4.2 },
    { minX: 19, maxX: 31, minZ: -9, maxZ: 7, minY: 0, maxY: 4.4 },
  ],
  boxes: [
    // Outer perimeter concrete walls
    { x: 0, y: 2.4, z: 32.5, w: 74, h: 4.8, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: -36.5, y: 2.4, z: -3, w: 0.8, h: 4.8, d: 72, material: 'concrete', surface: 'concrete' },
    { x: 36.5, y: 2.4, z: -3, w: 0.8, h: 4.8, d: 72, material: 'concrete', surface: 'concrete' },
    // North Workshop №2 facade flanking massive blast gate
    { x: -20.5, y: 4.5, z: -37.2, w: 33, h: 9.0, d: 1.6, material: 'concrete', surface: 'concrete' },
    { x: 20.5, y: 4.5, z: -37.2, w: 33, h: 9.0, d: 1.6, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 6.7, z: -37.2, w: 8.4, h: 4.6, d: 1.6, material: 'concrete', surface: 'concrete' },
    { x: 0, y: 5.0, z: -33.8, w: 12.0, h: 0.35, d: 6.0, material: 'metal_rust', surface: 'metal' },
    // Workshop №2 Sliding Blast Gate
    { id: 'north_exit_gate', x: 0, y: 2.2, z: -36.6, w: 7.8, h: 4.4, d: 0.45, material: 'metal_rust', surface: 'metal' },
    // Dark hall depth behind gate
    { x: 0, y: 3.5, z: -42.5, w: 12, h: 7, d: 0.6, material: 'metal_dark', surface: 'metal' },
    { x: -5.8, y: 3.5, z: -39.5, w: 0.6, h: 7, d: 6.5, material: 'metal_dark', surface: 'metal' },
    { x: 5.8, y: 3.5, z: -39.5, w: 0.6, h: 7, d: 6.5, material: 'metal_dark', surface: 'metal' },

    // === EXPANDED 2-ROOM KPP GUARDHOUSE (SW, with rear flanking alley at x<-22 & z>21) ===
    // South wall with door opening at x=-15
    { x: -19.2, y: 1.75, z: 21, w: 5.8, h: 3.5, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -10.8, y: 1.75, z: 21, w: 5.8, h: 3.5, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -15.0, y: 2.85, z: 21, w: 2.6, h: 1.3, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    // North wall with window & flank gap
    { x: -18.5, y: 1.75, z: 10, w: 7.2, h: 3.5, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -10.2, y: 1.75, z: 10, w: 4.5, h: 3.5, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -13.6, y: 0.6, z: 10, w: 2.6, h: 1.2, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -13.6, y: 1.85, z: 10, w: 2.6, h: 1.3, d: 0.08, material: 'glass', surface: 'glass', penetrable: true, blocksMovement: false, blocksSight: false },
    { x: -13.6, y: 3.0, z: 10, w: 2.6, h: 1.0, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    // West wall of KPP (solid, leaving wide flanking alley from -22 to -36!)
    { x: -22, y: 1.75, z: 15.5, w: 0.35, h: 3.5, d: 11.4, material: 'wall_interior', surface: 'concrete' },
    // East wall of KPP with door opening at z=15.5
    { x: -8, y: 1.75, z: 11.9, w: 0.35, h: 3.5, d: 4.2, material: 'wall_interior', surface: 'concrete' },
    { x: -8, y: 1.75, z: 19.1, w: 0.35, h: 3.5, d: 4.2, material: 'wall_interior', surface: 'concrete' },
    { x: -8, y: 2.85, z: 15.5, w: 0.35, h: 1.3, d: 3.0, material: 'wall_interior', surface: 'concrete' },
    // Interior drywall partition splitting KPP into 2 rooms (penetrable!)
    { x: -15.2, y: 1.7, z: 13.0, w: 0.16, h: 3.4, d: 5.6, material: 'drywall', surface: 'drywall', penetrable: true, penetrationFactor: 0.72 },
    { x: -15.2, y: 1.7, z: 19.3, w: 0.16, h: 3.4, d: 3.0, material: 'drywall', surface: 'drywall', penetrable: true, penetrationFactor: 0.72 },
    // KPP Roof
    { x: -15, y: 3.65, z: 15.5, w: 14.8, h: 0.32, d: 11.8, material: 'concrete', surface: 'concrete' },

    // === FLANKING ROUTE 1: WEST CONTAINER MAZE ===
    { x: -28.5, y: 1.4, z: 14, w: 2.8, h: 2.8, d: 7.5, material: 'container_olive', surface: 'metal' },
    { x: -31.8, y: 1.4, z: 2, w: 2.8, h: 2.8, d: 8.5, material: 'container_rust', surface: 'metal' },
    { x: -22.5, y: 1.4, z: -2.5, w: 7.5, h: 2.8, d: 2.8, material: 'container_blue', surface: 'metal' },
    { x: -28.5, y: 1.4, z: -15, w: 2.8, h: 2.8, d: 8.5, material: 'container_olive', surface: 'metal' },
    { x: -22.0, y: 4.2, z: -15, w: 2.8, h: 2.8, d: 7.5, material: 'container_rust', surface: 'metal' },
    { x: -22.0, y: 1.4, z: -15, w: 2.8, h: 2.8, d: 7.5, material: 'container_blue', surface: 'metal' },
    { x: -18.5, y: 1.4, z: -26, w: 7.2, h: 2.8, d: 2.8, material: 'container_olive', surface: 'metal' },

    // === CENTRAL YARD CONTAINERS & COVER ===
    { x: 4.5, y: 1.4, z: 16.5, w: 7.0, h: 2.8, d: 2.8, material: 'container_rust', surface: 'metal' },
    { x: 7.5, y: 1.4, z: 4.0, w: 2.8, h: 2.8, d: 7.2, material: 'container_blue', surface: 'metal' },
    { x: -1.5, y: 1.4, z: -8.5, w: 6.4, h: 2.8, d: 2.8, material: 'container_olive', surface: 'metal' },
    { x: 9.5, y: 1.4, z: -17.5, w: 7.2, h: 2.8, d: 2.8, material: 'container_rust', surface: 'metal' },
    // Guard booth near main spawn driveway
    { x: 14.5, y: 1.4, z: 22.0, w: 3.4, h: 2.8, d: 3.2, material: 'container_olive', surface: 'metal' },

    // === TRANSFORMER SUBSTATION (EAST, 2 breakers inside) ===
    { x: 25, y: 1.9, z: -9, w: 12.6, h: 3.8, d: 0.4, material: 'concrete', surface: 'concrete' },
    { x: 25, y: 1.9, z: 7, w: 12.6, h: 3.8, d: 0.4, material: 'concrete', surface: 'concrete' },
    { x: 31, y: 1.9, z: -1, w: 0.4, h: 3.8, d: 16.4, material: 'concrete', surface: 'concrete' },
    // West wall with wide entry door at z=-1 and rear flank side door at z=4.5
    { x: 19, y: 1.9, z: -5.8, w: 0.4, h: 3.8, d: 6.8, material: 'concrete', surface: 'concrete' },
    { x: 19, y: 1.9, z: 3.8, w: 0.4, h: 3.8, d: 6.8, material: 'concrete', surface: 'concrete' },
    { x: 19, y: 3.0, z: -1.0, w: 0.4, h: 1.6, d: 2.8, material: 'concrete', surface: 'concrete' },
    // Substation divider wall (drywall penetrable!)
    { x: 25.0, y: 1.6, z: -1.0, w: 0.18, h: 3.2, d: 7.5, material: 'drywall', surface: 'drywall', penetrable: true, penetrationFactor: 0.7 },
    // Roof
    { x: 25, y: 3.95, z: -1, w: 13.0, h: 0.32, d: 16.8, material: 'concrete', surface: 'concrete' },
    // Heavy transformer cabinets
    { x: 28.4, y: 1.25, z: -5.6, w: 2.4, h: 2.5, d: 2.0, material: 'metal_dark', surface: 'metal' },
    { x: 28.4, y: 1.25, z: 3.6, w: 2.4, h: 2.5, d: 2.0, material: 'metal_dark', surface: 'metal' },

    // Penetrable plywood barricades on north approach
    { x: -5.5, y: 0.9, z: -20.0, w: 3.2, h: 1.8, d: 0.16, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.7 },
    { x: 5.5, y: 0.9, z: -20.0, w: 3.2, h: 1.8, d: 0.16, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.7 },
  ],
  doors: [
    { id: 'kpp_south_door', x: -15.0, y: 0.04, z: 21, w: 1.35, h: 2.2, axis: 'x', material: 'wood', label: 'Дверь КПП' },
    { id: 'kpp_east_door', x: -8, y: 0.04, z: 15.5, w: 1.35, h: 2.2, axis: 'z', material: 'metal_rust', label: 'Выход во двор' },
    { id: 'trans_door', x: 19, y: 0.04, z: -1.0, w: 1.5, h: 2.3, axis: 'z', material: 'metal_rust', label: 'Подстанция' },
  ],
  interactables: [
    { id: 'keycard_kpp', kind: 'keycard', x: -18.5, y: 0.84, z: 13.5, prompt: 'Взять ключ-карту КПП' },
    { id: 'note_kpp', kind: 'note', x: -18.0, y: 0.84, z: 18.0, prompt: 'Читать журнал смены' },
    { id: 'radio_kpp', kind: 'radio', x: -11.2, y: 0.84, z: 12.2, prompt: 'Прослушать рацию' },
    { id: 'ammo_sg_kpp', kind: 'ammo_shotgun', x: -19.5, y: 0.1, z: 19.2, prompt: 'Патроны 12К (+8)', amount: 8 },
    { id: 'med_kpp', kind: 'medkit', x: -10.8, y: 0.1, z: 18.6, prompt: 'Аптечка (+45 HP)', amount: 45 },
    { id: 'jammer_west', kind: 'jammer', x: -27.2, y: 0.0, z: -7.5, prompt: 'Отключить глушилку (доп.)' },
    { id: 'ammo_pm_mid', kind: 'ammo_pistol', x: 4.5, y: 0.1, z: 13.5, prompt: 'Патроны 9×18 (+16)', amount: 16 },
    { id: 'ammo_sg_tower', kind: 'ammo_shotgun', x: -7.5, y: 3.68, z: -11.5, prompt: 'Патроны 12К (+10)', amount: 10 },
    { id: 'breaker_east_1', kind: 'breaker', x: 26.8, y: 1.0, z: -5.6, prompt: 'Рубильник А — линия двора' },
    { id: 'breaker_east_2', kind: 'breaker', x: 26.8, y: 1.0, z: 3.6, prompt: 'Рубильник Б — привод ворот' },
    { id: 'med_trans', kind: 'medkit', x: 22.0, y: 0.1, z: 4.8, prompt: 'Аптечка (+45 HP)', amount: 45 },
    { id: 'ammo_sg_trans', kind: 'ammo_shotgun', x: 22.0, y: 0.1, z: -6.8, prompt: 'Патроны 12К (+10)', amount: 10 },
    { id: 'ammo_sg_north', kind: 'ammo_shotgun', x: -9.0, y: 0.65, z: -26.5, prompt: 'Патроны 12К (+8)', amount: 8 },
    { id: 'exit_keypad', kind: 'exit_gate', x: 5.2, y: 1.1, z: -33.2, prompt: 'Открыть ворота Цеха №2' },
  ],
  props: [
    { kind: 'watchtower', x: -7.5, y: 0, z: -11.5, height: 3.6, collide: false },
    { kind: 'office_desk', x: -18.5, y: 0.04, z: 13.5, rotationY: 0 },
    { kind: 'office_desk', x: -11.5, y: 0.04, z: 12.2, rotationY: Math.PI },
    { kind: 'office_chair', x: -18.5, y: 0.04, z: 14.5, rotationY: Math.PI },
    { kind: 'filing_cabinet', x: -21.0, y: 0.04, z: 12.0, rotationY: Math.PI * 0.5 },
    { kind: 'electrical_panel', x: 29.8, y: 0.04, z: -1.0, rotationY: -Math.PI * 0.5 },
    { kind: 'electrical_panel', x: 29.8, y: 0.04, z: 1.0, rotationY: -Math.PI * 0.5 },
    // FBS blocks across yard for crisp firefights
    { kind: 'fbs_block', x: -2.0, y: 0, z: 18.0, length: 3.0, rotationY: 0.1 },
    { kind: 'fbs_block', x: 1.5, y: 0, z: 9.5, length: 3.2, rotationY: -0.08 },
    { kind: 'fbs_block', x: 13.5, y: 0, z: -5.5, length: 3.0, rotationY: Math.PI * 0.45 },
    { kind: 'fbs_block', x: -14.5, y: 0, z: -6.5, length: 2.8, rotationY: 0.25 },
    { kind: 'fbs_block', x: 0.5, y: 0, z: -15.5, length: 3.2 },
    { kind: 'fbs_block', x: 14.0, y: 0, z: 12.0, length: 2.8, rotationY: -0.3 },
    // Rear concrete fence along west flank
    { kind: 'concrete_fence', x: -33.5, y: 0, z: 22.0, length: 6.0, rotationY: Math.PI * 0.5 },
    { kind: 'pallet_stack', x: -10.0, y: 0.6, z: -27.5 },
    { kind: 'pallet_stack', x: 8.5, y: 0.6, z: -27.5 },
    { kind: 'pallet_stack', x: -16.5, y: 0, z: 3.5 },
    { kind: 'cable_reel', x: 12.5, y: 0, z: 3.5 },
    { kind: 'cable_reel', x: -3.5, y: 0, z: -1.5 },
    { kind: 'lamp_post', x: -2.5, y: 0, z: 24.5, height: 6.5 },
    { kind: 'lamp_post', x: 11.5, y: 0, z: 13.0, height: 6.8, rotationY: Math.PI },
    { kind: 'lamp_post', x: -14.5, y: 0, z: -19.5, height: 6.8 },
    { kind: 'lamp_post', x: 13.5, y: 0, z: -21.0, height: 6.8, rotationY: Math.PI },
    { kind: 'sign_board', x: 0, y: 5.7, z: -36.1, length: 4.8, height: 0.9, text: 'ЦЕХ №2 · СЕВЕР-4', color: '#e69d3c' },
    { kind: 'sign_board', x: -15.0, y: 3.1, z: 21.3, length: 2.4, height: 0.6, text: 'КПП-1', color: '#e69d3c' },
    { kind: 'sign_board', x: 18.6, y: 3.2, z: -1.0, rotationY: -Math.PI * 0.5, length: 2.6, height: 0.6, text: 'ПОДСТАНЦИЯ', color: '#d94338' },
  ],
  barrels: [
    { id: 'b1', x: 1.5, y: 0, z: 12.5, explosive: true },
    { id: 'b2', x: 12.5, y: 0, z: -14.0, explosive: true },
    { id: 'b3', x: -16.0, y: 0, z: -12.5, explosive: true },
    { id: 'b4', x: -12.0, y: 0, z: 4.5, explosive: false, color: '#455159' },
    { id: 'b5', x: 15.5, y: 0, z: 6.5, explosive: false, color: '#5c3c27' },
    { id: 'b6', x: 6.0, y: 0.6, z: -25.8, explosive: true },
  ],
  enemies: [
    { id: 'e1', kind: 'guard', x: -10.5, y: 0, z: 4.5, yaw: 0.1, patrol: [{ x: -10.5, z: 4.5 }, { x: -3.5, z: 6.0 }], wave: 'initial' },
    { id: 'e2', kind: 'guard', x: 8.5, y: 0, z: 11.5, yaw: -0.4, patrol: [{ x: 8.5, z: 11.5 }, { x: 12.5, z: 7.5 }], wave: 'initial' },
    { id: 'e3', kind: 'guard', x: -17.5, y: 0.04, z: 16.5, yaw: 0.4, wave: 'initial' },
    { id: 'e4', kind: 'rifleman', x: -7.5, y: 3.6, z: -11.5, yaw: 0.0, wave: 'initial' },
    { id: 'e5', kind: 'guard', x: -26.0, y: 0, z: -6.0, yaw: 0.3, patrol: [{ x: -26, z: -6 }, { x: -26, z: -19 }], wave: 'initial' },
    { id: 'e6', kind: 'breacher', x: 3.0, y: 0, z: -5.5, yaw: 0.0, patrol: [{ x: 3, z: -5.5 }, { x: 11, z: -4.0 }], wave: 'initial' },
    { id: 'e7', kind: 'guard', x: 22.0, y: 0.04, z: -3.0, yaw: -1.4, wave: 'initial' },
    { id: 'e8', kind: 'breacher', x: 22.5, y: 0.04, z: 2.0, yaw: -1.2, wave: 'initial' },
    { id: 'e9', kind: 'rifleman', x: 11.5, y: 0, z: -21.0, yaw: 0.1, wave: 'initial' },
    // Reinforcements when both substation breakers flip
    { id: 'e10', kind: 'breacher', x: -4.0, y: 0.6, z: -28.0, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'e11', kind: 'rifleman', x: 4.5, y: 0.6, z: -28.5, yaw: -0.2, wave: 'breaker_reinforce' },
    { id: 'e12', kind: 'guard', x: -16.5, y: 0, z: -21.5, yaw: 0.4, wave: 'breaker_reinforce' },
  ],
  lamps: [
    { x: -1.2, y: 6.2, z: 24.5, color: '#ffae5a', intensity: 14, distance: 26, kind: 'flood' },
    { x: 10.2, y: 6.4, z: 13.0, color: '#ffb464', intensity: 14, distance: 24, kind: 'flood', flicker: true },
    { x: -13.2, y: 6.4, z: -19.5, color: '#ffaa55', intensity: 16, distance: 26, kind: 'flood' },
    { x: 12.2, y: 6.4, z: -21.0, color: '#ffb464', intensity: 14, distance: 24, kind: 'flood' },
    { x: -15.0, y: 3.1, z: 15.5, color: '#fff0d0', intensity: 9, distance: 14, kind: 'fluorescent', flicker: true },
    { x: 25.0, y: 3.4, z: -1.0, color: '#ffd89a', intensity: 12, distance: 18, kind: 'fluorescent', poweredByBreaker: true },
    { x: 0, y: 4.8, z: -31.5, color: '#ff7044', intensity: 12, distance: 18, kind: 'beacon', poweredByBreaker: true },
    { x: -27.2, y: 2.0, z: -7.5, color: '#ff4433', intensity: 5, distance: 10, kind: 'beacon' },
  ],
  exitZone: { minX: -4.2, maxX: 4.2, minZ: -38.5, maxZ: -34.2, gateId: 'north_exit_gate', gateOpenHeight: 5.8 },
  objectives: {
    requireKeycard: true,
    requiredBreakers: 2,
    requiresTerminalUnlock: true,
    keycardLabel: { ru: 'Забрать ключ-карту в КПП (ЮЗ)', en: 'Grab keycard in KPP (SW)' },
    breakerLabel: { ru: 'Включить 2 рубильника (Подстанция)', en: 'Flip 2 breakers (Substation)' },
    exitLabel: { ru: 'Открыть ворота Цеха №2 (Север)', en: 'Open Hall No. 2 gate (North)' },
  },
  ammoBonus: { shotgun: 6, pistol: 8 },
  introToast: {
    title: { ru: 'СЕКТОР 01 · ЗАПАДНЫЙ ДВОР', en: 'SECTOR 01 · WEST YARD' },
    body: {
      ru: 'Сухой вечер, два пути обхода. Возьми ключ-карту в КПП (слева), включи 2 рубильника на подстанции (восток) и открой ворота Цеха №2.',
      en: 'Dry dusk yard with two flank routes. Grab the keycard in KPP (left), flip 2 breakers at the east substation, and open Hall No. 2 gate.',
    },
  },
  victoryTitle: { ru: 'ЦЕХ №2 ОТКРЫТ', en: 'HALL NO. 2 OPEN' },
};
