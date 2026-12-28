import * as THREE from 'three';

export interface PBRMaterialSet {
  asphalt: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  wall_interior: THREE.MeshStandardMaterial;
  drywall: THREE.MeshStandardMaterial;
  container_olive: THREE.MeshStandardMaterial;
  container_rust: THREE.MeshStandardMaterial;
  container_blue: THREE.MeshStandardMaterial;
  metal_rust: THREE.MeshStandardMaterial;
  metal_dark: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  tile: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  hazard: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  gunwood: THREE.MeshStandardMaterial;
  bakelite: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  dirt: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  mud: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  timber: THREE.MeshStandardMaterial;
  grating: THREE.MeshStandardMaterial;
  snow_rock: THREE.MeshStandardMaterial;
  soviet_panel: THREE.MeshStandardMaterial;
  cabin_log: THREE.MeshStandardMaterial;
  palisade_wood: THREE.MeshStandardMaterial;
  snow: THREE.MeshStandardMaterial;
}

/** Deterministic PRNG so textures look handcrafted and repeatable */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  return [c, ctx];
}

/** Tileable value noise grid for smooth puddles, grime, concrete, rust */
function createValueNoise(size: number, gridCells: number, seed: number): Float32Array {
  const rng = mulberry32(seed);
  const grid = new Float32Array(gridCells * gridCells);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();

  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * gridCells;
    const y0 = Math.floor(gy) % gridCells;
    const y1 = (y0 + 1) % gridCells;
    const fy = gy - Math.floor(gy);
    const sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * gridCells;
      const x0 = Math.floor(gx) % gridCells;
      const x1 = (x0 + 1) % gridCells;
      const fx = gx - Math.floor(gx);
      const sx = fx * fx * (3 - 2 * fx);

      const n00 = grid[y0 * gridCells + x0];
      const n10 = grid[y0 * gridCells + x1];
      const n01 = grid[y1 * gridCells + x0];
      const n11 = grid[y1 * gridCells + x1];
      const nx0 = n00 + (n10 - n00) * sx;
      const nx1 = n01 + (n11 - n01) * sx;
      out[y * size + x] = nx0 + (nx1 - nx0) * sy;
    }
  }
  return out;
}

function fbm(size: number, seed: number, octaves = 4): Float32Array {
  const acc = new Float32Array(size * size);
  let amp = 0.5;
  let total = 0;
  let cells = 6;
  for (let o = 0; o < octaves; o++) {
    const layer = createValueNoise(size, Math.min(cells, size), seed + o * 131);
    for (let i = 0; i < acc.length; i++) acc[i] += layer[i] * amp;
    total += amp;
    amp *= 0.5;
    cells *= 2;
  }
  for (let i = 0; i < acc.length; i++) acc[i] /= total;
  return acc;
}

/** Converts grayscale heightmap Canvas into tangent-space RGB normal map via Sobel filter */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w);
  const out = outCtx.createImageData(w, h);
  const dst = out.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(out, 0, 0);
  return outCanvas;
}

function toTexture(canvas: HTMLCanvasElement, isColor: boolean, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class TextureGenerator {
  public readonly materials: PBRMaterialSet;
  private textures: THREE.Texture[] = [];
  private size: number;
  private maxAniso: number;

  constructor(isMobile: boolean, maxAniso = 4) {
    this.size = isMobile ? 512 : 1024;
    this.maxAniso = isMobile ? Math.min(2, maxAniso) : Math.min(8, maxAniso);

    this.materials = {
      asphalt: this.buildAsphalt(),
      concrete: this.buildConcrete(),
      wall_interior: this.buildInteriorWall(),
      drywall: this.buildDrywall(),
      container_olive: this.buildContainer('#414d3d', '#313a2d', 101),
      container_rust: this.buildContainer('#6c372b', '#4d261d', 202),
      container_blue: this.buildContainer('#354c61', '#253647', 303),
      metal_rust: this.buildRustyMetal(),
      metal_dark: this.buildDarkMetal(),
      wood: this.buildWood(),
      tile: this.buildTile(),
      glass: this.buildDirtyGlass(),
      hazard: this.buildHazard(),
      gunmetal: this.buildGunmetal(),
      gunwood: this.buildGunwood(),
      bakelite: this.buildBakelite(),
      grass: this.buildGrass(),
      dirt: this.buildDirt(),
      bark: this.buildBark(),
      brick: this.buildBrick(),
      mud: this.buildMud(),
      rock: this.buildRock(),
      timber: this.buildTimber(),
      grating: this.buildGrating(),
      snow_rock: this.buildSnowRock(),
      soviet_panel: this.buildSovietPanel(),
      cabin_log: this.buildCabinLog(),
      palisade_wood: this.buildPalisadeWood(),
      snow: this.buildSnow(),
    };
  }

  private register(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
    const tex = toTexture(canvas, isColor, this.maxAniso);
    this.textures.push(tex);
    return tex;
  }

  private buildAsphalt(): THREE.MeshStandardMaterial {
    const s = this.size;
    const rng = mulberry32(11);
    const fine = fbm(s, 17, 5);
    const puddles = fbm(s, 43, 3);

    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const albImg = albCtx.createImageData(s, s);
    const rghImg = rghCtx.createImageData(s, s);
    const hgtImg = hgtCtx.createImageData(s, s);

    for (let i = 0; i < s * s; i++) {
      const f = fine[i];
      const grit = (rng() - 0.5) * 0.24;
      const pVal = puddles[i];
      // Puddles where noise > 0.54
      const puddleMask = Math.max(0, Math.min(1, (pVal - 0.51) / 0.1));
      const baseLum = (42 + f * 30 + grit * 26) * (1 - puddleMask * 0.42);
      const r = Math.max(12, Math.min(255, baseLum * 0.94));
      const g = Math.max(14, Math.min(255, baseLum * 1.0));
      const b = Math.max(18, Math.min(255, baseLum * 1.12));

      // Wet puddles are glossy (0.12), dry asphalt is coarse (0.85)
      const rough = Math.round((0.86 * (1 - puddleMask) + 0.11 * puddleMask + grit * 0.08) * 255);
      // Puddles flatten micro-height
      const h = Math.round((128 + (f - 0.5) * 140 + grit * 85) * (1 - puddleMask * 0.92) + 122 * puddleMask * 0.92);

      const idx = i * 4;
      albImg.data[idx] = r;
      albImg.data[idx + 1] = g;
      albImg.data[idx + 2] = b;
      albImg.data[idx + 3] = 255;

      rghImg.data[idx] = rough;
      rghImg.data[idx + 1] = rough;
      rghImg.data[idx + 2] = rough;
      rghImg.data[idx + 3] = 255;

      hgtImg.data[idx] = h;
      hgtImg.data[idx + 1] = h;
      hgtImg.data[idx + 2] = h;
      hgtImg.data[idx + 3] = 255;
    }

    albCtx.putImageData(albImg, 0, 0);
    rghCtx.putImageData(rghImg, 0, 0);
    hgtCtx.putImageData(hgtImg, 0, 0);

    // Subtle tar cracks & faded yellow road stripe scuffs
    albCtx.strokeStyle = 'rgba(10,12,15,0.55)';
    hgtCtx.strokeStyle = 'rgba(20,20,20,0.8)';
    for (let c = 0; c < 7; c++) {
      let cx = rng() * s;
      let cy = rng() * s;
      albCtx.lineWidth = 1.2 + rng() * 1.5;
      hgtCtx.lineWidth = 2.0;
      albCtx.beginPath();
      hgtCtx.beginPath();
      albCtx.moveTo(cx, cy);
      hgtCtx.moveTo(cx, cy);
      for (let step = 0; step < 10; step++) {
        cx += (rng() - 0.48) * s * 0.08;
        cy += (rng() - 0.48) * s * 0.08;
        albCtx.lineTo(cx, cy);
        hgtCtx.lineTo(cx, cy);
      }
      albCtx.stroke();
      hgtCtx.stroke();
    }

    const normC = heightToNormalCanvas(hgtC, 2.8);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(normC, false),
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1.0,
      metalness: 0.14,
      envMapIntensity: 1.15,
    });
  }

  private buildConcrete(): THREE.MeshStandardMaterial {
    const s = this.size;
    const rng = mulberry32(23);
    const n = fbm(s, 31, 4);
    const streaks = createValueNoise(s, 28, 77);

    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const albImg = albCtx.createImageData(s, s);
    const rghImg = rghCtx.createImageData(s, s);
    const hgtImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      const yn = y / s;
      // Ground moisture AO darkening near bottom
      const baseAO = yn > 0.72 ? 1 - (yn - 0.72) * 1.1 : 1.0;
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const val = n[i];
        const damp = Math.max(0, streaks[x] - 0.42) * yn * 0.5;
        const grain = (rng() - 0.5) * 0.08;
        const lum = (92 + val * 44 + grain * 40) * baseAO * (1 - damp * 0.48);
        const rough = Math.round(Math.max(40, Math.min(245, (0.88 - damp * 0.55) * 255)));
        const h = Math.round(Math.max(0, Math.min(255, 115 + val * 85 + grain * 55)));
        const idx = i * 4;
        albImg.data[idx] = lum * 0.94;
        albImg.data[idx + 1] = lum * 0.97;
        albImg.data[idx + 2] = lum * 1.02;
        albImg.data[idx + 3] = 255;
        rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = rough;
        rghImg.data[idx + 3] = 255;
        hgtImg.data[idx] = hgtImg.data[idx + 1] = hgtImg.data[idx + 2] = h;
        hgtImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(albImg, 0, 0);
    rghCtx.putImageData(rghImg, 0, 0);
    hgtCtx.putImageData(hgtImg, 0, 0);

    // Precast Soviet concrete slab seams + tie-rod dimples
    const drawSeam = (x1: number, y1: number, x2: number, y2: number, w: number) => {
      albCtx.strokeStyle = 'rgba(20,24,28,0.62)';
      albCtx.lineWidth = w;
      albCtx.beginPath();
      albCtx.moveTo(x1, y1);
      albCtx.lineTo(x2, y2);
      albCtx.stroke();
      hgtCtx.strokeStyle = 'rgba(15,15,15,0.9)';
      hgtCtx.lineWidth = w * 1.2;
      hgtCtx.beginPath();
      hgtCtx.moveTo(x1, y1);
      hgtCtx.lineTo(x2, y2);
      hgtCtx.stroke();
    };
    drawSeam(0, s * 0.5, s, s * 0.5, s * 0.008);
    drawSeam(s * 0.5, 0, s * 0.5, s, s * 0.008);
    drawSeam(0, 2, s, 2, s * 0.006);

    const holes = [
      [0.12, 0.25], [0.38, 0.25], [0.62, 0.25], [0.88, 0.25],
      [0.12, 0.75], [0.38, 0.75], [0.62, 0.75], [0.88, 0.75],
    ];
    for (const [hx, hy] of holes) {
      albCtx.fillStyle = 'rgba(25,28,32,0.75)';
      albCtx.beginPath();
      albCtx.arc(hx * s, hy * s, s * 0.011, 0, Math.PI * 2);
      albCtx.fill();
      hgtCtx.fillStyle = 'rgb(20,20,20)';
      hgtCtx.beginPath();
      hgtCtx.arc(hx * s, hy * s, s * 0.013, 0, Math.PI * 2);
      hgtCtx.fill();
    }

    const normC = heightToNormalCanvas(hgtC, 2.4);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(normC, false),
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 1.0,
      metalness: 0.05,
    });
  }

  /** Classic peeling two-tone Soviet guardhouse/corridor wall (dirty green-teal dado + worn whitewash) */
  private buildInteriorWall(): THREE.MeshStandardMaterial {
    const s = this.size;
    const n = fbm(s, 55, 4);
    const peel = fbm(s, 89, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const albImg = albCtx.createImageData(s, s);
    const rghImg = rghCtx.createImageData(s, s);
    const hgtImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      const yn = y / s;
      const isDado = yn > 0.48;
      const baseAO = yn > 0.85 ? 1 - (yn - 0.85) * 2.2 : 1.0;
      const topAO = yn < 0.08 ? 0.72 + yn * 3.5 : 1.0;
      const stripe = Math.abs(yn - 0.48) < 0.012;
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const val = n[i];
        const flaking = peel[i] > 0.68 && isDado ? 1 : 0;
        let r: number;
        let g: number;
        let b: number;
        let rough: number;
        let h: number;

        if (stripe) {
          r = 35; g = 46; b = 42; rough = 0.55; h = 152;
        } else if (isDado && !flaking) {
          // Oil-painted Soviet teal-green
          r = (58 + val * 28) * baseAO;
          g = (84 + val * 32) * baseAO;
          b = (74 + val * 26) * baseAO;
          rough = 0.42 + val * 0.22;
          h = 148 + val * 22;
        } else {
          // Dirty plaster / peeled concrete underneath
          const plaster = flaking ? 0.82 : 1.0;
          r = (146 + val * 34) * topAO * baseAO * plaster;
          g = (144 + val * 30) * topAO * baseAO * plaster;
          b = (132 + val * 28) * topAO * baseAO * plaster;
          rough = 0.88;
          h = (flaking ? 110 : 136) + val * 45;
        }

        const idx = i * 4;
        albImg.data[idx] = Math.max(0, Math.min(255, r));
        albImg.data[idx + 1] = Math.max(0, Math.min(255, g));
        albImg.data[idx + 2] = Math.max(0, Math.min(255, b));
        albImg.data[idx + 3] = 255;

        const rv = Math.round(rough * 255);
        rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = rv;
        rghImg.data[idx + 3] = 255;

        const hv = Math.round(Math.max(0, Math.min(255, h)));
        hgtImg.data[idx] = hgtImg.data[idx + 1] = hgtImg.data[idx + 2] = hv;
        hgtImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(albImg, 0, 0);
    rghCtx.putImageData(rghImg, 0, 0);
    hgtCtx.putImageData(hgtImg, 0, 0);

    const normC = heightToNormalCanvas(hgtC, 2.2);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(normC, false),
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 1.0,
      metalness: 0.04,
    });
  }

  private buildDrywall(): THREE.MeshStandardMaterial {
    const s = this.size;
    const n = fbm(s, 71, 4);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    albCtx.fillStyle = '#9a9386';
    albCtx.fillRect(0, 0, s, s);
    rghCtx.fillStyle = '#e0e0e0';
    rghCtx.fillRect(0, 0, s, s);
    hgtCtx.fillStyle = '#808080';
    hgtCtx.fillRect(0, 0, s, s);

    const img = albCtx.getImageData(0, 0, s, s);
    const hImg = hgtCtx.getImageData(0, 0, s, s);
    for (let i = 0; i < s * s; i++) {
      const v = (n[i] - 0.5) * 32;
      const idx = i * 4;
      img.data[idx] = Math.max(0, Math.min(255, img.data[idx] + v));
      img.data[idx + 1] = Math.max(0, Math.min(255, img.data[idx + 1] + v));
      img.data[idx + 2] = Math.max(0, Math.min(255, img.data[idx + 2] + v - 2));
      const hv = Math.max(0, Math.min(255, 128 + v * 2.2));
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
    }
    albCtx.putImageData(img, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    // Panel joints & subtle nail dots (signifies penetrable partition visually!)
    albCtx.strokeStyle = 'rgba(55,48,40,0.45)';
    albCtx.lineWidth = 3;
    for (let p = 0; p < 4; p++) {
      const px = (p / 4) * s;
      albCtx.beginPath();
      albCtx.moveTo(px, 0);
      albCtx.lineTo(px, s);
      albCtx.stroke();
    }

    const normC = heightToNormalCanvas(hgtC, 1.8);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(normC, false),
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 1.0,
      metalness: 0.02,
    });
  }

  private buildContainer(baseHex: string, darkHex: string, seed: number): THREE.MeshStandardMaterial {
    const s = this.size;
    const rust = fbm(s, seed, 4);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const base = new THREE.Color(baseHex);
    const dark = new THREE.Color(darkHex);

    const albImg = albCtx.createImageData(s, s);
    const rghImg = rghCtx.createImageData(s, s);
    const hgtImg = hgtCtx.createImageData(s, s);

    const ribs = 16;
    for (let y = 0; y < s; y++) {
      const yn = y / s;
      const edgeWear = yn < 0.08 || yn > 0.9 ? 1.0 : 0.0;
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const ribWave = Math.sin((x / s) * Math.PI * 2 * ribs);
        const rib = ribWave > 0 ? Math.min(1, ribWave * 1.45) : Math.max(-1, ribWave * 1.45);
        const rustVal = rust[i];
        const isRust = rustVal > 0.65 || (edgeWear > 0 && rustVal > 0.45);

        const mixT = rib * 0.5 + 0.5;
        let r = (dark.r + (base.r - dark.r) * mixT) * 255;
        let g = (dark.g + (base.g - dark.g) * mixT) * 255;
        let b = (dark.b + (base.b - dark.b) * mixT) * 255;
        let rough = 0.52 + (1 - mixT) * 0.14;

        if (isRust) {
          r = 112 + rustVal * 40;
          g = 58 + rustVal * 20;
          b = 34 + rustVal * 12;
          rough = 0.88;
        }

        const grime = 0.82 + rustVal * 0.28;
        const idx = i * 4;
        albImg.data[idx] = Math.min(255, r * grime);
        albImg.data[idx + 1] = Math.min(255, g * grime);
        albImg.data[idx + 2] = Math.min(255, b * grime);
        albImg.data[idx + 3] = 255;

        const rv = Math.round(rough * 255);
        rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = rv;
        rghImg.data[idx + 3] = 255;

        const hv = Math.round(128 + rib * 82 + (isRust ? (rustVal - 0.5) * 40 : 0));
        hgtImg.data[idx] = hgtImg.data[idx + 1] = hgtImg.data[idx + 2] = Math.max(0, Math.min(255, hv));
        hgtImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(albImg, 0, 0);
    rghCtx.putImageData(rghImg, 0, 0);
    hgtCtx.putImageData(hgtImg, 0, 0);

    // Subtle stenciled Soviet industrial number
    albCtx.fillStyle = 'rgba(220,220,210,0.42)';
    albCtx.font = `bold ${Math.round(s * 0.055)}px monospace`;
    albCtx.fillText(`C-0${seed % 9}-4`, s * 0.08, s * 0.22);

    const normC = heightToNormalCanvas(hgtC, 3.2);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(normC, false),
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 1.0,
      metalness: 0.48,
      envMapIntensity: 0.9,
    });
  }

  private buildRustyMetal(): THREE.MeshStandardMaterial {
    const s = this.size;
    const n = fbm(s, 91, 4);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let i = 0; i < s * s; i++) {
      const v = n[i];
      const rustMask = Math.max(0, Math.min(1, (v - 0.42) / 0.28));
      const idx = i * 4;
      aImg.data[idx] = 66 * (1 - rustMask) + 122 * rustMask;
      aImg.data[idx + 1] = 72 * (1 - rustMask) + 62 * rustMask;
      aImg.data[idx + 2] = 76 * (1 - rustMask) + 38 * rustMask;
      aImg.data[idx + 3] = 255;

      const rv = Math.round((0.4 + rustMask * 0.48) * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;

      const hv = Math.round(120 + v * 90);
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.5), false),
      roughness: 1.0,
      metalness: 0.65,
    });
  }

  private buildDarkMetal(): THREE.MeshStandardMaterial {
    const s = this.size;
    const n = fbm(s, 113, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const v = n[i];
      const idx = i * 4;
      const lum = 34 + v * 30;
      aImg.data[idx] = lum;
      aImg.data[idx + 1] = lum + 3;
      aImg.data[idx + 2] = lum + 7;
      aImg.data[idx + 3] = 255;
      const rv = Math.round((0.36 + v * 0.34) * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
      const hv = Math.round(110 + v * 70);
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.8), false),
      roughness: 1.0,
      metalness: 0.78,
    });
  }

  private buildWood(): THREE.MeshStandardMaterial {
    const s = this.size;
    const rng = mulberry32(44);
    const n = fbm(s, 141, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      const plankSeam = y % Math.floor(s / 6) < 2;
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const grain = Math.sin(y * 0.25 + n[i] * 14) * 0.5 + 0.5;
        const idx = i * 4;
        if (plankSeam) {
          aImg.data[idx] = 28; aImg.data[idx + 1] = 20; aImg.data[idx + 2] = 14;
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = 230;
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = 28;
        } else {
          const wear = 0.75 + rng() * 0.1 + n[i] * 0.25;
          aImg.data[idx] = (82 + grain * 42) * wear;
          aImg.data[idx + 1] = (58 + grain * 30) * wear;
          aImg.data[idx + 2] = (38 + grain * 18) * wear;
          const rv = Math.round((0.68 + grain * 0.22) * 255);
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
          const hv = Math.round(110 + grain * 65);
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        }
        aImg.data[idx + 3] = rImg.data[idx + 3] = hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.2), false),
      roughness: 1.0,
      metalness: 0.04,
    });
  }

  private buildTile(): THREE.MeshStandardMaterial {
    const s = this.size;
    const n = fbm(s, 61, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const tiles = 4;
    const step = s / tiles;
    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const tx = Math.floor(x / step);
        const ty = Math.floor(y / step);
        const fx = x % step;
        const fy = y % step;
        const grout = fx < 3 || fy < 3 || fx > step - 3 || fy > step - 3;
        const checker = (tx + ty) % 2 === 0;
        const v = n[i];
        const idx = i * 4;
        if (grout) {
          aImg.data[idx] = 38; aImg.data[idx + 1] = 40; aImg.data[idx + 2] = 42;
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = 235;
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = 35;
        } else {
          const baseLum = (checker ? 105 : 86) + (v - 0.5) * 34;
          aImg.data[idx] = baseLum * 0.94;
          aImg.data[idx + 1] = baseLum * 1.0;
          aImg.data[idx + 2] = baseLum * 0.97;
          // Wet glossy ceramic spots
          const rv = Math.round((v > 0.58 ? 0.16 : 0.42) * 255);
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = Math.round(165 + (v - 0.5) * 25);
        }
        aImg.data[idx + 3] = rImg.data[idx + 3] = hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.4), false),
      roughness: 1.0,
      metalness: 0.12,
      envMapIntensity: 1.1,
    });
  }

  private buildDirtyGlass(): THREE.MeshPhysicalMaterial {
    const s = this.size;
    const n = fbm(s, 99, 3);
    const [albC, albCtx] = makeCanvas(s);
    albCtx.fillStyle = '#6f8794';
    albCtx.fillRect(0, 0, s, s);

    const img = albCtx.getImageData(0, 0, s, s);
    for (let i = 0; i < s * s; i++) {
      const idx = i * 4;
      const g = n[i];
      img.data[idx] = 85 + g * 50;
      img.data[idx + 1] = 110 + g * 45;
      img.data[idx + 2] = 122 + g * 40;
      img.data[idx + 3] = Math.round(70 + g * 95);
    }
    albCtx.putImageData(img, 0, 0);

    // Classic Soviet wired glass grid
    albCtx.strokeStyle = 'rgba(30,36,40,0.65)';
    albCtx.lineWidth = Math.max(1.5, s / 256);
    const step = s / 10;
    for (let k = 0; k <= 10; k++) {
      albCtx.beginPath();
      albCtx.moveTo(k * step, 0);
      albCtx.lineTo(k * step, s);
      albCtx.stroke();
      albCtx.beginPath();
      albCtx.moveTo(0, k * step);
      albCtx.lineTo(s, k * step);
      albCtx.stroke();
    }

    return new THREE.MeshPhysicalMaterial({
      map: this.register(albC, true),
      transparent: true,
      opacity: 0.56,
      roughness: 0.25,
      metalness: 0.1,
      transmission: 0.0,
      reflectivity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }

  private buildHazard(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const [albC, albCtx] = makeCanvas(s);
    albCtx.fillStyle = '#c49622';
    albCtx.fillRect(0, 0, s, s);
    albCtx.fillStyle = '#1d1e20';
    const w = s / 6;
    for (let i = -s; i < s * 2; i += w * 2) {
      albCtx.beginPath();
      albCtx.moveTo(i, 0);
      albCtx.lineTo(i + w, 0);
      albCtx.lineTo(i + w - s, s);
      albCtx.lineTo(i - s, s);
      albCtx.closePath();
      albCtx.fill();
    }
    // Dirt wear
    const n = fbm(s, 33, 3);
    const img = albCtx.getImageData(0, 0, s, s);
    for (let i = 0; i < s * s; i++) {
      const wear = 0.65 + n[i] * 0.45;
      img.data[i * 4] *= wear;
      img.data[i * 4 + 1] *= wear;
      img.data[i * 4 + 2] *= wear;
    }
    albCtx.putImageData(img, 0, 0);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughness: 0.62,
      metalness: 0.3,
    });
  }

  private buildGunmetal(): THREE.MeshStandardMaterial {
    const s = 512;
    const rng = mulberry32(888);
    const n = fbm(s, 177, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    for (let y = 0; y < s; y++) {
      const brush = (rng() - 0.5) * 14;
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const v = n[i];
        const scratch = rng() > 0.996 ? 48 : 0;
        const lum = Math.max(18, Math.min(200, 46 + v * 28 + brush + scratch));
        const idx = i * 4;
        aImg.data[idx] = lum * 0.94;
        aImg.data[idx + 1] = lum * 0.98;
        aImg.data[idx + 2] = lum * 1.08;
        aImg.data[idx + 3] = 255;

        const rv = Math.round(Math.max(45, Math.min(180, (0.28 + v * 0.25) * 255)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
        hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = Math.round(128 + brush * 1.8);
        hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.4), false),
      roughness: 1.0,
      metalness: 0.88,
      envMapIntensity: 1.25,
    });
  }

  private buildGunwood(): THREE.MeshStandardMaterial {
    const s = 512;
    const n = fbm(s, 512, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const img = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const g = Math.sin(y * 0.35 + n[i] * 16) * 0.5 + 0.5;
        const idx = i * 4;
        img.data[idx] = 68 + g * 44;
        img.data[idx + 1] = 36 + g * 24;
        img.data[idx + 2] = 20 + g * 12;
        img.data[idx + 3] = 255;
        const rv = Math.round((0.46 + g * 0.28) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(img, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      roughness: 1.0,
      metalness: 0.08,
    });
  }

  private buildBakelite(): THREE.MeshStandardMaterial {
    const s = 256;
    const [albC, albCtx] = makeCanvas(s);
    albCtx.fillStyle = '#4f1e15';
    albCtx.fillRect(0, 0, s, s);
    albCtx.strokeStyle = 'rgba(20,8,5,0.45)';
    albCtx.lineWidth = 2;
    const step = 12;
    for (let i = -s; i < s * 2; i += step) {
      albCtx.beginPath();
      albCtx.moveTo(i, 0);
      albCtx.lineTo(i + s, s);
      albCtx.stroke();
      albCtx.beginPath();
      albCtx.moveTo(i, s);
      albCtx.lineTo(i + s, 0);
      albCtx.stroke();
    }
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughness: 0.48,
      metalness: 0.12,
    });
  }

  private buildGrass(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(411);
    const macro = fbm(s, 307, 4);
    const micro = fbm(s, 619, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const m = macro[i];
      const f = micro[i];
      const dry = Math.max(0, Math.min(1, (m - 0.56) * 2.6));
      const needle = (rng() - 0.5) * 18;
      const r = Math.max(16, Math.min(148, 42 + f * 30 + dry * 38 + needle * 0.5));
      const g = Math.max(24, Math.min(165, 62 + f * 38 + m * 16 - dry * 6 + needle * 0.6));
      const b = Math.max(12, Math.min(92, 26 + f * 18 + dry * 8 + needle * 0.2));
      const idx = i * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;

      const rv = Math.round(Math.max(190, Math.min(250, (0.86 + f * 0.1) * 255)));
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
      const hv = Math.round(Math.max(20, Math.min(240, 128 + (f - 0.5) * 110 + needle * 2.4)));
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.3), false),
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });
  }

  private buildDirt(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(727);
    const macro = fbm(s, 733, 4);
    const grit = fbm(s, 811, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);
    const aImg = albCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const m = macro[i];
      const g = grit[i];
      const pebble = rng() > 0.992 ? 42 : (rng() - 0.5) * 20;
      const idx = i * 4;
      aImg.data[idx] = Math.max(24, Math.min(180, 72 + m * 36 + g * 20 + pebble));
      aImg.data[idx + 1] = Math.max(18, Math.min(150, 56 + m * 28 + g * 15 + pebble * 0.85));
      aImg.data[idx + 2] = Math.max(12, Math.min(115, 39 + m * 20 + g * 10 + pebble * 0.7));
      aImg.data[idx + 3] = 255;
      const hv = Math.round(Math.max(18, Math.min(242, 128 + (g - 0.5) * 120 + pebble * 2.1)));
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }
    albCtx.putImageData(aImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.5), false),
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
  }

  private buildBark(): THREE.MeshStandardMaterial {
    const s = 256;
    const n = fbm(s, 919, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);
    const aImg = albCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const furrow = Math.sin(x * 0.34 + n[i] * 10) * 0.5 + 0.5;
        const lum = 0.52 + furrow * 0.42 + n[i] * 0.16;
        const idx = i * 4;
        aImg.data[idx] = Math.round(Math.min(255, 86 * lum));
        aImg.data[idx + 1] = Math.round(Math.min(255, 58 * lum));
        aImg.data[idx + 2] = Math.round(Math.min(255, 40 * lum));
        aImg.data[idx + 3] = 255;
        const hv = Math.round(furrow * 210 + 20);
        hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);
    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.8), false),
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
  }

  private buildBrick(): THREE.MeshStandardMaterial {
    const s = 256;
    const rng = mulberry32(991);
    const grime = fbm(s, 541, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    albCtx.fillStyle = '#4c4640';
    albCtx.fillRect(0, 0, s, s);
    hgtCtx.fillStyle = '#5a5a5a';
    hgtCtx.fillRect(0, 0, s, s);

    const rows = 8;
    const cols = 4;
    const bh = s / rows;
    const bw = s / cols;
    const mortar = 3;

    for (let r = 0; r < rows; r++) {
      const offsetX = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offsetX + mortar * 0.5;
        const by = r * bh + mortar * 0.5;
        const w = bw - mortar;
        const h = bh - mortar;
        const shade = rng();
        const cr = Math.round(108 + shade * 38);
        const cg = Math.round(56 + shade * 22);
        const cb = Math.round(44 + shade * 16);
        albCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
        albCtx.fillRect(bx, by, w, h);

        const hg = Math.round(160 + shade * 60);
        hgtCtx.fillStyle = `rgb(${hg},${hg},${hg})`;
        hgtCtx.fillRect(bx, by, w, h);
      }
    }

    const aImg = albCtx.getImageData(0, 0, s, s);
    for (let i = 0; i < s * s; i++) {
      const g = grime[i];
      const dark = 0.72 + g * 0.36;
      const idx = i * 4;
      aImg.data[idx] = Math.min(255, Math.round(aImg.data[idx] * dark));
      aImg.data[idx + 1] = Math.min(255, Math.round(aImg.data[idx + 1] * dark));
      aImg.data[idx + 2] = Math.min(255, Math.round(aImg.data[idx + 2] * dark));
    }
    albCtx.putImageData(aImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.5), false),
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.28,
    });
  }

  private buildMud(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(1301);
    const macro = fbm(s, 1307, 4);
    const puddles = fbm(s, 1321, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let i = 0; i < s * s; i++) {
      const m = macro[i];
      const p = puddles[i];
      const isWet = p > 0.54;
      const wetFactor = isWet ? Math.min(1, (p - 0.54) * 3.8) : 0;
      const grit = rng() > 0.99 ? 24 : (rng() - 0.5) * 14;
      const baseR = 48 + m * 32 + grit;
      const baseG = 35 + m * 24 + grit * 0.85;
      const baseB = 24 + m * 17 + grit * 0.7;
      const idx = i * 4;

      const wetDark = 1 - wetFactor * 0.44;
      aImg.data[idx] = Math.max(12, Math.min(160, baseR * wetDark));
      aImg.data[idx + 1] = Math.max(10, Math.min(130, baseG * wetDark));
      aImg.data[idx + 2] = Math.max(8, Math.min(100, baseB * wetDark));
      aImg.data[idx + 3] = 255;

      // Wet puddles glossy (0.14), mud banks matte (0.9)
      const rv = Math.round((0.9 - wetFactor * 0.76) * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.max(25, Math.min(248, rv));
      rImg.data[idx + 3] = 255;

      const hv = Math.round(Math.max(12, Math.min(245, 130 + (m - 0.5) * 115 - wetFactor * 55 + grit * 1.4)));
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }

    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.0), false),
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.75,
    });
  }

  private buildRock(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(1423);
    const coarse = fbm(s, 1429, 4);
    const strata = fbm(s, 1447, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const c = coarse[i];
        const st = strata[i];
        const band = Math.sin(y * 0.065 + st * 11) * 0.5 + 0.5;
        const crack = Math.abs(c - 0.5) < 0.03 ? -26 : 0;
        const fleck = rng() > 0.996 ? 45 : (rng() - 0.5) * 14;
        const lum = Math.max(18, Math.min(180, 44 + c * 38 + band * 18 + crack + fleck));
        const idx = i * 4;

        aImg.data[idx] = lum * 0.96;
        aImg.data[idx + 1] = lum * 0.93;
        aImg.data[idx + 2] = lum * 0.9;
        aImg.data[idx + 3] = 255;

        const rv = Math.round((0.58 + band * 0.28) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        const hv = Math.round(Math.max(10, Math.min(248, 124 + (c - 0.5) * 140 + band * 36 + crack * 2.2)));
        hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }

    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.4), false),
      roughness: 1.0,
      metalness: 0.08,
      envMapIntensity: 0.45,
    });
  }

  private buildTimber(): THREE.MeshStandardMaterial {
    const s = 256;
    const rng = mulberry32(1511);
    const n = fbm(s, 1523, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);
    const aImg = albCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const grain = Math.sin(x * 0.36 + n[i] * 14) * 0.5 + 0.5;
        const mudStain = Math.max(0, 1 - (s - y) / (s * 0.45)) * 0.35;
        const spl = (rng() - 0.5) * 14;
        const idx = i * 4;
        aImg.data[idx] = Math.max(16, Math.min(200, (74 + grain * 36 + spl) * (1 - mudStain)));
        aImg.data[idx + 1] = Math.max(12, Math.min(160, (54 + grain * 26 + spl * 0.8) * (1 - mudStain)));
        aImg.data[idx + 2] = Math.max(8, Math.min(120, (36 + grain * 18 + spl * 0.6) * (1 - mudStain)));
        aImg.data[idx + 3] = 255;

        const hv = Math.round(Math.max(15, Math.min(242, 95 + grain * 120 + spl * 2)));
        hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.8), false),
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.32,
    });
  }

  private buildGrating(): THREE.MeshStandardMaterial {
    const s = 256;
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    albCtx.fillStyle = '#1b1f24';
    albCtx.fillRect(0, 0, s, s);
    rghCtx.fillStyle = '#b0b0b0';
    rghCtx.fillRect(0, 0, s, s);
    hgtCtx.fillStyle = '#303030';
    hgtCtx.fillRect(0, 0, s, s);

    const step = 16;
    for (let y = 0; y < s; y += step) {
      albCtx.fillStyle = '#4e5660';
      albCtx.fillRect(0, y, s, 4);
      rghCtx.fillStyle = '#626262';
      rghCtx.fillRect(0, y, s, 4);
      hgtCtx.fillStyle = '#d4d4d4';
      hgtCtx.fillRect(0, y, s, 4);
    }
    for (let x = 0; x < s; x += step) {
      albCtx.fillStyle = '#424952';
      albCtx.fillRect(x, 0, 3, s);
      rghCtx.fillStyle = '#707070';
      rghCtx.fillRect(x, 0, 3, s);
      hgtCtx.fillStyle = '#bbbbbb';
      hgtCtx.fillRect(x, 0, 3, s);
    }

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.9), false),
      roughness: 1.0,
      metalness: 0.78,
      envMapIntensity: 0.9,
    });
  }

  private buildSnowRock(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(1613);
    const coarse = fbm(s, 1619, 4);
    const frost = fbm(s, 1627, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);

    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const c = coarse[i];
        const f = frost[i];
        const snowMask = Math.max(0, Math.min(1, (f - 0.44) * 3.1));
        const fleck = (rng() - 0.5) * 12;
        const rockLum = Math.max(24, Math.min(140, 48 + c * 42 + fleck));
        const idx = i * 4;
        aImg.data[idx] = rockLum * (1 - snowMask) + (214 + f * 26) * snowMask;
        aImg.data[idx + 1] = rockLum * (1 - snowMask) + (222 + f * 24) * snowMask;
        aImg.data[idx + 2] = (rockLum + 8) * (1 - snowMask) + (234 + f * 18) * snowMask;
        aImg.data[idx + 3] = 255;

        const rv = Math.round((0.86 * (1 - snowMask) + 0.52 * snowMask) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        const hv = Math.round(Math.max(15, Math.min(248, 118 + (c - 0.5) * 130 + snowMask * 32)));
        hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.2), false),
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.65,
    });
  }

  private buildSovietPanel(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(1709);
    const n = fbm(s, 1721, 4);
    const moss = fbm(s, 1733, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    const cell = s / 4;

    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const v = n[i];
        const m = moss[i];
        const fx = x % cell;
        const fy = y % cell;
        const seam = fx < 3 || fy < 3 || fx > cell - 3 || fy > cell - 3;
        const vine = m > 0.66 && (y / s) > 0.45 ? Math.min(1, (m - 0.66) * 4.5) : 0;
        const grain = (rng() - 0.5) * 14;
        const lum = Math.max(30, Math.min(175, 96 + v * 36 + grain)) * (seam ? 0.48 : 1.0);
        const idx = i * 4;
        aImg.data[idx] = lum * (1 - vine * 0.55) + 46 * vine;
        aImg.data[idx + 1] = lum * (1 - vine * 0.25) + 64 * vine;
        aImg.data[idx + 2] = (lum * 0.96) * (1 - vine * 0.6) + 32 * vine;
        aImg.data[idx + 3] = 255;

        const rv = Math.round((seam ? 0.94 : 0.78 + v * 0.14) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        const hv = Math.round(seam ? 32 : 126 + (v - 0.5) * 70 + vine * 24);
        hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.2), false),
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 0.45,
    });
  }

  private buildCabinLog(): THREE.MeshStandardMaterial {
    const s = 256;
    const rng = mulberry32(1801);
    const n = fbm(s, 1811, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);
    const aImg = albCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    const rows = 6;
    const rowH = s / rows;

    for (let y = 0; y < s; y++) {
      const localY = (y % rowH) / rowH;
      const arch = Math.sin(localY * Math.PI);
      const chink = localY < 0.08 || localY > 0.92;
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const grain = Math.sin(x * 0.14 + n[i] * 12) * 0.5 + 0.5;
        const knot = (rng() - 0.5) * 10;
        const idx = i * 4;
        if (chink) {
          aImg.data[idx] = 36;
          aImg.data[idx + 1] = 28;
          aImg.data[idx + 2] = 20;
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = 28;
        } else {
          const shade = (0.62 + arch * 0.42 + grain * 0.14);
          aImg.data[idx] = Math.min(255, (92 + knot) * shade);
          aImg.data[idx + 1] = Math.min(255, (62 + knot * 0.7) * shade);
          aImg.data[idx + 2] = Math.min(255, (40 + knot * 0.5) * shade);
          const hv = Math.round(70 + arch * 145 + grain * 24);
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        }
        aImg.data[idx + 3] = hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.5), false),
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.3,
    });
  }

  private buildPalisadeWood(): THREE.MeshStandardMaterial {
    const s = 256;
    const rng = mulberry32(1907);
    const n = fbm(s, 1913, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);
    const aImg = albCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    const cols = 6;
    const colW = s / cols;

    for (let y = 0; y < s; y++) {
      const soot = Math.max(0, (y / s - 0.6) * 0.35);
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        const localX = (x % colW) / colW;
        const arch = Math.sin(localX * Math.PI);
        const gap = localX < 0.06 || localX > 0.94;
        const grain = Math.sin(y * 0.16 + n[i] * 10) * 0.5 + 0.5;
        const spl = (rng() - 0.5) * 12;
        const idx = i * 4;
        if (gap) {
          aImg.data[idx] = 24;
          aImg.data[idx + 1] = 18;
          aImg.data[idx + 2] = 13;
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = 25;
        } else {
          const shade = (0.58 + arch * 0.44 + grain * 0.15) * (1 - soot);
          aImg.data[idx] = Math.min(255, (84 + spl) * shade);
          aImg.data[idx + 1] = Math.min(255, (59 + spl * 0.7) * shade);
          aImg.data[idx + 2] = Math.min(255, (38 + spl * 0.5) * shade);
          const hv = Math.round(68 + arch * 142 + grain * 26);
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
        }
        aImg.data[idx + 3] = hImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(aImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      normalMap: this.register(heightToNormalCanvas(hgtC, 2.4), false),
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.3,
    });
  }

  private buildSnow(): THREE.MeshStandardMaterial {
    const s = Math.min(512, this.size);
    const rng = mulberry32(2011);
    const drift = fbm(s, 2017, 4);
    const grit = fbm(s, 2029, 3);
    const [albC, albCtx] = makeCanvas(s);
    const [rghC, rghCtx] = makeCanvas(s);
    const [hgtC, hgtCtx] = makeCanvas(s);

    const aImg = albCtx.createImageData(s, s);
    const rImg = rghCtx.createImageData(s, s);
    const hImg = hgtCtx.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const d = drift[i];
      const g = grit[i];
      const sparkle = rng() > 0.985;
      const lum = 198 + d * 40 + (g - 0.5) * 18;
      const idx = i * 4;
      aImg.data[idx] = Math.min(255, lum * 0.95);
      aImg.data[idx + 1] = Math.min(255, lum * 0.98);
      aImg.data[idx + 2] = Math.min(255, lum * 1.04);
      aImg.data[idx + 3] = 255;

      const rv = Math.round((sparkle ? 0.14 : 0.66 + g * 0.22) * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;

      const hv = Math.round(Math.max(20, Math.min(245, 128 + (d - 0.5) * 90 + (g - 0.5) * 45)));
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }
    albCtx.putImageData(aImg, 0, 0);
    rghCtx.putImageData(rImg, 0, 0);
    hgtCtx.putImageData(hImg, 0, 0);

    return new THREE.MeshStandardMaterial({
      map: this.register(albC, true),
      roughnessMap: this.register(rghC, false),
      normalMap: this.register(heightToNormalCanvas(hgtC, 1.4), false),
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.85,
    });
  }

  public dispose(): void {
    for (const tex of this.textures) tex.dispose();
    for (const m of Object.values(this.materials)) m.dispose();
  }
}
