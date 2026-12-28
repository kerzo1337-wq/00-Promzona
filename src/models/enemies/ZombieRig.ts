import * as THREE from 'three';
import { EnemyKind } from '../../levels/types';
import { MercenaryRigParts } from './MercenaryRig';

export type ZombieKind =
  | 'z_shambler'
  | 'z_walker'
  | 'z_runner'
  | 'z_spitter'
  | 'z_armored'
  | 'z_stalker'
  | 'boss_tyrant'
  | 'boss_goliath'
  | 'boss_brood';

export function isZombieKind(kind: EnemyKind): kind is ZombieKind {
  return kind.startsWith('z_') || kind.startsWith('boss_');
}

export function isBossKind(kind: EnemyKind): boolean {
  return kind === 'boss_tyrant' || kind === 'boss_goliath' || kind === 'boss_brood';
}

interface ZombiePalette {
  skin: string;
  skinDark: string;
  suit: string;
  pants: string;
  glow: string;
  crystal: string;
  scale: number;
}

const ZOMBIE_PALETTES: Record<ZombieKind, ZombiePalette> = {
  z_shambler: {
    skin: '#76806c',
    skinDark: '#474f42',
    suit: '#4b4135',
    pants: '#282c30',
    glow: '#d4ff6a',
    crystal: '#5ab878',
    scale: 1.0,
  },
  z_walker: {
    skin: '#66755b',
    skinDark: '#3c4536',
    suit: '#3c4237',
    pants: '#25292a',
    glow: '#b4ff3e',
    crystal: '#49d988',
    scale: 1.0,
  },
  z_runner: {
    skin: '#7c4c44',
    skinDark: '#4a2620',
    suit: '#502420',
    pants: '#241e23',
    glow: '#ff3428',
    crystal: '#ff5d42',
    scale: 0.96,
  },
  z_spitter: {
    skin: '#49735d',
    skinDark: '#264434',
    suit: '#293e33',
    pants: '#1a2721',
    glow: '#7dff3a',
    crystal: '#84ff4d',
    scale: 1.03,
  },
  z_armored: {
    skin: '#5a6358',
    skinDark: '#343a32',
    suit: '#52462d',
    pants: '#2a2b2e',
    glow: '#ffb032',
    crystal: '#ffaa32',
    scale: 1.15,
  },
  z_stalker: {
    skin: '#3d4753',
    skinDark: '#1f262e',
    suit: '#1c2028',
    pants: '#13161b',
    glow: '#42e8ff',
    crystal: '#44ddff',
    scale: 1.06,
  },
  boss_tyrant: {
    skin: '#5e646d',
    skinDark: '#2c3037',
    suit: '#1c2228',
    pants: '#14171c',
    glow: '#ff2b2b',
    crystal: '#ff3c24',
    scale: 1.98,
  },
  boss_goliath: {
    skin: '#493f4f',
    skinDark: '#2a2130',
    suit: '#2c2231',
    pants: '#1d1720',
    glow: '#ff5228',
    crystal: '#36f5c8',
    scale: 1.76,
  },
  boss_brood: {
    skin: '#374c4a',
    skinDark: '#1d2b2a',
    suit: '#212f34',
    pants: '#172024',
    glow: '#58ff8a',
    crystal: '#b862ff',
    scale: 1.68,
  },
};

// Cached shared high-detail textures & materials per ZombieKind (ZERO per-zombie GPU leaks!)
const skinMatCache = new Map<ZombieKind, THREE.MeshStandardMaterial>();
const coatMatCache = new Map<ZombieKind, THREE.MeshStandardMaterial>();

function createZombieSkinMaterial(kind: ZombieKind): THREE.MeshStandardMaterial {
  const cached = skinMatCache.get(kind);
  if (cached) return cached;

  const pal = ZOMBIE_PALETTES[kind];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Necrotic blotchy base
  const grad = ctx.createRadialGradient(64, 56, 8, 64, 64, 80);
  grad.addColorStop(0, pal.skin);
  grad.addColorStop(1, pal.skinDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Dark veins & gashes
  ctx.strokeStyle = 'rgba(28, 10, 12, 0.55)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 14; v++) {
    const sx = (v * 37) % 120;
    const sy = (v * 53) % 120;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + ((v % 3) - 1) * 18, sy + 14 + (v % 10));
    ctx.stroke();
  }

  // Bloodied wound blotches
  ctx.fillStyle = 'rgba(110, 14, 14, 0.45)';
  ctx.beginPath();
  ctx.ellipse(38, 74, 16, 11, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(88, 44, 14, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.015,
    roughness: 0.62,
    metalness: 0.09,
  });
  skinMatCache.set(kind, mat);
  return mat;
}

function createZombieCoatMaterial(kind: ZombieKind): THREE.MeshStandardMaterial {
  const cached = coatMatCache.get(kind);
  if (cached) return cached;

  const pal = ZOMBIE_PALETTES[kind];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = pal.suit;
  ctx.fillRect(0, 0, 128, 128);

  // Grime, blood splatters, and mud crust at bottom
  ctx.fillStyle = 'rgba(30, 22, 16, 0.55)';
  ctx.fillRect(0, 92, 128, 36);
  ctx.fillStyle = 'rgba(92, 10, 12, 0.6)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc((i * 41) % 120, (i * 29) % 90, 6 + (i % 7), 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.1,
    emissive: '#440808',
    emissiveIntensity: 0,
  });
  coatMatCache.set(kind, mat);
  return mat;
}

const sharedGeo = (() => {
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt: number, rb: number, h: number, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
  return {
    thigh: cyl(0.088, 0.072, 0.42, 8),
    shin: cyl(0.068, 0.056, 0.42, 8),
    boot: box(0.145, 0.1, 0.245),
    pelvis: box(0.36, 0.16, 0.22),
    torso: box(0.42, 0.5, 0.24),
    chestWound: box(0.24, 0.24, 0.252),
    rib: box(0.26, 0.028, 0.258),
    vertebra: box(0.05, 0.048, 0.055),
    vest: box(0.46, 0.4, 0.29),
    skull: new THREE.SphereGeometry(0.132, 12, 12),
    brow: box(0.18, 0.036, 0.085),
    cheek: box(0.05, 0.09, 0.1),
    socket: new THREE.SphereGeometry(0.034, 8, 8),
    eye: new THREE.SphereGeometry(0.019, 8, 8),
    jaw: box(0.125, 0.075, 0.128),
    tooth: new THREE.ConeGeometry(0.009, 0.028, 4),
    armUpper: cyl(0.068, 0.058, 0.3, 8),
    armFore: cyl(0.056, 0.042, 0.28, 8),
    palm: box(0.062, 0.085, 0.052),
    clawFinger: new THREE.ConeGeometry(0.011, 0.085, 5),
    helmet: new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    crystalSpike: new THREE.OctahedronGeometry(0.11, 0),
    pickaxeBar: cyl(0.022, 0.022, 0.72, 6),
    stumpCap: new THREE.CylinderGeometry(0.065, 0.065, 0.035, 8),
  };
})();

const fleshBloodMat = new THREE.MeshStandardMaterial({ color: '#6e0b0d', roughness: 0.28, metalness: 0.15 });
const darkCavityMat = new THREE.MeshStandardMaterial({ color: '#180506', roughness: 0.7, metalness: 0.05 });
const boneMat = new THREE.MeshStandardMaterial({ color: '#d6ccb4', roughness: 0.55, metalness: 0.05 });
const toothMat = new THREE.MeshStandardMaterial({ color: '#c8be96', roughness: 0.42, metalness: 0.08 });

/**
 * Terrifying high-detail Zombie & Infected Miner 3D rigs:
 * - Sculpted brows, sunken dark eye sockets with glowing bloodshot eyes,
 * - Hinged gaping jaw with jagged teeth, scarred necrotic skin CanvasTexture + bumpMap,
 * - Exposed glistening ribs & spine vertebrae, clawed splayed fingers.
 */
export function buildZombieRig(kind: ZombieKind): MercenaryRigParts {
  const pal = ZOMBIE_PALETTES[kind];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  if (pal.scale !== 1) {
    bodyPivot.scale.setScalar(pal.scale);
  }

  // Clone coatMat instance lightly only for flash emissive independence, sharing the texture!
  const coatMat = createZombieCoatMaterial(kind).clone();
  const skinMat = createZombieSkinMaterial(kind);
  const pantsMat = new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.92, metalness: 0.06 });
  const armorMat = new THREE.MeshStandardMaterial({ color: '#39414a', roughness: 0.42, metalness: 0.74 });
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: pal.glow });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: pal.crystal,
    emissive: pal.crystal,
    emissiveIntensity: isBossKind(kind) ? 1.5 : 0.95,
    roughness: 0.2,
    metalness: 0.35,
  });

  // Pelvis
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.81;
  pelvis.add(new THREE.Mesh(sharedGeo.pelvis, pantsMat));
  bodyPivot.add(pelvis);

  // Legs
  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, -0.04, 0);
    const thigh = new THREE.Mesh(sharedGeo.thigh, pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.41;
    const shin = new THREE.Mesh(sharedGeo.shin, pantsMat);
    shin.position.y = -0.2;
    const boot = new THREE.Mesh(sharedGeo.boot, armorMat);
    boot.position.set(0, -0.4, -0.04);
    knee.add(shin, boot);
    leg.add(knee);

    const stump = new THREE.Group();
    stump.visible = false;
    stump.position.y = -0.4;
    stump.add(new THREE.Mesh(sharedGeo.stumpCap, fleshBloodMat));
    leg.add(stump);

    return { leg, knee, stump };
  };
  const lLeg = buildLeg(-1);
  const rLeg = buildLeg(1);
  pelvis.add(lLeg.leg, rLeg.leg);

  // Spine & twisted hunched posture
  const spine = new THREE.Group();
  spine.position.y = 0.1;
  pelvis.add(spine);

  const torso = new THREE.Mesh(sharedGeo.torso, coatMat);
  torso.position.y = 0.25;
  torso.castShadow = true;
  spine.add(torso);

  // Open wet bloody ribcage cavity
  const chestWound = new THREE.Mesh(sharedGeo.chestWound, fleshBloodMat);
  chestWound.position.set(0.015, 0.26, -0.012);
  spine.add(chestWound);

  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(sharedGeo.rib, boneMat);
    rib.position.set(0.015, 0.16 + r * 0.068, -0.016);
    rib.rotation.z = (r % 2 === 0 ? 1 : -1) * 0.05;
    spine.add(rib);
  }

  // Exposed spinal vertebrae along back
  for (let v = 0; v < 5; v++) {
    const vert = new THREE.Mesh(sharedGeo.vertebra, boneMat);
    vert.position.set(0, 0.14 + v * 0.075, 0.125);
    vert.rotation.x = 0.2;
    spine.add(vert);
  }

  // Heavy miner vest or glowing crystal tumors
  if (kind === 'z_armored' || isBossKind(kind)) {
    const vest = new THREE.Mesh(sharedGeo.vest, armorMat);
    vest.position.y = 0.26;
    spine.add(vest);
  }

  // Resident Evil-style Tyrant trenchcoat + exposed glowing heart core + heavy shoulder pauldrons
  if (kind === 'boss_tyrant') {
    const trench = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.34), coatMat);
    trench.position.set(0, 0.14, 0.02);
    trench.castShadow = true;
    spine.add(trench);

    const heartMat = new THREE.MeshStandardMaterial({
      color: '#ff2b2b',
      emissive: '#ff1f1f',
      emissiveIntensity: 1.85,
      roughness: 0.22,
    });
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), heartMat);
    heart.position.set(-0.1, 0.33, -0.175);
    heart.scale.set(0.95, 1.25, 0.85);
    spine.add(heart);

    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.26), armorMat);
      shoulder.position.set(side * 0.28, 0.49, 0);
      spine.add(shoulder);
    }
  }

  if (kind === 'z_spitter' || kind === 'z_stalker' || isBossKind(kind)) {
    const clusterCount = isBossKind(kind) ? 7 : 3;
    for (let i = 0; i < clusterCount; i++) {
      const spk = new THREE.Mesh(sharedGeo.crystalSpike, crystalMat);
      spk.position.set(
        (i % 2 === 0 ? -1 : 1) * (0.14 + (i % 3) * 0.05),
        0.32 + (i % 3) * 0.09,
        0.13
      );
      spk.rotation.set(0.45, i * 0.7, (i % 2 === 0 ? 1 : -1) * 0.48);
      spk.scale.set(0.65, isBossKind(kind) ? 1.65 : 0.95, 0.65);
      spine.add(spk);
    }
  }

  // Sculpted Terrifying Face & Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, -0.05);
  spine.add(headPivot);

  const cranium = new THREE.Mesh(sharedGeo.skull, skinMat);
  cranium.position.y = 0.155;
  cranium.scale.set(0.95, 1.06, 1.04);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Heavy angry brow ridge casting shadow over eye sockets
  const brow = new THREE.Mesh(sharedGeo.brow, skinMat);
  brow.position.set(0, 0.195, -0.102);
  brow.rotation.x = 0.18;
  headPivot.add(brow);

  // Gaunt sunken cheeks
  for (const sx of [-0.072, 0.072]) {
    const cheek = new THREE.Mesh(sharedGeo.cheek, skinMat);
    cheek.position.set(sx, 0.11, -0.088);
    cheek.rotation.y = sx > 0 ? -0.35 : 0.35;
    headPivot.add(cheek);
  }

  // Dark sunken eye sockets + glowing bloodshot eyes
  for (const sx of [-0.048, 0.048]) {
    const socket = new THREE.Mesh(sharedGeo.socket, darkCavityMat);
    socket.position.set(sx, 0.16, -0.108);
    const eye = new THREE.Mesh(sharedGeo.eye, eyeGlowMat);
    eye.position.set(sx, 0.16, -0.128);
    headPivot.add(socket, eye);
  }

  // Upper teeth row
  for (let t = -2; t <= 2; t++) {
    const tooth = new THREE.Mesh(sharedGeo.tooth, toothMat);
    tooth.position.set(t * 0.022, 0.095, -0.122);
    tooth.rotation.x = Math.PI;
    headPivot.add(tooth);
  }

  // Hinged gaping bloody jaw + bottom jagged teeth
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.09, -0.04);
  jawGroup.rotation.x = 0.36; // Creepy gaping open mouth!
  const jaw = new THREE.Mesh(sharedGeo.jaw, skinMat);
  jaw.position.set(0, -0.028, -0.042);
  const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.07), darkCavityMat);
  mouthCavity.position.set(0, 0.0, -0.055);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 0.068), fleshBloodMat);
  tongue.position.set(0, -0.012, -0.068);
  jawGroup.add(jaw, mouthCavity, tongue);

  for (let t = -2; t <= 2; t++) {
    const bTooth = new THREE.Mesh(sharedGeo.tooth, toothMat);
    bTooth.position.set(t * 0.022, 0.008, -0.095);
    jawGroup.add(bTooth);
  }
  headPivot.add(jawGroup);

  if (kind === 'z_armored' || kind === 'boss_goliath') {
    const helmet = new THREE.Mesh(sharedGeo.helmet, armorMat);
    helmet.position.y = 0.165;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.048, 0.042), eyeGlowMat);
    lamp.position.set(0, 0.23, -0.152);
    headPivot.add(helmet, lamp);
  } else if (kind === 'boss_tyrant') {
    // Tyrant limiter forehead collar & scarred brow
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.22), armorMat);
    collar.position.set(0, 0.01, 0);
    headPivot.add(collar);
  } else if (kind === 'boss_brood') {
    for (let c = -1; c <= 1; c++) {
      const horn = new THREE.Mesh(sharedGeo.crystalSpike, crystalMat);
      horn.position.set(c * 0.092, 0.28, -0.02);
      horn.rotation.z = -c * 0.38;
      horn.scale.set(0.45, 1.4, 0.45);
      headPivot.add(horn);
    }
  }

  const headStump = new THREE.Group();
  headStump.visible = false;
  headStump.position.y = 0.52;
  headStump.add(new THREE.Mesh(sharedGeo.stumpCap, fleshBloodMat));
  spine.add(headStump);

  // Clawed Reaching Arms
  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.26, 0.45, 0);
    arm.rotation.x = kind === 'z_walker' || kind === 'z_runner' || kind === 'z_shambler' ? 1.18 : 0.92;
    const isTyrantRight = kind === 'boss_tyrant' && side === 1;
    const upper = new THREE.Mesh(sharedGeo.armUpper, isTyrantRight ? fleshBloodMat : coatMat);
    upper.position.y = -0.14;
    const fore = new THREE.Mesh(sharedGeo.armFore, isTyrantRight ? fleshBloodMat : skinMat);
    fore.position.y = -0.38;
    const palm = new THREE.Mesh(sharedGeo.palm, fleshBloodMat);
    palm.position.set(0, -0.52, -0.015);
    arm.add(upper, fore, palm);

    if (isTyrantRight) {
      arm.scale.set(1.45, 1.38, 1.45);
    }

    // 3 splayed bloody talons per hand (massive Tyrant crusher talons on right arm!)
    for (let f = -1; f <= 1; f++) {
      const claw = new THREE.Mesh(sharedGeo.clawFinger, boneMat);
      claw.position.set(f * 0.02, -0.585, -0.032);
      claw.rotation.x = Math.PI + 0.35;
      claw.rotation.z = -f * 0.2;
      if (isTyrantRight) {
        claw.scale.set(1.5, 2.2, 1.5);
        claw.position.y = -0.63;
      }
      arm.add(claw);
    }

    const stump = new THREE.Group();
    stump.visible = false;
    stump.position.set(side * 0.25, 0.45, 0);
    stump.add(new THREE.Mesh(sharedGeo.stumpCap, fleshBloodMat));
    spine.add(stump);

    return { arm, stump };
  };
  const lArm = buildArm(-1);
  const rArm = buildArm(1);
  spine.add(lArm.arm, rArm.arm);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.24, 0.3, -0.45);
  spine.add(weaponPivot);

  if (kind === 'z_armored' || kind === 'boss_goliath') {
    const rebar = new THREE.Mesh(sharedGeo.pickaxeBar, armorMat);
    rebar.rotation.x = Math.PI * 0.42;
    weaponPivot.add(rebar);
  }

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.2, -0.35);
  headPivot.add(muzzlePoint);

  const flashMat = new THREE.MeshBasicMaterial({
    color: pal.glow,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), flashMat);
  muzzleFlash.rotation.x = Math.PI / 2;
  muzzleFlash.visible = false;
  muzzlePoint.add(muzzleFlash);

  let telegraphMat: THREE.MeshBasicMaterial | undefined;
  let coneMesh: THREE.Mesh | undefined;
  if (kind === 'z_spitter' || isBossKind(kind)) {
    telegraphMat = new THREE.MeshBasicMaterial({
      color: pal.glow,
      transparent: true,
      opacity: 0,
    });
    coneMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), telegraphMat);
    coneMesh.position.set(0, 0.08, -0.22);
    headPivot.add(coneMesh);
  }

  return {
    root,
    bodyPivot,
    pelvis,
    spine,
    headPivot,
    legL: lLeg.leg,
    kneeL: lLeg.knee,
    legR: rLeg.leg,
    kneeR: rLeg.knee,
    armL: lArm.arm,
    armR: rArm.arm,
    weaponPivot,
    muzzlePoint,
    muzzleFlash,
    eyeGlowMat,
    coatMat,
    armorHex: pal.suit,
    helmetHex: pal.skin,
    pantsHex: pal.pants,
    stumps: {
      head: headStump,
      armL: lArm.stump,
      armR: rArm.stump,
      legL: lLeg.stump,
      legR: rLeg.stump,
    },
    coneMesh,
    telegraphMat,
  };
}
