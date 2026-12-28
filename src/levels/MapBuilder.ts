import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PhysicsWorld, WorldBox } from '../core/Physics';
import { PBRMaterialSet } from '../rendering/TextureGen';
import { EnvLighting } from '../rendering/EnvLighting';
import { DoorObject, InteractableObject } from '../gameplay/Interactables';
import { EnemyEntity } from '../gameplay/Enemy';
import { LevelDefinition } from './types';
import { ExplosiveBarrelObject, PropKit } from './PropKit';

export interface BuiltLevel {
  def: LevelDefinition;
  group: THREE.Group;
  doors: DoorObject[];
  interactables: InteractableObject[];
  barrels: ExplosiveBarrelObject[];
  enemies: EnemyEntity[];
  exitGateMesh?: THREE.Mesh;
  exitGateBox?: WorldBox;
  exitGateOpen: boolean;
  propKit: PropKit;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Modular builder for all Promzona survival zones:
 * - Merges static floors and static architectural boxes per material+shadow bucket (huge draw-call savings!)
 * - Uses dry matte asphalt clone on dry outdoor maps
 * - Builds doors, interactables, PropKit props, explosive barrels, pooled lamps, and enemies
 * - Rebuilds XZ spatial hash index for constant-time physics & LOS
 */
export class MapBuilder {
  private mats: PBRMaterialSet;

  constructor(mats: PBRMaterialSet) {
    this.mats = mats;
  }

  public build(
    def: LevelDefinition,
    scene: THREE.Scene,
    physics: PhysicsWorld,
    lighting: EnvLighting
  ): BuiltLevel {
    const group = new THREE.Group();
    scene.add(group);

    const disposables: Array<{ dispose: () => void }> = [];
    const propKit = new PropKit(this.mats);

    // Clone dry asphalt when map specifies dryGround so wet puddle gloss from the base material is toned down
    let asphaltMat: THREE.Material = this.mats.asphalt;
    if (def.lighting.dryGround) {
      const dry = this.mats.asphalt.clone();
      dry.roughness = 0.9;
      dry.metalness = 0.04;
      dry.envMapIntensity = 0.35;
      dry.roughnessMap = null;
      dry.color = new THREE.Color('#5a5a56');
      dry.needsUpdate = true;
      asphaltMat = dry;
      disposables.push(dry);
    }

    const tmpMatrix = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3(1, 1, 1);
    const yAxis = new THREE.Vector3(0, 1, 0);

    type BatchBucket = {
      mat: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      geos: THREE.BufferGeometry[];
    };
    const batches = new Map<string, BatchBucket>();

    const pushToBatch = (
      key: string,
      mat: THREE.Material,
      castShadow: boolean,
      receiveShadow: boolean,
      geo: THREE.BufferGeometry
    ) => {
      let bucket = batches.get(key);
      if (!bucket) {
        bucket = { mat, castShadow, receiveShadow, geos: [] };
        batches.set(key, bucket);
      }
      bucket.geos.push(geo);
    };

    // 1. Floors & elevated decks (batched by material + castShadow)
    for (const fl of def.floors) {
      const w = fl.maxX - fl.minX;
      const d = fl.maxZ - fl.minZ;
      const mat =
        fl.mat === 'asphalt'
          ? asphaltMat
          : fl.mat === 'tile'
          ? this.mats.tile
          : fl.mat === 'metal_dark'
          ? this.mats.metal_dark
          : fl.mat === 'wood'
          ? this.mats.wood
          : fl.mat === 'grass'
          ? this.mats.grass
          : fl.mat === 'dirt'
          ? this.mats.dirt
          : fl.mat === 'mud'
          ? this.mats.mud
          : fl.mat === 'rock'
          ? this.mats.rock
          : fl.mat === 'timber'
          ? this.mats.timber
          : fl.mat === 'grating'
          ? this.mats.grating
          : fl.mat === 'snow'
          ? this.mats.snow
          : fl.mat === 'snow_rock'
          ? this.mats.snow_rock
          : fl.mat === 'soviet_panel'
          ? this.mats.soviet_panel
          : this.mats.concrete;

      const uvScale =
        fl.mat === 'asphalt'
          ? 0.14
          : fl.mat === 'tile' || fl.mat === 'grating'
          ? 0.5
          : fl.mat === 'grass' || fl.mat === 'dirt' || fl.mat === 'mud' || fl.mat === 'snow' || fl.mat === 'snow_rock'
          ? 0.18
          : fl.mat === 'rock'
          ? 0.22
          : 0.25;

      const cx = (fl.minX + fl.maxX) * 0.5;
      const cz = (fl.minZ + fl.maxZ) * 0.5;

      if (fl.thickness && fl.thickness > 0.01) {
        const geo = new THREE.BoxGeometry(w, fl.thickness, d);
        this.scaleBoxUV(geo, w, fl.thickness, d, uvScale);
        geo.translate(cx, fl.y - fl.thickness * 0.5, cz);
        const castShadow = fl.y > 0.5;
        pushToBatch(`floor_box:${fl.mat}:${castShadow ? 1 : 0}`, mat, castShadow, true, geo);
      } else {
        const geo = new THREE.PlaneGeometry(w, d);
        this.scalePlaneUV(geo, w * uvScale, d * uvScale);
        geo.rotateX(-Math.PI / 2);
        geo.translate(cx, fl.y, cz);
        pushToBatch(`floor_plane:${fl.mat}`, mat, false, true, geo);
      }

      physics.addFloor(fl.minX, fl.maxX, fl.minZ, fl.maxZ, fl.y, fl.surface);
      if (fl.y > 0.12) {
        const slabThickness = Math.max(0.18, fl.thickness ?? 0.24);
        const isWideDeck = Math.min(w, d) > 2.6 && fl.y > 0.85;
        physics.addBox({
          minX: fl.minX,
          maxX: fl.maxX,
          minY: fl.y - slabThickness,
          maxY: fl.y - 0.01,
          minZ: fl.minZ,
          maxZ: fl.maxZ,
          surface: fl.surface,
          penetrable: false,
          blocksMovement: isWideDeck,
          blocksSight: true,
        });
      }
    }

    // 2. Structural boxes (batched) & dynamic sliding exit gate
    let exitGateMesh: THREE.Mesh | undefined;
    let exitGateBox: WorldBox | undefined;

    for (const b of def.boxes) {
      const mat = this.mats[b.material];
      const uvScale = b.texScale ?? (b.material.startsWith('container') ? 0.22 : b.material === 'concrete' ? 0.18 : 0.35);
      const isGate = Boolean(def.exitZone.gateId && b.id === def.exitZone.gateId);
      const castShadow = b.castShadow ?? b.material !== 'glass';
      const receiveShadow = b.receiveShadow ?? true;

      if (isGate) {
        const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
        this.scaleBoxUV(geo, b.w, b.h, b.d, uvScale);
        disposables.push(geo);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(b.x, b.y, b.z);
        if (b.rotationY) mesh.rotation.y = b.rotationY;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        group.add(mesh);
        exitGateMesh = mesh;
      } else {
        const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
        this.scaleBoxUV(geo, b.w, b.h, b.d, uvScale);
        tmpPos.set(b.x, b.y, b.z);
        if (b.rotationY) tmpQuat.setFromAxisAngle(yAxis, b.rotationY);
        else tmpQuat.identity();
        tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
        geo.applyMatrix4(tmpMatrix);
        pushToBatch(
          `box:${b.material}:${castShadow ? 1 : 0}:${receiveShadow ? 1 : 0}`,
          mat,
          castShadow,
          receiveShadow,
          geo
        );
      }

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

      if (isGate) {
        exitGateBox = boxCollider;
      }
    }

    // Merge all static floor/box buckets into minimal draw calls
    for (const bucket of batches.values()) {
      if (bucket.geos.length === 0) continue;
      const merged =
        bucket.geos.length === 1 ? bucket.geos[0] : mergeGeometries(bucket.geos, false);
      if (merged) {
        disposables.push(merged);
        const mesh = new THREE.Mesh(merged, bucket.mat);
        mesh.castShadow = bucket.castShadow;
        mesh.receiveShadow = bucket.receiveShadow;
        group.add(mesh);
      }
      if (bucket.geos.length > 1) {
        for (let i = 0; i < bucket.geos.length; i++) {
          bucket.geos[i].dispose();
        }
      }
    }

    // 3. Hinged kickable doors
    const doors: DoorObject[] = [];
    for (const d of def.doors) {
      const pivot = new THREE.Group();
      const hingeX = d.axis === 'x' ? d.x - d.w * 0.5 : d.x;
      const hingeZ = d.axis === 'z' ? d.z - d.w * 0.5 : d.z;
      pivot.position.set(hingeX, d.y, hingeZ);

      const thickness = 0.08;
      const panelGeo = d.axis === 'x' ? new THREE.BoxGeometry(d.w, d.h, thickness) : new THREE.BoxGeometry(thickness, d.h, d.w);
      const handleGeo = new THREE.BoxGeometry(0.14, 0.04, 0.14);
      disposables.push(panelGeo, handleGeo);

      const panel = new THREE.Mesh(panelGeo, this.mats[d.material]);
      panel.position.set(d.axis === 'x' ? d.w * 0.5 : 0, d.h * 0.5, d.axis === 'z' ? d.w * 0.5 : 0);
      panel.castShadow = true;
      panel.receiveShadow = true;

      const handle = new THREE.Mesh(handleGeo, this.mats.metal_dark);
      handle.position.set(d.axis === 'x' ? d.w * 0.85 : 0, d.h * 0.46, d.axis === 'z' ? d.w * 0.85 : 0);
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

    // 4. Interactables
    const interactables: InteractableObject[] = [];
    for (const defInt of def.interactables) {
      const { mesh, beacon } = propKit.createInteractableMesh(defInt);
      group.add(mesh);
      interactables.push({ def: defInt, mesh, beacon, active: true, used: false });
    }

    // 5. Procedural PropKit instances
    for (const p of def.props) {
      propKit.addProp(p, group, physics);
    }

    // 6. Barrels (explosive + decorative)
    const barrels: ExplosiveBarrelObject[] = [];
    for (const br of def.barrels) {
      barrels.push(propKit.createBarrel(br, group, physics));
    }

    // 7. Pooled Lamps (driven by EnvLighting's 5-light GPU pool)
    for (let i = 0; i < def.lamps.length; i++) {
      const l = def.lamps[i];
      const hexColor = typeof l.color === 'number' ? l.color : new THREE.Color(l.color).getHex();
      const { group: lGroup, bulbMat } = propKit.createLampFixture(l.kind, hexColor);
      lGroup.position.set(l.x, l.y, l.z);
      group.add(lGroup);

      const powered = !l.poweredByBreaker;
      if (!powered) {
        bulbMat.emissiveIntensity = 0.05;
      }

      lighting.registerLamp({
        x: l.x,
        y: l.y + (l.kind === 'flood' ? -0.45 : -0.18),
        z: l.z,
        colorHex: hexColor,
        distance: l.distance,
        bulbMat,
        baseIntensity: l.intensity,
        baseEmissive: l.kind === 'beacon' ? 2.4 : 1.9,
        phase: i * 1.73,
        flicker: Boolean(l.flicker),
        poweredByBreaker: Boolean(l.poweredByBreaker),
        active: powered,
      });
    }

    // 8. Enemies
    const enemies = def.enemies.map((e) => new EnemyEntity(e, scene));

    // Finalize XZ spatial hash index for all boxes & prop colliders
    physics.rebuildSpatialIndex();

    return {
      def,
      group,
      doors,
      interactables,
      barrels,
      enemies,
      exitGateMesh,
      exitGateBox,
      exitGateOpen: false,
      propKit,
      disposables,
    };
  }

  public dispose(level: BuiltLevel, scene: THREE.Scene): void {
    scene.remove(level.group);
    for (const e of level.enemies) {
      scene.remove(e.group);
    }
    level.propKit.dispose();
    for (const d of level.disposables) {
      d.dispose();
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
      [d, h],
      [d, h],
      [w, d],
      [w, d],
      [w, h],
      [w, h],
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
