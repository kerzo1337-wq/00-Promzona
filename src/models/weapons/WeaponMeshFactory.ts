import * as THREE from 'three';
import {
  getWeaponCatalogEntry,
  ScopeType,
  WeaponCatalogEntry,
  WeaponId,
} from '../../gameplay/WeaponCatalog';

export interface BuiltWeaponMesh {
  root: THREE.Group;
  slideOrBolt: THREE.Group;
  magGroup: THREE.Group;
  pumpGroup: THREE.Group;
  topCoverGroup?: THREE.Group;
  beltGroup?: THREE.Group;
  chamberShell?: THREE.Mesh;
  muzzleFlash: THREE.Mesh;
  scopeGroup?: THREE.Group;
}

type MaterialFinish = 'metal' | 'polymer' | 'wood';

/**
 * Shared procedural multi-channel PBR material pool for all 50 weapons.
 * Every material carries generated brushed steel / stippled polymer / oiled walnut textures
 * so zero parts look like flat untextured plastic.
 */
class WeaponMatCache {
  private map = new Map<string, THREE.MeshStandardMaterial>();

  private readonly metalAlbedo: THREE.CanvasTexture;
  private readonly metalBump: THREE.CanvasTexture;
  private readonly metalRough: THREE.CanvasTexture;
  private readonly polymerAlbedo: THREE.CanvasTexture;
  private readonly polymerBump: THREE.CanvasTexture;
  private readonly woodAlbedo: THREE.CanvasTexture;
  private readonly hullAlbedo: THREE.CanvasTexture;

  public readonly brass: THREE.MeshStandardMaterial;
  public readonly darkSteel: THREE.MeshStandardMaterial;
  public readonly chromeSteel: THREE.MeshStandardMaterial;
  public readonly hullRed: THREE.MeshStandardMaterial;
  public readonly opticLens = new THREE.MeshStandardMaterial({
    color: '#1b4d44',
    roughness: 0.05,
    metalness: 0.35,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  public readonly opticDot = new THREE.MeshBasicMaterial({ color: '#ff4238' });
  public readonly opticAmber = new THREE.MeshBasicMaterial({ color: '#ffaa32' });
  public readonly opticEmerald = new THREE.MeshBasicMaterial({ color: '#46ff88' });
  public readonly tritiumGreen = new THREE.MeshBasicMaterial({ color: '#7aff8c' });

  constructor() {
    this.metalAlbedo = this.genBrushedMetalTex('albedo');
    this.metalBump = this.genBrushedMetalTex('bump');
    this.metalRough = this.genBrushedMetalTex('rough');
    this.polymerAlbedo = this.genPolymerTex(false);
    this.polymerBump = this.genPolymerTex(true);
    this.woodAlbedo = this.genWoodTex();
    this.hullAlbedo = this.genHullTex();

    this.brass = new THREE.MeshStandardMaterial({
      map: this.metalAlbedo,
      roughnessMap: this.metalRough,
      color: '#cfa94e',
      roughness: 0.55,
      metalness: 0.92,
    });
    this.darkSteel = this.std('#20252b', 0.42, 0.84, 'metal');
    this.chromeSteel = this.std('#959fa9', 0.28, 0.92, 'metal');
    this.hullRed = new THREE.MeshStandardMaterial({
      map: this.hullAlbedo,
      bumpMap: this.hullAlbedo,
      bumpScale: 0.003,
      color: '#b5241c',
      roughness: 0.42,
      metalness: 0.22,
    });
  }

  private genBrushedMetalTex(mode: 'albedo' | 'bump' | 'rough'): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(192, 192);
    for (let y = 0; y < 192; y++) {
      const streak = Math.sin(y * 1.9) * 10 + Math.cos(y * 0.47) * 8;
      for (let x = 0; x < 192; x++) {
        const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const frac = h - Math.floor(h);
        const wear = frac > 0.992 ? 42 : frac < 0.04 ? -22 : 0;
        const idx = (y * 192 + x) * 4;
        if (mode === 'albedo') {
          // Neutral bright value so base material color multiplies cleanly with visible grain!
          const v = Math.max(165, Math.min(255, Math.round(218 + streak + wear)));
          img.data[idx] = v;
          img.data[idx + 1] = v;
          img.data[idx + 2] = Math.min(255, v + 4);
        } else if (mode === 'rough') {
          const v = Math.max(40, Math.min(200, Math.round(96 + streak * 1.5 - wear)));
          img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = v;
        } else {
          const v = Math.max(30, Math.min(240, Math.round(128 + streak * 2 + wear * 1.4)));
          img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = v;
        }
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = mode === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private genPolymerTex(isBump: boolean): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = isBump ? '#808080' : '#dadada';
    ctx.fillRect(0, 0, 128, 128);
    // Fine tactical diamond stippling
    for (let y = 0; y < 128; y += 6) {
      for (let x = 0; x < 128; x += 6) {
        const off = (y / 6) % 2 === 0 ? 0 : 3;
        ctx.fillStyle = isBump ? '#c6c6c6' : '#f2f2f2';
        ctx.fillRect((x + off) % 128, y, 2, 2);
        ctx.fillStyle = isBump ? '#454545' : '#adadad';
        ctx.fillRect((x + off + 2) % 128, y + 2, 2, 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = isBump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private genWoodTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(160, 160);
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 160; x++) {
        const grain = Math.sin(x * 0.24 + Math.sin(y * 0.08) * 3.5) * 0.5 + 0.5;
        const lum = 168 + grain * 74;
        const idx = (y * 160 + x) * 4;
        img.data[idx] = Math.min(255, Math.round(lum));
        img.data[idx + 1] = Math.min(255, Math.round(lum * 0.88));
        img.data[idx + 2] = Math.min(255, Math.round(lum * 0.75));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private genHullTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#cf2a20';
    ctx.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 6) {
      ctx.fillStyle = '#9c1710';
      ctx.fillRect(x, 0, 2, 64);
    }
    ctx.fillStyle = '#d4af48';
    ctx.fillRect(0, 48, 64, 16);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  public std(
    color: string,
    roughness = 0.44,
    metalness = 0.62,
    finish: MaterialFinish = 'metal'
  ): THREE.MeshStandardMaterial {
    const key = `${color}:${roughness.toFixed(2)}:${metalness.toFixed(2)}:${finish}`;
    let m = this.map.get(key);
    if (!m) {
      if (finish === 'wood') {
        m = new THREE.MeshStandardMaterial({
          color,
          map: this.woodAlbedo,
          bumpMap: this.woodAlbedo,
          bumpScale: 0.004,
          roughness: Math.max(0.45, roughness),
          metalness: 0.08,
        });
      } else if (finish === 'polymer') {
        m = new THREE.MeshStandardMaterial({
          color,
          map: this.polymerAlbedo,
          bumpMap: this.polymerBump,
          bumpScale: 0.0035,
          roughness: Math.max(0.55, roughness),
          metalness: Math.min(0.22, metalness),
        });
      } else {
        m = new THREE.MeshStandardMaterial({
          color,
          map: this.metalAlbedo,
          roughnessMap: this.metalRough,
          bumpMap: this.metalBump,
          bumpScale: 0.0025,
          roughness: Math.min(0.95, roughness + 0.15),
          metalness,
        });
      }
      this.map.set(key, m);
    }
    return m;
  }
}

const MATS = new WeaponMatCache();

function isWoodHex(hex: string): boolean {
  const c = hex.toLowerCase();
  return c === '#5c3119' || c === '#64381f' || c === '#6d4024' || c === '#6b3e22' || c === '#693c21' || c === '#563420' || c === '#522f1a' || c === '#4e2f1d' || c === '#5c261c' || c === '#63291b' || c === '#4f2818';
}

function buildMuzzleFlash(isSuppressed: boolean, radiusMul = 1): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: isSuppressed ? '#ffd69a' : '#ffcf78',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.055 * radiusMul, (isSuppressed ? 0.08 : 0.17) * radiusMul, 6),
    mat
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

function addPicatinnyTeeth(parent: THREE.Group, width: number, y: number, zStart: number, zEnd: number): void {
  const len = Math.abs(zEnd - zStart);
  const steps = Math.max(2, Math.floor(len / 0.017));
  const toothGeo = new THREE.BoxGeometry(width, 0.0045, 0.0075);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = THREE.MathUtils.lerp(zStart, zEnd, t);
    const tooth = new THREE.Mesh(toothGeo, MATS.darkSteel);
    tooth.position.set(0, y, z);
    parent.add(tooth);
  }
}

function attachScopeModel(scope: ScopeType, recTopY: number, zPos: number): THREE.Group | undefined {
  if (scope === 'none') return undefined;
  const g = new THREE.Group();
  g.position.set(0, recTopY, zPos);

  const mountMat = MATS.darkSteel;
  const tubeMat = MATS.std('#252b32', 0.36, 0.82, 'metal');

  if (scope === 'reflex') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.011, 0.048), mountMat);
    base.position.y = 0.0055;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.034), tubeMat);
    hood.position.set(0, 0.021, 0);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.018), MATS.opticLens);
    lens.position.set(0, 0.022, -0.012);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 6, 6), MATS.opticDot);
    dot.position.set(0, 0.022, -0.011);
    g.add(base, hood, lens, dot);
  } else if (scope === 'holo') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.07), mountMat);
    base.position.y = 0.006;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.028, 0.056), tubeMat);
    frameL.position.set(-0.013, 0.022, 0);
    const frameR = frameL.clone();
    frameR.position.x = 0.013;
    const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.005, 0.056), tubeMat);
    frameT.position.set(0, 0.035, 0);
    const hoodGuard = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.004, 0.042), mountMat);
    hoodGuard.position.set(0, 0.039, 0);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.021, 0.022), MATS.opticLens);
    lens.position.set(0, 0.022, -0.015);
    const dot = new THREE.Mesh(new THREE.RingGeometry(0.0022, 0.0032, 12), MATS.opticDot);
    dot.position.set(0, 0.022, -0.014);
    g.add(base, frameL, frameR, frameT, hoodGuard, lens, dot);
  } else if (scope === 'acog') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.015, 0.088), mountMat);
    base.position.y = 0.0075;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.015, 0.118, 12), tubeMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.028, -0.005);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.016, 0.038, 12), tubeMat);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.028, -0.072);
    const fiber = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.06, 8), MATS.opticDot);
    fiber.rotation.x = Math.PI / 2;
    fiber.position.set(0, 0.046, -0.01);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), MATS.opticLens);
    lens.position.set(0, 0.028, -0.091);
    g.add(base, tube, bell, fiber, lens);
  } else {
    const psoColor = scope === 'pso1' ? MATS.std('#4a5258', 0.42, 0.72, 'metal') : tubeMat;
    const mount1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.022), mountMat);
    mount1.position.set(0, 0.012, 0.044);
    const mount2 = mount1.clone();
    mount2.position.z = -0.044;
    const len = scope === 'awp' || scope === 'heavy_optic' ? 0.24 : 0.2;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, len, 14), psoColor);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.033, -0.015);
    const objBell = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.017, 0.058, 14), psoColor);
    objBell.rotation.x = Math.PI / 2;
    objBell.position.set(0, 0.033, -0.015 - len * 0.5 - 0.022);
    const eyeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.016, 0.042, 14), psoColor);
    eyeBell.rotation.x = Math.PI / 2;
    eyeBell.position.set(0, 0.033, -0.015 + len * 0.5 + 0.016);
    const turretT = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 10), MATS.darkSteel);
    turretT.position.set(0, 0.053, -0.015);
    const turretS = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 10), MATS.darkSteel);
    turretS.rotation.z = Math.PI / 2;
    turretS.position.set(0.022, 0.033, -0.015);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), MATS.opticLens);
    lens.position.set(0, 0.033, -0.015 - len * 0.5 - 0.052);
    const glowMat = scope === 'pso1' ? MATS.opticAmber : MATS.opticEmerald;
    const pip = new THREE.Mesh(new THREE.CircleGeometry(0.002, 8), glowMat);
    pip.position.set(0, 0.033, -0.015 + len * 0.5 + 0.037);
    g.add(mount1, mount2, tube, objBell, eyeBell, turretT, turretS, lens, pip);
  }

  return g;
}

/**
 * High-poly multi-textured 3D weapon assembly for all 50 weapons in «ПРОМЗОНА».
 */
export function buildWeaponMesh(weaponId: WeaponId): BuiltWeaponMesh {
  const w: WeaponCatalogEntry = getWeaponCatalogEntry(weaponId);
  const bp = w.blueprint;
  const root = new THREE.Group();
  const slideOrBolt = new THREE.Group();
  const magGroup = new THREE.Group();
  const pumpGroup = new THREE.Group();
  let topCoverGroup: THREE.Group | undefined;
  let beltGroup: THREE.Group | undefined;
  let chamberShell: THREE.Mesh | undefined;

  const isBodyPoly = w.category === 'pistol' && w.code === 'PYA-19';
  const bodyMat = MATS.std(bp.bodyColor, 0.44, isBodyPoly ? 0.2 : 0.72, isBodyPoly ? 'polymer' : 'metal');
  const accentMat = MATS.std(
    bp.accentColor,
    0.5,
    isWoodHex(bp.accentColor) ? 0.08 : 0.55,
    isWoodHex(bp.accentColor) ? 'wood' : 'metal'
  );
  const gripMat = MATS.std(
    bp.gripColor,
    0.66,
    0.12,
    isWoodHex(bp.gripColor) ? 'wood' : 'polymer'
  );
  const isWood = bp.handguardStyle === 'wood' || isWoodHex(bp.gripColor);
  const railMat = MATS.darkSteel;

  let muzzleZ = -bp.receiverLength * 0.5 - bp.barrelLength;

  if (w.category === 'pistol') {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(bp.receiverWidth * 0.92, bp.receiverHeight * 0.62, bp.receiverLength * 0.94),
      bodyMat
    );
    frame.position.set(0, 0, -bp.receiverLength * 0.08);
    root.add(frame);

    // Checkered grip + base heel pad
    const grip = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.9, 0.108, 0.044), gripMat);
    grip.position.set(0, -0.056, 0.055);
    grip.rotation.x = 0.24;
    const gripPanel = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.96, 0.08, 0.028), gripMat);
    gripPanel.position.set(0, -0.056, 0.055);
    gripPanel.rotation.x = 0.24;
    root.add(grip, gripPanel);

    const guardBot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.05), MATS.darkSteel);
    guardBot.position.set(0, -0.032, 0.005);
    const guardFront = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.028, 0.008), MATS.darkSteel);
    guardFront.position.set(0, -0.018, -0.018);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.018, 0.006), MATS.chromeSteel);
    trigger.position.set(0, -0.018, 0.012);
    trigger.rotation.x = 0.35;
    root.add(guardBot, guardFront, trigger);

    // Animated sculpted slide with serrations, ejection port, and hammer
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(bp.receiverWidth, bp.receiverHeight * 0.86, bp.receiverLength),
      accentMat
    );
    slide.position.set(0, bp.receiverHeight * 0.64, -bp.receiverLength * 0.06);
    slideOrBolt.add(slide);

    for (let s = 0; s < 5; s++) {
      const serr = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 1.04, bp.receiverHeight * 0.64, 0.004), MATS.darkSteel);
      serr.position.set(0, bp.receiverHeight * 0.64, bp.receiverLength * 0.28 + s * 0.008);
      slideOrBolt.add(serr);
    }

    const pPort = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.56, 0.01, 0.038), MATS.chromeSteel);
    pPort.position.set(bp.receiverWidth * 0.25, bp.receiverHeight * 0.92, -0.015);
    slideOrBolt.add(pPort);

    // Glowing tritium 3-dot combat iron sights
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.012), MATS.darkSteel);
    rearSight.position.set(0, bp.receiverHeight * 1.15, bp.receiverLength * 0.38);
    const rearDotL = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.003), MATS.tritiumGreen);
    rearDotL.position.set(-0.006, bp.receiverHeight * 1.19, bp.receiverLength * 0.42);
    const rearDotR = rearDotL.clone();
    rearDotR.position.x = 0.006;
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.009, 0.01), MATS.darkSteel);
    frontSight.position.set(0, bp.receiverHeight * 1.15, -bp.receiverLength * 0.5);
    const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0035, 0.003), MATS.opticDot);
    frontDot.position.set(0, bp.receiverHeight * 1.21, -bp.receiverLength * 0.495);
    slideOrBolt.add(rearSight, rearDotL, rearDotR, frontSight, frontDot);
    root.add(slideOrBolt);

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(bp.barrelRadius, bp.barrelRadius, bp.barrelLength, 12),
      MATS.chromeSteel
    );
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, bp.receiverHeight * 0.56, -bp.receiverLength * 0.38 - bp.barrelLength * 0.3);
    root.add(bar);

    if (bp.magStyle === 'drum') {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.054, 12), MATS.darkSteel);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0.016, -0.022);
      root.add(cyl);
    }

    if (bp.muzzleStyle === 'suppressor') {
      const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.15, 16), MATS.darkSteel);
      supp.rotation.x = Math.PI / 2;
      supp.position.set(0, bp.receiverHeight * 0.56, -bp.receiverLength * 0.55 - 0.08);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.022, 16), accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, bp.receiverHeight * 0.56, -bp.receiverLength * 0.55 - 0.015);
      root.add(supp, collar);
      muzzleZ = -bp.receiverLength * 0.55 - 0.16;
    } else if (bp.muzzleStyle === 'brake') {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.042), MATS.darkSteel);
      brk.position.set(0, bp.receiverHeight * 0.54, -bp.receiverLength * 0.56 - 0.02);
      root.add(brk);
      muzzleZ = -bp.receiverLength * 0.56 - 0.045;
    } else {
      muzzleZ = -bp.receiverLength * 0.56 - bp.barrelLength * 0.45;
    }

    // Magazine with visible top brass round & baseplate
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.098, 0.032), MATS.darkSteel);
    mag.position.set(0, -0.06, 0.058);
    mag.rotation.x = 0.24;
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.038), accentMat);
    basePlate.position.set(0, -0.106, 0.07);
    basePlate.rotation.x = 0.24;
    const topRound = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 8), MATS.brass);
    topRound.rotation.x = Math.PI / 2;
    topRound.position.set(0, -0.006, 0.045);
    magGroup.add(mag, basePlate, topRound);
    root.add(magGroup);

    const scopeG = attachScopeModel(w.scopeType, bp.receiverHeight * 1.12, 0.01);
    if (scopeG) slideOrBolt.add(scopeG);
  } else {
    // ==================== LONG GUNS (SHOTGUN / SMG / RIFLE / SNIPER / HEAVY) ====================
    const rec = new THREE.Mesh(
      new THREE.BoxGeometry(bp.receiverWidth, bp.receiverHeight, bp.receiverLength),
      bodyMat
    );
    root.add(rec);

    // Side rivets / selector detail
    for (let r = -1; r <= 1; r++) {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, bp.receiverWidth * 1.06, 6), MATS.chromeSteel);
      rivet.rotation.z = Math.PI / 2;
      rivet.position.set(0, -bp.receiverHeight * 0.22, r * bp.receiverLength * 0.28);
      root.add(rivet);
    }

    // LMG hinged top feed cover (flips open during heavy reload!)
    const topY = bp.receiverHeight * 0.5;
    if (w.category === 'heavy' && bp.magStyle === 'box_lmg') {
      topCoverGroup = new THREE.Group();
      topCoverGroup.position.set(0, topY, -bp.receiverLength * 0.35);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.94, 0.014, bp.receiverLength * 0.72), bodyMat);
      cover.position.set(0, 0.007, bp.receiverLength * 0.36);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.56, 0.01, bp.receiverLength * 0.65), railMat);
      rail.position.set(0, 0.016, bp.receiverLength * 0.36);
      topCoverGroup.add(cover, rail);
      addPicatinnyTeeth(topCoverGroup, bp.receiverWidth * 0.54, 0.022, 0.05, bp.receiverLength * 0.66);
      root.add(topCoverGroup);
    } else {
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(bp.receiverWidth * 0.56, 0.011, bp.receiverLength * 0.9),
        railMat
      );
      topRail.position.set(0, topY + 0.0055, -0.01);
      root.add(topRail);
      addPicatinnyTeeth(root, bp.receiverWidth * 0.54, topY + 0.012, -bp.receiverLength * 0.44, bp.receiverLength * 0.42);
    }

    // Ejection port + chrome bolt carrier
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.018, 0.066), MATS.darkSteel);
    port.position.set(bp.receiverWidth * 0.51, bp.receiverHeight * 0.16, -0.02);
    root.add(port);

    if (w.category === 'shotgun') {
      chamberShell = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.048, 10), MATS.hullRed);
      chamberShell.rotation.x = Math.PI / 2;
      chamberShell.position.set(bp.receiverWidth * 0.45, bp.receiverHeight * 0.16, -0.02);
      root.add(chamberShell);
    }

    const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.013, 0.064), MATS.chromeSteel);
    boltBody.position.set(bp.receiverWidth * 0.52, bp.receiverHeight * 0.16, -0.02);
    const boltKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.026, 8), MATS.darkSteel);
    boltKnob.rotation.z = Math.PI / 2;
    boltKnob.position.set(bp.receiverWidth * 0.52 + 0.015, bp.receiverHeight * 0.16, 0.0);
    slideOrBolt.add(boltBody, boltKnob);
    root.add(slideOrBolt);

    // Pistol grip + trigger guard + trigger
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.1, 0.043), gripMat);
    grip.position.set(0, -bp.receiverHeight * 0.5 - 0.044, bp.receiverLength * 0.28);
    grip.rotation.x = 0.26;
    const triggerG = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.028, 0.054), MATS.darkSteel);
    triggerG.position.set(0, -bp.receiverHeight * 0.5 - 0.014, bp.receiverLength * 0.12);
    const trigBlade = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.018, 0.007), MATS.chromeSteel);
    trigBlade.position.set(0, -bp.receiverHeight * 0.5 - 0.012, bp.receiverLength * 0.13);
    trigBlade.rotation.x = 0.3;
    root.add(grip, triggerG, trigBlade);

    // Stock
    const stockStartZ = bp.receiverLength * 0.5;
    if (bp.stockStyle === 'solid') {
      const stk = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.8, 0.088, 0.22), isWood ? gripMat : accentMat);
      stk.position.set(0, -0.012, stockStartZ + 0.105);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.84, 0.1, 0.018), MATS.darkSteel);
      pad.position.set(0, -0.014, stockStartZ + 0.215);
      root.add(stk, pad);
    } else if (bp.stockStyle === 'skeleton' || bp.stockStyle === 'folding') {
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.21), MATS.darkSteel);
      barTop.position.set(0, 0.012, stockStartZ + 0.105);
      const barBot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.21), MATS.darkSteel);
      barBot.position.set(0, -0.028, stockStartZ + 0.105);
      barBot.rotation.x = -0.14;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.088, 0.018), MATS.darkSteel);
      pad.position.set(0, -0.012, stockStartZ + 0.212);
      root.add(barTop, barBot, pad);
    } else if (bp.stockStyle === 'sniper_thumbhole') {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.034, 0.24), bodyMat);
      upper.position.set(0, 0.008, stockStartZ + 0.12);
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 0.105), accentMat);
      cheek.position.set(0, 0.034, stockStartZ + 0.11);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.22), bodyMat);
      lower.position.set(0, -0.045, stockStartZ + 0.11);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.098, 0.024), MATS.darkSteel);
      pad.position.set(0, -0.016, stockStartZ + 0.242);
      root.add(upper, cheek, lower, pad);
    } else if (bp.stockStyle === 'bullpup') {
      const butt = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth * 0.96, 0.11, 0.14), bodyMat);
      butt.position.set(0, -0.018, stockStartZ + 0.06);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(bp.receiverWidth, 0.116, 0.02), MATS.darkSteel);
      pad.position.set(0, -0.02, stockStartZ + 0.132);
      root.add(butt, pad);
    } else if (bp.stockStyle === 'lmg_heavy') {
      const stk = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.095, 0.23), gripMat);
      stk.position.set(0, -0.015, stockStartZ + 0.11);
      const shoulderRest = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 0.08), MATS.darkSteel);
      shoulderRest.position.set(0, 0.038, stockStartZ + 0.19);
      root.add(stk, shoulderRest);
    }

    // Handguard / Forend
    const hgLen = Math.min(bp.barrelLength * 0.64, 0.29);
    const hgZ = -bp.receiverLength * 0.5 - hgLen * 0.5;
    if (bp.handguardStyle === 'pump') {
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.175, 12), gripMat);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(0, -0.028, hgZ);
      pumpGroup.add(pump);
      for (let r = -4; r <= 4; r++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.0024, 6, 12), MATS.darkSteel);
        rib.position.set(0, -0.028, hgZ + r * 0.017);
        pumpGroup.add(rib);
      }
      root.add(pumpGroup);
    } else {
      const hg = new THREE.Mesh(
        new THREE.BoxGeometry(bp.receiverWidth * 0.9, bp.receiverHeight * 0.82, hgLen),
        bp.handguardStyle === 'wood' ? gripMat : accentMat
      );
      hg.position.set(0, -0.004, hgZ);
      root.add(hg);
      if (bp.handguardStyle === 'quadrail' || bp.handguardStyle === 'vented') {
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, hgLen * 0.88), railMat);
        railL.position.set(-bp.receiverWidth * 0.48, -0.004, hgZ);
        const railR = railL.clone();
        railR.position.x = bp.receiverWidth * 0.48;
        const railT = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, hgLen * 0.9), railMat);
        railT.position.set(0, bp.receiverHeight * 0.42, hgZ);
        root.add(railL, railR, railT);
        addPicatinnyTeeth(root, 0.018, bp.receiverHeight * 0.47, hgZ - hgLen * 0.42, hgZ + hgLen * 0.42);

        // Tactical side laser / PEQ module on railed SMGs & Assault Rifles
        if (w.category === 'rifle' || w.category === 'smg') {
          const peq = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.056), MATS.darkSteel);
          peq.position.set(bp.receiverWidth * 0.62, 0.004, hgZ - 0.02);
          const peqDot = new THREE.Mesh(new THREE.CircleGeometry(0.003, 6), MATS.opticDot);
          peqDot.position.set(bp.receiverWidth * 0.62, 0.004, hgZ - 0.049);
          root.add(peq, peqDot);
        }
      }
    }

    // Barrel + Cooling Shroud / Tube
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(bp.barrelRadius, bp.barrelRadius, bp.barrelLength, 14),
      MATS.darkSteel
    );
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0.014, -bp.receiverLength * 0.5 - bp.barrelLength * 0.5);
    root.add(bar);

    if (bp.magStyle === 'tube') {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(bp.barrelRadius * 0.9, bp.barrelRadius * 0.9, bp.barrelLength * 0.86, 12),
        bodyMat
      );
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, -0.024, -bp.receiverLength * 0.5 - bp.barrelLength * 0.43);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.054, 0.018), MATS.darkSteel);
      clamp.position.set(0, -0.004, -bp.receiverLength * 0.5 - bp.barrelLength * 0.78);
      root.add(tube, clamp);

      // SPAS-12 / vented heatshield collar
      if (bp.handguardStyle === 'vented') {
        const shield = new THREE.Mesh(
          new THREE.CylinderGeometry(bp.barrelRadius * 1.45, bp.barrelRadius * 1.45, bp.barrelLength * 0.52, 12, 1, true),
          MATS.darkSteel
        );
        shield.rotation.x = Math.PI / 2;
        shield.position.set(0, 0.015, hgZ - 0.03);
        root.add(shield);
      }
    } else if (bp.muzzleStyle === 'double_barrel') {
      const bar2 = bar.clone();
      bar2.position.y = -0.018;
      root.add(bar2);
    } else {
      const gasTube = new THREE.Mesh(
        new THREE.CylinderGeometry(bp.barrelRadius * 0.55, bp.barrelRadius * 0.55, hgLen * 0.9, 8),
        MATS.darkSteel
      );
      gasTube.rotation.x = Math.PI / 2;
      gasTube.position.set(0, 0.032, hgZ);
      root.add(gasTube);
    }

    // Front iron sight + tritium dot
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.028, 0.014), MATS.darkSteel);
    frontPost.position.set(0, 0.03, -bp.receiverLength * 0.5 - bp.barrelLength * 0.82);
    root.add(frontPost);
    if (w.scopeType === 'none') {
      const frontTip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), MATS.tritiumGreen);
      frontTip.position.set(0, 0.044, -bp.receiverLength * 0.5 - bp.barrelLength * 0.82);
      root.add(frontTip);
    }

    // Muzzle attachments
    const mTipZ = -bp.receiverLength * 0.5 - bp.barrelLength;
    if (bp.muzzleStyle === 'suppressor') {
      const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.195, 16), MATS.darkSteel);
      supp.rotation.x = Math.PI / 2;
      supp.position.set(0, 0.014, mTipZ - 0.04);
      const baffleBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.0235, 0.022, 16), accentMat);
      baffleBand.rotation.x = Math.PI / 2;
      baffleBand.position.set(0, 0.014, mTipZ + 0.025);
      root.add(supp, baffleBand);
      muzzleZ = mTipZ - 0.14;
    } else if (bp.muzzleStyle === 'brake') {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.058), MATS.darkSteel);
      brk.position.set(0, 0.014, mTipZ - 0.022);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.012, 0.014), MATS.chromeSteel);
      vent.position.set(0, 0.014, mTipZ - 0.022);
      root.add(brk, vent);
      muzzleZ = mTipZ - 0.052;
    } else if (bp.muzzleStyle === 'cone') {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.013, 0.046, 10), MATS.darkSteel);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(0, 0.014, mTipZ - 0.02);
      root.add(cone);
      muzzleZ = mTipZ - 0.046;
    }

    if (bp.hasVerticalGrip) {
      const vgrip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.095, 10), gripMat);
      vgrip.position.set(0, -0.072, hgZ - 0.02);
      root.add(vgrip);
    }
    if (bp.hasTopHandle) {
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.19), bodyMat);
      barH.position.set(0, bp.receiverHeight * 0.5 + 0.042, -0.03);
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.038, 0.024), bodyMat);
      legF.position.set(0, bp.receiverHeight * 0.5 + 0.02, -0.11);
      const legB = legF.clone();
      legB.position.z = 0.055;
      root.add(barH, legF, legB);
    }
    if (bp.hasBipod) {
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.175, 8), MATS.darkSteel);
        leg.rotation.x = Math.PI / 2;
        leg.position.set(s * 0.024, -0.028, hgZ - 0.05);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 8), MATS.darkSteel);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(s * 0.024, -0.028, hgZ - 0.135);
        root.add(leg, foot);
      }
    }

    // Magazines with visible cartridges & baseplates
    const magZ = bp.stockStyle === 'bullpup' ? bp.receiverLength * 0.42 : -bp.receiverLength * 0.18;
    if (bp.magStyle === 'curved_ak') {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.145, 0.056), gripMat);
      m1.position.set(0, -bp.receiverHeight * 0.5 - 0.068, magZ);
      m1.rotation.x = -0.2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.012, 0.06), MATS.darkSteel);
      base.position.set(0, -bp.receiverHeight * 0.5 - 0.138, magZ + 0.014);
      base.rotation.x = -0.2;
      const brassTop = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.042, 8), MATS.brass);
      brassTop.rotation.x = Math.PI / 2;
      brassTop.position.set(0, -bp.receiverHeight * 0.5 + 0.002, magZ - 0.012);
      magGroup.add(m1, base, brassTop);
    } else if (bp.magStyle === 'straight_ar' || bp.magStyle === 'sniper_short') {
      const h = bp.magStyle === 'sniper_short' ? 0.075 : 0.135;
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, h, 0.058), MATS.darkSteel);
      m1.position.set(0, -bp.receiverHeight * 0.5 - h * 0.48, magZ);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.012, 0.062), accentMat);
      base.position.set(0, -bp.receiverHeight * 0.5 - h * 0.96, magZ);
      const brassTop = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.044, 8), MATS.brass);
      brassTop.rotation.x = Math.PI / 2;
      brassTop.position.set(0, -bp.receiverHeight * 0.5 + 0.002, magZ);
      magGroup.add(m1, base, brassTop);
    } else if (bp.magStyle === 'drum') {
      const drm = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.044, 18), MATS.darkSteel);
      drm.rotation.x = Math.PI / 2;
      drm.position.set(0, -bp.receiverHeight * 0.5 - 0.055, magZ);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.048, 12), accentMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0, -bp.receiverHeight * 0.5 - 0.055, magZ);
      magGroup.add(drm, hub);
    } else if (bp.magStyle === 'box_lmg') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.115, 0.095), accentMat);
      box.position.set(-0.022, -bp.receiverHeight * 0.5 - 0.06, magZ);
      magGroup.add(box);
      beltGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.045, 6), MATS.brass);
        round.rotation.x = Math.PI / 2;
        round.position.set(-0.045 + i * 0.009, -0.005 + i * 0.007, magZ);
        beltGroup.add(round);
      }
      root.add(beltGroup);
    } else if (bp.magStyle === 'helical') {
      const hel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 14), MATS.darkSteel);
      hel.rotation.x = Math.PI / 2;
      hel.position.set(0, -0.036, hgZ);
      magGroup.add(hel);
    } else if (bp.magStyle === 'p90_top') {
      const topM = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.022, 0.21), MATS.std('#423828', 0.36, 0.22, 'polymer'));
      topM.position.set(0, bp.receiverHeight * 0.5 + 0.018, -0.02);
      magGroup.add(topM);
    } else if (bp.magStyle === 'pistol') {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.115, 0.032), MATS.darkSteel);
      m1.position.set(0, -bp.receiverHeight * 0.5 - 0.055, bp.receiverLength * 0.28);
      m1.rotation.x = 0.22;
      magGroup.add(m1);
    }
    root.add(magGroup);

    const scopeBaseY = bp.receiverHeight * 0.5 + (bp.hasTopHandle ? 0.05 : 0.012);
    const scopeG = attachScopeModel(w.scopeType, scopeBaseY, 0.0);
    if (scopeG) {
      if (topCoverGroup) topCoverGroup.add(scopeG);
      else root.add(scopeG);
    }
  }

  const muzzleFlash = buildMuzzleFlash(
    bp.muzzleStyle === 'suppressor',
    w.category === 'shotgun' || w.category === 'sniper' || w.category === 'heavy' ? 1.35 : 0.95
  );
  muzzleFlash.position.set(0, w.category === 'pistol' ? bp.receiverHeight * 0.56 : 0.014, muzzleZ - 0.04);
  root.add(muzzleFlash);

  return {
    root,
    slideOrBolt,
    magGroup,
    pumpGroup,
    topCoverGroup,
    beltGroup,
    chamberShell,
    muzzleFlash,
  };
}
