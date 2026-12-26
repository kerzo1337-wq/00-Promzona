import * as THREE from 'three';

export interface FlickerLightEntry {
  light: THREE.PointLight;
  bulbMat: THREE.MeshStandardMaterial;
  baseIntensity: number;
  baseEmissive: number;
  phase: number;
  flicker: boolean;
  poweredByBreaker: boolean;
  active: boolean;
}

/**
 * Sets up moody night-rain industrial atmosphere:
 * - Procedural PMREM environment map for crisp wet-asphalt & gunmetal reflections
 * - Cold moon directional light + hemisphere fill + exponential slate fog
 * - Lightweight rain volume looping around the player
 * - Flickering lamp controller
 */
export class EnvLighting {
  public readonly flickerLights: FlickerLightEntry[] = [];
  private rainPoints: THREE.Points;
  private rainGeo: THREE.BufferGeometry;
  private rainCount: number;
  private rainBounds = 28;
  private rainHeight = 14;
  private envRT: THREE.WebGLRenderTarget;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, isMobile: boolean) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    scene.background = new THREE.Color('#0c1520');
    scene.fog = new THREE.FogExp2('#0d1622', 0.024);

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

    // Hemisphere sky/asphalt fill for high mobile readability
    const hemi = new THREE.HemisphereLight('#5c82ad', '#1c222a', 0.92);
    scene.add(hemi);

    // Cold moonlight directional light casting clean silhouettes
    const moon = new THREE.DirectionalLight('#86b0de', 1.15);
    moon.position.set(-22, 34, -18);
    moon.castShadow = !isMobile;
    if (!isMobile) {
      moon.shadow.mapSize.set(1024, 1024);
      moon.shadow.camera.near = 5;
      moon.shadow.camera.far = 95;
      const d = 34;
      moon.shadow.camera.left = -d;
      moon.shadow.camera.right = d;
      moon.shadow.camera.top = d;
      moon.shadow.camera.bottom = -d;
      moon.shadow.bias = -0.0008;
    }
    scene.add(moon);

    // Rain particle system following the player
    this.rainCount = isMobile ? 550 : 1200;
    const positions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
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
    const rainMat = new THREE.PointsMaterial({
      map: dropTex,
      color: '#a8c6e8',
      size: 0.42,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.rainPoints = new THREE.Points(this.rainGeo, rainMat);
    this.rainPoints.frustumCulled = false;
    scene.add(this.rainPoints);
  }

  public registerLamp(entry: FlickerLightEntry): void {
    this.flickerLights.push(entry);
  }

  public setBreakerPowered(powered: boolean): void {
    for (const entry of this.flickerLights) {
      if (entry.poweredByBreaker) {
        entry.active = powered;
        entry.light.intensity = powered ? entry.baseIntensity : 0;
        entry.bulbMat.emissiveIntensity = powered ? entry.baseEmissive : 0.05;
      }
    }
  }

  public update(dt: number, elapsed: number, playerPos: THREE.Vector3, playerIndoor: boolean): void {
    // Rain stays locked around player XZ and gracefully hides when under tight roof
    this.rainPoints.visible = !playerIndoor;
    if (!playerIndoor) {
      const attr = this.rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const half = this.rainBounds * 0.5;
      const fallSpeed = 22.0;

      for (let i = 0; i < this.rainCount; i++) {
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

    // Flickering industrial fluorescent / sodium fixtures
    for (let i = 0; i < this.flickerLights.length; i++) {
      const l = this.flickerLights[i];
      if (!l.active || !l.flicker) continue;
      const wave = Math.sin(elapsed * 9.3 + l.phase) * Math.sin(elapsed * 23.7 + l.phase * 1.9);
      const drop = wave > 0.72 ? 0.18 : wave > 0.58 ? 0.55 : 1.0;
      l.light.intensity = l.baseIntensity * drop;
      l.bulbMat.emissiveIntensity = l.baseEmissive * drop;
    }
  }

  public dispose(): void {
    this.rainGeo.dispose();
    this.envRT.dispose();
  }
}
