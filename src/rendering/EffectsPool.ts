import * as THREE from 'three';
import { SurfaceType } from '../core/Physics';

interface SmokeParticle {
  mesh: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  velX: number;
  velY: number;
  velZ: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

interface ShellCasing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  life: number;
  bounced: boolean;
}

interface TracerSlot {
  life: number;
  maxLife: number;
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  len: number;
}

export type GibKind = 'arm' | 'leg' | 'helmet' | 'bone' | 'flesh';

interface GibChunk {
  kind: GibKind;
  slotIdx: number;
  active: boolean;
  x: number;
  y: number;
  z: number;
  floorY: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  sx: number;
  sy: number;
  sz: number;
  life: number;
  bounces: number;
}

// Reusable scratch math objects (ZERO per-frame GC allocations)
const _m4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _target = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _zeroScale = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * Ultra-fast InstancedMesh FX pool designed to sustain locked 60/120 FPS even during
 * close-range shotgun blasts, LMG bursts, and chain explosions:
 * - Sparks/blood/debris: 1 draw call (InstancedMesh with instanceColor)
 * - Decals: 3 draw calls (bullet concrete, wood hole, blood splatter)
 * - Shells: 2 draw calls (brass casings + 12ga shotgun hulls)
 * - Tracers: 1 draw call (InstancedMesh with instanceColor)
 * - Anatomical 3D dismemberment gibs: 5 dedicated InstancedMeshes (arm, leg+boot, helmet, bone, flesh)
 */
export class EffectsPool {
  private readonly smokePool: SmokeParticle[] = [];
  private smokeCursor = 0;

  private readonly sparkCap: number;
  private readonly sparkData: SparkParticle[] = [];
  private readonly sparkInst: THREE.InstancedMesh;
  private sparkCursor = 0;
  private sparkDirty = false;

  private readonly decalMaxPerType: number;
  private activeDecalPerType: number;
  private readonly bulletDecalInst: THREE.InstancedMesh;
  private readonly woodDecalInst: THREE.InstancedMesh;
  private readonly bloodDecalInst: THREE.InstancedMesh;
  private bulletCursor = 0;
  private woodCursor = 0;
  private bloodCursor = 0;

  private readonly maxBrass: number;
  private readonly maxHull: number;
  private activeShellLimit: number;
  private readonly brassData: ShellCasing[] = [];
  private readonly hullData: ShellCasing[] = [];
  private readonly brassInst: THREE.InstancedMesh;
  private readonly hullInst: THREE.InstancedMesh;
  private brassCursor = 0;
  private hullCursor = 0;
  private brassDirty = false;
  private hullDirty = false;

  private readonly tracerCap = 18;
  private readonly tracerData: TracerSlot[] = [];
  private readonly tracerInst: THREE.InstancedMesh;
  private tracerCursor = 0;
  private tracerDirty = false;

  private readonly gibSlots: Record<GibKind, { inst: THREE.InstancedMesh; cap: number; cursor: number; dirty: boolean }>;
  private readonly gibData: GibChunk[] = [];

  private weatherDensity = 1.0;
  private readonly isMobile: boolean;

  private readonly muzzleLight: THREE.PointLight;
  private muzzleLightTimer = 0;

  private readonly smokeTex: THREE.CanvasTexture;
  private readonly bulletTex: THREE.CanvasTexture;
  private readonly woodTex: THREE.CanvasTexture;
  private readonly bloodTex: THREE.CanvasTexture;
  private readonly scorchTex: THREE.CanvasTexture;
  private readonly scorchDecalInst: THREE.InstancedMesh;
  private scorchCursor = 0;

  private readonly blastEffects: Array<{
    fireball: THREE.Mesh;
    fireMat: THREE.MeshBasicMaterial;
    innerCore: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    light: THREE.PointLight;
    life: number;
    maxLife: number;
  }> = [];
  private blastCursor = 0;

  public onShellBounce?: (isShotgun: boolean) => void;

  constructor(scene: THREE.Scene, isMobile: boolean) {
    this.isMobile = isMobile;
    this.sparkCap = isMobile ? 64 : 112;
    this.decalMaxPerType = isMobile ? 48 : 80;
    this.activeDecalPerType = isMobile ? 32 : 56;
    this.maxBrass = isMobile ? 22 : 36;
    this.maxHull = isMobile ? 14 : 24;
    this.activeShellLimit = this.maxBrass;

    this.muzzleLight = new THREE.PointLight('#ffbb66', 0, 14, 1.8);
    scene.add(this.muzzleLight);

    this.smokeTex = this.createSmokeTex();
    this.bulletTex = this.createBulletHoleTex(false);
    this.woodTex = this.createBulletHoleTex(true);
    this.bloodTex = this.createBloodTex();
    this.scorchTex = this.createScorchTex();

    // Smoke sprite pool
    const maxSmoke = isMobile ? 16 : 24;
    for (let i = 0; i < maxSmoke; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        color: '#b8bec4',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Sprite(mat);
      mesh.visible = false;
      scene.add(mesh);
      this.smokePool.push({
        mesh,
        mat,
        velX: 0,
        velY: 0,
        velZ: 0,
        life: 0,
        maxLife: 1,
        startScale: 0.15,
        endScale: 0.9,
        baseOpacity: 0.4,
      });
    }

    // Sparks / blood / concrete debris InstancedMesh (1 draw call)
    const sparkGeo = new THREE.BoxGeometry(0.028, 0.028, 0.13);
    const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, this.sparkCap);
    this.sparkInst.frustumCulled = false;
    this.sparkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.sparkCap; i++) {
      this.sparkData.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.3, r: 1, g: 0.8, b: 0.4 });
      this.sparkInst.setMatrixAt(i, _zeroScale);
      this.sparkInst.setColorAt(i, _color.setRGB(1, 0.8, 0.4));
    }
    this.sparkInst.instanceMatrix.needsUpdate = true;
    if (this.sparkInst.instanceColor) this.sparkInst.instanceColor.needsUpdate = true;
    scene.add(this.sparkInst);

    // 3 InstancedMesh decal ring buffers
    const decalGeo = new THREE.PlaneGeometry(0.11, 0.11);
    const bloodGeo = new THREE.PlaneGeometry(0.36, 0.36);
    const makeDecalInst = (geo: THREE.PlaneGeometry, tex: THREE.CanvasTexture) => {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const inst = new THREE.InstancedMesh(geo, mat, this.decalMaxPerType);
      inst.frustumCulled = false;
      for (let i = 0; i < this.decalMaxPerType; i++) inst.setMatrixAt(i, _zeroScale);
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
      return inst;
    };
    this.bulletDecalInst = makeDecalInst(decalGeo, this.bulletTex);
    this.woodDecalInst = makeDecalInst(decalGeo, this.woodTex);
    this.bloodDecalInst = makeDecalInst(bloodGeo, this.bloodTex);
    this.scorchDecalInst = makeDecalInst(new THREE.PlaneGeometry(3.4, 3.4), this.scorchTex);

    // Multi-stage Barrel Explosion Blast Pool (fireball + white-hot core + shockwave ring + blast light)
    const fireGeo = new THREE.SphereGeometry(1.0, 14, 12);
    const coreGeo = new THREE.SphereGeometry(0.65, 10, 10);
    const ringGeo = new THREE.RingGeometry(0.55, 1.0, 28);
    ringGeo.rotateX(-Math.PI * 0.5);

    for (let i = 0; i < 4; i++) {
      const fireMat = new THREE.MeshBasicMaterial({
        color: '#ff6e1a',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const fireball = new THREE.Mesh(fireGeo, fireMat);
      fireball.visible = false;
      scene.add(fireball);

      const coreMat = new THREE.MeshBasicMaterial({
        color: '#fff4c2',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const innerCore = new THREE.Mesh(coreGeo, coreMat);
      innerCore.visible = false;
      scene.add(innerCore);

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#ffae44',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.visible = false;
      scene.add(ring);

      const light = new THREE.PointLight('#ff7722', 0, 26, 1.5);
      scene.add(light);

      this.blastEffects.push({
        fireball,
        fireMat,
        innerCore,
        coreMat,
        ring,
        ringMat,
        light,
        life: 0,
        maxLife: 0.65,
      });
    }

    // Shell casing InstancedMeshes
    const brassGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.032, 6);
    const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a34b', metalness: 0.9, roughness: 0.25 });
    this.brassInst = new THREE.InstancedMesh(brassGeo, brassMat, this.maxBrass);
    this.brassInst.frustumCulled = false;
    this.brassInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.maxBrass; i++) {
      this.brassData.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, life: 0, bounced: false });
      this.brassInst.setMatrixAt(i, _zeroScale);
    }
    this.brassInst.instanceMatrix.needsUpdate = true;
    scene.add(this.brassInst);

    const hullGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.068, 7);
    const hullMat = new THREE.MeshStandardMaterial({ color: '#9c221d', metalness: 0.25, roughness: 0.52 });
    this.hullInst = new THREE.InstancedMesh(hullGeo, hullMat, this.maxHull);
    this.hullInst.frustumCulled = false;
    this.hullInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.maxHull; i++) {
      this.hullData.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, life: 0, bounced: false });
      this.hullInst.setMatrixAt(i, _zeroScale);
    }
    this.hullInst.instanceMatrix.needsUpdate = true;
    scene.add(this.hullInst);

    // Tracer InstancedMesh
    const tracerGeo = new THREE.BoxGeometry(0.018, 0.018, 1.0);
    const tracerMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72, depthWrite: false });
    this.tracerInst = new THREE.InstancedMesh(tracerGeo, tracerMat, this.tracerCap);
    this.tracerInst.frustumCulled = false;
    this.tracerInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.tracerCap; i++) {
      this.tracerData.push({ life: 0, maxLife: 0.06, px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0, len: 1 });
      this.tracerInst.setMatrixAt(i, _zeroScale);
      this.tracerInst.setColorAt(i, _color.setHex(0xffd996));
    }
    this.tracerInst.instanceMatrix.needsUpdate = true;
    if (this.tracerInst.instanceColor) this.tracerInst.instanceColor.needsUpdate = true;
    scene.add(this.tracerInst);

    // Anatomical 3D Dismemberment / Gib Pools (5 distinct sculpted shapes!)
    const gibMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.58,
      metalness: 0.16,
    });

    const armGeo = this.createSeveredArmGeo();
    const legGeo = this.createSeveredLegGeo();
    const helmetGeo = this.createHelmetGibGeo();
    const boneGeo = new THREE.CylinderGeometry(0.018, 0.025, 0.24, 7);
    const fleshGeo = new THREE.DodecahedronGeometry(0.088, 0);

    const makeGibInst = (kind: GibKind, geo: THREE.BufferGeometry, cap: number, defaultHex: number) => {
      const inst = new THREE.InstancedMesh(geo, gibMat, cap);
      inst.frustumCulled = false;
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < cap; i++) {
        inst.setMatrixAt(i, _zeroScale);
        inst.setColorAt(i, _color.setHex(defaultHex));
        this.gibData.push({
          kind,
          slotIdx: i,
          active: false,
          x: 0,
          y: 0,
          z: 0,
          floorY: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          vrx: 0,
          vry: 0,
          vrz: 0,
          sx: 1,
          sy: 1,
          sz: 1,
          life: 0,
          bounces: 0,
        });
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      scene.add(inst);
      return { inst, cap, cursor: 0, dirty: false };
    };

    this.gibSlots = {
      arm: makeGibInst('arm', armGeo, isMobile ? 14 : 24, 0x3b4d3e),
      leg: makeGibInst('leg', legGeo, isMobile ? 14 : 24, 0x262b33),
      helmet: makeGibInst('helmet', helmetGeo, isMobile ? 12 : 20, 0x3a4236),
      bone: makeGibInst('bone', boneGeo, isMobile ? 20 : 36, 0xd8ccb4),
      flesh: makeGibInst('flesh', fleshGeo, isMobile ? 42 : 76, 0x7c0e10),
    };
  }

  private createSeveredArmGeo(): THREE.ExtrudeGeometry {
    const sh = new THREE.Shape();
    sh.moveTo(-0.045, -0.2);
    sh.lineTo(0.045, -0.2);
    sh.lineTo(0.04, 0.04);
    sh.lineTo(0.048, 0.12);
    sh.lineTo(0.046, 0.21);
    sh.lineTo(-0.028, 0.22);
    sh.lineTo(-0.055, 0.14);
    sh.lineTo(-0.036, 0.04);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.068,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.016,
      bevelThickness: 0.016,
    });
    geo.center();
    return geo;
  }

  private createSeveredLegGeo(): THREE.ExtrudeGeometry {
    const sh = new THREE.Shape();
    sh.moveTo(-0.055, 0.24);
    sh.lineTo(0.055, 0.24);
    sh.lineTo(0.048, -0.1);
    sh.lineTo(0.145, -0.14);
    sh.lineTo(0.155, -0.21);
    sh.lineTo(-0.062, -0.21);
    sh.lineTo(-0.058, -0.1);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.095,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.018,
    });
    geo.center();
    return geo;
  }

  private createHelmetGibGeo(): THREE.LatheGeometry {
    const pts = [
      new THREE.Vector2(0.0, 0.12),
      new THREE.Vector2(0.075, 0.112),
      new THREE.Vector2(0.132, 0.072),
      new THREE.Vector2(0.156, 0.006),
      new THREE.Vector2(0.168, -0.032),
      new THREE.Vector2(0.145, -0.025),
      new THREE.Vector2(0.125, 0.045),
      new THREE.Vector2(0.0, 0.09),
    ];
    return new THREE.LatheGeometry(pts, 14);
  }

  private createSmokeTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(24, 24, 3, 24, 24, 23);
    g.addColorStop(0, 'rgba(215,220,225,0.8)');
    g.addColorStop(0.55, 'rgba(155,165,175,0.38)');
    g.addColorStop(1, 'rgba(110,120,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 48, 48);
    return new THREE.CanvasTexture(c);
  }

  private createBulletHoleTex(warmWood: boolean): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(24, 24, 2, 24, 24, 20);
    g.addColorStop(0, 'rgba(8,8,8,0.96)');
    g.addColorStop(0.3, warmWood ? 'rgba(65,42,24,0.86)' : 'rgba(52,54,56,0.84)');
    g.addColorStop(0.65, warmWood ? 'rgba(95,70,46,0.32)' : 'rgba(90,94,98,0.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 48, 48);
    return new THREE.CanvasTexture(c);
  }

  private createBloodTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(98, 10, 12, 0.9)';
    ctx.beginPath();
    ctx.arc(32, 32, 14, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 12 + Math.random() * 14;
      const r = 2.5 + Math.random() * 4.5;
      ctx.beginPath();
      ctx.arc(32 + Math.cos(ang) * dist, 32 + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  private createScorchTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(48, 48, 4, 48, 48, 46);
    g.addColorStop(0, 'rgba(6, 5, 4, 0.94)');
    g.addColorStop(0.45, 'rgba(18, 13, 10, 0.78)');
    g.addColorStop(0.78, 'rgba(34, 24, 16, 0.32)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
    return new THREE.CanvasTexture(c);
  }

  public setBudget(decalLimit: 'low' | 'medium' | 'high' | 'ultra', weatherDensity: number): void {
    this.weatherDensity = Math.max(0.25, Math.min(1, weatherDensity));
    const decalScale = decalLimit === 'low' ? 0.35 : decalLimit === 'medium' ? 0.65 : decalLimit === 'high' ? 0.88 : 1.0;
    const shellScale = decalLimit === 'low' ? 0.35 : decalLimit === 'medium' ? 0.6 : decalLimit === 'high' ? 0.85 : 1.0;
    this.activeDecalPerType = Math.max(8, Math.floor(this.decalMaxPerType * decalScale));
    this.activeShellLimit = Math.max(6, Math.floor(this.maxBrass * shellScale));
    this.bulletCursor %= this.activeDecalPerType;
    this.woodCursor %= this.activeDecalPerType;
    this.bloodCursor %= this.activeDecalPerType;
    this.brassCursor %= this.activeShellLimit;
  }

  public triggerMuzzleFlash(pos: THREE.Vector3, intensity = 9.0, smokeCount = 3, forwardDir?: THREE.Vector3): void {
    this.muzzleLight.position.copy(pos);
    this.muzzleLight.intensity = intensity;
    this.muzzleLightTimer = 0.065;

    const maxSmokePerShot = this.isMobile ? 2 : 3;
    const scaledSmoke = Math.min(maxSmokePerShot, Math.max(1, Math.round(smokeCount * (0.4 + this.weatherDensity * 0.5))));
    const fx = forwardDir ? forwardDir.x : 0;
    const fy = forwardDir ? forwardDir.y : 0;
    const fz = forwardDir ? forwardDir.z : -1;

    for (let i = 0; i < scaledSmoke; i++) {
      const sp = 0.5 + Math.random() * 0.55;
      this.spawnSmoke(
        pos.x + (Math.random() - 0.5) * 0.06,
        pos.y + (Math.random() - 0.5) * 0.06,
        pos.z + (Math.random() - 0.5) * 0.06,
        fx * sp + (Math.random() - 0.5) * 0.5,
        fy * sp + 0.3 + Math.random() * 0.45,
        fz * sp + (Math.random() - 0.5) * 0.5,
        0.14,
        0.78 + Math.random() * 0.35,
        0.26,
        0.48 + Math.random() * 0.25
      );
    }

    const sparkCount = smokeCount >= 4 ? 2 : 1;
    for (let i = 0; i < sparkCount; i++) {
      this.spawnDebris(pos.x, pos.y, pos.z, fx, fy, fz, 1.0, 0.82, 0.42, 5.2 + Math.random() * 2.2);
    }
  }

  public spawnSmoke(
    px: number,
    py: number,
    pz: number,
    vx: number,
    vy: number,
    vz: number,
    startScale: number,
    endScale: number,
    opacity: number,
    maxLife: number
  ): void {
    const slot = this.smokePool[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokePool.length;
    slot.mesh.position.set(px, py, pz);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
    slot.velX = vx;
    slot.velY = vy;
    slot.velZ = vz;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.baseOpacity = opacity;
    slot.maxLife = maxLife;
    slot.life = maxLife;
  }

  public spawnImpact(point: THREE.Vector3, normal: THREE.Vector3, surface: SurfaceType, allowDecal = true): void {
    if (allowDecal) {
      const isWood = surface === 'wood' || surface === 'drywall';
      const inst = isWood ? this.woodDecalInst : this.bulletDecalInst;
      const idx = isWood ? this.woodCursor : this.bulletCursor;
      if (isWood) this.woodCursor = (this.woodCursor + 1) % this.activeDecalPerType;
      else this.bulletCursor = (this.bulletCursor + 1) % this.activeDecalPerType;

      _pos.set(point.x + normal.x * 0.012, point.y + normal.y * 0.012, point.z + normal.z * 0.012);
      _target.set(_pos.x + normal.x, _pos.y + normal.y, _pos.z + normal.z);
      _lookMat.lookAt(_target, _pos, _up);
      _quat.setFromRotationMatrix(_lookMat);
      const sc = 0.8 + Math.random() * 0.45;
      _scale.set(sc, sc, 1);
      _m4.compose(_pos, _quat, _scale);
      inst.setMatrixAt(idx, _m4);
      inst.instanceMatrix.needsUpdate = true;
    }

    let r = 0.7;
    let g = 0.68;
    let b = 0.64;
    const count = allowDecal ? (surface === 'metal' ? 5 : 3) : 2;
    let speed = 4.0;
    if (surface === 'metal') {
      r = 1.0;
      g = 0.8;
      b = 0.4;
      speed = 6.2;
    } else if (surface === 'wood' || surface === 'drywall') {
      r = 0.56;
      g = 0.41;
      b = 0.26;
    } else if (surface === 'dirt') {
      r = 0.46;
      g = 0.36;
      b = 0.26;
    }
    for (let i = 0; i < count; i++) {
      this.spawnDebris(point.x, point.y, point.z, normal.x, normal.y, normal.z, r, g, b, speed);
    }

    if (allowDecal) {
      this.spawnSmoke(
        point.x + normal.x * 0.05,
        point.y + normal.y * 0.05,
        point.z + normal.z * 0.05,
        normal.x * 0.7,
        normal.y * 0.7 + 0.45,
        normal.z * 0.7,
        0.12,
        0.58,
        0.24,
        0.44
      );
    }
  }

  public spawnBlood(
    point: THREE.Vector3,
    dir: THREE.Vector3,
    isHeadshot: boolean,
    allowDecal = true,
    floorY = 0
  ): void {
    const count = allowDecal ? (isHeadshot ? 8 : 4) : 2;
    const speed = isHeadshot ? 5.8 : 4.2;
    for (let i = 0; i < count; i++) {
      this.spawnDebris(point.x, point.y, point.z, -dir.x, -dir.y, -dir.z, 0.58, 0.05, 0.05, speed);
    }
    if (allowDecal) {
      const idx = this.bloodCursor;
      this.bloodCursor = (this.bloodCursor + 1) % this.activeDecalPerType;
      _pos.set(
        point.x + (Math.random() - 0.5) * 0.36,
        floorY + 0.026,
        point.z + (Math.random() - 0.5) * 0.36
      );
      _euler.set(-Math.PI * 0.5, 0, Math.random() * Math.PI * 2);
      _quat.setFromEuler(_euler);
      const sc = isHeadshot ? 1.4 : 0.9 + Math.random() * 0.45;
      _scale.set(sc, sc, 1);
      _m4.compose(_pos, _quat, _scale);
      this.bloodDecalInst.setMatrixAt(idx, _m4);
      this.bloodDecalInst.instanceMatrix.needsUpdate = true;
    }
  }

  private allocGib(
    kind: GibKind,
    originX: number,
    originY: number,
    originZ: number,
    impactDir: THREE.Vector3,
    floorY: number,
    speed: number,
    liftBias: number,
    colorHex: string | number,
    sx: number,
    sy: number,
    sz: number,
    maxLife: number
  ): void {
    const pool = this.gibSlots[kind];
    const slotIdx = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.cap;

    let chunk: GibChunk | undefined;
    for (let i = 0; i < this.gibData.length; i++) {
      const c = this.gibData[i];
      if (c.kind === kind && c.slotIdx === slotIdx) {
        chunk = c;
        break;
      }
    }
    if (!chunk) return;

    chunk.active = true;
    chunk.floorY = floorY;
    chunk.x = originX;
    chunk.y = originY;
    chunk.z = originZ;
    chunk.vx = impactDir.x * speed * 0.68 + (Math.random() - 0.5) * speed;
    chunk.vy = liftBias + Math.random() * (speed * 0.62);
    chunk.vz = impactDir.z * speed * 0.68 + (Math.random() - 0.5) * speed;
    chunk.rx = Math.random() * 6.28;
    chunk.ry = Math.random() * 6.28;
    chunk.rz = Math.random() * 6.28;
    chunk.vrx = (Math.random() - 0.5) * 16;
    chunk.vry = (Math.random() - 0.5) * 14;
    chunk.vrz = (Math.random() - 0.5) * 16;
    chunk.sx = sx;
    chunk.sy = sy;
    chunk.sz = sz;
    chunk.bounces = 0;
    chunk.life = maxLife + Math.random() * 2.5;

    if (typeof colorHex === 'number') _color.setHex(colorHex);
    else _color.set(colorHex);
    pool.inst.setColorAt(slotIdx, _color);
    if (pool.inst.instanceColor) pool.inst.instanceColor.needsUpdate = true;
    pool.dirty = true;
  }

  /** Launches a single severed anatomical limb (arm+glove or leg+boot) */
  public spawnSeveredLimb(
    kind: 'arm' | 'leg',
    origin: THREE.Vector3,
    impactDir: THREE.Vector3,
    floorY: number,
    uniformHex: string
  ): void {
    const maxLife = this.isMobile ? 9.5 : 14.0;
    this.allocGib(
      kind,
      origin.x + (Math.random() - 0.5) * 0.14,
      origin.y,
      origin.z + (Math.random() - 0.5) * 0.14,
      impactDir,
      floorY,
      4.8,
      2.6,
      uniformHex,
      1.0,
      1.0,
      1.0,
      maxLife
    );
    this.allocGib('bone', origin.x, origin.y, origin.z, impactDir, floorY, 4.4, 2.5, 0xd8ccb4, 0.85, 0.85, 0.85, maxLife);
    for (let i = 0; i < 3; i++) {
      this.allocGib(
        'flesh',
        origin.x + (Math.random() - 0.5) * 0.2,
        origin.y,
        origin.z + (Math.random() - 0.5) * 0.2,
        impactDir,
        floorY,
        4.6,
        2.4,
        i % 2 === 0 ? 0x820f12 : 0x54080a,
        0.8 + Math.random() * 0.5,
        0.75 + Math.random() * 0.4,
        0.8 + Math.random() * 0.5,
        maxLife
      );
    }
  }

  /** Launches tumbling anatomical limbs, ballistic helmet, bones & gore chunks across dedicated pools */
  public spawnGibBurst(
    origin: THREE.Vector3,
    impactDir: THREE.Vector3,
    floorY: number,
    isHeadshot: boolean,
    isExplosive: boolean,
    armorHex: string,
    helmetHex: string,
    pantsHex = '#283038'
  ): void {
    const baseSpeed = isExplosive ? 7.2 : isHeadshot ? 5.6 : 4.2;
    const maxLife = this.isMobile ? 8.5 : 13.5;

    if (isHeadshot || isExplosive) {
      this.allocGib('helmet', origin.x, origin.y + 0.1, origin.z, impactDir, floorY, baseSpeed * 0.95, 3.2, helmetHex, 1.0, 1.0, 1.0, maxLife);
    }

    if (isExplosive) {
      this.allocGib('arm', origin.x - 0.2, origin.y + 0.1, origin.z, impactDir, floorY, baseSpeed, 3.1, armorHex, 1.0, 1.0, 1.0, maxLife);
      this.allocGib('arm', origin.x + 0.2, origin.y + 0.1, origin.z, impactDir, floorY, baseSpeed, 2.9, armorHex, 1.0, 1.0, 1.0, maxLife);
      this.allocGib('leg', origin.x - 0.16, origin.y - 0.2, origin.z, impactDir, floorY, baseSpeed * 0.9, 2.4, pantsHex, 1.0, 1.0, 1.0, maxLife);
      this.allocGib('leg', origin.x + 0.16, origin.y - 0.2, origin.z, impactDir, floorY, baseSpeed * 0.9, 2.5, pantsHex, 1.0, 1.0, 1.0, maxLife);
    }

    const boneCount = isExplosive ? 4 : isHeadshot ? 2 : 1;
    for (let i = 0; i < boneCount; i++) {
      this.allocGib('bone', origin.x, origin.y, origin.z, impactDir, floorY, baseSpeed * 0.88, 2.6, 0xd8ccb4, 0.9, 0.9, 0.9, maxLife);
    }

    const fleshCount = isExplosive ? (this.isMobile ? 8 : 13) : isHeadshot ? (this.isMobile ? 5 : 7) : 3;
    for (let i = 0; i < fleshCount; i++) {
      const sc = 0.65 + Math.random() * 0.78;
      this.allocGib(
        'flesh',
        origin.x + (Math.random() - 0.5) * 0.26,
        origin.y + (Math.random() - 0.5) * (isExplosive ? 0.55 : 0.2),
        origin.z + (Math.random() - 0.5) * 0.26,
        impactDir,
        floorY,
        baseSpeed * (0.55 + Math.random() * 0.7),
        2.3,
        i % 2 === 0 ? 0x820f12 : 0x52090b,
        sc,
        sc * 0.85,
        sc * (0.85 + Math.random() * 0.4),
        maxLife
      );
    }

    // Crimson blood droplets & floor splatters
    const drops = isExplosive ? 12 : isHeadshot ? 9 : 4;
    for (let i = 0; i < drops; i++) {
      this.spawnDebris(origin.x, origin.y, origin.z, impactDir.x, 0.35, impactDir.z, 0.64, 0.04, 0.05, isExplosive ? 7.8 : 5.8);
    }
    const splatters = isExplosive ? 3 : isHeadshot ? 2 : 1;
    for (let s = 0; s < splatters; s++) {
      const idx = this.bloodCursor;
      this.bloodCursor = (this.bloodCursor + 1) % this.activeDecalPerType;
      _pos.set(
        origin.x + (Math.random() - 0.5) * 1.1,
        floorY + 0.025 + s * 0.002,
        origin.z + (Math.random() - 0.5) * 1.1
      );
      _euler.set(-Math.PI * 0.5, 0, Math.random() * Math.PI * 2);
      _quat.setFromEuler(_euler);
      const sc = isExplosive ? 1.85 + Math.random() * 0.65 : isHeadshot ? 1.55 : 1.1;
      _scale.set(sc, sc, 1);
      _m4.compose(_pos, _quat, _scale);
      this.bloodDecalInst.setMatrixAt(idx, _m4);
    }
    this.bloodDecalInst.instanceMatrix.needsUpdate = true;
  }

  public spawnExplosion(origin: THREE.Vector3): void {
    this.triggerMuzzleFlash(origin, 44, 7, _up);

    // 1. Trigger expanding fireball + shockwave ring + hot core + lingering point light
    const slot = this.blastEffects[this.blastCursor];
    this.blastCursor = (this.blastCursor + 1) % this.blastEffects.length;
    slot.life = 0.72;
    slot.maxLife = 0.72;

    slot.fireball.position.set(origin.x, origin.y + 0.55, origin.z);
    slot.fireball.scale.setScalar(0.5);
    slot.fireball.visible = true;
    slot.fireMat.color.set('#ff8e26');
    slot.fireMat.opacity = 0.94;

    slot.innerCore.position.set(origin.x, origin.y + 0.55, origin.z);
    slot.innerCore.scale.setScalar(0.45);
    slot.innerCore.visible = true;
    slot.coreMat.opacity = 0.98;

    slot.ring.position.set(origin.x, origin.y + 0.12, origin.z);
    slot.ring.scale.setScalar(0.6);
    slot.ring.visible = true;
    slot.ringMat.opacity = 0.85;

    slot.light.position.set(origin.x, origin.y + 1.4, origin.z);
    slot.light.intensity = 42;

    // 2. Permanent crater scorch decal on ground
    const sIdx = this.scorchCursor;
    this.scorchCursor = (this.scorchCursor + 1) % this.decalMaxPerType;
    _pos.set(origin.x, origin.y + 0.03, origin.z);
    _euler.set(-Math.PI * 0.5, 0, Math.random() * Math.PI * 2);
    _quat.setFromEuler(_euler);
    const sc = 0.95 + Math.random() * 0.35;
    _scale.set(sc, sc, 1);
    _m4.compose(_pos, _quat, _scale);
    this.scorchDecalInst.setMatrixAt(sIdx, _m4);
    this.scorchDecalInst.instanceMatrix.needsUpdate = true;

    // 3. Massive spray of 36 burning embers & dark metal shrapnel
    const emberCount = this.isMobile ? 22 : 36;
    for (let i = 0; i < emberCount; i++) {
      const isDarkShard = i % 4 === 0;
      const r = isDarkShard ? 0.18 : 1.0;
      const g = isDarkShard ? 0.16 : i % 3 === 0 ? 0.32 : 0.74;
      const b = isDarkShard ? 0.15 : i % 3 === 0 ? 0.06 : 0.18;
      this.spawnDebris(
        origin.x + (Math.random() - 0.5) * 0.5,
        origin.y + 0.45 + Math.random() * 0.5,
        origin.z + (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 1.1,
        0.8 + Math.random() * 0.7,
        (Math.random() - 0.5) * 1.1,
        r,
        g,
        b,
        10.5 + Math.random() * 9.5
      );
    }

    // 4. Tall rising soot & fireball smoke plume
    const plumeCount = this.isMobile ? 7 : 11;
    for (let i = 0; i < plumeCount; i++) {
      const isFireSmoke = i < 4;
      const slotSmoke = this.smokePool[this.smokeCursor];
      this.smokeCursor = (this.smokeCursor + 1) % this.smokePool.length;
      slotSmoke.mat.color.set(isFireSmoke ? '#ff6a1f' : '#2f3236');
      slotSmoke.mesh.position.set(
        origin.x + (Math.random() - 0.5) * 2.1,
        origin.y + 0.35 + i * 0.28,
        origin.z + (Math.random() - 0.5) * 2.1
      );
      const startS = isFireSmoke ? 0.85 : 0.7;
      const endS = isFireSmoke ? 3.2 : 4.6 + Math.random() * 1.6;
      slotSmoke.mesh.scale.setScalar(startS);
      slotSmoke.mesh.visible = true;
      slotSmoke.velX = (Math.random() - 0.5) * 2.4;
      slotSmoke.velY = 2.0 + Math.random() * 2.8;
      slotSmoke.velZ = (Math.random() - 0.5) * 2.4;
      slotSmoke.startScale = startS;
      slotSmoke.endScale = endS;
      slotSmoke.baseOpacity = isFireSmoke ? 0.76 : 0.62;
      slotSmoke.maxLife = isFireSmoke ? 0.62 : 1.75 + Math.random() * 0.45;
      slotSmoke.life = slotSmoke.maxLife;
    }
  }

  private spawnDebris(
    ox: number,
    oy: number,
    oz: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    speed: number
  ): void {
    const idx = this.sparkCursor;
    this.sparkCursor = (this.sparkCursor + 1) % this.sparkCap;
    const slot = this.sparkData[idx];
    const sp = speed * (0.4 + Math.random() * 0.6);
    slot.x = ox;
    slot.y = oy;
    slot.z = oz;
    slot.vx = nx * sp + (Math.random() - 0.5) * speed * 0.68;
    slot.vy = ny * sp + Math.random() * speed * 0.48;
    slot.vz = nz * sp + (Math.random() - 0.5) * speed * 0.68;
    slot.life = 0.22 + Math.random() * 0.2;
    slot.maxLife = slot.life;
    slot.r = r;
    slot.g = g;
    slot.b = b;
    this.sparkInst.setColorAt(idx, _color.setRGB(r, g, b));
    if (this.sparkInst.instanceColor) this.sparkInst.instanceColor.needsUpdate = true;
    this.sparkDirty = true;
  }

  public spawnShell(origin: THREE.Vector3, rightDir: THREE.Vector3, isShotgun: boolean): void {
    const arr = isShotgun ? this.hullData : this.brassData;
    const limit = isShotgun ? this.maxHull : this.activeShellLimit;
    const idx = isShotgun ? this.hullCursor : this.brassCursor;
    if (isShotgun) this.hullCursor = (this.hullCursor + 1) % limit;
    else this.brassCursor = (this.brassCursor + 1) % limit;

    const sh = arr[idx];
    const sp = 2.3 + Math.random() * 1.1;
    sh.active = true;
    sh.x = origin.x;
    sh.y = origin.y;
    sh.z = origin.z;
    sh.vx = rightDir.x * sp + (Math.random() - 0.5) * 0.5;
    sh.vy = rightDir.y * sp + 1.5 + Math.random() * 0.5;
    sh.vz = rightDir.z * sp + (Math.random() - 0.5) * 0.5;
    sh.rx = 0;
    sh.ry = 0;
    sh.rz = 0;
    sh.vrx = Math.random() * 16;
    sh.vry = Math.random() * 14;
    sh.vrz = Math.random() * 18;
    sh.life = 4.2;
    sh.bounced = false;
    if (isShotgun) this.hullDirty = true;
    else this.brassDirty = true;
  }

  public spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color = '#ffd996'): void {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.25) return;
    const idx = this.tracerCursor;
    this.tracerCursor = (this.tracerCursor + 1) % this.tracerCap;
    const tr = this.tracerData[idx];
    tr.life = 0.06;
    tr.maxLife = 0.06;
    tr.px = (from.x + to.x) * 0.5;
    tr.py = (from.y + to.y) * 0.5;
    tr.pz = (from.z + to.z) * 0.5;
    tr.tx = to.x;
    tr.ty = to.y;
    tr.tz = to.z;
    tr.len = Math.min(dist, 22);
    this.tracerInst.setColorAt(idx, _color.set(color));
    if (this.tracerInst.instanceColor) this.tracerInst.instanceColor.needsUpdate = true;
    this.tracerDirty = true;
  }

  public update(dt: number): void {
    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      if (this.muzzleLightTimer <= 0) {
        this.muzzleLight.intensity = 0;
      } else {
        this.muzzleLight.intensity *= 0.72;
      }
    }

    for (let i = 0; i < this.blastEffects.length; i++) {
      const b = this.blastEffects[i];
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.fireball.visible = false;
        b.innerCore.visible = false;
        b.ring.visible = false;
        b.light.intensity = 0;
        continue;
      }
      const p = 1 - b.life / b.maxLife; // 0..1
      const easeOut = 1 - Math.pow(1 - p, 3);
      const fireScale = 0.65 + easeOut * 3.1;
      b.fireball.scale.set(fireScale, fireScale * (1.05 + p * 0.35), fireScale);
      b.fireball.position.y += dt * 1.6;
      b.fireMat.opacity = Math.max(0, (1 - p) * 0.92);
      if (p > 0.35) b.fireMat.color.set('#b82a0e');

      const coreP = Math.min(1, p * 2.4);
      b.innerCore.scale.setScalar(0.55 + coreP * 1.65);
      b.coreMat.opacity = Math.max(0, (1 - coreP) * 0.95);

      const ringScale = 0.7 + easeOut * 6.4;
      b.ring.scale.setScalar(ringScale);
      b.ringMat.opacity = Math.max(0, (1 - p) * 0.72);

      b.light.intensity = Math.max(0, 42 * Math.pow(1 - p, 1.8));
    }

    for (let i = 0; i < this.smokePool.length; i++) {
      const p = this.smokePool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const k = 1 - p.life / p.maxLife;
      p.mesh.position.x += p.velX * dt;
      p.mesh.position.y += p.velY * dt;
      p.mesh.position.z += p.velZ * dt;
      p.velX *= 0.94;
      p.velY *= 0.94;
      p.velZ *= 0.94;
      p.mesh.scale.setScalar(p.startScale + (p.endScale - p.startScale) * k);
      p.mat.opacity = p.baseOpacity * (1 - k);
    }

    let anySpark = false;
    for (let i = 0; i < this.sparkCap; i++) {
      const s = this.sparkData[i];
      if (s.life <= 0) continue;
      anySpark = true;
      s.life -= dt;
      if (s.life <= 0) {
        this.sparkInst.setMatrixAt(i, _zeroScale);
        continue;
      }
      s.vy -= 13.5 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      _pos.set(s.x, s.y, s.z);
      _target.set(s.x + s.vx, s.y + s.vy, s.z + s.vz);
      _lookMat.lookAt(_target, _pos, _up);
      _quat.setFromRotationMatrix(_lookMat);
      const fade = s.life / s.maxLife;
      _scale.set(fade, fade, 1);
      _m4.compose(_pos, _quat, _scale);
      this.sparkInst.setMatrixAt(i, _m4);
    }
    if (anySpark || this.sparkDirty) {
      this.sparkInst.instanceMatrix.needsUpdate = true;
      this.sparkDirty = false;
    }

    this.updateShellArray(this.brassData, this.brassInst, this.maxBrass, false, dt, this.brassDirty);
    this.brassDirty = false;
    this.updateShellArray(this.hullData, this.hullInst, this.maxHull, true, dt, this.hullDirty);
    this.hullDirty = false;

    let anyTracer = false;
    for (let i = 0; i < this.tracerCap; i++) {
      const tr = this.tracerData[i];
      if (tr.life <= 0) continue;
      anyTracer = true;
      tr.life -= dt;
      if (tr.life <= 0) {
        this.tracerInst.setMatrixAt(i, _zeroScale);
        continue;
      }
      const k = tr.life / tr.maxLife;
      _pos.set(tr.px, tr.py, tr.pz);
      _target.set(tr.tx, tr.ty, tr.tz);
      _lookMat.lookAt(_target, _pos, _up);
      _quat.setFromRotationMatrix(_lookMat);
      _scale.set(k, k, tr.len);
      _m4.compose(_pos, _quat, _scale);
      this.tracerInst.setMatrixAt(i, _m4);
    }
    if (anyTracer || this.tracerDirty) {
      this.tracerInst.instanceMatrix.needsUpdate = true;
      this.tracerDirty = false;
    }

    for (let i = 0; i < this.gibData.length; i++) {
      const g = this.gibData[i];
      if (!g.active) continue;
      const pool = this.gibSlots[g.kind];
      pool.dirty = true;
      g.life -= dt;
      if (g.life <= 0) {
        g.active = false;
        pool.inst.setMatrixAt(g.slotIdx, _zeroScale);
        continue;
      }
      if (g.bounces < 3 || g.y > g.floorY + 0.08) {
        g.vy -= 14.5 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.z += g.vz * dt;
        g.rx += g.vrx * dt;
        g.ry += g.vry * dt;
        g.rz += g.vrz * dt;
        if (g.y <= g.floorY + 0.06) {
          g.y = g.floorY + 0.06;
          g.vy = Math.abs(g.vy) * 0.34;
          g.vx *= 0.58;
          g.vz *= 0.58;
          g.vrx *= 0.48;
          g.vry *= 0.48;
          g.vrz *= 0.48;
          g.bounces += 1;
          if (g.bounces >= 3 && Math.abs(g.vy) < 0.35) {
            g.vy = 0;
            g.vx = 0;
            g.vz = 0;
            g.vrx = 0;
            g.vry = 0;
            g.vrz = 0;
          }
        }
      }
      const fade = g.life < 1.5 ? Math.max(0.01, g.life / 1.5) : 1;
      _pos.set(g.x, g.y, g.z);
      _euler.set(g.rx, g.ry, g.rz);
      _quat.setFromEuler(_euler);
      _scale.set(g.sx * fade, g.sy * fade, g.sz * fade);
      _m4.compose(_pos, _quat, _scale);
      pool.inst.setMatrixAt(g.slotIdx, _m4);
    }

    for (const key of ['arm', 'leg', 'helmet', 'bone', 'flesh'] as const) {
      const pool = this.gibSlots[key];
      if (pool.dirty) {
        pool.inst.instanceMatrix.needsUpdate = true;
        pool.dirty = false;
      }
    }
  }

  private updateShellArray(
    arr: ShellCasing[],
    inst: THREE.InstancedMesh,
    cap: number,
    isShotgun: boolean,
    dt: number,
    forceDirty: boolean
  ): void {
    let any = forceDirty;
    for (let i = 0; i < cap; i++) {
      const sh = arr[i];
      if (!sh.active) continue;
      any = true;
      sh.life -= dt;
      if (sh.life <= 0) {
        sh.active = false;
        inst.setMatrixAt(i, _zeroScale);
        continue;
      }
      sh.vy -= 12.0 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.z += sh.vz * dt;
      sh.rx += sh.vrx * dt;
      sh.ry += sh.vry * dt;
      sh.rz += sh.vrz * dt;
      if (sh.y <= 0.025) {
        sh.y = 0.025;
        sh.vy = Math.abs(sh.vy) * 0.4;
        sh.vx *= 0.65;
        sh.vz *= 0.65;
        sh.vrx *= 0.55;
        sh.vry *= 0.55;
        sh.vrz *= 0.55;
        if (!sh.bounced) {
          sh.bounced = true;
          this.onShellBounce?.(isShotgun);
        }
      }
      _pos.set(sh.x, sh.y, sh.z);
      _euler.set(sh.rx, sh.ry, sh.rz);
      _quat.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _m4.compose(_pos, _quat, _scale);
      inst.setMatrixAt(i, _m4);
    }
    if (any) inst.instanceMatrix.needsUpdate = true;
  }

  public clearDecals(): void {
    for (let i = 0; i < this.decalMaxPerType; i++) {
      this.bulletDecalInst.setMatrixAt(i, _zeroScale);
      this.woodDecalInst.setMatrixAt(i, _zeroScale);
      this.bloodDecalInst.setMatrixAt(i, _zeroScale);
      this.scorchDecalInst.setMatrixAt(i, _zeroScale);
    }
    this.bulletDecalInst.instanceMatrix.needsUpdate = true;
    this.woodDecalInst.instanceMatrix.needsUpdate = true;
    this.bloodDecalInst.instanceMatrix.needsUpdate = true;
    this.scorchDecalInst.instanceMatrix.needsUpdate = true;
    this.bulletCursor = 0;
    this.woodCursor = 0;
    this.bloodCursor = 0;
    this.scorchCursor = 0;

    for (let i = 0; i < this.gibData.length; i++) {
      this.gibData[i].active = false;
    }
    for (const key of ['arm', 'leg', 'helmet', 'bone', 'flesh'] as const) {
      const pool = this.gibSlots[key];
      for (let j = 0; j < pool.cap; j++) pool.inst.setMatrixAt(j, _zeroScale);
      pool.inst.instanceMatrix.needsUpdate = true;
      pool.cursor = 0;
      pool.dirty = false;
    }
  }
}
