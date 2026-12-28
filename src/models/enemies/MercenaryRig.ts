import * as THREE from 'three';

export type MercenaryKind =
  | 'guard'
  | 'breacher'
  | 'rifleman'
  | 'heavy'
  | 'raider_scav'
  | 'raider_gunner'
  | 'raider_heavy'
  | 'companion_scout'
  | 'companion_medic'
  | 'companion_sapper'
  | 'companion_sniper'
  | 'companion_heavy';

export interface MercenaryPalette {
  jacket: string;
  pants: string;
  vest: string;
  armor: string;
  accent: string;
  pouch: string;
  helmet: string;
  glow: string;
  stripe: string;
}

/**
 * Distinct high-contrast post-apocalyptic faction palettes:
 * - Raiders / Marauders: rust-leather, oil-stained denim, red scavenger stripes, amber/red visors
 * - Refuge Companions: bright tactical cyan/emerald/amber armbands so allies are 100% readable in combat
 */
export const MERCENARY_PALETTES: Record<MercenaryKind, MercenaryPalette> = {
  raider_scav: {
    jacket: '#6e452d',
    pants: '#2b2d34',
    vest: '#44352a',
    armor: '#36322f',
    accent: '#d95b38',
    pouch: '#573c28',
    helmet: '#45352b',
    glow: '#ff8a4c',
    stripe: '#e05338',
  },
  raider_gunner: {
    jacket: '#52342c',
    pants: '#24292e',
    vest: '#3c3932',
    armor: '#2e3338',
    accent: '#c93830',
    pouch: '#5a4431',
    helmet: '#3a302c',
    glow: '#ff4238',
    stripe: '#d9382e',
  },
  raider_heavy: {
    jacket: '#3d3932',
    pants: '#222428',
    vest: '#4d4130',
    armor: '#4a4e54',
    accent: '#ff7b24',
    pouch: '#5d4a30',
    helmet: '#3d3e42',
    glow: '#ff9024',
    stripe: '#ff7722',
  },
  companion_scout: {
    jacket: '#355666',
    pants: '#26343d',
    vest: '#2b404c',
    armor: '#394854',
    accent: '#4fe3ff',
    pouch: '#3f515c',
    helmet: '#2e4552',
    glow: '#4fe3ff',
    stripe: '#4fe3ff',
  },
  companion_medic: {
    jacket: '#2d5c48',
    pants: '#22362d',
    vest: '#304d40',
    armor: '#354840',
    accent: '#66ff99',
    pouch: '#4a6b58',
    helmet: '#2f5443',
    glow: '#66ff99',
    stripe: '#66ff99',
  },
  companion_sapper: {
    jacket: '#5e5034',
    pants: '#282d33',
    vest: '#3d3a30',
    armor: '#484d54',
    accent: '#e69d3c',
    pouch: '#665336',
    helmet: '#474233',
    glow: '#ffbd4a',
    stripe: '#e69d3c',
  },
  companion_sniper: {
    jacket: '#2e4038',
    pants: '#1d2622',
    vest: '#2a332f',
    armor: '#303b36',
    accent: '#a98cff',
    pouch: '#3e4742',
    helmet: '#2a3832',
    glow: '#b49cff',
    stripe: '#a98cff',
  },
  companion_heavy: {
    jacket: '#3d4f38',
    pants: '#242b23',
    vest: '#333b30',
    armor: '#475059',
    accent: '#5ce6ff',
    pouch: '#4d5742',
    helmet: '#3a4538',
    glow: '#5ce6ff',
    stripe: '#5ce6ff',
  },
  // Legacy aliases remapped cleanly to marauder scavenger looks
  guard: {
    jacket: '#6e452d',
    pants: '#2b2d34',
    vest: '#44352a',
    armor: '#36322f',
    accent: '#d95b38',
    pouch: '#573c28',
    helmet: '#45352b',
    glow: '#ff8a4c',
    stripe: '#e05338',
  },
  rifleman: {
    jacket: '#52342c',
    pants: '#24292e',
    vest: '#3c3932',
    armor: '#2e3338',
    accent: '#c93830',
    pouch: '#5a4431',
    helmet: '#3a302c',
    glow: '#ff4238',
    stripe: '#d9382e',
  },
  breacher: {
    jacket: '#6b2c2a',
    pants: '#252830',
    vest: '#2c2f36',
    armor: '#40454e',
    accent: '#ff7048',
    pouch: '#4a3028',
    helmet: '#32353d',
    glow: '#ff3b30',
    stripe: '#ff643c',
  },
  heavy: {
    jacket: '#3d3932',
    pants: '#222428',
    vest: '#4d4130',
    armor: '#4a4e54',
    accent: '#ff7b24',
    pouch: '#5d4a30',
    helmet: '#3d3e42',
    glow: '#ff9024',
    stripe: '#ff7722',
  },
};

export interface MercenaryRigParts {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  headPivot: THREE.Group;
  legL: THREE.Group;
  kneeL: THREE.Group;
  legR: THREE.Group;
  kneeR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  weaponPivot: THREE.Group;
  muzzlePoint: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  eyeGlowMat: THREE.MeshBasicMaterial;
  coatMat: THREE.MeshStandardMaterial;
  armorHex: string;
  helmetHex: string;
  pantsHex: string;
  stumps: {
    head: THREE.Group;
    armL: THREE.Group;
    armR: THREE.Group;
    legL: THREE.Group;
    legR: THREE.Group;
  };
  coneMesh?: THREE.Mesh;
  telegraphMat?: THREE.MeshBasicMaterial;
}

interface SharedMercGeos {
  thighGeo: THREE.CylinderGeometry;
  shinGeo: THREE.CylinderGeometry;
  kneeGeo: THREE.BoxGeometry;
  bootUpperGeo: THREE.BoxGeometry;
  bootToeGeo: THREE.CylinderGeometry;
  bootSoleGeo: THREE.BoxGeometry;
  holsterGeo: THREE.BoxGeometry;
  pelvisGeo: THREE.BoxGeometry;
  beltGeo: THREE.BoxGeometry;
  buckleGeo: THREE.BoxGeometry;
  canteenGeo: THREE.CylinderGeometry;
  torsoGeo: THREE.BoxGeometry;
  vestGeo: THREE.BoxGeometry;
  plateGeo: THREE.BoxGeometry;
  strapGeo: THREE.BoxGeometry;
  pouchGeo: THREE.BoxGeometry;
  stripeGeo: THREE.BoxGeometry;
  patchGeo: THREE.BoxGeometry;
  shellGeo: THREE.CylinderGeometry;
  packGeo: THREE.BoxGeometry;
  antennaGeo: THREE.CylinderGeometry;
  shoulderBarGeo: THREE.BoxGeometry;
  pauldronGeo: THREE.BoxGeometry;
  collarGeo: THREE.CylinderGeometry;
  neckGeo: THREE.CylinderGeometry;
  headGeo: THREE.SphereGeometry;
  jawGeo: THREE.BoxGeometry;
  browGeo: THREE.BoxGeometry;
  cheekGeo: THREE.SphereGeometry;
  noseGeo: THREE.ConeGeometry;
  earGeo: THREE.BoxGeometry;
  socketGeo: THREE.SphereGeometry;
  scleraGeo: THREE.SphereGeometry;
  irisGeo: THREE.CircleGeometry;
  pupilGeo: THREE.CircleGeometry;
  eyebrowGeo: THREE.BoxGeometry;
  mouthGeo: THREE.BoxGeometry;
  stumpCapGeo: THREE.CylinderGeometry;
  stumpBoneGeo: THREE.CylinderGeometry;
  maskGeo: THREE.CylinderGeometry;
  helmetDomeGeo: THREE.SphereGeometry;
  helmetRimGeo: THREE.CylinderGeometry;
  helmetRailGeo: THREE.BoxGeometry;
  nvgMountGeo: THREE.BoxGeometry;
  nvgTubeGeo: THREE.CylinderGeometry;
  nvgLensGeo: THREE.CircleGeometry;
  heavyVisorGeo: THREE.BoxGeometry;
  lampGeo: THREE.BoxGeometry;
  armGeo: THREE.CylinderGeometry;
  elbowGeo: THREE.SphereGeometry;
  forearmGeo: THREE.CylinderGeometry;
  handGeo: THREE.BoxGeometry;
  gunRecGeo: THREE.BoxGeometry;
  gunBarrelGeo: THREE.CylinderGeometry;
  gunMagGeo: THREE.BoxGeometry;
  gunStockGeo: THREE.BoxGeometry;
  gunOpticGeo: THREE.BoxGeometry;
  lmgBoxGeo: THREE.BoxGeometry;
  shadowGeo: THREE.PlaneGeometry;
  flashGeo: THREE.PlaneGeometry;
  coneGuardGeo: THREE.ConeGeometry;
  coneHeavyGeo: THREE.ConeGeometry;
  telegraphGeo: THREE.BoxGeometry;
  chemlightGeo: THREE.CylinderGeometry;
  bootMat: THREE.MeshStandardMaterial;
  soleMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  socketMat: THREE.MeshStandardMaterial;
  scleraMat: THREE.MeshBasicMaterial;
  irisMat: THREE.MeshBasicMaterial;
  pupilMat: THREE.MeshBasicMaterial;
  hairMat: THREE.MeshStandardMaterial;
  stumpGoreMat: THREE.MeshStandardMaterial;
  stumpBoneMat: THREE.MeshStandardMaterial;
  maskMat: THREE.MeshStandardMaterial;
  gloveMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  shellMat: THREE.MeshStandardMaterial;
  chemlightMat: THREE.MeshBasicMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  beamTex: THREE.CanvasTexture;
}

let cachedMerc: SharedMercGeos | null = null;

function createBeamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(200,225,255,0.48)');
  g.addColorStop(0.4, 'rgba(180,210,245,0.18)');
  g.addColorStop(1, 'rgba(180,210,245,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.6)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.26)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function getSharedMercAssets(): SharedMercGeos {
  if (cachedMerc) return cachedMerc;

  const coneGuardGeo = new THREE.ConeGeometry(0.95, 4.8, 10, 1, true);
  coneGuardGeo.translate(0, -2.4, 0);
  coneGuardGeo.rotateX(Math.PI / 2);

  const coneHeavyGeo = new THREE.ConeGeometry(1.15, 5.2, 10, 1, true);
  coneHeavyGeo.translate(0, -2.6, 0);
  coneHeavyGeo.rotateX(Math.PI / 2);

  const bootToeGeo = new THREE.CylinderGeometry(0.084, 0.09, 0.13, 8);
  bootToeGeo.rotateX(Math.PI / 2);

  const armGeo = new THREE.CylinderGeometry(0.064, 0.056, 0.32, 8);
  armGeo.rotateX(Math.PI / 2);

  const forearmGeo = new THREE.CylinderGeometry(0.055, 0.044, 0.28, 8);
  forearmGeo.rotateX(Math.PI / 2);

  const gunBarrelGeo = new THREE.CylinderGeometry(0.015, 0.017, 0.44, 7);
  gunBarrelGeo.rotateX(Math.PI / 2);

  const nvgTubeGeo = new THREE.CylinderGeometry(0.023, 0.021, 0.08, 8);
  nvgTubeGeo.rotateX(Math.PI / 2);

  const shadowGeo = new THREE.PlaneGeometry(1.22, 1.22);
  shadowGeo.rotateX(-Math.PI / 2);

  const shellGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.068, 6);

  const noseGeo = new THREE.ConeGeometry(0.022, 0.056, 6);
  noseGeo.rotateX(-Math.PI * 0.44);

  cachedMerc = {
    thighGeo: new THREE.CylinderGeometry(0.098, 0.082, 0.4, 8),
    shinGeo: new THREE.CylinderGeometry(0.08, 0.068, 0.38, 8),
    kneeGeo: new THREE.BoxGeometry(0.156, 0.138, 0.082),
    bootUpperGeo: new THREE.BoxGeometry(0.162, 0.128, 0.185),
    bootToeGeo,
    bootSoleGeo: new THREE.BoxGeometry(0.174, 0.046, 0.3),
    holsterGeo: new THREE.BoxGeometry(0.085, 0.195, 0.125),
    pelvisGeo: new THREE.BoxGeometry(0.42, 0.145, 0.255),
    beltGeo: new THREE.BoxGeometry(0.465, 0.072, 0.3),
    buckleGeo: new THREE.BoxGeometry(0.096, 0.076, 0.042),
    canteenGeo: new THREE.CylinderGeometry(0.055, 0.05, 0.16, 7),
    torsoGeo: new THREE.BoxGeometry(0.45, 0.56, 0.26),
    vestGeo: new THREE.BoxGeometry(0.49, 0.43, 0.32),
    plateGeo: new THREE.BoxGeometry(0.35, 0.34, 0.062),
    strapGeo: new THREE.BoxGeometry(0.096, 0.16, 0.325),
    pouchGeo: new THREE.BoxGeometry(0.094, 0.15, 0.08),
    stripeGeo: new THREE.BoxGeometry(0.44, 0.048, 0.345),
    patchGeo: new THREE.BoxGeometry(0.025, 0.085, 0.1),
    shellGeo,
    packGeo: new THREE.BoxGeometry(0.32, 0.35, 0.15),
    antennaGeo: new THREE.CylinderGeometry(0.008, 0.011, 0.54, 5),
    shoulderBarGeo: new THREE.BoxGeometry(0.64, 0.165, 0.26),
    pauldronGeo: new THREE.BoxGeometry(0.18, 0.23, 0.27),
    collarGeo: new THREE.CylinderGeometry(0.18, 0.22, 0.12, 10),
    neckGeo: new THREE.CylinderGeometry(0.084, 0.098, 0.14, 8),
    headGeo: new THREE.SphereGeometry(0.132, 12, 10),
    jawGeo: new THREE.BoxGeometry(0.148, 0.092, 0.142),
    browGeo: new THREE.BoxGeometry(0.165, 0.032, 0.056),
    cheekGeo: new THREE.SphereGeometry(0.042, 8, 6),
    noseGeo,
    earGeo: new THREE.BoxGeometry(0.024, 0.058, 0.036),
    socketGeo: new THREE.SphereGeometry(0.028, 8, 6),
    scleraGeo: new THREE.SphereGeometry(0.021, 9, 7),
    irisGeo: new THREE.CircleGeometry(0.0115, 10),
    pupilGeo: new THREE.CircleGeometry(0.0058, 8),
    eyebrowGeo: new THREE.BoxGeometry(0.046, 0.014, 0.018),
    mouthGeo: new THREE.BoxGeometry(0.056, 0.014, 0.018),
    stumpCapGeo: new THREE.CylinderGeometry(0.072, 0.082, 0.05, 8),
    stumpBoneGeo: new THREE.CylinderGeometry(0.024, 0.024, 0.062, 7),
    maskGeo: new THREE.CylinderGeometry(0.128, 0.12, 0.082, 10),
    helmetDomeGeo: new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    helmetRimGeo: new THREE.CylinderGeometry(0.16, 0.166, 0.032, 12),
    helmetRailGeo: new THREE.BoxGeometry(0.028, 0.046, 0.165),
    nvgMountGeo: new THREE.BoxGeometry(0.072, 0.058, 0.042),
    nvgTubeGeo,
    nvgLensGeo: new THREE.CircleGeometry(0.017, 8),
    heavyVisorGeo: new THREE.BoxGeometry(0.28, 0.062, 0.048),
    lampGeo: new THREE.BoxGeometry(0.145, 0.032, 0.034),
    armGeo,
    elbowGeo: new THREE.SphereGeometry(0.066, 7, 6),
    forearmGeo,
    handGeo: new THREE.BoxGeometry(0.084, 0.078, 0.098),
    gunRecGeo: new THREE.BoxGeometry(0.064, 0.09, 0.35),
    gunBarrelGeo,
    gunMagGeo: new THREE.BoxGeometry(0.04, 0.155, 0.062),
    gunStockGeo: new THREE.BoxGeometry(0.05, 0.095, 0.23),
    gunOpticGeo: new THREE.BoxGeometry(0.044, 0.046, 0.082),
    lmgBoxGeo: new THREE.BoxGeometry(0.13, 0.165, 0.19),
    shadowGeo,
    flashGeo: new THREE.PlaneGeometry(0.46, 0.46),
    coneGuardGeo,
    coneHeavyGeo,
    telegraphGeo: new THREE.BoxGeometry(0.028, 0.028, 8.2),
    chemlightGeo: new THREE.CylinderGeometry(0.013, 0.013, 0.115, 5),
    bootMat: new THREE.MeshStandardMaterial({ color: '#1b1a18', roughness: 0.56, metalness: 0.22 }),
    soleMat: new THREE.MeshStandardMaterial({ color: '#0f1012', roughness: 0.92 }),
    metalMat: new THREE.MeshStandardMaterial({ color: '#586470', roughness: 0.26, metalness: 0.88 }),
    skinMat: new THREE.MeshStandardMaterial({ color: '#c49674', roughness: 0.72, metalness: 0.04 }),
    socketMat: new THREE.MeshStandardMaterial({ color: '#78523d', roughness: 0.85 }),
    scleraMat: new THREE.MeshBasicMaterial({ color: '#f3f2ee' }),
    irisMat: new THREE.MeshBasicMaterial({ color: '#3b6878' }),
    pupilMat: new THREE.MeshBasicMaterial({ color: '#0b0c0e' }),
    hairMat: new THREE.MeshStandardMaterial({ color: '#241d18', roughness: 0.9 }),
    stumpGoreMat: new THREE.MeshStandardMaterial({ color: '#7c1412', roughness: 0.36, metalness: 0.12 }),
    stumpBoneMat: new THREE.MeshStandardMaterial({ color: '#e6dcc5', roughness: 0.55 }),
    maskMat: new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.86 }),
    gloveMat: new THREE.MeshStandardMaterial({ color: '#1a1d21', roughness: 0.58, metalness: 0.22 }),
    woodMat: new THREE.MeshStandardMaterial({ color: '#784624', roughness: 0.6, metalness: 0.08 }),
    shellMat: new THREE.MeshStandardMaterial({ color: '#b8251e', roughness: 0.4, metalness: 0.22 }),
    chemlightMat: new THREE.MeshBasicMaterial({ color: '#42ff8a' }),
    shadowMat: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.88,
    }),
    beamTex: createBeamTexture(),
  };
  return cachedMerc;
}

/** Cache per-class material bundles so 20+ mercenaries share materials effortlessly */
const classMatsCache = new Map<MercenaryKind, {
  pantsMat: THREE.MeshStandardMaterial;
  vestMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshStandardMaterial;
  pouchMat: THREE.MeshStandardMaterial;
  helmetMat: THREE.MeshStandardMaterial;
  stripeMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  nvgGlowMat: THREE.MeshBasicMaterial;
}>();

function getClassMats(kind: MercenaryKind) {
  const cached = classMatsCache.get(kind);
  if (cached) return cached;
  const p = MERCENARY_PALETTES[kind];
  const bundle = {
    pantsMat: new THREE.MeshStandardMaterial({ color: p.pants, roughness: 0.86, metalness: 0.06 }),
    vestMat: new THREE.MeshStandardMaterial({ color: p.vest, roughness: 0.72, metalness: 0.22 }),
    armorMat: new THREE.MeshStandardMaterial({ color: p.armor, roughness: 0.42, metalness: 0.58 }),
    pouchMat: new THREE.MeshStandardMaterial({ color: p.pouch, roughness: 0.82, metalness: 0.08 }),
    helmetMat: new THREE.MeshStandardMaterial({ color: p.helmet, roughness: 0.48, metalness: 0.4 }),
    stripeMat: new THREE.MeshStandardMaterial({
      color: p.stripe,
      roughness: 0.45,
      metalness: 0.15,
      emissive: p.stripe,
      emissiveIntensity: kind === 'heavy' || kind === 'guard' ? 0.22 : 0.08,
    }),
    accentMat: new THREE.MeshStandardMaterial({ color: p.accent, roughness: 0.52, metalness: 0.28 }),
    nvgGlowMat: new THREE.MeshBasicMaterial({ color: '#4cff85' }),
  };
  classMatsCache.set(kind, bundle);
  return bundle;
}

export function buildMercenaryRig(kind: MercenaryKind): MercenaryRigParts {
  const a = getSharedMercAssets();
  const cm = getClassMats(kind);
  const p = MERCENARY_PALETTES[kind];

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Per-instance coat mat for hit flash emissive pulse
  const coatMat = new THREE.MeshStandardMaterial({
    color: p.jacket,
    roughness: kind === 'heavy' ? 0.65 : 0.8,
    metalness: kind === 'heavy' ? 0.28 : 0.12,
  });
  coatMat.emissive.setHex(0x6e1818);
  coatMat.emissiveIntensity = 0;

  // Ground contact shadow
  const shadow = new THREE.Mesh(a.shadowGeo, a.shadowMat);
  shadow.position.y = 0.025;
  root.add(shadow);

  const bulk =
    kind === 'heavy' || kind === 'raider_heavy' || kind === 'companion_heavy'
      ? 1.26
      : kind === 'breacher'
      ? 1.14
      : 1.0;
  const hScale = kind === 'heavy' || kind === 'raider_heavy' || kind === 'companion_heavy' ? 1.08 : 1.0;
  bodyPivot.scale.set(1, hScale, 1);

  const isHeavyClass = kind === 'heavy' || kind === 'raider_heavy' || kind === 'companion_heavy';
  const isRifleClass = kind === 'rifleman' || kind === 'raider_gunner' || kind === 'companion_sapper' || kind === 'companion_sniper';
  const isLightClass = kind === 'guard' || kind === 'raider_scav' || kind === 'companion_scout' || kind === 'companion_medic';

  const makeStump = (scale = 1.0): THREE.Group => {
    const sg = new THREE.Group();
    const gore = new THREE.Mesh(a.stumpCapGeo, a.stumpGoreMat);
    const bone = new THREE.Mesh(a.stumpBoneGeo, a.stumpBoneMat);
    sg.add(gore, bone);
    sg.scale.setScalar(scale);
    sg.visible = false;
    return sg;
  };

  const buildLeg = (isRight: boolean) => {
    const hip = new THREE.Group();
    hip.position.set((isRight ? 0.132 : -0.132) * bulk, 0.78, 0);

    const thigh = new THREE.Mesh(a.thighGeo, cm.pantsMat);
    thigh.position.set(0, -0.18, 0);
    hip.add(thigh);

    if (isRight) {
      const holster = new THREE.Mesh(a.holsterGeo, a.bootMat);
      holster.position.set(0.11, -0.19, 0);
      hip.add(holster);
    } else {
      const legPouch = new THREE.Mesh(a.pouchGeo, cm.pouchMat);
      legPouch.position.set(-0.105, -0.19, 0);
      hip.add(legPouch);
    }

    const legStump = makeStump(0.88 * bulk);
    legStump.position.set(0, -0.36, 0);
    hip.add(legStump);

    const knee = new THREE.Group();
    knee.position.set(0, -0.37, 0);
    const kneePad = new THREE.Mesh(a.kneeGeo, cm.armorMat);
    kneePad.position.set(0, 0, -0.075);
    knee.add(kneePad);

    const shin = new THREE.Mesh(a.shinGeo, cm.pantsMat);
    shin.position.set(0, -0.19, 0);
    knee.add(shin);

    const bootUpper = new THREE.Mesh(a.bootUpperGeo, a.bootMat);
    bootUpper.position.set(0, -0.34, -0.015);
    const bootToe = new THREE.Mesh(a.bootToeGeo, a.bootMat);
    bootToe.position.set(0, -0.36, -0.125);
    const bootSole = new THREE.Mesh(a.bootSoleGeo, a.soleMat);
    bootSole.position.set(0, -0.39, -0.05);
    knee.add(bootUpper, bootToe, bootSole);

    hip.add(knee);
    return { hip, knee, legStump };
  };

  const legLParts = buildLeg(false);
  const legRParts = buildLeg(true);
  bodyPivot.add(legLParts.hip, legRParts.hip);

  // Pelvis hierarchy
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.81, 0);
  bodyPivot.add(pelvis);

  const pelvisMesh = new THREE.Mesh(a.pelvisGeo, cm.pantsMat);
  pelvisMesh.scale.set(bulk, 1, bulk);
  pelvis.add(pelvisMesh);

  const belt = new THREE.Mesh(a.beltGeo, a.bootMat);
  belt.scale.set(bulk, 1, bulk);
  belt.position.set(0, 0.05, 0);
  const buckle = new THREE.Mesh(a.buckleGeo, cm.accentMat);
  buckle.position.set(0, 0.05, -0.15 * bulk);
  const canteen = new THREE.Mesh(a.canteenGeo, cm.pouchMat);
  canteen.position.set(-0.245 * bulk, 0.02, 0.04);
  pelvis.add(belt, buckle, canteen);

  // Spine / Torso bone
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const torso = new THREE.Mesh(a.torsoGeo, coatMat);
  torso.scale.set(bulk, 1, bulk);
  torso.position.set(0, 0.23, 0);
  spine.add(torso);

  const vest = new THREE.Mesh(a.vestGeo, cm.vestMat);
  vest.scale.set(bulk, isHeavyClass ? 1.12 : 1, bulk);
  vest.position.set(0, 0.24, 0);
  spine.add(vest);

  // High-contrast chest/back tactical identification stripe
  const stripe = new THREE.Mesh(a.stripeGeo, cm.stripeMat);
  stripe.scale.set(bulk, 1, bulk);
  stripe.position.set(0, 0.31, 0);
  spine.add(stripe);

  const frontPlate = new THREE.Mesh(a.plateGeo, cm.armorMat);
  frontPlate.scale.set(bulk, 1, 1);
  frontPlate.position.set(0, 0.26, -0.148 * bulk);
  const backPlate = new THREE.Mesh(a.plateGeo, cm.armorMat);
  backPlate.scale.set(bulk, 1, 1);
  backPlate.position.set(0, 0.26, 0.148 * bulk);
  spine.add(frontPlate, backPlate);

  for (const s of [-1, 1]) {
    const strap = new THREE.Mesh(a.strapGeo, cm.armorMat);
    strap.position.set(s * 0.142 * bulk, 0.43, 0);
    spine.add(strap);
  }

  for (let i = -1; i <= 1; i++) {
    const pouch = new THREE.Mesh(a.pouchGeo, cm.pouchMat);
    pouch.position.set(i * 0.118 * bulk, 0.1, -0.185 * bulk);
    spine.add(pouch);
  }

  if (kind === 'breacher' || kind === 'companion_medic') {
    for (let i = 0; i < 4; i++) {
      const sh = new THREE.Mesh(a.shellGeo, a.shellMat);
      sh.rotation.z = Math.PI * 0.42;
      sh.position.set(-0.08 + i * 0.055, 0.38 - i * 0.015, -0.188 * bulk);
      spine.add(sh);
    }
  }

  if (isRifleClass || isHeavyClass) {
    const chem = new THREE.Mesh(a.chemlightGeo, a.chemlightMat);
    chem.rotation.z = 0.26;
    chem.position.set(0.185 * bulk, 0.35, -0.185 * bulk);
    spine.add(chem);
  }

  const pack = new THREE.Mesh(a.packGeo, isHeavyClass ? cm.armorMat : cm.pouchMat);
  pack.scale.set(bulk, isHeavyClass ? 1.24 : 1, 1);
  pack.position.set(0, 0.27, 0.205 * bulk);
  spine.add(pack);

  if (isRifleClass || isHeavyClass || kind.startsWith('companion_')) {
    const ant = new THREE.Mesh(a.antennaGeo, a.metalMat);
    ant.position.set(-0.125 * bulk, 0.62, 0.22 * bulk);
    spine.add(ant);
  }

  const shoulders = new THREE.Mesh(a.shoulderBarGeo, coatMat);
  shoulders.scale.set(bulk, 1, bulk);
  shoulders.position.set(0, 0.45, 0);
  spine.add(shoulders);

  for (const s of [-1, 1]) {
    const patch = new THREE.Mesh(a.patchGeo, cm.accentMat);
    patch.position.set(s * 0.32 * bulk, 0.45, 0);
    spine.add(patch);
  }

  if (isHeavyClass || kind === 'breacher') {
    const padL = new THREE.Mesh(a.pauldronGeo, isHeavyClass ? cm.stripeMat : cm.armorMat);
    padL.position.set(-0.345 * bulk, 0.43, 0);
    const padR = new THREE.Mesh(a.pauldronGeo, isHeavyClass ? cm.stripeMat : cm.armorMat);
    padR.position.set(0.345 * bulk, 0.43, 0);
    spine.add(padL, padR);
  }
  if (isHeavyClass) {
    const collar = new THREE.Mesh(a.collarGeo, cm.armorMat);
    collar.position.set(0, 0.56, 0);
    spine.add(collar);
  }

  const headStump = makeStump(0.95);
  headStump.position.set(0, 0.56, 0);
  const armLStump = makeStump(0.8);
  armLStump.rotation.z = Math.PI / 2;
  armLStump.position.set(-0.28 * bulk, 0.44, 0);
  const armRStump = makeStump(0.8);
  armRStump.rotation.z = -Math.PI / 2;
  armRStump.position.set(0.28 * bulk, 0.44, 0);
  spine.add(headStump, armLStump, armRStump);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0);
  spine.add(headPivot);

  const neck = new THREE.Mesh(a.neckGeo, a.skinMat);
  const gaiter = new THREE.Mesh(a.collarGeo, a.maskMat);
  gaiter.scale.set(0.66, 0.52, 0.66);
  gaiter.position.set(0, 0.018, 0);

  const head = new THREE.Mesh(a.headGeo, a.skinMat);
  head.scale.set(0.94, 1.06, 1.02);
  head.position.set(0, 0.132, 0);
  const jaw = new THREE.Mesh(a.jawGeo, a.skinMat);
  jaw.position.set(0, 0.068, -0.025);
  const brow = new THREE.Mesh(a.browGeo, a.skinMat);
  brow.position.set(0, 0.172, -0.108);
  const nose = new THREE.Mesh(a.noseGeo, a.skinMat);
  nose.position.set(0, 0.125, -0.136);
  headPivot.add(neck, gaiter, head, jaw, brow, nose);

  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(a.cheekGeo, a.skinMat);
    cheek.position.set(s * 0.058, 0.11, -0.1);
    const ear = new THREE.Mesh(a.earGeo, a.skinMat);
    ear.position.set(s * 0.126, 0.128, 0.008);
    const socket = new THREE.Mesh(a.socketGeo, a.socketMat);
    socket.scale.set(1.05, 0.72, 0.65);
    socket.position.set(s * 0.044, 0.146, -0.112);

    const sclera = new THREE.Mesh(a.scleraGeo, a.scleraMat);
    sclera.position.set(s * 0.044, 0.146, -0.118);
    const iris = new THREE.Mesh(a.irisGeo, a.irisMat);
    iris.rotation.y = Math.PI;
    iris.position.set(s * 0.044, 0.146, -0.138);
    const pupil = new THREE.Mesh(a.pupilGeo, a.pupilMat);
    pupil.rotation.y = Math.PI;
    pupil.position.set(s * 0.044, 0.146, -0.14);

    const eyebrow = new THREE.Mesh(a.eyebrowGeo, a.hairMat);
    eyebrow.position.set(s * 0.044, 0.171, -0.13);
    eyebrow.rotation.z = s * -0.14;

    headPivot.add(cheek, ear, socket, sclera, iris, pupil, eyebrow);
  }

  if (isLightClass) {
    const mouth = new THREE.Mesh(a.mouthGeo, a.hairMat);
    mouth.position.set(0, 0.072, -0.108);
    headPivot.add(mouth);
  } else {
    const halfMask = new THREE.Mesh(a.maskGeo, a.maskMat);
    halfMask.position.set(0, 0.068, -0.012);
    headPivot.add(halfMask);
  }

  const dome = new THREE.Mesh(a.helmetDomeGeo, cm.helmetMat);
  dome.scale.set(1.0, isHeavyClass ? 1.08 : 0.96, 1.05);
  dome.position.set(0, 0.178, 0.008);
  const rim = new THREE.Mesh(a.helmetRimGeo, cm.helmetMat);
  rim.position.set(0, 0.184, 0.008);
  headPivot.add(dome, rim);

  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(a.helmetRailGeo, a.bootMat);
    rail.position.set(s * 0.15, 0.195, 0.012);
    const earCup = new THREE.Mesh(a.nvgMountGeo, cm.armorMat);
    earCup.scale.set(0.55, 1.15, 1.15);
    earCup.position.set(s * 0.152, 0.128, 0.012);
    headPivot.add(rail, earCup);
  }
  const micBoom = new THREE.Mesh(a.helmetRailGeo, a.metalMat);
  micBoom.scale.set(0.3, 0.22, 0.78);
  micBoom.position.set(-0.088, 0.076, -0.085);
  micBoom.rotation.y = 0.72;
  headPivot.add(micBoom);

  if (isRifleClass) {
    const mount = new THREE.Mesh(a.nvgMountGeo, cm.armorMat);
    mount.position.set(0, 0.245, -0.158);
    headPivot.add(mount);
    for (const s of [-0.042, 0.042]) {
      const tube = new THREE.Mesh(a.nvgTubeGeo, a.metalMat);
      tube.position.set(s, 0.25, -0.2);
      const lens = new THREE.Mesh(a.nvgLensGeo, cm.nvgGlowMat);
      lens.rotation.y = Math.PI;
      lens.position.set(s, 0.25, -0.242);
      headPivot.add(tube, lens);
    }
  } else if (isLightClass || kind === 'breacher') {
    const goggle = new THREE.Mesh(a.heavyVisorGeo, a.metalMat);
    goggle.scale.set(0.86, 0.75, 0.75);
    goggle.position.set(0, 0.205, -0.152);
    headPivot.add(goggle);
  }

  if (isHeavyClass) {
    const visorBrow = new THREE.Mesh(a.heavyVisorGeo, cm.armorMat);
    visorBrow.scale.set(1.0, 0.85, 1.0);
    visorBrow.position.set(0, 0.195, -0.156);
    headPivot.add(visorBrow);
  }

  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: p.glow });
  const lamp = new THREE.Mesh(a.lampGeo, eyeGlowMat);
  lamp.scale.set(isHeavyClass ? 1.2 : 0.7, 0.8, 1);
  lamp.position.set(0, 0.228, -0.165);
  headPivot.add(lamp);

  let coneMesh: THREE.Mesh | undefined;
  if (isLightClass || isHeavyClass) {
    const coneGeo = isHeavyClass ? a.coneHeavyGeo : a.coneGuardGeo;
    const coneMat = new THREE.MeshBasicMaterial({
      map: a.beamTex,
      color: isHeavyClass ? '#ffd399' : kind.startsWith('companion_') ? '#8af0ff' : '#cfe5ff',
      transparent: true,
      opacity: isHeavyClass ? 0.24 : 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.set(0, isHeavyClass ? 0.35 : 0.73, -0.24);
    spine.add(coneMesh);
  }

  // Weapon pivot & articulated arms
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, 0.31, -0.05);
  spine.add(weaponPivot);

  const armR = new THREE.Group();
  const upperR = new THREE.Mesh(a.armGeo, coatMat);
  upperR.position.set(0.24 * bulk, -0.01, -0.14);
  const elbowR = new THREE.Mesh(a.elbowGeo, cm.armorMat);
  elbowR.position.set(0.225 * bulk, -0.015, -0.26);
  const foreR = new THREE.Mesh(a.forearmGeo, coatMat);
  foreR.position.set(0.21 * bulk, -0.02, -0.36);
  const handR = new THREE.Mesh(a.handGeo, a.gloveMat);
  handR.position.set(0.21 * bulk, -0.025, -0.49);
  armR.add(upperR, elbowR, foreR, handR);

  const armL = new THREE.Group();
  const upperL = new THREE.Mesh(a.armGeo, coatMat);
  upperL.position.set(-0.21 * bulk, -0.04, -0.16);
  upperL.rotation.y = -0.58;
  const elbowL = new THREE.Mesh(a.elbowGeo, cm.armorMat);
  elbowL.position.set(-0.08 * bulk, -0.042, -0.28);
  const foreL = new THREE.Mesh(a.forearmGeo, coatMat);
  foreL.position.set(0.06 * bulk, -0.04, -0.4);
  foreL.rotation.y = -0.68;
  const handL = new THREE.Mesh(a.handGeo, a.gloveMat);
  handL.position.set(0.18 * bulk, -0.032, -0.55);
  armL.add(upperL, elbowL, foreL, handL);

  const gun = new THREE.Group();
  gun.position.set(0.21 * bulk, 0, -0.48);
  gun.add(new THREE.Mesh(a.gunRecGeo, a.metalMat));
  const stock = new THREE.Mesh(a.gunStockGeo, isRifleClass ? a.woodMat : a.bootMat);
  stock.position.set(0, -0.02, 0.24);
  if (kind !== 'guard' && kind !== 'raider_scav') gun.add(stock);
  const barrel = new THREE.Mesh(a.gunBarrelGeo, a.metalMat);
  barrel.scale.set(1, 1, isHeavyClass ? 1.48 : kind === 'guard' ? 0.55 : 1.02);
  barrel.position.set(0, 0.015, isHeavyClass ? -0.39 : kind === 'guard' ? -0.22 : -0.3);
  gun.add(barrel);

  if (isHeavyClass) {
    const box = new THREE.Mesh(a.lmgBoxGeo, cm.pouchMat);
    box.position.set(-0.065, -0.1, -0.06);
    gun.add(box);
  } else if (kind !== 'guard') {
    const mag = new THREE.Mesh(a.gunMagGeo, a.bootMat);
    mag.position.set(0, -0.1, -0.08);
    mag.rotation.x = -0.22;
    gun.add(mag);
  }
  if (isRifleClass || kind === 'breacher') {
    const optic = new THREE.Mesh(a.gunOpticGeo, cm.armorMat);
    optic.position.set(0, 0.068, -0.04);
    gun.add(optic);
  }
  weaponPivot.add(armR, armL, gun);

  const muzzleZ = isHeavyClass ? -1.18 : kind === 'guard' ? -0.79 : -0.97;
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0.21 * bulk, 0.02, muzzleZ);
  weaponPivot.add(muzzlePoint);

  const flashMat = new THREE.MeshBasicMaterial({
    color: kind === 'heavy' ? '#ff9d3b' : '#ffbb55',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(a.flashGeo, flashMat);
  muzzleFlash.position.copy(muzzlePoint.position);
  muzzleFlash.visible = false;
  weaponPivot.add(muzzleFlash);

  let telegraphMat: THREE.MeshBasicMaterial | undefined;
  if (kind === 'breacher' || kind === 'heavy') {
    telegraphMat = new THREE.MeshBasicMaterial({
      color: kind === 'heavy' ? '#ff8b1f' : '#ff2b22',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(a.telegraphGeo, telegraphMat);
    beam.position.set(0.21 * bulk, 0.02, -4.95);
    weaponPivot.add(beam);
  }

  return {
    root,
    bodyPivot,
    pelvis,
    spine,
    headPivot,
    legL: legLParts.hip,
    kneeL: legLParts.knee,
    legR: legRParts.hip,
    kneeR: legRParts.knee,
    armL,
    armR,
    weaponPivot,
    muzzlePoint,
    muzzleFlash,
    eyeGlowMat,
    coatMat,
    armorHex: p.jacket,
    helmetHex: p.helmet,
    pantsHex: p.pants,
    stumps: {
      head: headStump,
      armL: armLStump,
      armR: armRStump,
      legL: legLParts.legStump,
      legR: legRParts.legStump,
    },
    coneMesh,
    telegraphMat,
  };
}
