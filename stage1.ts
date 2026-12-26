import { StageDefinition } from './types';

export const STAGE_1: StageDefinition = {
  id: 1,
  code: 'СЕКТОР 01',
  name: 'Западный двор и КПП',
  subtitle: 'Комплекс «Север-4» · 02:14 · Дождь',
  spawn: { x: 0, y: 0, z: 20.4, yaw: 0 },
  bounds: { minX: -27.2, maxX: 27.2, minZ: -23.2, maxZ: 23.2 },
  floors: [
    // Main wet asphalt industrial yard
    { minX: -28, maxX: 28, minZ: -24, maxZ: 24, y: 0, surface: 'asphalt', mat: 'asphalt' },
    // KPP Guardhouse tile floor
    { minX: -14, maxX: -4, minZ: 7, maxZ: 15, y: 0.08, surface: 'tile', mat: 'tile' },
    // Transformer shack concrete floor
    { minX: 15, maxX: 25, minZ: -6, maxZ: 6, y: 0.08, surface: 'concrete', mat: 'concrete' },
    // North loading ramp concrete slab
    { minX: -14, maxX: 14, minZ: -24, maxZ: -17, y: 0.08, surface: 'concrete', mat: 'concrete' },
    // Concrete sidewalk along south fence
    { minX: -27, maxX: 27, minZ: 18, maxZ: 23.5, y: 0.04, surface: 'concrete', mat: 'concrete' },
  ],
  boxes: [
    // === PERIMETER REINFORCED CONCRETE WALLS ===
    { x: 0, y: 2.6, z: 24.2, w: 57, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: -28.2, y: 2.6, z: 0, w: 0.8, h: 5.2, d: 49, material: 'concrete', surface: 'concrete' },
    { x: 28.2, y: 2.6, z: 0, w: 0.8, h: 5.2, d: 49, material: 'concrete', surface: 'concrete' },
    // North wall split around the workshop roller-shutter gate (X: -3..+3)
    { x: -15.6, y: 2.6, z: -24.2, w: 25.2, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    { x: 15.6, y: 2.6, z: -24.2, w: 25.2, h: 5.2, d: 0.8, material: 'concrete', surface: 'concrete' },
    // Top lintel above gate
    { x: 0, y: 4.55, z: -24.2, w: 6.4, h: 1.5, d: 1.0, material: 'hazard', surface: 'metal' },
    // Massive Workshop №2 facade behind the gate
    { x: 0, y: 6.2, z: -27.5, w: 46, h: 12.4, d: 0.8, material: 'concrete', surface: 'concrete' },
    // Exit roller-shutter gate (slides UP when unlocked & powered)
    {
      id: 'north_exit_gate',
      x: 0,
      y: 1.9,
      z: -23.75,
      w: 6.0,
      h: 3.8,
      d: 0.28,
      material: 'metal_rust',
      surface: 'metal',
    },

    // Entry road hazard barrier posts near spawn
    { x: -3.2, y: 0.55, z: 17.5, w: 2.4, h: 1.1, d: 0.45, material: 'hazard', surface: 'concrete' },
    { x: 4.8, y: 0.55, z: 17.5, w: 3.0, h: 1.1, d: 0.45, material: 'hazard', surface: 'concrete' },

    // === ZONE 1: KPP GUARDHOUSE (X: -14..-4, Z: 7..15) ===
    // West solid wall
    { x: -14, y: 1.65, z: 11, w: 0.35, h: 3.3, d: 8.2, material: 'wall_interior', surface: 'concrete' },
    // North wall with wide dirty wired glass window looking over the yard
    { x: -12.1, y: 1.65, z: 7, w: 3.8, h: 3.3, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -5.4, y: 1.65, z: 7, w: 2.9, h: 3.3, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -8.5, y: 0.55, z: 7, w: 3.4, h: 1.1, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -8.5, y: 2.85, z: 7, w: 3.4, h: 0.9, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -8.5, y: 1.75, z: 7, w: 3.4, h: 1.35, d: 0.08, material: 'glass', surface: 'glass', blocksMovement: true, blocksSight: false, penetrable: true, penetrationFactor: 0.88 },
    // South wall split for kickable wooden door at X=-9 (w=1.6)
    { x: -11.9, y: 1.65, z: 15, w: 4.2, h: 3.3, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -6.1, y: 1.65, z: 15, w: 4.2, h: 3.3, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    { x: -9.0, y: 2.75, z: 15, w: 1.65, h: 1.1, d: 0.35, material: 'wall_interior', surface: 'concrete' },
    // East wall split for yard doorway at Z=11 (w=1.6)
    { x: -4, y: 1.65, z: 8.6, w: 0.35, h: 3.3, d: 3.2, material: 'wall_interior', surface: 'concrete' },
    { x: -4, y: 1.65, z: 13.4, w: 0.35, h: 3.3, d: 3.2, material: 'wall_interior', surface: 'concrete' },
    { x: -4, y: 2.75, z: 11, w: 0.35, h: 1.1, d: 1.65, material: 'wall_interior', surface: 'concrete' },
    // KPP Roof slab with slight overhang
    { x: -9, y: 3.35, z: 11, w: 11.2, h: 0.3, d: 9.2, material: 'concrete', surface: 'concrete' },
    // Interior penetrable drywall partition (wallbang showcase!)
    { x: -10.3, y: 1.45, z: 11.4, w: 0.16, h: 2.9, d: 4.4, material: 'drywall', surface: 'drywall', penetrable: true, penetrationFactor: 0.65 },
    // Guard desk inside KPP
    { x: -12.3, y: 0.48, z: 8.35, w: 2.6, h: 0.8, d: 1.0, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.7 },

    // === ZONE 2: SHIPPING CONTAINER YARD ===
    { x: -9.5, y: 1.4, z: -1.5, w: 2.6, h: 2.8, d: 6.4, material: 'container_olive', surface: 'metal' },
    { x: -17.0, y: 1.4, z: -4.2, w: 6.4, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
    // Central stacked blue/rust landmark container
    { x: -1.2, y: 1.4, z: -5.5, w: 6.6, h: 2.8, d: 2.6, material: 'container_blue', surface: 'metal' },
    { x: -1.2, y: 4.2, z: -5.5, w: 6.6, h: 2.8, d: 2.6, material: 'container_rust', surface: 'metal' },
    { x: 7.4, y: 1.4, z: 2.2, w: 2.6, h: 2.8, d: 6.4, material: 'container_olive', surface: 'metal' },
    { x: 3.4, y: 1.4, z: -12.2, w: 2.6, h: 2.8, d: 6.2, material: 'container_rust', surface: 'metal' },
    { x: -11.5, y: 1.4, z: -11.5, w: 6.2, h: 2.8, d: 2.6, material: 'container_blue', surface: 'metal' },
    { x: 11.2, y: 1.4, z: -12.6, w: 6.0, h: 2.8, d: 2.6, material: 'container_olive', surface: 'metal' },

    // Penetrable wooden shipping crates / tactical cover
    { x: 2.2, y: 0.65, z: 8.2, w: 1.8, h: 1.3, d: 1.4, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.62 },
    { x: 2.0, y: 0.65, z: 2.8, w: 1.6, h: 1.3, d: 1.6, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.62 },
    { x: -6.0, y: 0.65, z: 1.2, w: 1.4, h: 1.3, d: 2.0, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.62 },
    { x: 7.8, y: 0.65, z: -5.8, w: 1.7, h: 1.3, d: 1.4, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.62 },
    { x: -6.8, y: 0.65, z: -16.8, w: 2.0, h: 1.3, d: 1.4, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.62 },
    { x: 6.8, y: 0.65, z: -16.8, w: 2.0, h: 1.3, d: 1.4, material: 'wood', surface: 'wood', penetrable: true, penetrationFactor: 0.62 },
    // Guard concrete low cover blocks
    { x: 0.4, y: 0.52, z: 12.2, w: 3.0, h: 1.04, d: 0.65, material: 'concrete', surface: 'concrete' },
    { x: -16.2, y: 0.55, z: 1.8, w: 0.65, h: 1.1, d: 2.8, material: 'concrete', surface: 'concrete' },

    // === ZONE 3: TRANSFORMER SHACK (X: 15..25, Z: -6..6) ===
    { x: 25, y: 1.75, z: 0, w: 0.35, h: 3.5, d: 12.2, material: 'concrete', surface: 'concrete' },
    { x: 20, y: 1.75, z: -6, w: 10.2, h: 3.5, d: 0.35, material: 'concrete', surface: 'concrete' },
    { x: 20, y: 1.75, z: 6, w: 10.2, h: 3.5, d: 0.35, material: 'concrete', surface: 'concrete' },
    // West wall split around kickable steel door at Z=0 (w=1.6)
    { x: 15, y: 1.75, z: -3.4, w: 0.35, h: 3.5, d: 5.2, material: 'concrete', surface: 'concrete' },
    { x: 15, y: 1.75, z: 3.4, w: 0.35, h: 3.5, d: 5.2, material: 'concrete', surface: 'concrete' },
    { x: 15, y: 2.9, z: 0, w: 0.35, h: 1.2, d: 1.65, material: 'hazard', surface: 'metal' },
    // Shack roof
    { x: 20, y: 3.55, z: 0, w: 11.2, h: 0.3, d: 13.0, material: 'metal_dark', surface: 'metal' },
    // Massive humming transformer banks inside
    { x: 21.8, y: 1.15, z: -3.6, w: 2.8, h: 2.15, d: 2.2, material: 'metal_rust', surface: 'metal' },
    { x: 19.2, y: 1.15, z: -3.6, w: 1.8, h: 2.15, d: 2.0, material: 'metal_dark', surface: 'metal' },
    { x: 22.8, y: 0.85, z: 4.1, w: 1.8, h: 1.55, d: 1.6, material: 'hazard', surface: 'metal' },

    // === ZONE 4: NORTH LOADING CANOPY ===
    { x: 0, y: 4.6, z: -20.6, w: 16, h: 0.35, d: 6.8, material: 'metal_dark', surface: 'metal' },
    { x: -7.5, y: 2.3, z: -17.5, w: 0.45, h: 4.6, d: 0.45, material: 'hazard', surface: 'metal' },
    { x: 7.5, y: 2.3, z: -17.5, w: 0.45, h: 4.6, d: 0.45, material: 'hazard', surface: 'metal' },
  ],
  doors: [
    { id: 'kpp_south_door', x: -9.0, y: 0.08, z: 15.0, w: 1.6, h: 2.2, axis: 'x', material: 'wood', label: 'Дверь КПП' },
    { id: 'kpp_east_door', x: -4.0, y: 0.08, z: 11.0, w: 1.6, h: 2.2, axis: 'z', material: 'wood', label: 'Выход во двор' },
    { id: 'trans_door', x: 15.0, y: 0.08, z: 0.0, w: 1.6, h: 2.3, axis: 'z', material: 'metal_rust', label: 'Трансформаторная' },
  ],
  interactables: [
    {
      id: 'keycard_kpp',
      kind: 'keycard',
      x: -11.5,
      y: 0.9,
      z: 8.35,
      prompt: 'Взять ключ-карту КПП',
      title: 'Ключ-карта охраны',
    },
    {
      id: 'note_kpp',
      kind: 'note',
      x: -12.35,
      y: 0.9,
      z: 8.5,
      prompt: 'Читать запись смены',
      title: 'ЖУРНАЛ КПП · 01:47',
      text: '«Группа без знаков зашла с севера. Замкнули ворота цеха №2, обесточили линию и поставили глушилку у контейнеров. Карта у меня под столом — рубильник в восточной будке.»',
    },
    {
      id: 'radio_kpp',
      kind: 'radio',
      x: -13.15,
      y: 0.89,
      z: 8.15,
      prompt: 'Прослушать рацию',
      title: 'ПЕРЕХВАТ · КАНАЛ 4',
      text: '«…Ликвидатору: связь забита помехой с западного двора. Подними питание на трансформаторной и уходи в цех №2 — наёмники уже готовят заслон у рампы.»',
    },
    {
      id: 'jammer_west',
      kind: 'jammer',
      x: -19.5,
      y: 0,
      z: 0.2,
      prompt: 'Отключить глушилку (доп. цель)',
      title: 'Глушилка связи',
    },
    {
      id: 'breaker_east',
      kind: 'breaker',
      x: 24.55,
      y: 1.38,
      z: 0.0,
      rotationY: -Math.PI / 2,
      prompt: 'Включить питание ворот',
      title: 'Главный рубильник',
    },
    {
      id: 'exit_keypad',
      kind: 'exit_gate',
      x: 3.45,
      y: 1.38,
      z: -23.15,
      prompt: 'Открыть ворота Цеха №2',
      title: 'Терминал ворот',
    },
    // Supplies
    { id: 'ammo_sg_kpp', kind: 'ammo_shotgun', x: -12.8, y: 0.08, z: 13.7, prompt: 'Патроны 12К (+8)', amount: 8 },
    { id: 'med_kpp', kind: 'medkit', x: -6.2, y: 0.08, z: 8.0, prompt: 'Аптечка (+45 HP)', amount: 45 },
    { id: 'ammo_pm_mid', kind: 'ammo_pistol', x: 1.8, y: 0.0, z: -2.6, prompt: 'Патроны 9×18 (+16)', amount: 16 },
    { id: 'ammo_sg_trans', kind: 'ammo_shotgun', x: 16.5, y: 0.08, z: 4.6, prompt: 'Патроны 12К (+10)', amount: 10 },
    { id: 'med_trans', kind: 'medkit', x: 23.6, y: 0.08, z: -4.8, prompt: 'Аптечка (+45 HP)', amount: 45 },
    { id: 'ammo_sg_north', kind: 'ammo_shotgun', x: -6.8, y: 0.08, z: -18.5, prompt: 'Патроны 12К (+8)', amount: 8 },
  ],
  enemies: [
    // Initial tactical defenders across yard (spawn lane stays safe until player advances!)
    {
      id: 'guard_south',
      kind: 'guard',
      x: 11.2,
      y: 0,
      z: 9.8,
      yaw: 0.4,
      patrol: [{ x: 11.2, z: 9.8 }, { x: 11.2, z: 4.5 }, { x: 6.2, z: 8.2 }],
    },
    { id: 'guard_kpp_entry', kind: 'guard', x: -2.2, y: 0, z: 8.2, yaw: 1.2 },
    { id: 'guard_kpp_inside', kind: 'guard', x: -11.9, y: 0.08, z: 12.1, yaw: -1.5 }, // behind drywall for wallbang!
    {
      id: 'guard_west',
      kind: 'guard',
      x: -16.8,
      y: 0,
      z: 3.4,
      yaw: 0,
      patrol: [{ x: -16.8, z: 3.4 }, { x: -16.8, z: -0.2 }],
    },
    { id: 'rifle_mid', kind: 'rifleman', x: -5.2, y: 0, z: -2.8, yaw: 0.1 },
    { id: 'rifle_east_flank', kind: 'rifleman', x: 11.5, y: 0, z: -7.5, yaw: -0.3 },
    { id: 'breacher_trans_outer', kind: 'breacher', x: 13.0, y: 0, z: 0.1, yaw: Math.PI / 2 },
    { id: 'breacher_trans_inner', kind: 'breacher', x: 21.0, y: 0.08, z: 1.8, yaw: Math.PI / 2 },
    { id: 'guard_north', kind: 'guard', x: -4.2, y: 0.08, z: -19.2, yaw: 0 },
    // Reinforcement wave spawned when breaker powers the north gate
    { id: 'reinf_rifle_e', kind: 'rifleman', x: 6.2, y: 0.08, z: -20.5, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'reinf_guard_w', kind: 'guard', x: -5.8, y: 0.08, z: -20.5, yaw: 0, wave: 'breaker_reinforce' },
    { id: 'reinf_breacher_c', kind: 'breacher', x: 0, y: 0.08, z: -18.2, yaw: 0, wave: 'breaker_reinforce' },
  ],
  lamps: [
    // Floodlights across the rainy yard (cold blue-white & warm sodium amber)
    { x: -1.5, y: 7.4, z: 16.5, color: 0xffb366, intensity: 16, distance: 26, kind: 'flood' },
    { x: 12.2, y: 7.4, z: 11.2, color: 0xffa652, intensity: 15, distance: 26, kind: 'flood', flicker: true },
    { x: -14.5, y: 7.4, z: -1.0, color: 0x8bb8e8, intensity: 16, distance: 26, kind: 'flood' },
    { x: 10.5, y: 7.4, z: -6.5, color: 0xffb366, intensity: 14, distance: 24, kind: 'flood' },
    // Extra bright lights powered on by transformer breaker
    { x: 0, y: 4.35, z: -19.5, color: 0xc2e2ff, intensity: 22, distance: 28, kind: 'fluorescent', poweredByBreaker: true },
    { x: 18.0, y: 7.4, z: -12.5, color: 0xffb866, intensity: 18, distance: 26, kind: 'flood', poweredByBreaker: true },
    // KPP interior warm flickering fluorescent
    { x: -9.0, y: 3.12, z: 11.0, color: 0xf4de9a, intensity: 12, distance: 14, kind: 'fluorescent', flicker: true },
    // Transformer interior amber strobe/bulb
    { x: 20.2, y: 3.3, z: 0.5, color: 0xff943d, intensity: 13, distance: 14, kind: 'bulb', flicker: true },
    // Red warning beacon above north exit gate (always lit)
    { x: 0, y: 4.5, z: -23.0, color: 0xff3b2d, intensity: 10, distance: 12, kind: 'beacon', flicker: false },
    // Loading dock dim cold fluorescent (always lit)
    { x: -5.2, y: 4.35, z: -20.5, color: 0x9ec0e6, intensity: 10, distance: 16, kind: 'fluorescent', flicker: true },
  ],
};
