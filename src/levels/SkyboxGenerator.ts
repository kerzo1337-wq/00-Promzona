import * as THREE from 'three';
import { HorizonType, SkyboxConfig } from './types';

/**
 * Procedural equirectangular skybox & horizon generator:
 * - Generates high-res 1024x512 canvas sky texture with layered gradients, clouds, stars, moon/sun glow, and smog
 * - Computes matching PMREM environment map for crisp honest PBR reflections on metal/glass/floor
 * - Builds distant 360° silhouette horizon ring (chimneys, power lines, forest, cranes, towers, city skyline)
 *   only for maps with open sky.
 */
export class SkyboxGenerator {
  private renderer: THREE.WebGLRenderer;
  private skyTex: THREE.CanvasTexture | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private horizonGroup: THREE.Group | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
  }

  public apply(scene: THREE.Scene, cfg: SkyboxConfig, hasOpenSky: boolean): void {
    this.disposeCurrent(scene);

    // For pure underground maps use a clean dark environment without skybox silhouette ring
    if (!hasOpenSky || cfg.timeOfDay === 'underground') {
      scene.background = new THREE.Color(cfg.horizonColor || '#090d12');
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(cfg.midColor || '#141a22');
      const panelA = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshBasicMaterial({ color: cfg.zenithColor || '#2e3c4c', side: THREE.DoubleSide })
      );
      panelA.position.set(0, 10, 0);
      panelA.rotation.x = Math.PI / 2;
      const panelB = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 4),
        new THREE.MeshBasicMaterial({ color: cfg.cloudColor || '#d48a42', side: THREE.DoubleSide })
      );
      panelB.position.set(10, 3, -6);
      panelB.lookAt(0, 0, 0);
      envScene.add(panelA, panelB);
      this.envRT = pmrem.fromScene(envScene, 0.05);
      scene.environment = this.envRT.texture;
      panelA.geometry.dispose();
      (panelA.material as THREE.Material).dispose();
      panelB.geometry.dispose();
      (panelB.material as THREE.Material).dispose();
      pmrem.dispose();
      return;
    }

    const canvas = this.renderEquirectSky(cfg);
    this.skyTex = new THREE.CanvasTexture(canvas);
    this.skyTex.mapping = THREE.EquirectangularReflectionMapping;
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyTex.needsUpdate = true;

    scene.background = this.skyTex;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.envRT = pmrem.fromEquirectangular(this.skyTex);
    scene.environment = this.envRT.texture;
    pmrem.dispose();

    if (cfg.horizon !== 'none') {
      this.horizonGroup = this.buildHorizonRing(cfg.horizon, cfg.horizonColorTint ?? '#0f141b', cfg);
      scene.add(this.horizonGroup);
    }
  }

  private renderEquirectSky(cfg: SkyboxConfig): HTMLCanvasElement {
    const W = 2048;
    const H = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    // 1. Multi-layer atmospheric sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, cfg.zenithColor);
    grad.addColorStop(0.26, cfg.midColor);
    grad.addColorStop(0.46, cfg.horizonColor);
    grad.addColorStop(0.52, cfg.horizonColor);
    grad.addColorStop(0.57, cfg.groundColor);
    grad.addColorStop(1.0, cfg.groundColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. Industrial smog / atmospheric scattering band along horizon
    if (cfg.smog && cfg.smog > 0) {
      const sg = ctx.createLinearGradient(0, H * 0.35, 0, H * 0.56);
      sg.addColorStop(0, 'rgba(0,0,0,0)');
      sg.addColorStop(0.55, cfg.horizonColor);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = Math.min(0.68, cfg.smog);
      ctx.fillStyle = sg;
      ctx.fillRect(0, H * 0.35, W, H * 0.22);
      ctx.restore();
    }

    // 3. Crisp starfield (dusk / night / clear twilight)
    if (cfg.stars && cfg.stars > 0) {
      const count = Math.floor(420 * cfg.stars);
      let seed = 1337;
      const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      ctx.fillStyle = '#e8f1ff';
      for (let i = 0; i < count; i++) {
        const sx = rnd() * W;
        const sy = Math.pow(rnd(), 1.35) * (H * 0.44);
        const r = 0.8 + rnd() * 1.9;
        ctx.globalAlpha = (0.25 + rnd() * 0.72) * cfg.stars;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 4. Multi-stage solar / lunar atmospheric scattering bloom
    if (cfg.sunDir && cfg.sunColor) {
      const [dx, dy, dz] = cfg.sunDir;
      const len = Math.hypot(dx, dy, dz) || 1;
      const nx = dx / len;
      const ny = Math.max(-0.2, Math.min(0.95, dy / len));
      const nz = dz / len;
      const u = (Math.atan2(nx, nz) / (Math.PI * 2) + 0.5) % 1;
      const v = 0.5 - Math.asin(ny) / Math.PI;
      const sx = u * W;
      const sy = v * H;
      const rad = (cfg.sunSize ?? 0.14) * W * 0.5;

      for (const ox of [-W, 0, W]) {
        const wideBloom = ctx.createRadialGradient(sx + ox, sy, 4, sx + ox, sy, rad * 3.8);
        wideBloom.addColorStop(0, cfg.sunColor);
        wideBloom.addColorStop(0.12, this.withAlpha(cfg.sunColor, 0.72));
        wideBloom.addColorStop(0.36, this.withAlpha(cfg.sunColor, 0.28));
        wideBloom.addColorStop(0.68, this.withAlpha(cfg.horizonColor, 0.18));
        wideBloom.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wideBloom;
        ctx.fillRect(0, 0, W, H * 0.65);

        if (cfg.moon) {
          ctx.fillStyle = '#eef4fb';
          ctx.globalAlpha = 0.92;
          ctx.beginPath();
          ctx.arc(sx + ox, sy, rad * 0.16, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = '#fff9eb';
          ctx.globalAlpha = 0.96;
          ctx.beginPath();
          ctx.arc(sx + ox, sy, rad * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    // 5. Layered volumetric-feel clouds with lit tops + shaded undersides
    if (cfg.cloudOpacity > 0.01) {
      let seed = 4201 + cfg.timeOfDay.length * 91;
      const rnd = () => {
        seed = (seed * 48271) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      ctx.save();
      for (let i = 0; i < 64; i++) {
        const cx = rnd() * W;
        const cy = H * (0.07 + rnd() * 0.37);
        const rw = 90 + rnd() * 260;
        const rh = 18 + rnd() * 44;
        const alpha = (0.14 + rnd() * 0.32) * cfg.cloudOpacity;

        for (const ox of [-W, 0, W]) {
          // Soft shaded cloud underside
          const under = ctx.createRadialGradient(cx + ox, cy + rh * 0.25, rh * 0.15, cx + ox, cy + rh * 0.25, rw);
          under.addColorStop(0, this.withAlpha(cfg.midColor, alpha * 0.52));
          under.addColorStop(0.65, this.withAlpha(cfg.midColor, alpha * 0.2));
          under.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.translate(cx + ox, cy + rh * 0.28);
          ctx.scale(1, (rh * 0.72) / rw);
          ctx.beginPath();
          ctx.arc(0, 0, rw, 0, Math.PI * 2);
          ctx.fillStyle = under;
          ctx.fill();
          ctx.restore();

          // Sunlit cloud crown
          const cg = ctx.createRadialGradient(cx + ox, cy, rh * 0.15, cx + ox, cy, rw);
          cg.addColorStop(0, this.withAlpha(cfg.cloudColor, alpha));
          cg.addColorStop(0.6, this.withAlpha(cfg.cloudColor, alpha * 0.45));
          cg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.translate(cx + ox, cy);
          ctx.scale(1, rh / rw);
          ctx.beginPath();
          ctx.arc(0, 0, rw, 0, Math.PI * 2);
          ctx.fillStyle = cg;
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 6. Horizon rim glow strip for crisp industrial depth
    const rim = ctx.createLinearGradient(0, H * 0.46, 0, H * 0.54);
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(0.5, this.withAlpha(cfg.horizonColor, 0.45));
    rim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, H * 0.46, W, H * 0.08);

    return canvas;
  }

  private buildHorizonRing(kind: HorizonType, tint: string, cfg: SkyboxConfig): THREE.Group {
    const group = new THREE.Group();
    const radius = 84;

    const silMat = new THREE.MeshBasicMaterial({
      color: tint,
      fog: true,
    });
    const litWinMat = new THREE.MeshBasicMaterial({
      color: cfg.timeOfDay === 'night' || cfg.timeOfDay === 'dusk' ? '#f0b35c' : '#d8e4f0',
      fog: true,
    });
    const redMat = new THREE.MeshBasicMaterial({ color: '#ff3b2a', fog: false });
    this.disposables.push(silMat, litWinMat, redMat);

    const addBox = (angle: number, dist: number, w: number, h: number, d: number, yBase = -2) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      this.disposables.push(geo);
      const m = new THREE.Mesh(geo, silMat);
      m.position.set(Math.sin(angle) * dist, yBase + h * 0.5, Math.cos(angle) * dist);
      m.rotation.y = angle;
      group.add(m);
      return m;
    };

    const addChimney = (angle: number, dist: number, h: number, r: number, redDot: boolean) => {
      const geo = new THREE.CylinderGeometry(r * 0.65, r, h, 8);
      this.disposables.push(geo);
      const m = new THREE.Mesh(geo, silMat);
      m.position.set(Math.sin(angle) * dist, h * 0.5 - 2, Math.cos(angle) * dist);
      group.add(m);
      if (redDot) {
        const dotGeo = new THREE.SphereGeometry(0.55, 6, 6);
        this.disposables.push(dotGeo);
        const dot = new THREE.Mesh(dotGeo, redMat);
        dot.position.set(m.position.x, h - 1.5, m.position.z);
        group.add(dot);
      }
    };

    const addPylon = (angle: number, dist: number, h: number) => {
      const x = Math.sin(angle) * dist;
      const z = Math.cos(angle) * dist;
      const pGeo = new THREE.BoxGeometry(0.9, h, 0.9);
      const armGeo = new THREE.BoxGeometry(9.5, 0.55, 0.55);
      this.disposables.push(pGeo, armGeo);
      const pole = new THREE.Mesh(pGeo, silMat);
      pole.position.set(x, h * 0.5 - 2, z);
      pole.rotation.y = angle;
      const arm1 = new THREE.Mesh(armGeo, silMat);
      arm1.position.set(x, h - 6, z);
      arm1.rotation.y = angle;
      const arm2 = new THREE.Mesh(armGeo, silMat);
      arm2.position.set(x, h - 11, z);
      arm2.rotation.y = angle;
      group.add(pole, arm1, arm2);
    };

    if (kind === 'industrial') {
      const count = 20;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const h = 14 + ((i * 7) % 18);
        const w = 12 + ((i * 5) % 14);
        addBox(a, radius + (i % 3) * 5, w, h, 10);
        if (i % 4 === 1) addChimney(a + 0.08, radius - 4, 34 + (i % 3) * 10, 1.9, true);
        if (i % 5 === 0) addPylon(a - 0.12, radius - 8, 28);
        if (i % 3 === 0) {
          const wGeo = new THREE.PlaneGeometry(1.5, 1.0);
          this.disposables.push(wGeo);
          for (let j = 0; j < 3; j++) {
            const win = new THREE.Mesh(wGeo, litWinMat);
            win.position.set(
              Math.sin(a) * (radius - 5.2) + Math.cos(a) * (j * 2.8 - 2.8),
              9 + (j % 2) * 3.6,
              Math.cos(a) * (radius - 5.2) - Math.sin(a) * (j * 2.8 - 2.8)
            );
            win.lookAt(0, win.position.y, 0);
            group.add(win);
          }
        }
      }
    } else if (kind === 'forest_cranes') {
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2;
        const h = 9 + ((i * 11) % 11);
        const w = 8 + ((i * 3) % 7);
        const geo = new THREE.ConeGeometry(w * 0.55, h, 6);
        this.disposables.push(geo);
        const tree = new THREE.Mesh(geo, silMat);
        tree.position.set(Math.sin(a) * (radius - 2 + (i % 4) * 3), h * 0.42, Math.cos(a) * (radius - 2 + (i % 4) * 3));
        group.add(tree);
      }
      // Tall rail gantry cranes
      for (let c = 0; c < 4; c++) {
        const a = c * (Math.PI * 0.5) + 0.45;
        addBox(a, radius - 8, 2.2, 32, 2.2);
        const boomGeo = new THREE.BoxGeometry(24, 1.4, 1.4);
        this.disposables.push(boomGeo);
        const boom = new THREE.Mesh(boomGeo, silMat);
        boom.position.set(Math.sin(a) * (radius - 8), 28, Math.cos(a) * (radius - 8));
        boom.rotation.y = a + 0.35;
        group.add(boom);
      }
    } else if (kind === 'towers') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        if (i % 2 === 0) {
          addChimney(a, radius, 26 + (i % 4) * 8, 4.5, i % 4 === 0);
        } else {
          addBox(a, radius + 3, 14, 16 + (i % 3) * 8, 12);
          addPylon(a + 0.14, radius - 6, 30);
        }
      }
    } else if (kind === 'city_skyline') {
      // Dramatic high-rise night skyline around Map 10 helipad
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const h = 16 + ((i * 19) % 34);
        const w = 9 + ((i * 7) % 10);
        const dist = radius - 6 + (i % 3) * 6;
        addBox(a, dist, w, h, 9, -28);
        if (i % 3 === 0) {
          const dotGeo = new THREE.SphereGeometry(0.45, 6, 6);
          this.disposables.push(dotGeo);
          const dot = new THREE.Mesh(dotGeo, redMat);
          dot.position.set(Math.sin(a) * dist, h - 27.5, Math.cos(a) * dist);
          group.add(dot);
        }
        // Lit office window strips
        if (i % 2 === 0) {
          const wGeo = new THREE.PlaneGeometry(1.1, 0.7);
          this.disposables.push(wGeo);
          for (let row = 0; row < 4; row++) {
            const win = new THREE.Mesh(wGeo, litWinMat);
            win.position.set(
              Math.sin(a) * (dist - 4.7) + Math.cos(a) * ((row % 2) * 2.5 - 1.25),
              -10 + row * 4.5,
              Math.cos(a) * (dist - 4.7) - Math.sin(a) * ((row % 2) * 2.5 - 1.25)
            );
            win.lookAt(0, win.position.y, 0);
            group.add(win);
          }
        }
      }
    }

    return group;
  }

  private withAlpha(hex: string, alpha: number): string {
    const c = new THREE.Color(hex);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }

  public disposeCurrent(scene: THREE.Scene): void {
    if (this.horizonGroup) {
      scene.remove(this.horizonGroup);
      this.horizonGroup = null;
    }
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    if (this.skyTex) {
      this.skyTex.dispose();
      this.skyTex = null;
    }
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
  }

  public dispose(scene: THREE.Scene): void {
    this.disposeCurrent(scene);
  }
}
