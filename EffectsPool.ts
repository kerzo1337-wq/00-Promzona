import * as THREE from 'three';
import { SurfaceType } from '../core/Physics';

interface SmokeParticle {
  mesh: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ShellCasing {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  bounced: boolean;
  isShotgun: boolean;
}

interface TracerLine {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

/**
 * Strictly budgeted object pools for 60 FPS on mobile WebGL2:
 * - Dynamic 80ms muzzle flash light
 * - Gunsmoke sprites, sparks, concrete/blood impacts
 * - Bullet holes & blood decals (polygonOffset)
 * - Physics brass PM casings & red 12ga shotgun hulls with bounce SFX
 */
export class EffectsPool {
  private smokePool: SmokeParticle[] = [];
  private sparkPool: SparkParticle[] = [];
  private shellPool: ShellCasing[] = [];
  private decalPool: THREE.Mesh[] = [];
  private decalCursor = 0;
  private maxDecals: number;
  private tracers: TracerLine[] = [];

  private muzzleLight: THREE.PointLight;
  private muzzleLightTimer = 0;

  private bulletDecalMat: THREE.MeshBasicMaterial;
  private woodHoleMat: THREE.MeshBasicMaterial;
  private bloodDecalMat: THREE.MeshBasicMaterial;
  private decalGeo = new THREE.PlaneGeometry(0.11, 0.11);
  private bloodDecalGeo = new THREE.PlaneGeometry(0.32, 0.32);

  private sparkGeo = new THREE.BoxGeometry(0.025, 0.025, 0.12);
  private sparkMatYellow = new THREE.MeshBasicMaterial({ color: '#ffcc66' });
  private sparkMatConcrete = new THREE.MeshBasicMaterial({ color: '#b4afa4' });
  private sparkMatWood = new THREE.MeshBasicMaterial({ color: '#8f6942' });
  private sparkMatBlood = new THREE.MeshBasicMaterial({ color: '#7a0c0c' });

  private brassGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.032, 6);
  private brassMat = new THREE.MeshStandardMaterial({ color: '#c8a34b', metalness: 0.9, roughness: 0.25 });
  private hullGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.068, 8);
  private hullMat = new THREE.MeshStandardMaterial({ color: '#8f1f1b', metalness: 0.25, roughness: 0.55 });

  private smokeTex: THREE.CanvasTexture;
  private tracerGeo = new THREE.BoxGeometry(0.018, 0.018, 1.0);
  private tracerMat = new THREE.MeshBasicMaterial({ color: '#ffd996', transparent: true, opacity: 0.72 });

  public onShellBounce?: (isShotgun: boolean) => void;

  constructor(scene: THREE.Scene, isMobile: boolean) {
    this.maxDecals = isMobile ? 75 : 140;

    this.muzzleLight = new THREE.PointLight('#ffbb66', 0, 14, 1.8);
    scene.add(this.muzzleLight);

    this.bulletDecalMat = new THREE.MeshBasicMaterial({
      map: this.createBulletHoleTex(false),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.woodHoleMat = new THREE.MeshBasicMaterial({
      map: this.createBulletHoleTex(true),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.bloodDecalMat = new THREE.MeshBasicMaterial({
      map: this.createBloodTex(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    this.smokeTex = this.createSmokeTex();

    // Pre-allocate smoke pool
    const maxSmoke = isMobile ? 28 : 48;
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
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        startScale: 0.15,
        endScale: 0.9,
        baseOpacity: 0.4,
      });
    }

    // Pre-allocate spark/debris pool
    const maxSparks = isMobile ? 50 : 96;
    for (let i = 0; i < maxSparks; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, this.sparkMatYellow);
      mesh.visible = false;
      scene.add(mesh);
      this.sparkPool.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.35 });
    }

    // Pre-allocate decal ring buffer
    for (let i = 0; i < this.maxDecals; i++) {
      const m = new THREE.Mesh(this.decalGeo, this.bulletDecalMat);
      m.visible = false;
      scene.add(m);
      this.decalPool.push(m);
    }

    // Pre-allocate shell pool
    const maxShells = isMobile ? 16 : 28;
    for (let i = 0; i < maxShells; i++) {
      const mesh = new THREE.Mesh(this.brassGeo, this.brassMat);
      mesh.visible = false;
      scene.add(mesh);
      this.shellPool.push({
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        bounced: false,
        isShotgun: false,
      });
    }

    // Tracer pool
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(this.tracerGeo, this.tracerMat.clone());
      mesh.visible = false;
      scene.add(mesh);
      this.tracers.push({ mesh, life: 0, maxLife: 0.065 });
    }
  }

  private createSmokeTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(215,220,225,0.85)');
    g.addColorStop(0.55, 'rgba(155,165,175,0.42)');
    g.addColorStop(1, 'rgba(110,120,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  private createBulletHoleTex(warmWood: boolean): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 26);
    g.addColorStop(0, 'rgba(8,8,8,0.98)');
    g.addColorStop(0.28, warmWood ? 'rgba(65,42,24,0.88)' : 'rgba(52,54,56,0.85)');
    g.addColorStop(0.65, warmWood ? 'rgba(95,70,46,0.35)' : 'rgba(90,94,98,0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  private createBloodTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(96, 10, 12, 0.9)';
    ctx.beginPath();
    ctx.arc(32, 32, 14, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 12 + Math.random() * 14;
      const r = 2.5 + Math.random() * 4.5;
      ctx.beginPath();
      ctx.arc(32 + Math.cos(ang) * dist, 32 + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  public triggerMuzzleFlash(pos: THREE.Vector3, intensity = 9.0, smokeCount = 4): void {
    this.muzzleLight.position.copy(pos);
    this.muzzleLight.intensity = intensity;
    this.muzzleLightTimer = 0.08;

    for (let i = 0; i < smokeCount; i++) {
      this.spawnSmoke(
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08)),
        new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 0.7, (Math.random() - 0.5) * 0.8),
        0.16,
        0.95 + Math.random() * 0.5,
        0.34,
        0.75 + Math.random() * 0.45
      );
    }
  }

  public spawnSmoke(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    startScale: number,
    endScale: number,
    opacity: number,
    maxLife: number
  ): void {
    const slot = this.smokePool.find((p) => p.life <= 0) ?? this.smokePool[0];
    slot.mesh.position.copy(pos);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
    slot.vel.copy(vel);
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.baseOpacity = opacity;
    slot.maxLife = maxLife;
    slot.life = maxLife;
  }

  public spawnImpact(point: THREE.Vector3, normal: THREE.Vector3, surface: SurfaceType): void {
    // Decal
    const decal = this.decalPool[this.decalCursor % this.maxDecals];
    this.decalCursor++;
    decal.geometry = this.decalGeo;
    decal.material = surface === 'wood' || surface === 'drywall' ? this.woodHoleMat : this.bulletDecalMat;
    decal.position.copy(point).addScaledVector(normal, 0.012);
    decal.lookAt(point.clone().add(normal));
    decal.rotateZ(Math.random() * Math.PI * 2);
    decal.scale.setScalar(0.8 + Math.random() * 0.5);
    decal.visible = true;

    // Surface debris/sparks
    const mat =
      surface === 'metal'
        ? this.sparkMatYellow
        : surface === 'wood' || surface === 'drywall'
        ? this.sparkMatWood
        : this.sparkMatConcrete;
    const count = surface === 'metal' ? 8 : 5;
    for (let i = 0; i < count; i++) {
      this.spawnDebris(point, normal, mat, surface === 'metal' ? 6.5 : 4.0);
    }
    this.spawnSmoke(
      point.clone().addScaledVector(normal, 0.05),
      normal.clone().multiplyScalar(0.75).add(new THREE.Vector3(0, 0.5, 0)),
      0.14,
      0.7,
      0.32,
      0.6
    );
  }

  public spawnBlood(point: THREE.Vector3, dir: THREE.Vector3, isHeadshot: boolean): void {
    const count = isHeadshot ? 12 : 7;
    for (let i = 0; i < count; i++) {
      this.spawnDebris(point, dir.clone().multiplyScalar(-1), this.sparkMatBlood, isHeadshot ? 5.8 : 4.2);
    }
    // Floor splatter decal below hit
    const decal = this.decalPool[this.decalCursor % this.maxDecals];
    this.decalCursor++;
    decal.geometry = this.bloodDecalGeo;
    decal.material = this.bloodDecalMat;
    decal.position.set(point.x + (Math.random() - 0.5) * 0.35, 0.02, point.z + (Math.random() - 0.5) * 0.35);
    decal.rotation.set(-Math.PI / 2, 0, Math.random() * Math.PI * 2);
    decal.scale.setScalar(isHeadshot ? 1.4 : 0.9 + Math.random() * 0.5);
    decal.visible = true;
  }

  private spawnDebris(origin: THREE.Vector3, normal: THREE.Vector3, mat: THREE.Material, speed: number): void {
    const slot = this.sparkPool.find((p) => p.life <= 0);
    if (!slot) return;
    slot.mesh.material = mat;
    slot.mesh.position.copy(origin);
    slot.vel
      .copy(normal)
      .multiplyScalar(speed * (0.4 + Math.random() * 0.6))
      .add(new THREE.Vector3((Math.random() - 0.5) * speed * 0.7, Math.random() * speed * 0.5, (Math.random() - 0.5) * speed * 0.7));
    slot.life = 0.25 + Math.random() * 0.22;
    slot.maxLife = slot.life;
    slot.mesh.visible = true;
  }

  public spawnShell(origin: THREE.Vector3, rightDir: THREE.Vector3, isShotgun: boolean): void {
    const slot = this.shellPool.find((s) => s.life <= 0) ?? this.shellPool[0];
    slot.mesh.geometry = isShotgun ? this.hullGeo : this.brassGeo;
    slot.mesh.material = isShotgun ? this.hullMat : this.brassMat;
    slot.mesh.position.copy(origin);
    slot.vel
      .copy(rightDir)
      .multiplyScalar(2.4 + Math.random() * 1.1)
      .add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.55 + Math.random() * 0.55, (Math.random() - 0.5) * 0.5));
    slot.rotVel.set(Math.random() * 16, Math.random() * 14, Math.random() * 18);
    slot.life = 5.0;
    slot.bounced = false;
    slot.isShotgun = isShotgun;
    slot.mesh.visible = true;
  }

  public spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color = '#ffd996'): void {
    const slot = this.tracers.find((t) => t.life <= 0);
    if (!slot) return;
    const dist = from.distanceTo(to);
    if (dist < 0.2) return;
    const mid = from.clone().add(to).multiplyScalar(0.5);
    slot.mesh.position.copy(mid);
    slot.mesh.lookAt(to);
    slot.mesh.scale.set(1, 1, Math.min(dist, 24));
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = 0.72;
    slot.mesh.visible = true;
    slot.life = slot.maxLife;
  }

  public update(dt: number): void {
    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      if (this.muzzleLightTimer <= 0) {
        this.muzzleLight.intensity = 0;
      } else {
        this.muzzleLight.intensity *= 0.76;
      }
    }

    for (const p of this.smokePool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const k = 1 - p.life / p.maxLife;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(0.95);
      p.mesh.scale.setScalar(p.startScale + (p.endScale - p.startScale) * k);
      (p.mesh.material as THREE.SpriteMaterial).opacity = p.baseOpacity * (1 - k);
    }

    for (const s of this.sparkPool) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      s.vel.y -= 13.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.lookAt(s.mesh.position.clone().add(s.vel));
    }

    for (const sh of this.shellPool) {
      if (sh.life <= 0) continue;
      sh.life -= dt;
      if (sh.life <= 0) {
        sh.mesh.visible = false;
        continue;
      }
      sh.vel.y -= 12.0 * dt;
      sh.mesh.position.addScaledVector(sh.vel, dt);
      sh.mesh.rotation.x += sh.rotVel.x * dt;
      sh.mesh.rotation.y += sh.rotVel.y * dt;
      sh.mesh.rotation.z += sh.rotVel.z * dt;
      if (sh.mesh.position.y <= 0.025) {
        sh.mesh.position.y = 0.025;
        sh.vel.y = Math.abs(sh.vel.y) * 0.42;
        sh.vel.x *= 0.65;
        sh.vel.z *= 0.65;
        sh.rotVel.multiplyScalar(0.55);
        if (!sh.bounced) {
          sh.bounced = true;
          this.onShellBounce?.(sh.isShotgun);
        }
      }
    }

    for (const tr of this.tracers) {
      if (tr.life <= 0) continue;
      tr.life -= dt;
      if (tr.life <= 0) {
        tr.mesh.visible = false;
        continue;
      }
      (tr.mesh.material as THREE.MeshBasicMaterial).opacity = (tr.life / tr.maxLife) * 0.72;
    }
  }

  public clearDecals(): void {
    for (const d of this.decalPool) d.visible = false;
    this.decalCursor = 0;
  }
}
