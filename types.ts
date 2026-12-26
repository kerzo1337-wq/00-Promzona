import { SurfaceType } from '../../core/Physics';

export interface BoxPropDef {
  id?: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  material:
    | 'concrete'
    | 'wall_interior'
    | 'drywall'
    | 'container_olive'
    | 'container_rust'
    | 'container_blue'
    | 'metal_rust'
    | 'metal_dark'
    | 'wood'
    | 'tile'
    | 'glass'
    | 'hazard';
  surface: SurfaceType;
  penetrable?: boolean;
  penetrationFactor?: number;
  blocksMovement?: boolean;
  blocksSight?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  texScale?: number;
  rotationY?: number;
}

export interface DoorDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  axis: 'x' | 'z'; // width lies along X or Z
  material: 'wood' | 'metal_rust';
  locked?: boolean;
  requiresItem?: string;
  label?: string;
}

export interface InteractableDef {
  id: string;
  kind: 'note' | 'radio' | 'keycard' | 'breaker' | 'ammo_shotgun' | 'ammo_pistol' | 'medkit' | 'jammer' | 'exit_gate';
  x: number;
  y: number;
  z: number;
  prompt: string;
  title?: string;
  text?: string;
  amount?: number;
  color?: number;
  rotationY?: number;
}

export interface EnemySpawnDef {
  id: string;
  kind: 'guard' | 'breacher' | 'rifleman';
  x: number;
  y: number;
  z: number;
  yaw: number;
  patrol?: Array<{ x: number; z: number }>;
  wave?: 'initial' | 'breaker_reinforce';
}

export interface LampDef {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
  flicker?: boolean;
  kind: 'flood' | 'fluorescent' | 'beacon' | 'bulb';
  poweredByBreaker?: boolean;
}

export interface StageDefinition {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  spawn: { x: number; y: number; z: number; yaw: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  floors: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; y: number; surface: SurfaceType; mat: 'asphalt' | 'concrete' | 'tile' }>;
  boxes: BoxPropDef[];
  doors: DoorDef[];
  interactables: InteractableDef[];
  enemies: EnemySpawnDef[];
  lamps: LampDef[];
}
