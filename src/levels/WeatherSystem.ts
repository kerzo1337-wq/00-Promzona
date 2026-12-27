import * as THREE from 'three';
import { MapWeatherConfig, WeatherType } from './types';

/**
 * Lightweight map-bound WeatherSystem:
 * - Weather type and base intensity come STRICTLY from the active LevelDefinition.
 * - SettingsManager only provides the technical density multiplier (0.25..1.0) for FPS scaling.
 * - Supports: clear, overcast_dust, heavy_fog, light_snow, blizzard, rain, thunderstorm, indoor_dust, sand_haze.
 */
export class WeatherSystem {
  private scene: THREE.Scene;
  private isMobile: boolean;
  private points: THREE.Points | null = null;
  private geo: THREE.BufferGeometry | null = null;
  private mat: THREE.PointsMaterial | null = null;
  private tex: THREE.CanvasTexture | null = null;
  private velocities: Float32Array | null = null;

  private dustPoints: THREE.Points | null = null;
  private dustGeo: THREE.BufferGeometry | null = null;
  private dustMat: THREE.PointsMaterial | null = null;
  private dustTex: THREE.CanvasTexture | null = null;

  private activeType: WeatherType = 'clear';
  private baseIntensity = 0;
  private densityScale = 1.0;
  private maxCount = 0;
  private activeCount = 0;
  private dustMaxCount = 0;
  private dustActiveCount = 0;
  private boundsXZ = 30;
  private boundsY = 14;
  private windX = 0;
  private windZ = 0;

  // Lightning controller (only active for thunderstorm)
  private lightningTimer = 8;
  private lightningRange: [number, number] = [9, 19];
  private lightningFlash = 0;
  public onThunder?: () => void;

  constructor(scene: THREE.Scene, isMobile: boolean) {
    this.scene = scene;
    this.isMobile = isMobile;
  }

  public configure(cfg: MapWeatherConfig): void {
    this.dispose();
    this.activeType = cfg.type;
    this.baseIntensity = Math.max(0, Math.min(1, cfg.intensity));
    this.windX = cfg.windX ?? 0;
    this.windZ = cfg.windZ ?? 0;
    this.lightningRange = cfg.lightningInterval ?? [9, 18];
    this.lightningTimer = 5 + Math.random() * 7;
    this.lightningFlash = 0;

    if (cfg.type !== 'clear' && this.baseIntensity > 0.01) {
      this.createPrimaryParticles(cfg.type);
    }

    if (cfg.indoorDust && cfg.type !== 'indoor_dust') {
      this.createIndoorDust();
    }

    this.applyDensity(this.densityScale);
  }

  public setDensityScale(scale: number): void {
    this.densityScale = Math.max(0.15, Math.min(1, scale));
    this.applyDensity(this.densityScale);
  }

  public getLightningBoost(): number {
    return this.lightningFlash;
  }

  private applyDensity(scale: number): void {
    if (this.geo && this.maxCount > 0) {
      this.activeCount = Math.max(12, Math.round(this.maxCount * scale));
      this.geo.setDrawRange(0, this.activeCount);
    }
    if (this.dustGeo && this.dustMaxCount > 0) {
      this.dustActiveCount = Math.max(10, Math.round(this.dustMaxCount * scale));
      this.dustGeo.setDrawRange(0, this.dustActiveCount);
    }
  }

  private createPrimaryParticles(type: WeatherType): void {
    const mobileFactor = this.isMobile ? 0.62 : 1.0;

    if (type === 'rain' || type === 'thunderstorm') {
      this.maxCount = Math.round((type === 'thunderstorm' ? 1600 : 1100) * this.baseIntensity * mobileFactor);
      this.boundsXZ = 30;
      this.boundsY = 15;
      this.tex = this.makeStreakTexture();
      this.mat = new THREE.PointsMaterial({
        map: this.tex,
        color: type === 'thunderstorm' ? '#b8d2f0' : '#a8c6e8',
        size: type === 'thunderstorm' ? 0.56 : 0.44,
        transparent: true,
        opacity: type === 'thunderstorm' ? 0.56 : 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    } else if (type === 'light_snow' || type === 'blizzard') {
      this.maxCount = Math.round((type === 'blizzard' ? 1100 : 580) * this.baseIntensity * mobileFactor);
      this.boundsXZ = 32;
      this.boundsY = 13;
      this.tex = this.makeSoftDotTexture('#eef4ff', 0.9);
      this.mat = new THREE.PointsMaterial({
        map: this.tex,
        color: '#e8f1fb',
        size: type === 'blizzard' ? 0.22 : 0.16,
        transparent: true,
        opacity: type === 'blizzard' ? 0.72 : 0.58,
        depthWrite: false,
      });
    } else if (type === 'heavy_fog') {
      this.maxCount = Math.round(160 * this.baseIntensity * mobileFactor);
      this.boundsXZ = 36;
      this.boundsY = 6.5;
      this.tex = this.makeSoftDotTexture('#c8d8e6', 0.4);
      this.mat = new THREE.PointsMaterial({
        map: this.tex,
        color: '#b8cad8',
        size: 3.4,
        transparent: true,
        opacity: 0.14 * this.baseIntensity + 0.05,
        depthWrite: false,
      });
    } else if (type === 'sand_haze') {
      this.maxCount = Math.round(280 * this.baseIntensity * mobileFactor);
      this.boundsXZ = 34;
      this.boundsY = 8.5;
      this.tex = this.makeSoftDotTexture('#f0c286', 0.55);
      this.mat = new THREE.PointsMaterial({
        map: this.tex,
        color: '#e8b374',
        size: 0.24,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    } else if (type === 'overcast_dust') {
      // Dry cool dusk air — sparse floating dust & wind motes, ZERO rain
      this.maxCount = Math.round(140 * this.baseIntensity * mobileFactor);
      this.boundsXZ = 32;
      this.boundsY = 8.5;
      this.tex = this.makeSoftDotTexture('#d4c9be', 0.65);
      this.mat = new THREE.PointsMaterial({
        map: this.tex,
        color: '#cbb9a2',
        size: 0.13,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
    } else {
      // indoor_dust
      this.maxCount = Math.round(200 * this.baseIntensity * mobileFactor);
      this.boundsXZ = 24;
      this.boundsY = 6.5;
      this.tex = this.makeSoftDotTexture('#f4e2c2', 0.72);
      this.mat = new THREE.PointsMaterial({
        map: this.tex,
        color: '#f0dcb8',
        size: 0.11,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    }

    const pos = new Float32Array(this.maxCount * 3);
    this.velocities = new Float32Array(this.maxCount * 3);
    for (let i = 0; i < this.maxCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * this.boundsXZ;
      pos[i * 3 + 1] = Math.random() * this.boundsY;
      pos[i * 3 + 2] = (Math.random() - 0.5) * this.boundsXZ;

      this.velocities[i * 3] = (Math.random() - 0.5) * 0.45;
      this.velocities[i * 3 + 1] = 0.7 + Math.random() * 0.6;
      this.velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  private createIndoorDust(): void {
    const mobileFactor = this.isMobile ? 0.6 : 1.0;
    this.dustMaxCount = Math.round(130 * mobileFactor);
    const pos = new Float32Array(this.dustMaxCount * 3);
    for (let i = 0; i < this.dustMaxCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = 0.4 + Math.random() * 5.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    this.dustGeo = new THREE.BufferGeometry();
    this.dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustTex = this.makeSoftDotTexture('#f4e2c2', 0.7);
    this.dustMat = new THREE.PointsMaterial({
      map: this.dustTex,
      color: '#eed7b0',
      size: 0.1,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(this.dustGeo, this.dustMat);
    this.dustPoints.frustumCulled = false;
    this.dustPoints.visible = false;
    this.scene.add(this.dustPoints);
  }

  private makeStreakTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 56;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 56);
    g.addColorStop(0, 'rgba(180,210,245,0)');
    g.addColorStop(0.48, 'rgba(195,224,255,0.68)');
    g.addColorStop(1, 'rgba(210,235,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(2, 0, 4, 56);
    return new THREE.CanvasTexture(c);
  }

  private makeSoftDotTexture(hex: string, alpha: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    const col = new THREE.Color(hex);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.42})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }

  public update(dt: number, elapsed: number, playerPos: THREE.Vector3, playerIndoor: boolean): void {
    // Distant thunderstorm lightning flash
    if (this.activeType === 'thunderstorm') {
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.2);
      }
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        const [minT, maxT] = this.lightningRange;
        this.lightningTimer = minT + Math.random() * (maxT - minT);
        this.onThunder?.();
      }
    } else {
      this.lightningFlash = 0;
    }

    const isIndoorOnly = this.activeType === 'indoor_dust';
    const allowUnderRoof = isIndoorOnly || this.activeType === 'heavy_fog';

    if (this.points && this.geo && this.velocities) {
      this.points.visible = allowUnderRoof || !playerIndoor;
      if (this.points.visible) {
        const attr = this.geo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const half = this.boundsXZ * 0.5;
        const baseY = Math.max(0, playerPos.y - 1.5);

        for (let i = 0; i < this.activeCount; i++) {
          let x = arr[i * 3];
          let y = arr[i * 3 + 1];
          let z = arr[i * 3 + 2];
          const vx = this.velocities[i * 3];
          const vy = this.velocities[i * 3 + 1];
          const vz = this.velocities[i * 3 + 2];

          if (this.activeType === 'rain' || this.activeType === 'thunderstorm') {
            const speed = this.activeType === 'thunderstorm' ? 27 : 21;
            y -= speed * vy * dt;
            x += (this.windX - 1.8) * dt;
            z += this.windZ * dt;
          } else if (this.activeType === 'light_snow' || this.activeType === 'blizzard') {
            const fall = this.activeType === 'blizzard' ? 3.8 : 1.7;
            y -= fall * vy * dt;
            x += (this.windX + Math.sin(elapsed * 0.9 + i) * 0.8) * dt;
            z += (this.windZ + Math.cos(elapsed * 0.7 + i * 0.5) * 0.6) * dt;
          } else if (this.activeType === 'heavy_fog') {
            x += (this.windX + 0.35 + vx * 0.4) * dt;
            z += (this.windZ + vz * 0.4) * dt;
            y += Math.sin(elapsed * 0.25 + i) * 0.08 * dt;
          } else if (this.activeType === 'sand_haze') {
            x += (this.windX + 1.8 + vx) * dt;
            z += (this.windZ + vz) * dt;
            y += Math.sin(elapsed * 0.5 + i * 0.7) * 0.22 * dt;
          } else if (this.activeType === 'overcast_dust') {
            x += (this.windX + 0.75 + vx * 0.7) * dt;
            z += (this.windZ + vz * 0.6) * dt;
            y += Math.sin(elapsed * 0.45 + i * 0.9) * 0.16 * dt;
          } else {
            // slow indoor dust motes
            x += Math.sin(elapsed * 0.35 + i) * 0.14 * dt;
            z += Math.cos(elapsed * 0.28 + i * 1.1) * 0.14 * dt;
            y += Math.sin(elapsed * 0.22 + i * 0.7) * 0.09 * dt;
          }

          if (y < baseY - 0.5) y += this.boundsY;
          else if (y > baseY + this.boundsY) y -= this.boundsY;

          if (x - playerPos.x < -half) x += this.boundsXZ;
          else if (x - playerPos.x > half) x -= this.boundsXZ;
          if (z - playerPos.z < -half) z += this.boundsXZ;
          else if (z - playerPos.z > half) z -= this.boundsXZ;

          arr[i * 3] = x;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = z;
        }
        attr.needsUpdate = true;
      }
    }

    if (this.dustPoints && this.dustGeo) {
      this.dustPoints.visible = playerIndoor;
      if (playerIndoor) {
        const attr = this.dustGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const half = 10;
        for (let i = 0; i < this.dustActiveCount; i++) {
          let x = arr[i * 3] + Math.sin(elapsed * 0.3 + i) * 0.12 * dt;
          let y = arr[i * 3 + 1] + Math.sin(elapsed * 0.2 + i * 0.6) * 0.08 * dt;
          let z = arr[i * 3 + 2] + Math.cos(elapsed * 0.27 + i) * 0.12 * dt;
          if (y < playerPos.y - 0.2) y += 5.4;
          if (y > playerPos.y + 5.4) y -= 5.4;
          if (x - playerPos.x < -half) x += 20;
          else if (x - playerPos.x > half) x -= 20;
          if (z - playerPos.z < -half) z += 20;
          else if (z - playerPos.z > half) z -= 20;
          arr[i * 3] = x;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = z;
        }
        attr.needsUpdate = true;
      }
    }
  }

  public dispose(): void {
    if (this.points) this.scene.remove(this.points);
    this.geo?.dispose();
    this.mat?.dispose();
    this.tex?.dispose();
    this.points = null;
    this.geo = null;
    this.mat = null;
    this.tex = null;
    this.velocities = null;

    if (this.dustPoints) this.scene.remove(this.dustPoints);
    this.dustGeo?.dispose();
    this.dustMat?.dispose();
    this.dustTex?.dispose();
    this.dustPoints = null;
    this.dustGeo = null;
    this.dustMat = null;
    this.dustTex = null;
  }
}
