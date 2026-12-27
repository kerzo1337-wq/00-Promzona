import * as THREE from 'three';
import { PhysicsWorld } from '../core/Physics';
import { SkyboxConfig } from '../levels/types';

/**
 * In-engine volumetric solar corona & diagonal god-ray shafts (AdditiveBlending, zero DOM overlays).
 * Automatically hides indoors/underground and smoothly attenuates via PhysicsWorld ray occlusion
 * whenever buildings, alley walls, or rooftops block the sun.
 */
export class SunRays {
  private readonly group = new THREE.Group();
  private readonly coronaMat: THREE.SpriteMaterial;
  private readonly corona: THREE.Sprite;
  private readonly rayMats: THREE.MeshBasicMaterial[] = [];
  private readonly rayMeshes: THREE.Mesh[] = [];
  private readonly sunDir = new THREE.Vector3(0, 1, 0);
  private readonly rayAngles: number[] = [];

  private readonly rayTex: THREE.CanvasTexture;
  private readonly coronaTex: THREE.CanvasTexture;

  private active = false;
  private visibility = 0;

  private readonly tmpCamDir = new THREE.Vector3();
  private readonly tmpProbeEnd = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.coronaTex = this.createCoronaTexture();
    this.rayTex = this.createRayBeamTexture();

    this.coronaMat = new THREE.SpriteMaterial({
      map: this.coronaTex,
      color: '#ffbe78',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    this.corona = new THREE.Sprite(this.coronaMat);
    this.corona.scale.set(22, 22, 1);
    this.group.add(this.corona);

    const beamGeo = new THREE.PlaneGeometry(7.5, 44);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.rayTex,
        color: '#ffc98a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        fog: false,
      });
      const m = new THREE.Mesh(beamGeo, mat);
      const angle = ((i - 2.5) / 3.0) * 0.62;
      m.position.set(Math.sin(angle) * 5.2, -11.5, 0);
      m.rotation.z = angle * 0.85;
      this.rayAngles.push(angle);
      this.rayMats.push(mat);
      this.rayMeshes.push(m);
      this.group.add(m);
    }

    this.group.visible = false;
    scene.add(this.group);
  }

  public configure(cfg: SkyboxConfig, openSky: boolean): void {
    if (!openSky || !cfg.sunDir || cfg.timeOfDay === 'underground') {
      this.active = false;
      this.group.visible = false;
      this.visibility = 0;
      return;
    }

    this.sunDir.set(cfg.sunDir[0], Math.max(0.06, cfg.sunDir[1]), cfg.sunDir[2]).normalize();
    const col = new THREE.Color(cfg.sunColor ?? '#ffba72');
    this.coronaMat.color.copy(col);
    for (const mat of this.rayMats) {
      mat.color.copy(col);
    }

    this.active = true;
    this.visibility = cfg.moon ? 0.35 : 0.75;
    this.group.visible = true;
  }

  public update(
    dt: number,
    timeSec: number,
    camera: THREE.PerspectiveCamera,
    physics: PhysicsWorld,
    isIndoor: boolean
  ): void {
    if (!this.active) {
      this.group.visible = false;
      return;
    }

    camera.getWorldDirection(this.tmpCamDir);
    const lookDot = this.tmpCamDir.dot(this.sunDir);
    const inFront = lookDot > 0.05;

    let targetVis = 0;
    if (!isIndoor && inFront) {
      this.tmpProbeEnd.copy(camera.position).addScaledVector(this.sunDir, 52);
      const unobstructed = physics.hasLineOfSight(camera.position, this.tmpProbeEnd);
      const cone = THREE.MathUtils.smoothstep(lookDot, 0.08, 0.92);
      targetVis = unobstructed ? 0.25 + cone * 0.75 : cone * 0.16;
    }

    this.visibility = THREE.MathUtils.damp(this.visibility, targetVis, 7.5, dt);
    if (this.visibility < 0.01) {
      this.group.visible = false;
      return;
    }

    this.group.visible = true;
    this.group.position.copy(camera.position).addScaledVector(this.sunDir, 58);
    this.group.lookAt(camera.position);

    const sunPulse = 0.94 + Math.sin(timeSec * 0.7) * 0.06;
    this.coronaMat.opacity = Math.min(0.62, this.visibility * 0.56 * sunPulse);
    const coronaSize = 18 + this.visibility * 10;
    this.corona.scale.set(coronaSize, coronaSize, 1);

    for (let i = 0; i < this.rayMats.length; i++) {
      const shimmer = 0.72 + Math.sin(timeSec * (0.9 + i * 0.22) + i * 1.4) * 0.28;
      this.rayMats[i].opacity = Math.min(0.24, this.visibility * 0.19 * shimmer);
      this.rayMeshes[i].rotation.z = this.rayAngles[i] * 0.85 + Math.sin(timeSec * 0.3 + i) * 0.03;
    }
  }

  private createCoronaTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255,252,240,1)');
    g.addColorStop(0.14, 'rgba(255,224,175,0.78)');
    g.addColorStop(0.42, 'rgba(255,180,105,0.28)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createRayBeamTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const vert = ctx.createLinearGradient(0, 0, 0, 256);
    vert.addColorStop(0.0, 'rgba(255,235,195,0.85)');
    vert.addColorStop(0.45, 'rgba(255,215,155,0.36)');
    vert.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = vert;
    ctx.fillRect(0, 0, 128, 256);

    ctx.globalCompositeOperation = 'destination-in';
    const horiz = ctx.createLinearGradient(0, 0, 128, 0);
    horiz.addColorStop(0.0, 'rgba(0,0,0,0)');
    horiz.addColorStop(0.5, 'rgba(255,255,255,1)');
    horiz.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = horiz;
    ctx.fillRect(0, 0, 128, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public dispose(): void {
    this.coronaTex.dispose();
    this.rayTex.dispose();
    this.coronaMat.dispose();
    if (this.rayMeshes[0]) this.rayMeshes[0].geometry.dispose();
    for (const m of this.rayMats) m.dispose();
  }
}
