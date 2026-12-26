import * as THREE from 'three';
import { PhysicsWorld } from '../core/Physics';
import { PBRMaterialSet } from '../rendering/TextureGen';
import { EnvLighting } from '../rendering/EnvLighting';
import { PropsFactory } from './PropsFactory';
import { StageDefinition } from './levels/types';
import { DoorObject, InteractableObject } from '../gameplay/Interactables';
import { EnemyEntity } from '../gameplay/Enemy';

export interface BuiltStage {
  group: THREE.Group;
  doors: DoorObject[];
  interactables: InteractableObject[];
  enemies: EnemyEntity[];
  exitGateMesh?: THREE.Mesh;
  exitGateBox?: import('../core/Physics').WorldBox;
  exitGateOpen: boolean;
}

/** Builds a rich 3D stage with scaled UVs, doors, props, distant factory silhouettes, lamps, and enemies */
export class LevelBuilder {
  private mats: PBRMaterialSet;
  private props: PropsFactory;

  constructor(mats: PBRMaterialSet) {
    this.mats = mats;
    this.props = new PropsFactory(mats);
  }

  public build(
    def: StageDefinition,
    scene: THREE.Scene,
    physics: PhysicsWorld,
    lighting: EnvLighting
  ): BuiltStage {
    const group = new THREE.Group();
    scene.add(group);

    // Floors with world-space UV tiling so asphalt puddles and tiles look natural
    for (const fl of def.floors) {
      const w = fl.maxX - fl.minX;
      const d = fl.maxZ - fl.minZ;
      const geo = new THREE.PlaneGeometry(w, d);
      const scale = fl.mat === 'asphalt' ? 0.14 : fl.mat === 'tile' ? 0.5 : 0.25;
      this.scalePlaneUV(geo, w * scale, d * scale);

      const mat = fl.mat === 'asphalt' ? this.mats.asphalt : fl.mat === 'tile' ? this.mats.tile : this.mats.concrete;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set((fl.minX + fl.maxX) * 0.5, fl.y, (fl.minZ + fl.maxZ) * 0.5);
      mesh.receiveShadow = true;
      group.add(mesh);

      physics.addFloor(fl.minX, fl.maxX, fl.minZ, fl.maxZ, fl.y, fl.surface);
    }

    // Structural & prop boxes
    let exitGateMesh: THREE.Mesh | undefined;
    let exitGateBox: import('../core/Physics').WorldBox | undefined;

    for (const b of def.boxes) {
      const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
      const uvScale = b.texScale ?? (b.material.startsWith('container') ? 0.22 : b.material === 'concrete' ? 0.18 : 0.35);
      this.scaleBoxUV(geo, b.w, b.h, b.d, uvScale);

      const mat = this.mats[b.material];
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(b.x, b.y, b.z);
      if (b.rotationY) mesh.rotation.y = b.rotationY;
      mesh.castShadow = b.castShadow ?? b.material !== 'glass';
      mesh.receiveShadow = b.receiveShadow ?? true;
      group.add(mesh);

      const halfW = b.w * 0.5;
      const halfH = b.h * 0.5;
      const halfD = b.d * 0.5;
      const boxCollider = physics.addBox({
        id: b.id,
        minX: b.x - halfW,
        maxX: b.x + halfW,
        minY: b.y - halfH,
        maxY: b.y + halfH,
        minZ: b.z - halfD,
        maxZ: b.z + halfD,
        surface: b.surface,
        penetrable: Boolean(b.penetrable),
        penetrationFactor: b.penetrationFactor ?? 0.62,
        blocksMovement: b.blocksMovement ?? b.material !== 'glass',
        blocksSight: b.blocksSight ?? b.material !== 'glass',
      });

      if (b.id === 'north_exit_gate') {
        exitGateMesh = mesh;
        exitGateBox = boxCollider;
      }
    }

    // Hinged kickable doors
    const doors: DoorObject[] = [];
    for (const d of def.doors) {
      const pivot = new THREE.Group();
      const hingeX = d.axis === 'x' ? d.x - d.w * 0.5 : d.x;
      const hingeZ = d.axis === 'z' ? d.z - d.w * 0.5 : d.z;
      pivot.position.set(hingeX, d.y, hingeZ);

      const thickness = 0.08;
      const panelGeo = d.axis === 'x' ? new THREE.BoxGeometry(d.w, d.h, thickness) : new THREE.BoxGeometry(thickness, d.h, d.w);
      const panel = new THREE.Mesh(panelGeo, this.mats[d.material]);
      panel.position.set(d.axis === 'x' ? d.w * 0.5 : 0, d.h * 0.5, d.axis === 'z' ? d.w * 0.5 : 0);
      panel.castShadow = true;
      panel.receiveShadow = true;

      // Brass/steel handle
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), this.mats.metal_dark);
      handle.position.set(
        d.axis === 'x' ? d.w * 0.85 : 0,
        d.h * 0.46,
        d.axis === 'z' ? d.w * 0.85 : 0
      );
      panel.add(handle);
      pivot.add(panel);
      group.add(pivot);

      const collider = physics.addBox({
        id: d.id,
        minX: d.axis === 'x' ? d.x - d.w * 0.5 : d.x - thickness * 0.6,
        maxX: d.axis === 'x' ? d.x + d.w * 0.5 : d.x + thickness * 0.6,
        minY: d.y,
        maxY: d.y + d.h,
        minZ: d.axis === 'z' ? d.z - d.w * 0.5 : d.z - thickness * 0.6,
        maxZ: d.axis === 'z' ? d.z + d.w * 0.5 : d.z + thickness * 0.6,
        surface: d.material === 'wood' ? 'wood' : 'metal',
        penetrable: d.material === 'wood',
        penetrationFactor: 0.68,
        blocksMovement: true,
        blocksSight: true,
      });

      doors.push({
        def: d,
        pivot,
        collider,
        open: false,
        kicked: false,
        targetAngle: 0,
        currentAngle: 0,
        unlocked: !d.locked,
      });
    }

    // Interactables (note, radio, keycard, breaker, jammer, ammo, medkit, exit keypad)
    const interactables: InteractableObject[] = [];
    for (const defInt of def.interactables) {
      const { mesh, beacon } = this.props.createInteractableMesh(defInt);
      group.add(mesh);
      interactables.push({ def: defInt, mesh, beacon, active: true, used: false });
    }

    // Decorative grounded oil drums near containers & loading dock
    const drumPositions: Array<[number, number, string]> = [
      [-12.5, 4.5, '#59332b'], [-11.8, 4.9, '#394348'],
      [14.2, -10.5, '#5c3c27'], [14.8, -9.8, '#363b3f'],
      [-8.5, -16.8, '#6b2f28'], [6.4, -17.2, '#3a4a3f'],
    ];
    for (const [dx, dz, col] of drumPositions) {
      group.add(this.props.createOilDrum(dx, 0, dz, col));
    }

    // Distant Soviet industrial skyline outside perimeter wall for massive depth
    this.buildSkyline(group);

    // Lamps
    for (let i = 0; i < def.lamps.length; i++) {
      const l = def.lamps[i];
      const { group: lGroup, light, bulbMat } = this.props.createLampFixture(l.kind, l.color, l.intensity, l.distance);
      lGroup.position.set(l.x, l.y, l.z);
      group.add(lGroup);

      const powered = !l.poweredByBreaker;
      if (!powered) {
        light.intensity = 0;
        bulbMat.emissiveIntensity = 0.05;
      }

      lighting.registerLamp({
        light,
        bulbMat,
        baseIntensity: l.intensity,
        baseEmissive: l.kind === 'beacon' ? 2.4 : 1.9,
        phase: i * 1.73,
        flicker: Boolean(l.flicker),
        poweredByBreaker: Boolean(l.poweredByBreaker),
        active: powered,
      });
    }

    // Enemies
    const enemies = def.enemies.map((e) => new EnemyEntity(e, scene));

    return { group, doors, interactables, enemies, exitGateMesh, exitGateBox, exitGateOpen: false };
  }

  private buildSkyline(group: THREE.Group): void {
    const darkMat = new THREE.MeshBasicMaterial({ color: '#0a121b' });
    const winMat = new THREE.MeshBasicMaterial({ color: '#e5aa52' });
    const silhouettes: Array<[number, number, number, number, number, number]> = [
      [-18, 12, -38, 22, 24, 12],
      [14, 15, -42, 30, 30, 14],
      [-38, 10, -10, 10, 20, 32],
      [40, 11, -12, 12, 22, 34],
      [0, 18, -50, 18, 36, 12],
      // Chimneys
      [-28, 20, -40, 2.8, 40, 2.8],
      [28, 22, -45, 3.2, 44, 3.2],
    ];
    for (const [x, y, z, w, h, d] of silhouettes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkMat);
      m.position.set(x, y, z);
      group.add(m);
    }
    // Red aviation warning dots on chimneys
    const redMat = new THREE.MeshBasicMaterial({ color: '#ff3322' });
    const r1 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), redMat);
    r1.position.set(-28, 40.5, -40);
    const r2 = r1.clone();
    r2.position.set(28, 44.5, -45);
    group.add(r1, r2);

    // Distant lit factory windows
    for (let i = 0; i < 6; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), winMat);
      w.position.set(6 + i * 3.1, 14 + (i % 2) * 3.5, -34.8);
      group.add(w);
    }
  }

  private scalePlaneUV(geo: THREE.PlaneGeometry, uScale: number, vScale: number): void {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
    }
    uv.needsUpdate = true;
  }

  private scaleBoxUV(geo: THREE.BoxGeometry, w: number, h: number, d: number, scale: number): void {
    const uv = geo.attributes.uv;
    const faceDims: Array<[number, number]> = [
      [d, h], // +x
      [d, h], // -x
      [w, d], // +y
      [w, d], // -y
      [w, h], // +z
      [w, h], // -z
    ];
    for (let f = 0; f < 6; f++) {
      const [fu, fv] = faceDims[f];
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        uv.setXY(idx, uv.getX(idx) * fu * scale, uv.getY(idx) * fv * scale);
      }
    }
    uv.needsUpdate = true;
  }
}
