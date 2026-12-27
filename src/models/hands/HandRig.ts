import * as THREE from 'three';

export type HandSide = 'left' | 'right';
export type HandPoseName = 'grip' | 'palmSupport' | 'vertGrip' | 'pistolGrip' | 'ads' | 'reload' | 'magHold' | 'inspect' | 'open' | 'fist';

export interface FingerBoneChain {
  proximal: THREE.Group;
  middle: THREE.Group;
  distal: THREE.Group;
}

export interface ArmBoneRig {
  side: HandSide;
  root: THREE.Group;
  shoulder: THREE.Group;
  upperArm: THREE.Group;
  elbow: THREE.Group;
  forearm: THREE.Group;
  wrist: THREE.Group;
  palm: THREE.Group;
  thumb: FingerBoneChain;
  fingers: [FingerBoneChain, FingerBoneChain, FingerBoneChain, FingerBoneChain];
  upperLen: number;
  foreLen: number;
}

export interface HandPose {
  // Base curls for index, middle, ring, pinky (radians around X, positive curls downward)
  fingerCurl: [number, number, number, number];
  middleCurl: [number, number, number, number];
  distalCurl: [number, number, number, number];
  // Splay around Y so fingers spread naturally under barrels/handguards
  fingerSplay: [number, number, number, number];
  thumbSpread: number;
  thumbCurl: number;
  wristPitch: number;
  wristRoll: number;
  wristYaw: number;
}

export const HAND_POSES: Record<HandPoseName, HandPose> = {
  grip: {
    fingerCurl: [0.64, 0.88, 0.98, 1.06],
    middleCurl: [0.62, 0.86, 0.96, 1.04],
    distalCurl: [0.46, 0.64, 0.72, 0.8],
    fingerSplay: [0.05, 0.015, -0.02, -0.055],
    thumbSpread: 0.48,
    thumbCurl: 0.56,
    wristPitch: 0,
    wristRoll: 0,
    wristYaw: 0,
  },
  pistolGrip: {
    // Index finger lightly poised on trigger; middle/ring/pinky wrapped tightly around grip
    fingerCurl: [0.42, 1.04, 1.12, 1.18],
    middleCurl: [0.56, 1.08, 1.14, 1.18],
    distalCurl: [0.44, 0.82, 0.88, 0.92],
    fingerSplay: [0.04, 0.01, -0.015, -0.045],
    thumbSpread: 0.42,
    thumbCurl: 0.66,
    wristPitch: 0.04,
    wristRoll: 0,
    wristYaw: 0,
  },
  palmSupport: {
    // Cradle pose: palm flat beneath shotgun pump / rifle forend, fingers & thumb hugging sides
    fingerCurl: [0.36, 0.42, 0.46, 0.52],
    middleCurl: [0.46, 0.5, 0.54, 0.58],
    distalCurl: [0.32, 0.36, 0.4, 0.44],
    fingerSplay: [0.08, 0.025, -0.025, -0.085],
    thumbSpread: 0.16,
    thumbCurl: 0.72,
    wristPitch: 0.04,
    wristRoll: 0,
    wristYaw: 0,
  },
  vertGrip: {
    // Left hand wrapped around vertical foregrip
    fingerCurl: [0.96, 1.04, 1.1, 1.15],
    middleCurl: [1.02, 1.08, 1.12, 1.16],
    distalCurl: [0.76, 0.84, 0.88, 0.92],
    fingerSplay: [0.03, 0.01, -0.015, -0.04],
    thumbSpread: 0.45,
    thumbCurl: 0.78,
    wristPitch: 0,
    wristRoll: 0,
    wristYaw: 0,
  },
  ads: {
    fingerCurl: [0.46, 1.06, 1.14, 1.2],
    middleCurl: [0.58, 1.1, 1.16, 1.2],
    distalCurl: [0.46, 0.84, 0.9, 0.94],
    fingerSplay: [0.035, 0.01, -0.015, -0.04],
    thumbSpread: 0.4,
    thumbCurl: 0.68,
    wristPitch: 0.03,
    wristRoll: 0,
    wristYaw: 0,
  },
  reload: {
    fingerCurl: [0.28, 0.38, 0.48, 0.56],
    middleCurl: [0.26, 0.34, 0.42, 0.5],
    distalCurl: [0.18, 0.24, 0.3, 0.34],
    fingerSplay: [0.09, 0.03, -0.03, -0.09],
    thumbSpread: 0.76,
    thumbCurl: 0.24,
    wristPitch: -0.14,
    wristRoll: 0.22,
    wristYaw: 0.1,
  },
  magHold: {
    fingerCurl: [0.84, 0.92, 0.98, 1.04],
    middleCurl: [0.82, 0.9, 0.96, 1.0],
    distalCurl: [0.6, 0.66, 0.72, 0.76],
    fingerSplay: [0.04, 0.01, -0.02, -0.05],
    thumbSpread: 0.56,
    thumbCurl: 0.68,
    wristPitch: 0.08,
    wristRoll: 0.12,
    wristYaw: 0,
  },
  inspect: {
    fingerCurl: [0.48, 0.62, 0.72, 0.84],
    middleCurl: [0.4, 0.52, 0.62, 0.7],
    distalCurl: [0.28, 0.4, 0.48, 0.54],
    fingerSplay: [0.06, 0.02, -0.02, -0.06],
    thumbSpread: 0.64,
    thumbCurl: 0.38,
    wristPitch: 0.12,
    wristRoll: -0.25,
    wristYaw: -0.08,
  },
  open: {
    fingerCurl: [0.08, 0.12, 0.16, 0.22],
    middleCurl: [0.08, 0.12, 0.15, 0.18],
    distalCurl: [0.06, 0.08, 0.1, 0.12],
    fingerSplay: [0.1, 0.03, -0.03, -0.1],
    thumbSpread: 0.8,
    thumbCurl: 0.12,
    wristPitch: -0.06,
    wristRoll: 0,
    wristYaw: 0,
  },
  fist: {
    fingerCurl: [1.28, 1.38, 1.44, 1.5],
    middleCurl: [1.32, 1.36, 1.4, 1.44],
    distalCurl: [0.95, 1.0, 1.05, 1.08],
    fingerSplay: [0.02, 0.005, -0.01, -0.02],
    thumbSpread: 0.28,
    thumbCurl: 1.05,
    wristPitch: 0.06,
    wristRoll: 0,
    wristYaw: 0,
  },
};

export interface SharedHandMaterials {
  sleeveMat: THREE.MeshStandardMaterial;
  cuffMat: THREE.MeshStandardMaterial;
  patchMat: THREE.MeshStandardMaterial;
  gloveMat: THREE.MeshStandardMaterial;
  leatherPadMat: THREE.MeshStandardMaterial;
  knuckleMat: THREE.MeshStandardMaterial;
  watchCaseMat: THREE.MeshStandardMaterial;
  watchDialMat: THREE.MeshBasicMaterial;
  paracordMat: THREE.MeshStandardMaterial;
  stitchMat: THREE.MeshStandardMaterial;
}

interface SharedHandGeometries {
  upperArmGeo: THREE.CylinderGeometry;
  elbowGeo: THREE.SphereGeometry;
  forearmGeo: THREE.CylinderGeometry;
  forearmFoldGeo: THREE.TorusGeometry;
  cuffGeo: THREE.CylinderGeometry;
  patchGeo: THREE.BoxGeometry;
  strapGeo: THREE.BoxGeometry;
  palmBevelGeo: THREE.ExtrudeGeometry;
  palmPadGeo: THREE.ExtrudeGeometry;
  knucklePlateGeo: THREE.ExtrudeGeometry;
  knuckleDomeGeo: THREE.SphereGeometry;
  proxGeo: THREE.CylinderGeometry;
  proxArmorGeo: THREE.BoxGeometry;
  midGeo: THREE.CylinderGeometry;
  midArmorGeo: THREE.BoxGeometry;
  distGeo: THREE.CylinderGeometry;
  jointGeo: THREE.SphereGeometry;
  tipGeo: THREE.SphereGeometry;
  watchCaseGeo: THREE.CylinderGeometry;
  watchDialGeo: THREE.CircleGeometry;
  watchBezelGeo: THREE.TorusGeometry;
  watchBtnGeo: THREE.BoxGeometry;
  paracordGeo: THREE.TorusGeometry;
  thenarGeo: THREE.SphereGeometry;
  tendonGeo: THREE.CylinderGeometry;
  nailCapGeo: THREE.BoxGeometry;
  seamRingGeo: THREE.TorusGeometry;
  velcroTabGeo: THREE.BoxGeometry;
  buckleGeo: THREE.BoxGeometry;
}

let cachedHandGeos: SharedHandGeometries | null = null;

function makeRoundedRectExtrude(w: number, h: number, depth: number, r: number, bevel = 0.004): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  s.moveTo(-hw, -h / 2);
  s.lineTo(hw, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh);
  s.lineTo(w / 2, hh);
  s.quadraticCurveTo(w / 2, h / 2, hw, h / 2);
  s.lineTo(-hw, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh);
  s.lineTo(-w / 2, -hh);
  s.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  return geo;
}

function getHandGeometries(): SharedHandGeometries {
  if (cachedHandGeos) return cachedHandGeos;

  const upperArmGeo = new THREE.CylinderGeometry(0.048, 0.041, 0.31, 14);
  upperArmGeo.rotateX(Math.PI / 2);
  upperArmGeo.scale(1.0, 0.9, 1.0);

  const forearmGeo = new THREE.CylinderGeometry(0.042, 0.032, 0.27, 14);
  forearmGeo.rotateX(Math.PI / 2);
  forearmGeo.scale(1.04, 0.88, 1.0);

  const cuffGeo = new THREE.CylinderGeometry(0.039, 0.044, 0.044, 14);
  cuffGeo.rotateX(Math.PI / 2);
  cuffGeo.scale(1.04, 0.9, 1.0);

  const tendonGeo = new THREE.CylinderGeometry(0.0029, 0.0025, 0.056, 6);
  tendonGeo.rotateX(Math.PI / 2);

  // Anatomical contoured palm (wider across knuckles, tapered slightly toward wrist)
  const palmBevelGeo = makeRoundedRectExtrude(0.068, 0.024, 0.072, 0.014, 0.005);
  const palmPadGeo = makeRoundedRectExtrude(0.056, 0.009, 0.052, 0.01, 0.003);
  const knucklePlateGeo = makeRoundedRectExtrude(0.068, 0.009, 0.026, 0.006, 0.0035);

  const proxGeo = new THREE.CylinderGeometry(0.0092, 0.0084, 0.03, 10);
  proxGeo.rotateX(Math.PI / 2);
  const midGeo = new THREE.CylinderGeometry(0.0082, 0.0071, 0.024, 10);
  midGeo.rotateX(Math.PI / 2);
  const distGeo = new THREE.CylinderGeometry(0.0069, 0.0056, 0.02, 10);
  distGeo.rotateX(Math.PI / 2);

  const watchBezelGeo = new THREE.TorusGeometry(0.02, 0.0028, 7, 20);
  watchBezelGeo.rotateX(Math.PI / 2);

  const forearmFoldGeo = new THREE.TorusGeometry(0.041, 0.0055, 6, 16);
  forearmFoldGeo.scale(1.04, 0.9, 1.0);

  cachedHandGeos = {
    upperArmGeo,
    elbowGeo: new THREE.SphereGeometry(0.042, 12, 10),
    forearmGeo,
    forearmFoldGeo,
    cuffGeo,
    patchGeo: new THREE.BoxGeometry(0.009, 0.046, 0.064),
    strapGeo: new THREE.BoxGeometry(0.062, 0.014, 0.024),
    palmBevelGeo,
    palmPadGeo,
    knucklePlateGeo,
    knuckleDomeGeo: new THREE.SphereGeometry(0.0094, 10, 8),
    proxGeo,
    proxArmorGeo: new THREE.BoxGeometry(0.015, 0.0055, 0.019),
    midGeo,
    midArmorGeo: new THREE.BoxGeometry(0.013, 0.0045, 0.014),
    distGeo,
    jointGeo: new THREE.SphereGeometry(0.0082, 8, 7),
    tipGeo: new THREE.SphereGeometry(0.0063, 8, 7),
    watchCaseGeo: new THREE.CylinderGeometry(0.0215, 0.0225, 0.013, 20),
    watchDialGeo: new THREE.CircleGeometry(0.017, 20),
    watchBezelGeo,
    watchBtnGeo: new THREE.BoxGeometry(0.0065, 0.0052, 0.0065),
    paracordGeo: new THREE.TorusGeometry(0.034, 0.0072, 8, 20),
    thenarGeo: new THREE.SphereGeometry(0.022, 10, 8),
    tendonGeo,
    nailCapGeo: new THREE.BoxGeometry(0.0088, 0.0038, 0.01),
    seamRingGeo: new THREE.TorusGeometry(0.038, 0.0024, 6, 16),
    velcroTabGeo: new THREE.BoxGeometry(0.032, 0.0055, 0.018),
    buckleGeo: new THREE.BoxGeometry(0.012, 0.014, 0.014),
  };
  return cachedHandGeos;
}

/**
 * PS3-era high-detail skeletal first-person tactical hand & forearm rig.
 * - Beveled contoured palm + thenar/hypothenar pads + dorsal tendon ridges
 * - Carbon-fiber knuckle shield + 4 raised domes + segmented finger armor plates
 * - 3-bone hierarchical finger & thumb joints with fingertip pads & nail plates
 * - Layered ripstop sleeve with rolled cuffs, fold creases, forearm patch & velcro strap
 * - Left tritium wrist watch (recessed bezel, glowing canvas dial, buttons) & right double paracord
 * - Analytical 2-bone IK solver (`solveArmIK`) so hands seat 100% flush onto weapon grips & forends
 */
export function buildArticulatedHandRig(
  side: HandSide,
  mats: SharedHandMaterials,
  opts?: { showWatch?: boolean; showParacord?: boolean; upperLen?: number; foreLen?: number }
): ArmBoneRig {
  const g = getHandGeometries();
  const s = side === 'left' ? -1 : 1;
  const upperLen = opts?.upperLen ?? 0.30;
  const foreLen = opts?.foreLen ?? 0.27;

  const root = new THREE.Group();
  const shoulder = new THREE.Group();
  root.add(shoulder);

  const upperArm = new THREE.Group();
  const upperMesh = new THREE.Mesh(g.upperArmGeo, mats.sleeveMat);
  upperMesh.scale.z = upperLen / 0.31;
  upperMesh.position.set(0, 0, -upperLen * 0.5);
  upperArm.add(upperMesh);

  // Ripstop fold crease near bicep
  const upperCrease = new THREE.Mesh(g.forearmFoldGeo, mats.cuffMat);
  upperCrease.position.set(0, 0, -upperLen * 0.68);
  upperArm.add(upperCrease);

  // Tactical sleeve patch
  const patch = new THREE.Mesh(g.patchGeo, mats.patchMat);
  patch.position.set(s * 0.044, 0.01, -upperLen * 0.45);
  upperArm.add(patch);
  shoulder.add(upperArm);

  const elbow = new THREE.Group();
  elbow.position.set(0, 0, -upperLen);
  const elbowMesh = new THREE.Mesh(g.elbowGeo, mats.cuffMat);
  elbow.add(elbowMesh);
  upperArm.add(elbow);

  const forearm = new THREE.Group();
  const foreMesh = new THREE.Mesh(g.forearmGeo, mats.sleeveMat);
  foreMesh.scale.z = foreLen / 0.27;
  foreMesh.position.set(0, 0, -foreLen * 0.48);
  forearm.add(foreMesh);

  // Rolled sleeve cuff + double stitch seams + fold creases
  const cuff = new THREE.Mesh(g.cuffGeo, mats.cuffMat);
  cuff.position.set(0, 0, -foreLen + 0.036);
  const seamFront = new THREE.Mesh(g.seamRingGeo, mats.stitchMat);
  seamFront.position.set(0, 0, -foreLen + 0.015);
  const seamMid = new THREE.Mesh(g.seamRingGeo, mats.stitchMat);
  seamMid.scale.setScalar(1.06);
  seamMid.position.set(0, 0, -foreLen + 0.056);
  const foldA = new THREE.Mesh(g.forearmFoldGeo, mats.cuffMat);
  foldA.position.set(0, 0, -foreLen * 0.56);
  const foldB = new THREE.Mesh(g.forearmFoldGeo, mats.cuffMat);
  foldB.scale.setScalar(1.05);
  foldB.position.set(0, 0, -foreLen * 0.36);
  forearm.add(cuff, seamFront, seamMid, foldA, foldB);

  // Left wrist tritium tactical watch / Right wrist double paracord bracelet
  if (side === 'left' && (opts?.showWatch ?? true)) {
    const watch = new THREE.Group();
    watch.position.set(0.014, 0.03, -foreLen + 0.022);
    watch.rotation.z = -0.38;
    const wCase = new THREE.Mesh(g.watchCaseGeo, mats.watchCaseMat);
    const bezel = new THREE.Mesh(g.watchBezelGeo, mats.knuckleMat);
    bezel.position.y = 0.0058;
    const dial = new THREE.Mesh(g.watchDialGeo, mats.watchDialMat);
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.0074;
    const crown = new THREE.Mesh(g.watchBtnGeo, mats.knuckleMat);
    crown.position.set(0.023, 0.001, 0);
    const btnTop = new THREE.Mesh(g.watchBtnGeo, mats.knuckleMat);
    btnTop.position.set(0.019, 0.001, -0.013);
    const strap = new THREE.Mesh(g.strapGeo, mats.leatherPadMat);
    strap.scale.set(1.08, 1.0, 0.85);
    strap.position.y = -0.004;
    watch.add(wCase, bezel, dial, crown, btnTop, strap);
    forearm.add(watch);
  }
  if (side === 'right' && (opts?.showParacord ?? true)) {
    const cord = new THREE.Mesh(g.paracordGeo, mats.paracordMat);
    cord.position.set(0, 0, -foreLen + 0.024);
    const cord2 = new THREE.Mesh(g.paracordGeo, mats.leatherPadMat);
    cord2.scale.setScalar(0.98);
    cord2.position.set(0, 0, -foreLen + 0.012);
    const cordClasp = new THREE.Mesh(g.buckleGeo, mats.knuckleMat);
    cordClasp.position.set(0, 0.034, -foreLen + 0.018);
    forearm.add(cord, cord2, cordClasp);
  }
  elbow.add(forearm);

  // Wrist pivot + leather gauntlet cuff + metal D-ring buckle
  const wrist = new THREE.Group();
  wrist.position.set(0, 0, -foreLen);
  forearm.add(wrist);

  const wristStrap = new THREE.Mesh(g.strapGeo, mats.leatherPadMat);
  wristStrap.position.set(0, 0.014, -0.007);
  const velcro = new THREE.Mesh(g.velcroTabGeo, mats.stitchMat);
  velcro.position.set(s * 0.006, 0.022, -0.007);
  const buckle = new THREE.Mesh(g.buckleGeo, mats.watchCaseMat);
  buckle.position.set(s * 0.027, 0.015, -0.007);
  wrist.add(wristStrap, velcro, buckle);

  // Sculpted anatomical palm bone (beveled palm + stitched suede palm pad + thenar/hypothenar muscle pads)
  const palm = new THREE.Group();
  wrist.add(palm);

  const palmMesh = new THREE.Mesh(g.palmBevelGeo, mats.gloveMat);
  palmMesh.position.set(0, 0, -0.038);
  const palmPad = new THREE.Mesh(g.palmPadGeo, mats.leatherPadMat);
  palmPad.position.set(0, -0.014, -0.038);
  const thenarPad = new THREE.Mesh(g.thenarGeo, mats.leatherPadMat);
  thenarPad.scale.set(0.95, 0.58, 1.16);
  thenarPad.position.set(-s * 0.022, -0.011, -0.027);
  const hypoPad = new THREE.Mesh(g.thenarGeo, mats.gloveMat);
  hypoPad.scale.set(0.74, 0.54, 1.06);
  hypoPad.position.set(s * 0.025, -0.009, -0.038);
  const knucklePlate = new THREE.Mesh(g.knucklePlateGeo, mats.knuckleMat);
  knucklePlate.position.set(0, 0.017, -0.063);
  palm.add(palmMesh, palmPad, thenarPad, hypoPad, knucklePlate);

  // Dorsal metacarpal tendon ridges across back of glove
  for (let i = 0; i < 4; i++) {
    const tx = (side === 'left' ? -1 : 1) * (-0.022 + i * 0.0147);
    const tendon = new THREE.Mesh(g.tendonGeo, mats.stitchMat);
    tendon.position.set(tx, 0.0165, -0.035);
    palm.add(tendon);
  }

  // 4 articulated fingers (index, middle, ring, pinky) with armor plates & nail plates
  const fingerOffsets = [-0.0225, -0.0075, 0.0078, 0.0225];
  const fingerScales = [0.97, 1.07, 1.01, 0.84];
  const fingerChains: FingerBoneChain[] = [];

  for (let i = 0; i < 4; i++) {
    const fx = side === 'left' ? -fingerOffsets[i] : fingerOffsets[i];
    const len = fingerScales[i];

    // Knuckle carbon dome
    const dome = new THREE.Mesh(g.knuckleDomeGeo, mats.knuckleMat);
    dome.position.set(fx, 0.022, -0.069);
    palm.add(dome);

    const proximal = new THREE.Group();
    proximal.position.set(fx, 0.004, -0.074);
    const pMesh = new THREE.Mesh(g.proxGeo, mats.gloveMat);
    pMesh.scale.set(1, 1, len);
    pMesh.position.z = -0.015 * len;
    const pArmor = new THREE.Mesh(g.proxArmorGeo, mats.knuckleMat);
    pArmor.scale.set(1, 1, len);
    pArmor.position.set(0, 0.0078, -0.015 * len);
    const pJoint = new THREE.Mesh(g.jointGeo, mats.leatherPadMat);
    pJoint.position.z = -0.03 * len;
    proximal.add(pMesh, pArmor, pJoint);

    const middle = new THREE.Group();
    middle.position.z = -0.03 * len;
    const mMesh = new THREE.Mesh(g.midGeo, mats.gloveMat);
    mMesh.scale.set(1, 1, len);
    mMesh.position.z = -0.012 * len;
    const mArmor = new THREE.Mesh(g.midArmorGeo, mats.knuckleMat);
    mArmor.scale.set(1, 1, len);
    mArmor.position.set(0, 0.0068, -0.012 * len);
    const mJoint = new THREE.Mesh(g.jointGeo, mats.leatherPadMat);
    mJoint.scale.setScalar(0.84);
    mJoint.position.z = -0.024 * len;
    middle.add(mMesh, mArmor, mJoint);

    const distal = new THREE.Group();
    distal.position.z = -0.024 * len;
    const dMesh = new THREE.Mesh(g.distGeo, mats.leatherPadMat);
    dMesh.scale.set(1, 1, len);
    dMesh.position.z = -0.01 * len;
    const tip = new THREE.Mesh(g.tipGeo, mats.leatherPadMat);
    tip.position.z = -0.019 * len;
    const nailCap = new THREE.Mesh(g.nailCapGeo, mats.knuckleMat);
    nailCap.position.set(0, 0.0048, -0.014 * len);
    distal.add(dMesh, tip, nailCap);

    middle.add(distal);
    proximal.add(middle);
    palm.add(proximal);
    fingerChains.push({ proximal, middle, distal });
  }

  // Opposable 3-bone thumb positioned at thenar base
  const thumbProx = new THREE.Group();
  thumbProx.position.set(-s * 0.032, -0.005, -0.028);
  thumbProx.rotation.set(0.18, s * 0.56, 0);
  const tPMesh = new THREE.Mesh(g.proxGeo, mats.gloveMat);
  tPMesh.scale.set(1.14, 1.14, 0.94);
  tPMesh.position.z = -0.014;
  thumbProx.add(tPMesh);

  const thumbMid = new THREE.Group();
  thumbMid.position.z = -0.027;
  const tMMesh = new THREE.Mesh(g.midGeo, mats.gloveMat);
  tMMesh.scale.set(1.08, 1.08, 0.92);
  tMMesh.position.z = -0.011;
  thumbMid.add(tMMesh);

  const thumbDist = new THREE.Group();
  thumbDist.position.z = -0.021;
  const tDMesh = new THREE.Mesh(g.distGeo, mats.leatherPadMat);
  tDMesh.scale.set(1.06, 1.06, 0.9);
  tDMesh.position.z = -0.009;
  const tTip = new THREE.Mesh(g.tipGeo, mats.leatherPadMat);
  tTip.position.z = -0.017;
  const tNail = new THREE.Mesh(g.nailCapGeo, mats.knuckleMat);
  tNail.scale.set(1.14, 1.0, 0.95);
  tNail.position.set(0, 0.0054, -0.013);
  thumbDist.add(tDMesh, tTip, tNail);

  thumbMid.add(thumbDist);
  thumbProx.add(thumbMid);
  palm.add(thumbProx);

  const rig: ArmBoneRig = {
    side,
    root,
    shoulder,
    upperArm,
    elbow,
    forearm,
    wrist,
    palm,
    thumb: { proximal: thumbProx, middle: thumbMid, distal: thumbDist },
    fingers: fingerChains as [FingerBoneChain, FingerBoneChain, FingerBoneChain, FingerBoneChain],
    upperLen,
    foreLen,
  };

  applyHandPoseImmediate(rig, HAND_POSES.grip, side);
  return rig;
}

export function applyHandPoseImmediate(rig: ArmBoneRig, pose: HandPose, side: HandSide): void {
  const s = side === 'left' ? -1 : 1;
  for (let i = 0; i < 4; i++) {
    const f = rig.fingers[i];
    f.proximal.rotation.x = -pose.fingerCurl[i];
    f.proximal.rotation.y = s * pose.fingerSplay[i];
    f.middle.rotation.x = -pose.middleCurl[i];
    f.distal.rotation.x = -pose.distalCurl[i];
  }
  rig.thumb.proximal.rotation.y = s * pose.thumbSpread;
  rig.thumb.proximal.rotation.x = -pose.thumbCurl * 0.52;
  rig.thumb.middle.rotation.x = -pose.thumbCurl * 0.72;
  rig.thumb.distal.rotation.x = -pose.thumbCurl * 0.48;
  rig.palm.rotation.set(pose.wristPitch, pose.wristYaw * s, pose.wristRoll * s);
}

/** Frame-rate independent smooth damping of all finger, thumb & palm bones */
export function dampHandPose(
  rig: ArmBoneRig,
  pose: HandPose,
  side: HandSide,
  dt: number,
  lambda = 16,
  triggerPull = 0
): void {
  const s = side === 'left' ? -1 : 1;
  for (let i = 0; i < 4; i++) {
    const f = rig.fingers[i];
    const extra = side === 'right' && i === 0 ? triggerPull : 0;
    f.proximal.rotation.x = THREE.MathUtils.damp(f.proximal.rotation.x, -(pose.fingerCurl[i] + extra * 0.55), lambda, dt);
    f.proximal.rotation.y = THREE.MathUtils.damp(f.proximal.rotation.y, s * pose.fingerSplay[i], lambda, dt);
    f.middle.rotation.x = THREE.MathUtils.damp(f.middle.rotation.x, -(pose.middleCurl[i] + extra * 0.5), lambda, dt);
    f.distal.rotation.x = THREE.MathUtils.damp(f.distal.rotation.x, -(pose.distalCurl[i] + extra * 0.35), lambda, dt);
  }
  rig.thumb.proximal.rotation.y = THREE.MathUtils.damp(rig.thumb.proximal.rotation.y, s * pose.thumbSpread, lambda, dt);
  rig.thumb.proximal.rotation.x = THREE.MathUtils.damp(rig.thumb.proximal.rotation.x, -pose.thumbCurl * 0.52, lambda, dt);
  rig.thumb.middle.rotation.x = THREE.MathUtils.damp(rig.thumb.middle.rotation.x, -pose.thumbCurl * 0.72, lambda, dt);
  rig.thumb.distal.rotation.x = THREE.MathUtils.damp(rig.thumb.distal.rotation.x, -pose.thumbCurl * 0.48, lambda, dt);
  rig.palm.rotation.x = THREE.MathUtils.damp(rig.palm.rotation.x, pose.wristPitch, lambda, dt);
  rig.palm.rotation.y = THREE.MathUtils.damp(rig.palm.rotation.y, pose.wristYaw * s, lambda, dt);
  rig.palm.rotation.z = THREE.MathUtils.damp(rig.palm.rotation.z, pose.wristRoll * s, lambda, dt);
}

// Pre-allocated scratch math objects for zero-GC 60/120Hz arm IK
const ikDir = new THREE.Vector3();
const ikBend = new THREE.Vector3();
const ikElbowPos = new THREE.Vector3();
const ikForeDir = new THREE.Vector3();
const ikMat = new THREE.Matrix4();
const ikOrigin = new THREE.Vector3(0, 0, 0);
const ikUp = new THREE.Vector3();
const ikUpperQuat = new THREE.Quaternion();
const ikForeQuat = new THREE.Quaternion();
const ikDesiredWristQuat = new THREE.Quaternion();
const ikInvForeQuat = new THREE.Quaternion();
const ikArmParentQuat = new THREE.Quaternion();

/**
 * Exact zero-GC 2-bone analytical arm IK solver:
 * Anchors `rig.shoulder` at `shoulderPos`, aims `upperArm` -> `elbow` -> `forearm` so `wrist` lands
 * precisely at `wristPos` with exact `wristEuler` orientation relative to the weapon!
 */
export function solveArmIK(
  rig: ArmBoneRig,
  shoulderPos: THREE.Vector3,
  wristPos: THREE.Vector3,
  poleDir: THREE.Vector3,
  wristEuler: THREE.Euler
): void {
  const L1 = rig.upperLen;
  const L2 = rig.foreLen;

  rig.root.position.copy(shoulderPos);

  ikDir.subVectors(wristPos, shoulderPos);
  const rawDist = ikDir.length();
  const minDist = Math.abs(L1 - L2) + 0.04;
  const maxDist = L1 + L2 - 0.008;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);
  if (rawDist > 1e-5) {
    ikDir.multiplyScalar(1 / rawDist);
  } else {
    ikDir.set(0, 0, -1);
  }

  // Orthogonalize pole direction perpendicular to shoulder->wrist vector
  const proj = ikBend.copy(poleDir).dot(ikDir);
  ikBend.copy(poleDir).addScaledVector(ikDir, -proj);
  if (ikBend.lengthSq() < 1e-5) {
    ikBend.set(0, -1, 0);
  } else {
    ikBend.normalize();
  }

  const cosA = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -0.999, 0.999);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  ikElbowPos
    .copy(shoulderPos)
    .addScaledVector(ikDir, L1 * cosA)
    .addScaledVector(ikBend, L1 * sinA);

  // Aim upperArm (-Z axis) from shoulderPos -> ikElbowPos
  ikForeDir.subVectors(ikElbowPos, shoulderPos).normalize();
  ikUp.set(0, 1, 0);
  if (Math.abs(ikForeDir.dot(ikUp)) > 0.94) ikUp.set(0, 0, 1);
  // lookAt places +Z toward target; invert target to point -Z toward target
  ikMat.lookAt(ikOrigin, ikForeDir, ikUp);
  ikUpperQuat.setFromRotationMatrix(ikMat);
  rig.upperArm.quaternion.copy(ikUpperQuat);

  // Aim forearm (-Z axis) from ikElbowPos -> wristPos (converted into upperArm local space)
  ikForeDir.subVectors(wristPos, ikElbowPos).normalize();
  ikMat.lookAt(ikOrigin, ikForeDir, ikUp);
  ikForeQuat.setFromRotationMatrix(ikMat);
  ikInvForeQuat.copy(ikUpperQuat).invert();
  rig.forearm.quaternion.multiplyQuaternions(ikInvForeQuat, ikForeQuat);

  // Lock wrist orientation exactly to weapon-space `wristEuler` so palm & fingers hug the gun perfectly
  ikDesiredWristQuat.setFromEuler(wristEuler);
  ikArmParentQuat.copy(ikForeQuat).invert();
  rig.wrist.quaternion.multiplyQuaternions(ikArmParentQuat, ikDesiredWristQuat);
}
