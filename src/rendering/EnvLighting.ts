import * as THREE from 'three';

export interface FlickerLightEntry {
  x: number;
  y: number;
  z: number;
  colorHex: number;
  distance: number;
  bulbMat: THREE.MeshStandardMaterial;
  baseIntensity: number;
  baseEmissive: number;
  phase: number;
  flicker: boolean;
  poweredByBreaker: boolean;
  active: boolean;
}

const MAX_POOLED_POINT_LIGHTS = 5;

/**
 * Sets up moody night-rain industrial atmosphere:
 * - Procedural PMREM environment map for crisp wet-asphalt & gunmetal reflections
 * - Cold moon directional light + hemisphere fill + exponential slate fog
 * - Fixed 5-PointLight spatial pool bound to the nearest active lamps each frame
 * - Flickering lamp controller
 */
export class EnvLighting {
  public readonly flickerLights: FlickerLightEntry[] = [];
  private readonly lightPool: THREE.PointLight[] = [];
  private readonly nearestPool: Array<{ entry: FlickerLightEntry; distSq: number; flickerMul: number }> = [];
  private rainPoints: THREE.Points;
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.PointsMaterial;
  private maxRainCount: number;
  private activeRainCount: number;
  private weatherDensity = 1.0;
  private rainBounds = 28;
  private rainHeight = 14;
  private envRT: THREE.WebGLRenderTarget;
  private moonLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private baseHemiIntensity = 0.92;
  private baseDirIntensity = 1.15;
  private useLegacyRain = false;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, isMobile: boolean) {
    this.renderer = renderer;
    this.scene = scene;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    scene.background = new THREE.Color('#0c1520');
    scene.fog = new THREE.FogExp2('#0d1622', 0.024);

    // Fixed 5-light GPU pool (keeps fragment shaders ultra-fast on mobile & integrated GPUs)
    for (let i = 0; i < MAX_POOLED_POINT_LIGHTS; i++) {
      const pl = new THREE.PointLight('#ffaa55', 0, 18, 1.6);
      scene.add(pl);
      this.lightPool.push(pl);
    }

    // Procedural PMREM environment map reflecting cold blue sky + warm amber sodium floodlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#132030');

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#1b2c40', side: THREE.BackSide })
    );
    envScene.add(skyDome);

    const moonPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({ color: '#7ea8d4', side: THREE.DoubleSide })
    );
    moonPanel.position.set(-8, 12, -10);
    moonPanel.lookAt(0, 0, 0);
    envScene.add(moonPanel);

    const warmSpot1 = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 3),
      new THREE.MeshBasicMaterial({ color: '#ffb566', side: THREE.DoubleSide })
    );
    warmSpot1.position.set(10, 5, 6);
    warmSpot1.lookAt(0, 0, 0);
    envScene.add(warmSpot1);

    const warmSpot2 = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 3),
      new THREE.MeshBasicMaterial({ color: '#d87d36', side: THREE.DoubleSide })
    );
    warmSpot2.position.set(-10, 4, 8);
    warmSpot2.lookAt(0, 0, 0);
    envScene.add(warmSpot2);

    this.envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Hemisphere sky/ground fill with rich warm-cool contrast so every map pops vividly
    this.hemiLight = new THREE.HemisphereLight('#78a6d6', '#2a2d24', 1.05);
    scene.add(this.hemiLight);

    // Primary key light casting crisp grounded silhouettes
    this.moonLight = new THREE.DirectionalLight('#b4d2f0', 1.38);
    this.moonLight.position.set(-22, 34, -18);
    this.moonLight.castShadow = !isMobile;
    this.moonLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
    this.moonLight.shadow.camera.near = 5;
    this.moonLight.shadow.camera.far = 110;
    const d = 38;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.shadow.normalBias = 0.025;
    scene.add(this.moonLight);

    // Subtle warm opposite rim light (zero shadow cost!) for juicy figure-ground separation
    const rimLight = new THREE.DirectionalLight('#ffd096', 0.52);
    rimLight.position.set(24, 16, 26);
    scene.add(rimLight);

    // Weather particle pool (rain for Stage 1; density multiplier reusable for snow/dust)
    this.maxRainCount = isMobile ? 900 : 1400;
    this.activeRainCount = this.maxRainCount;
    const positions = new Float32Array(this.maxRainCount * 3);
    for (let i = 0; i < this.maxRainCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * this.rainBounds;
      positions[i * 3 + 1] = Math.random() * this.rainHeight;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.rainBounds;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const dropCanvas = document.createElement('canvas');
    dropCanvas.width = 8;
    dropCanvas.height = 48;
    const dCtx = dropCanvas.getContext('2d')!;
    const grad = dCtx.createLinearGradient(0, 0, 0, 48);
    grad.addColorStop(0, 'rgba(165,195,225,0)');
    grad.addColorStop(0.5, 'rgba(180,210,238,0.52)');
    grad.addColorStop(1, 'rgba(205,225,245,0)');
    dCtx.fillStyle = grad;
    dCtx.fillRect(2, 0, 4, 48);

    const dropTex = new THREE.CanvasTexture(dropCanvas);
    this.rainMat = new THREE.PointsMaterial({
      map: dropTex,
      color: '#a8c6e8',
      size: 0.42,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.rainPoints = new THREE.Points(this.rainGeo, this.rainMat);
    this.rainPoints.frustumCulled = false;
    scene.add(this.rainPoints);
  }

  public applyGraphics(shadowQuality: 'off' | 'low' | 'medium' | 'high', weatherDensity: number): void {
    // Shadows
    const enabled = shadowQuality !== 'off';
    const size = shadowQuality === 'high' ? 2048 : shadowQuality === 'medium' ? 1024 : 512;
    this.renderer.shadowMap.enabled = enabled;
    this.moonLight.castShadow = enabled;
    if (enabled && this.moonLight.shadow.mapSize.x !== size) {
      this.moonLight.shadow.mapSize.set(size, size);
      this.moonLight.shadow.map?.dispose();
      this.moonLight.shadow.map = null;
    }
    // Keep enemy silhouettes and scene contrast readable on Low when shadows are off
    this.hemiLight.intensity = enabled ? this.baseHemiIntensity : this.baseHemiIntensity + 0.16;
    this.renderer.shadowMap.needsUpdate = true;

    // Universal weather density multiplier (25% / 50% / 75% / 100%)
    this.weatherDensity = Math.max(0.1, Math.min(1, weatherDensity));
    this.activeRainCount = Math.max(40, Math.round(this.maxRainCount * this.weatherDensity));
    this.rainGeo.setDrawRange(0, this.activeRainCount);
    this.rainMat.opacity = 0.28 + this.weatherDensity * 0.16;
    this.rainPoints.visible = this.useLegacyRain;
  }

  public applyLevelLighting(cfg: {
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    dirColor: string;
    dirIntensity: number;
    dirPos: [number, number, number];
    exposure: number;
    fogColor: string;
    fogDensity: number;
  }): void {
    this.baseHemiIntensity = cfg.hemiIntensity;
    this.baseDirIntensity = cfg.dirIntensity;
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = this.renderer.shadowMap.enabled ? cfg.hemiIntensity : cfg.hemiIntensity + 0.16;
    this.moonLight.color.set(cfg.dirColor);
    this.moonLight.intensity = cfg.dirIntensity;
    this.moonLight.position.set(cfg.dirPos[0], cfg.dirPos[1], cfg.dirPos[2]);
    this.renderer.toneMappingExposure = cfg.exposure;
    this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    this.rainPoints.visible = false;
    this.useLegacyRain = false;
  }

  public registerLamp(entry: FlickerLightEntry): void {
    this.flickerLights.push(entry);
  }

  public clearLamps(): void {
    this.flickerLights.length = 0;
    for (let i = 0; i < this.lightPool.length; i++) {
      this.lightPool[i].intensity = 0;
    }
  }

  public setBreakerPowered(powered: boolean): void {
    for (const entry of this.flickerLights) {
      if (entry.poweredByBreaker) {
        entry.active = powered;
        entry.bulbMat.emissiveIntensity = powered ? entry.baseEmissive : 0.05;
      }
    }
  }

  public update(dt: number, elapsed: number, playerPos: THREE.Vector3, playerIndoor: boolean, lightningBoost = 0): void {
    // Distant thunderstorm flash temporarily lifts skylight
    this.moonLight.intensity = this.baseDirIntensity + lightningBoost * 2.8;
    // Rain stays locked around player XZ and gracefully hides when under tight roof
    this.rainPoints.visible = this.useLegacyRain && !playerIndoor;
    if (this.useLegacyRain && !playerIndoor) {
      const attr = this.rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const half = this.rainBounds * 0.5;
      const fallSpeed = 22.0;

      for (let i = 0; i < this.activeRainCount; i++) {
        let x = arr[i * 3];
        let y = arr[i * 3 + 1] - fallSpeed * dt;
        let z = arr[i * 3 + 2];

        x -= 1.2 * dt; // subtle cold wind slant
        if (y < 0) y += this.rainHeight;
        if (x - playerPos.x < -half) x += this.rainBounds;
        else if (x - playerPos.x > half) x -= this.rainBounds;
        if (z - playerPos.z < -half) z += this.rainBounds;
        else if (z - playerPos.z > half) z -= this.rainBounds;

        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      attr.needsUpdate = true;
    }

    // Evaluate flickering fixtures & bind our 5 pooled PointLights to the 5 nearest active lamps
    this.nearestPool.length = 0;
    for (let i = 0; i < this.flickerLights.length; i++) {
      const l = this.flickerLights[i];
      if (!l.active) continue;

      let flickerMul = 1.0;
      if (l.flicker) {
        const wave = Math.sin(elapsed * 9.3 + l.phase) * Math.sin(elapsed * 23.7 + l.phase * 1.9);
        flickerMul = wave > 0.72 ? 0.18 : wave > 0.58 ? 0.55 : 1.0;
        l.bulbMat.emissiveIntensity = l.baseEmissive * flickerMul;
      }

      const dx = l.x - playerPos.x;
      const dy = l.y - playerPos.y;
      const dz = l.z - playerPos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const maxRange = l.distance + 24;
      if (distSq > maxRange * maxRange) continue;

      // Insert sorted into top MAX_POOLED_POINT_LIGHTS closest slots
      if (this.nearestPool.length < MAX_POOLED_POINT_LIGHTS) {
        this.nearestPool.push({ entry: l, distSq, flickerMul });
        this.nearestPool.sort((a, b) => a.distSq - b.distSq);
      } else if (distSq < this.nearestPool[MAX_POOLED_POINT_LIGHTS - 1].distSq) {
        this.nearestPool[MAX_POOLED_POINT_LIGHTS - 1] = { entry: l, distSq, flickerMul };
        this.nearestPool.sort((a, b) => a.distSq - b.distSq);
      }
    }

    for (let i = 0; i < MAX_POOLED_POINT_LIGHTS; i++) {
      const pl = this.lightPool[i];
      const slot = this.nearestPool[i];
      if (!slot) {
        pl.intensity = 0;
        continue;
      }
      const e = slot.entry;
      pl.position.set(e.x, e.y, e.z);
      pl.color.setHex(e.colorHex);
      pl.distance = e.distance;
      pl.intensity = e.baseIntensity * slot.flickerMul;
    }
  }

  public dispose(): void {
    this.rainGeo.dispose();
    this.envRT.dispose();
  }
}
