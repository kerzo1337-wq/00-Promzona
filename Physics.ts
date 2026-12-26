import * as THREE from 'three';

export type SurfaceType = 'asphalt' | 'concrete' | 'tile' | 'metal' | 'wood' | 'drywall' | 'glass';

export interface WorldBox {
  id?: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  surface: SurfaceType;
  penetrable: boolean;
  /** Remaining damage multiplier after bullet pierces this thin cover (e.g. 0.62) */
  penetrationFactor?: number;
  /** Thickness cutoff for exit decal placement */
  blocksMovement: boolean;
  blocksSight: boolean;
  active: boolean;
}

export interface EnemyHitboxTarget {
  id: string;
  alive: boolean;
  position: THREE.Vector3; // feet position
  radius: number;
  bodyHeight: number;
  headY: number;
  headRadius: number;
}

export interface RayBoxHit {
  kind: 'world';
  t: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  box: WorldBox;
}

export interface RayEnemyHit {
  kind: 'enemy';
  t: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  enemy: EnemyHitboxTarget;
  isHeadshot: boolean;
}

export type RayHit = RayBoxHit | RayEnemyHit;

const tmpInvDir = new THREE.Vector3();

/** Slab intersection returning entry distance t and face normal */
export function intersectRayAABB(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  box: WorldBox,
  maxDist: number
): { t: number; normal: THREE.Vector3; tExit: number } | null {
  if (!box.active) return null;

  tmpInvDir.set(
    Math.abs(dir.x) > 1e-8 ? 1 / dir.x : 1e8,
    Math.abs(dir.y) > 1e-8 ? 1 / dir.y : 1e8,
    Math.abs(dir.z) > 1e-8 ? 1 / dir.z : 1e8
  );

  let tmin = (box.minX - origin.x) * tmpInvDir.x;
  let tmax = (box.maxX - origin.x) * tmpInvDir.x;
  let nMinX = -1;
  let nMinY = 0;
  let nMinZ = 0;

  if (tmin > tmax) {
    const tmp = tmin;
    tmin = tmax;
    tmax = tmp;
    nMinX = 1;
  }

  let tymin = (box.minY - origin.y) * tmpInvDir.y;
  let tymax = (box.maxY - origin.y) * tmpInvDir.y;
  let nY = -1;
  if (tymin > tymax) {
    const tmp = tymin;
    tymin = tymax;
    tymax = tmp;
    nY = 1;
  }

  if (tmin > tymax || tymin > tmax) return null;

  if (tymin > tmin) {
    tmin = tymin;
    nMinX = 0;
    nMinY = nY;
    nMinZ = 0;
  }
  if (tymax < tmax) tmax = tymax;

  let tzmin = (box.minZ - origin.z) * tmpInvDir.z;
  let tzmax = (box.maxZ - origin.z) * tmpInvDir.z;
  let nZ = -1;
  if (tzmin > tzmax) {
    const tmp = tzmin;
    tzmin = tzmax;
    tzmax = tmp;
    nZ = 1;
  }

  if (tmin > tzmax || tzmin > tmax) return null;

  if (tzmin > tmin) {
    tmin = tzmin;
    nMinX = 0;
    nMinY = 0;
    nMinZ = nZ;
  }
  if (tzmax < tmax) tmax = tzmax;

  if (tmax < 0 || tmin > maxDist) return null;
  if (tmin < 0) return null;

  return {
    t: tmin,
    tExit: tmax,
    normal: new THREE.Vector3(nMinX, nMinY, nMinZ),
  };
}

function intersectRaySphere(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  center: THREE.Vector3,
  radius: number,
  maxDist: number
): number | null {
  const ocX = origin.x - center.x;
  const ocY = origin.y - center.y;
  const ocZ = origin.z - center.z;
  const b = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
  const c = ocX * ocX + ocY * ocY + ocZ * ocZ - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  if (t >= 0 && t <= maxDist) return t;
  return null;
}

function intersectRayEnemy(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  enemy: EnemyHitboxTarget,
  maxDist: number
): RayEnemyHit | null {
  if (!enemy.alive) return null;

  // Check head sphere first for crisp headshot rewards
  const headCenter = new THREE.Vector3(enemy.position.x, enemy.position.y + enemy.headY, enemy.position.z);
  const tHead = intersectRaySphere(origin, dir, headCenter, enemy.headRadius, maxDist);
  if (tHead !== null) {
    const point = origin.clone().addScaledVector(dir, tHead);
    const normal = point.clone().sub(headCenter).normalize();
    return { kind: 'enemy', t: tHead, point, normal, enemy, isHeadshot: true };
  }

  // Torso/legs cylinder check (XZ circle + Y bounds)
  const dx = origin.x - enemy.position.x;
  const dz = origin.z - enemy.position.z;
  const a = dir.x * dir.x + dir.z * dir.z;
  if (a < 1e-6) return null;
  const b = 2 * (dx * dir.x + dz * dir.z);
  const c = dx * dx + dz * dz - enemy.radius * enemy.radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;

  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t < 0 || t > maxDist) return null;

  const hitY = origin.y + dir.y * t;
  const minY = enemy.position.y + 0.04;
  const maxY = enemy.position.y + enemy.bodyHeight;
  if (hitY < minY || hitY > maxY) return null;

  const point = origin.clone().addScaledVector(dir, t);
  const normal = new THREE.Vector3(point.x - enemy.position.x, 0, point.z - enemy.position.z).normalize();
  return { kind: 'enemy', t, point, normal, enemy, isHeadshot: false };
}

export class PhysicsWorld {
  public boxes: WorldBox[] = [];
  public floorSurfaces: Array<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    y: number;
    surface: SurfaceType;
  }> = [];

  public addBox(box: Omit<WorldBox, 'active'> & { active?: boolean }): WorldBox {
    const full: WorldBox = { active: true, ...box };
    this.boxes.push(full);
    return full;
  }

  public addFloor(minX: number, maxX: number, minZ: number, maxZ: number, y: number, surface: SurfaceType): void {
    this.floorSurfaces.push({ minX, maxX, minZ, maxZ, y, surface });
  }

  public getFloorAt(x: number, z: number): { y: number; surface: SurfaceType } {
    let bestY = 0;
    let bestSurface: SurfaceType = 'asphalt';
    for (let i = 0; i < this.floorSurfaces.length; i++) {
      const f = this.floorSurfaces[i];
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ && f.y >= bestY) {
        bestY = f.y;
        bestSurface = f.surface;
      }
    }
    return { y: bestY, surface: bestSurface };
  }

  /** Horizontal cylinder slide against active movement-blocking AABBs */
  public resolveMove(
    pos: THREE.Vector3,
    dx: number,
    dz: number,
    radius: number,
    height: number
  ): void {
    const footY = pos.y + 0.14; // allow stepping up small curbs/slabs
    const headY = pos.y + height;

    // X axis
    pos.x += dx;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.active || !b.blocksMovement) continue;
      if (headY <= b.minY || footY >= b.maxY) continue;
      if (pos.z + radius <= b.minZ || pos.z - radius >= b.maxZ) continue;
      if (pos.x + radius > b.minX && pos.x - radius < b.maxX) {
        const pushLeft = pos.x + radius - b.minX;
        const pushRight = b.maxX - (pos.x - radius);
        if (pushLeft < pushRight) pos.x -= pushLeft;
        else pos.x += pushRight;
      }
    }

    // Z axis
    pos.z += dz;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.active || !b.blocksMovement) continue;
      if (headY <= b.minY || footY >= b.maxY) continue;
      if (pos.x + radius <= b.minX || pos.x - radius >= b.maxX) continue;
      if (pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
        const pushBack = pos.z + radius - b.minZ;
        const pushFwd = b.maxZ - (pos.z - radius);
        if (pushBack < pushFwd) pos.z -= pushBack;
        else pos.z += pushFwd;
      }
    }
  }

  public hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 1e-4) return true;
    dir.multiplyScalar(1 / dist);

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.active || !b.blocksSight) continue;
      const hit = intersectRayAABB(from, dir, b, dist - 0.15);
      if (hit) return false;
    }
    return true;
  }

  /** Ordered bullet raycast supporting wallbang penetration through thin surfaces */
  public raycastShot(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
    enemies: EnemyHitboxTarget[]
  ): RayHit[] {
    const hits: RayHit[] = [];

    // Ground plane check (y = 0)
    if (dir.y < -1e-4) {
      const tFloor = (0 - origin.y) / dir.y;
      if (tFloor >= 0 && tFloor <= maxDist) {
        const p = origin.clone().addScaledVector(dir, tFloor);
        const info = this.getFloorAt(p.x, p.z);
        hits.push({
          kind: 'world',
          t: tFloor,
          point: p,
          normal: new THREE.Vector3(0, 1, 0),
          box: {
            minX: p.x - 1,
            maxX: p.x + 1,
            minY: -1,
            maxY: info.y,
            minZ: p.z - 1,
            maxZ: p.z + 1,
            surface: info.surface,
            penetrable: false,
            blocksMovement: false,
            blocksSight: false,
            active: true,
          },
        });
      }
    }

    for (let i = 0; i < this.boxes.length; i++) {
      const box = this.boxes[i];
      const res = intersectRayAABB(origin, dir, box, maxDist);
      if (!res) continue;
      hits.push({
        kind: 'world',
        t: res.t,
        point: origin.clone().addScaledVector(dir, res.t),
        normal: res.normal,
        box,
      });
    }

    for (let i = 0; i < enemies.length; i++) {
      const eHit = intersectRayEnemy(origin, dir, enemies[i], maxDist);
      if (eHit) hits.push(eHit);
    }

    hits.sort((a, b) => a.t - b.t);
    return hits;
  }

  public raycastWorldOnly(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): RayBoxHit | null {
    let best: RayBoxHit | null = null;
    for (let i = 0; i < this.boxes.length; i++) {
      const box = this.boxes[i];
      const res = intersectRayAABB(origin, dir, box, best ? best.t : maxDist);
      if (!res) continue;
      best = {
        kind: 'world',
        t: res.t,
        point: origin.clone().addScaledVector(dir, res.t),
        normal: res.normal,
        box,
      };
    }
    return best;
  }
}
