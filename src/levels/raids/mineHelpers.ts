import { BoxPropDef, EnemyKind, EnemySpawnDef, FloorDef, InteractableDef, LampDef, PropInstanceDef } from '../types';

/**
 * Generates narrow, damp muddy abandoned mine shafts with stratified rock walls,
 * wet mud floors, dark rock ceilings, and splintered timber arch bracing.
 */
export function buildCorridorShell(
  boxes: BoxPropDef[],
  floors: FloorDef[],
  opts: {
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    height?: number;
    wallThickness?: number;
    openNorth?: boolean;
    openSouth?: boolean;
    openEast?: boolean;
    openWest?: boolean;
    floorMat?: FloorDef['mat'];
    wallMat?: BoxPropDef['material'];
    hasCeiling?: boolean;
  }
): void {
  const {
    x1,
    z1,
    x2,
    z2,
    height = 4.2,
    wallThickness = 1.6,
    openNorth = false,
    openSouth = false,
    openEast = false,
    openWest = false,
    floorMat = 'mud',
    wallMat = 'rock',
    hasCeiling = true,
  } = opts;

  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minZ = Math.min(z1, z2);
  const maxZ = Math.max(z1, z2);
  const w = maxX - minX;
  const d = maxZ - minZ;
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  floors.push({
    minX,
    maxX,
    minZ,
    maxZ,
    y: 0,
    surface: floorMat === 'concrete' ? 'concrete' : floorMat === 'metal_dark' || floorMat === 'grating' ? 'metal' : 'dirt',
    mat: floorMat,
  });

  if (hasCeiling) {
    boxes.push({
      x: cx,
      y: height + 0.5,
      z: cz,
      w: w + wallThickness * 2,
      h: 1.0,
      d: d + wallThickness * 2,
      material: wallMat,
      surface: 'concrete',
      castShadow: false,
      receiveShadow: true,
      texScale: 0.22,
    });
  }

  if (!openNorth) {
    boxes.push({
      x: cx,
      y: height * 0.5,
      z: minZ - wallThickness * 0.5,
      w: w + wallThickness * 2,
      h: height,
      d: wallThickness,
      material: wallMat,
      surface: 'concrete',
      texScale: 0.24,
    });
  }
  if (!openSouth) {
    boxes.push({
      x: cx,
      y: height * 0.5,
      z: maxZ + wallThickness * 0.5,
      w: w + wallThickness * 2,
      h: height,
      d: wallThickness,
      material: wallMat,
      surface: 'concrete',
      texScale: 0.24,
    });
  }
  if (!openWest) {
    boxes.push({
      x: minX - wallThickness * 0.5,
      y: height * 0.5,
      z: cz,
      w: wallThickness,
      h: height,
      d: d,
      material: wallMat,
      surface: 'concrete',
      texScale: 0.24,
    });
  }
  if (!openEast) {
    boxes.push({
      x: maxX + wallThickness * 0.5,
      y: height * 0.5,
      z: cz,
      w: wallThickness,
      h: height,
      d: d,
      material: wallMat,
      surface: 'concrete',
      texScale: 0.24,
    });
  }
}

export function addMineTimberArch(
  boxes: BoxPropDef[],
  x: number,
  z: number,
  span: number,
  height: number,
  axis: 'x' | 'z'
): void {
  const postW = 0.26;
  if (axis === 'x') {
    boxes.push(
      { x: x - span * 0.44, y: height * 0.5, z, w: postW, h: height, d: postW, material: 'timber', surface: 'wood', penetrable: true },
      { x: x + span * 0.44, y: height * 0.5, z, w: postW, h: height, d: postW, material: 'timber', surface: 'wood', penetrable: true },
      { x, y: height - 0.16, z, w: span * 0.94, h: 0.28, d: 0.3, material: 'timber', surface: 'wood', penetrable: true }
    );
  } else {
    boxes.push(
      { x, y: height * 0.5, z: z - span * 0.44, w: postW, h: height, d: postW, material: 'timber', surface: 'wood', penetrable: true },
      { x, y: height * 0.5, z: z + span * 0.44, w: postW, h: height, d: postW, material: 'timber', surface: 'wood', penetrable: true },
      { x, y: height - 0.16, z, w: 0.3, h: 0.28, d: span * 0.94, material: 'timber', surface: 'wood', penetrable: true }
    );
  }
}

export function addMuddyMineRails(boxes: BoxPropDef[], x: number, zMin: number, zMax: number): void {
  const len = Math.abs(zMax - zMin);
  const cz = (zMin + zMax) * 0.5;
  boxes.push(
    { x: x - 0.72, y: 0.04, z: cz, w: 0.1, h: 0.07, d: len, material: 'metal_rust', surface: 'metal', blocksMovement: false },
    { x: x + 0.72, y: 0.04, z: cz, w: 0.1, h: 0.07, d: len, material: 'metal_rust', surface: 'metal', blocksMovement: false }
  );
  for (let z = zMin + 1; z <= zMax - 1; z += 1.6) {
    boxes.push({
      x,
      y: 0.02,
      z,
      w: 1.85,
      h: 0.05,
      d: 0.2,
      material: 'timber',
      surface: 'wood',
      blocksMovement: false,
    });
  }
}

export function spawnZombiePack(
  out: EnemySpawnDef[],
  prefix: string,
  wave: string,
  points: Array<[number, number, EnemyKind, number?]>
): void {
  for (let i = 0; i < points.length; i++) {
    const [x, z, kind, yaw = 0] = points[i];
    out.push({
      id: `${prefix}_${i}`,
      kind,
      x,
      y: 0,
      z,
      yaw,
      wave,
      patrol: [
        { x, z },
        { x: x + (i % 2 === 0 ? 1.4 : -1.4), z: z + (i % 3 === 0 ? 1.8 : -1.4) },
      ],
    });
  }
}

export function crystalNode(
  id: string,
  x: number,
  z: number,
  amount = 2,
  color = 0x3ef0d0
): InteractableDef {
  return {
    id,
    kind: 'crystal_vein',
    x,
    y: 0,
    z,
    prompt: 'Добыть кристалл',
    title: 'Кристальная жила',
    amount,
    color,
  };
}

export function addMinePropsRow(_props: PropInstanceDef[], lamps: LampDef[], pts: Array<[number, number, string?]>): void {
  for (const [x, z, col = '#ff9848'] of pts) {
    lamps.push({
      x,
      y: 3.55,
      z,
      color: col,
      intensity: 13,
      distance: 15,
      kind: 'bulb',
      flicker: true,
    });
  }
}
