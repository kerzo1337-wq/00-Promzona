import { BoxPropDef, FloorDef, IndoorZoneDef, LampDef, PropInstanceDef } from './types';

/**
 * Builds a walkable staircase connecting yFrom -> yTo along X or Z axis.
 * Uses 0.40m risers with ~0.95m treads so PlayerController steps smoothly up & down without snagging.
 */
export function addStaircase(
  floors: FloorDef[],
  opts: {
    xMin: number;
    xMax: number;
    zMin: number;
    zMax: number;
    yFrom: number;
    yTo: number;
    dir: 'north' | 'south' | 'east' | 'west';
    mat?: FloorDef['mat'];
    surface?: FloorDef['surface'];
  }
): void {
  const {
    xMin,
    xMax,
    zMin,
    zMax,
    yFrom,
    yTo,
    dir,
    mat = 'metal_dark',
    surface = 'metal',
  } = opts;

  const totalRise = yTo - yFrom;
  const steps = Math.max(4, Math.ceil(totalRise / 0.42));
  const rise = totalRise / steps;

  if (dir === 'north' || dir === 'south') {
    const run = (zMax - zMin) / steps;
    for (let i = 0; i < steps; i++) {
      const y = yFrom + (i + 1) * rise;
      const sz0 = dir === 'north' ? zMax - (i + 1) * run : zMin + i * run;
      const sz1 = dir === 'north' ? zMax - i * run : zMin + (i + 1) * run;
      floors.push({
        minX: xMin,
        maxX: xMax,
        minZ: sz0,
        maxZ: sz1,
        y,
        surface,
        mat,
        thickness: 0.18,
      });
    }
  } else {
    const run = (xMax - xMin) / steps;
    for (let i = 0; i < steps; i++) {
      const y = yFrom + (i + 1) * rise;
      const sx0 = dir === 'east' ? xMin + i * run : xMax - (i + 1) * run;
      const sx1 = dir === 'east' ? xMin + (i + 1) * run : xMax - i * run;
      floors.push({
        minX: sx0,
        maxX: sx1,
        minZ: zMin,
        maxZ: zMax,
        y,
        surface,
        mat,
        thickness: 0.18,
      });
    }
  }
}

export interface MultiStoryBuildingConfig {
  cx: number;
  cz: number;
  w: number;
  d: number;
  stories: number; // e.g. 3 or 4 walkable floors (including roof if roofWalkable=true)
  storyHeight?: number;
  wallMat?: BoxPropDef['material'];
  floorMat?: FloorDef['mat'];
  trimMat?: BoxPropDef['material'];
  roofWalkable?: boolean;
  /** Which faces have ground-level entry doorways (3.4m wide) */
  groundDoors?: Array<'north' | 'south' | 'east' | 'west'>;
  /** Optional interior penetrable partition per floor */
  withPartitions?: boolean;
}

/**
 * Generates an enterable multi-story tactical assault building with:
 * - Solid exterior walls with window firing slits & entryways
 * - Open stairwell shaft connecting all floors + optional rooftop fighting deck with waist-high parapets
 * - Interior ceiling lights & indoorZones registration
 */
export function buildMultiStoryAssaultBuilding(
  boxes: BoxPropDef[],
  floors: FloorDef[],
  indoorZones: IndoorZoneDef[],
  lamps: LampDef[],
  props: PropInstanceDef[],
  cfg: MultiStoryBuildingConfig
): void {
  const {
    cx,
    cz,
    w,
    d,
    stories,
    storyHeight = 3.6,
    wallMat = 'concrete',
    floorMat = 'concrete',
    trimMat = 'metal_dark',
    roofWalkable = true,
    groundDoors = ['south', 'north'],
    withPartitions = true,
  } = cfg;

  const minX = cx - w * 0.5;
  const maxX = cx + w * 0.5;
  const minZ = cz - d * 0.5;
  const maxZ = cz + d * 0.5;
  const wallT = 0.42;

  // Ground interior slab
  floors.push({
    minX,
    maxX,
    minZ,
    maxZ,
    y: 0.05,
    surface: floorMat === 'metal_dark' ? 'metal' : 'concrete',
    mat: floorMat,
  });

  // Register indoor volume up to top enclosed floor
  const enclosedStories = roofWalkable ? stories - 1 : stories;
  indoorZones.push({
    minX: minX + 0.2,
    maxX: maxX - 0.2,
    minZ: minZ + 0.2,
    maxZ: maxZ - 0.2,
    minY: 0,
    maxY: enclosedStories * storyHeight - 0.2,
  });

  // Stairwell shaft on East edge (alternating direction each floor for authentic climb)
  const stairW = Math.min(3.2, w * 0.26);
  const stairXMin = maxX - stairW - 0.5;
  const stairXMax = maxX - 0.5;
  const stairZMin = cz - Math.min(3.8, d * 0.28);
  const stairZMax = cz + Math.min(3.8, d * 0.28);

  const totalFloors = roofWalkable ? stories : stories;

  for (let lv = 0; lv < totalFloors; lv++) {
    const baseY = lv * storyHeight;
    const isRoofDeck = roofWalkable && lv === totalFloors - 1;

    // 1. Floor slab for upper levels (leave stairwell cutout!)
    if (lv > 0) {
      const surface = floorMat === 'metal_dark' ? 'metal' : 'concrete';
      // Main left slab up to stairXMin
      floors.push({
        minX,
        maxX: stairXMin,
        minZ,
        maxZ,
        y: baseY,
        surface,
        mat: floorMat,
        thickness: 0.26,
      });
      // North of stairwell
      if (stairZMin > minZ + 0.3) {
        floors.push({
          minX: stairXMin,
          maxX,
          minZ,
          maxZ: stairZMin,
          y: baseY,
          surface,
          mat: floorMat,
          thickness: 0.26,
        });
      }
      // South of stairwell
      if (maxZ > stairZMax + 0.3) {
        floors.push({
          minX: stairXMin,
          maxX,
          minZ: stairZMax,
          maxZ,
          y: baseY,
          surface,
          mat: floorMat,
          thickness: 0.26,
        });
      }

      // Connect previous floor to this floor via walkable stairs
      addStaircase(floors, {
        xMin: stairXMin,
        xMax: stairXMax,
        zMin: stairZMin,
        zMax: stairZMax,
        yFrom: (lv - 1) * storyHeight + (lv - 1 === 0 ? 0.05 : 0),
        yTo: baseY,
        dir: lv % 2 === 1 ? 'north' : 'south',
        mat: 'metal_dark',
        surface: 'metal',
      });
    }

    if (isRoofDeck) {
      // Rooftop waist-high tactical parapets with firing gaps + HVAC cover
      const pH = 1.08;
      boxes.push(
        { x: cx, y: baseY + pH * 0.5, z: minZ + 0.2, w, h: pH, d: 0.36, material: wallMat, surface: 'concrete' },
        { x: cx, y: baseY + pH * 0.5, z: maxZ - 0.2, w, h: pH, d: 0.36, material: wallMat, surface: 'concrete' },
        { x: minX + 0.2, y: baseY + pH * 0.5, z: cz, w: 0.36, h: pH, d, material: wallMat, surface: 'concrete' },
        { x: maxX - 0.2, y: baseY + pH * 0.5, z: cz, w: 0.36, h: pH, d, material: wallMat, surface: 'concrete' }
      );
      props.push(
        { kind: 'hvac_unit', x: cx - w * 0.22, y: baseY, z: cz - d * 0.16 },
        { kind: 'sandbag_wall', x: cx, y: baseY, z: maxZ - 1.5, length: 3.4 },
        { kind: 'sandbag_wall', x: cx - 1.5, y: baseY, z: minZ + 1.5, length: 3.4 }
      );
      lamps.push({
        x: cx - w * 0.2,
        y: baseY + 2.8,
        z: cz,
        color: '#ff9d3b',
        intensity: 15,
        distance: 22,
        kind: 'beacon',
      });
      continue;
    }

    // 2. Enclosed Story Walls (with Ground Doorways OR Upper Firing Windows!)
    const h = storyHeight;
    const isGround = lv === 0;
    const doorW = 3.4;
    const doorH = 2.65;

    const addSegmentedWallX = (zPos: number, hasDoor: boolean, hasWindows: boolean) => {
      if (hasDoor) {
        const wingW = (w - doorW) * 0.5;
        boxes.push(
          { x: minX + wingW * 0.5, y: baseY + h * 0.5, z: zPos, w: wingW, h, d: wallT, material: wallMat, surface: 'concrete' },
          { x: maxX - wingW * 0.5, y: baseY + h * 0.5, z: zPos, w: wingW, h, d: wallT, material: wallMat, surface: 'concrete' },
          { x: cx, y: baseY + doorH + (h - doorH) * 0.5, z: zPos, w: doorW, h: h - doorH, d: wallT, material: wallMat, surface: 'concrete' }
        );
      } else if (hasWindows) {
        // Low sill (1.05m) + lintel + corner piers so shooters can fire down at the yard!
        const winW = Math.min(w * 0.56, w - 4.0);
        const pierW = (w - winW) * 0.5;
        boxes.push(
          { x: minX + pierW * 0.5, y: baseY + h * 0.5, z: zPos, w: pierW, h, d: wallT, material: wallMat, surface: 'concrete' },
          { x: maxX - pierW * 0.5, y: baseY + h * 0.5, z: zPos, w: pierW, h, d: wallT, material: wallMat, surface: 'concrete' },
          { x: cx, y: baseY + 0.52, z: zPos, w: winW, h: 1.04, d: wallT, material: wallMat, surface: 'concrete' },
          { x: cx, y: baseY + h - 0.38, z: zPos, w: winW, h: 0.76, d: wallT, material: wallMat, surface: 'concrete' },
          { x: cx, y: baseY + 1.9, z: zPos, w: winW, h: 1.7, d: 0.06, material: 'glass', surface: 'glass', penetrable: true, blocksMovement: false, blocksSight: false }
        );
      } else {
        boxes.push({ x: cx, y: baseY + h * 0.5, z: zPos, w, h, d: wallT, material: wallMat, surface: 'concrete' });
      }
    };

    const addSegmentedWallZ = (xPos: number, hasDoor: boolean, hasWindows: boolean) => {
      if (hasDoor) {
        const wingD = (d - doorW) * 0.5;
        boxes.push(
          { x: xPos, y: baseY + h * 0.5, z: minZ + wingD * 0.5, w: wallT, h, d: wingD, material: wallMat, surface: 'concrete' },
          { x: xPos, y: baseY + h * 0.5, z: maxZ - wingD * 0.5, w: wallT, h, d: wingD, material: wallMat, surface: 'concrete' },
          { x: xPos, y: baseY + doorH + (h - doorH) * 0.5, z: cz, w: wallT, h: h - doorH, d: doorW, material: wallMat, surface: 'concrete' }
        );
      } else if (hasWindows) {
        const winD = Math.min(d * 0.52, d - 4.0);
        const pierD = (d - winD) * 0.5;
        boxes.push(
          { x: xPos, y: baseY + h * 0.5, z: minZ + pierD * 0.5, w: wallT, h, d: pierD, material: wallMat, surface: 'concrete' },
          { x: xPos, y: baseY + h * 0.5, z: maxZ - pierD * 0.5, w: wallT, h, d: pierD, material: wallMat, surface: 'concrete' },
          { x: xPos, y: baseY + 0.52, z: cz, w: wallT, h: 1.04, d: winD, material: wallMat, surface: 'concrete' },
          { x: xPos, y: baseY + h - 0.38, z: cz, w: wallT, h: 0.76, d: winD, material: wallMat, surface: 'concrete' },
          { x: xPos, y: baseY + 1.9, z: cz, w: 0.06, h: 1.7, d: winD, material: 'glass', surface: 'glass', penetrable: true, blocksMovement: false, blocksSight: false }
        );
      } else {
        boxes.push({ x: xPos, y: baseY + h * 0.5, z: cz, w: wallT, h, d, material: wallMat, surface: 'concrete' });
      }
    };

    addSegmentedWallX(minZ, isGround && groundDoors.includes('north'), !isGround || !groundDoors.includes('north'));
    addSegmentedWallX(maxZ, isGround && groundDoors.includes('south'), !isGround || !groundDoors.includes('south'));
    addSegmentedWallZ(minX, isGround && groundDoors.includes('west'), !isGround);
    addSegmentedWallZ(maxX, isGround && groundDoors.includes('east'), false);

    // Exterior architectural steel corner columns for depth
    for (const sx of [minX - 0.1, maxX + 0.1]) {
      for (const sz of [minZ - 0.1, maxZ + 0.1]) {
        boxes.push({ x: sx, y: baseY + h * 0.5, z: sz, w: 0.45, h, d: 0.45, material: trimMat, surface: 'metal' });
      }
    }

    // Interior penetrable tactical cover partition (leaving walk gaps)
    if (withPartitions && w >= 12) {
      boxes.push({
        x: cx - w * 0.12,
        y: baseY + h * 0.44,
        z: cz + (lv % 2 === 0 ? -1.4 : 1.4),
        w: w * 0.42,
        h: h * 0.85,
        d: 0.18,
        material: 'drywall',
        surface: 'drywall',
        penetrable: true,
        penetrationFactor: 0.68,
      });
    }

    // Interior fluorescent/amber light per story
    lamps.push({
      x: cx - w * 0.15,
      y: baseY + h - 0.35,
      z: cz,
      color: lv % 2 === 0 ? '#dcebff' : '#ffd29a',
      intensity: 16,
      distance: Math.max(w, d) * 1.15,
      kind: 'fluorescent',
    });

    // If not walkable roof on top level, cap the top ceiling
    if (!roofWalkable && lv === totalFloors - 1) {
      boxes.push({
        x: cx,
        y: (lv + 1) * storyHeight + 0.2,
        z: cz,
        w: w + 0.6,
        h: 0.4,
        d: d + 0.6,
        material: wallMat,
        surface: 'concrete',
      });
    }
  }
}
