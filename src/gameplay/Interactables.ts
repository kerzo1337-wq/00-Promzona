import * as THREE from 'three';
import { WorldBox } from '../core/Physics';
import { DoorDef, InteractableDef } from '../levels/types';

export interface DoorObject {
  def: DoorDef;
  pivot: THREE.Group;
  collider: WorldBox;
  open: boolean;
  kicked: boolean;
  targetAngle: number;
  currentAngle: number;
  unlocked: boolean;
}

export interface InteractableObject {
  def: InteractableDef;
  mesh: THREE.Group;
  beacon?: THREE.Mesh;
  active: boolean;
  used: boolean;
}
