import * as THREE from 'three';
import { AudioEngine } from '../core/AudioEngine';
import { PhysicsWorld } from '../core/Physics';
import { CompanionDefinition, CompanionRole, CompanionSaveState } from '../core/SaveManager';
import { buildMercenaryRig, MercenaryKind, MercenaryRigParts } from '../models/enemies/MercenaryRig';
import { EffectsPool } from '../rendering/EffectsPool';
import { EnemyEntity } from './Enemy';

const _cEye = new THREE.Vector3();
const _eEye = new THREE.Vector3();
const _mPos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _tPos = new THREE.Vector3();

export type SquadCommandMode = 'follow' | 'hold';

export class CompanionEntity {
  public readonly id: CompanionRole;
  public readonly def: CompanionDefinition;
  public readonly group = new THREE.Group();
  public readonly position = new THREE.Vector3();
  public yaw = 0;
  public hp: number;
  public readonly maxHp: number;
  public alive = true;
  public downedTimer = 0;
  public kills = 0;

  private rig: MercenaryRigParts;
  private vy = 0;
  private fireCooldown = 0.2;
  private flashTimer = 0;
  private medicPulseTimer = 1.0;
  private animPhase = Math.random() * 6.28;
  private formationSlot: number;
  private holdAnchor = new THREE.Vector3();

  constructor(
    def: CompanionDefinition,
    saveState: CompanionSaveState,
    spawnPos: THREE.Vector3,
    formationSlot: number,
    scene: THREE.Scene
  ) {
    this.id = def.id;
    this.def = def;
    this.formationSlot = formationSlot;
    const lvScale = 1 + Math.max(0, saveState.level - 1) * 0.1;
    this.maxHp = Math.round(def.maxHp * lvScale);
    this.hp = this.maxHp;
    this.position.copy(spawnPos);
    this.holdAnchor.copy(spawnPos);

    const rigKind = (`companion_${def.id}`) as MercenaryKind;
    this.rig = buildMercenaryRig(rigKind);
    this.group.add(this.rig.root);
    this.group.position.copy(this.position);
    scene.add(this.group);
  }

  public setHoldAnchor(pos: THREE.Vector3): void {
    this.holdAnchor.copy(pos);
  }

  public takeDamage(amount: number): void {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - Math.round(amount * 0.72));
    this.rig.coatMat.emissiveIntensity = 0.9;
    if (this.hp <= 0) {
      this.alive = false;
      this.downedTimer = 8.0;
      this.rig.bodyPivot.rotation.x = -1.35;
      this.rig.muzzleFlash.visible = false;
    }
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    mode: SquadCommandMode,
    enemies: EnemyEntity[],
    physics: PhysicsWorld,
    audio: AudioEngine,
    effects: EffectsPool,
    sapperDpsMult: number,
    onDamageEnemy: (enemy: EnemyEntity, dmg: number, isHeadshot: boolean, dir: THREE.Vector3) => boolean,
    onHealPlayer: (hp: number) => void
  ): void {
    // Grounding
    const floor = physics.getFloorAt(this.position.x, this.position.z, this.position.y + 0.25);
    if (this.position.y > floor.y + 0.08) {
      this.vy = Math.max(-20, this.vy - 24 * dt);
      this.position.y = Math.max(floor.y, this.position.y + this.vy * dt);
    } else {
      this.position.y = floor.y;
      this.vy = 0;
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.rig.muzzleFlash.visible = false;
    }
    if (this.rig.coatMat.emissiveIntensity > 0) {
      this.rig.coatMat.emissiveIntensity = Math.max(0, this.rig.coatMat.emissiveIntensity - dt * 4);
    }

    if (!this.alive) {
      this.downedTimer -= dt;
      if (this.downedTimer <= 0) {
        this.alive = true;
        this.hp = Math.round(this.maxHp * 0.6);
        this.rig.bodyPivot.rotation.x = 0;
      }
      this.group.position.copy(this.position);
      return;
    }

    // Medic squad healing pulse
    if (this.id === 'medic') {
      this.medicPulseTimer -= dt;
      if (this.medicPulseTimer <= 0) {
        this.medicPulseTimer = 1.0;
        if (this.position.distanceTo(playerPos) < 11) {
          onHealPlayer(4);
        }
      }
    }

    // Passive HP self-regen out of heavy burst
    if (this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + dt * 2.4);
    }

    // Find closest alive active enemy within range & sight
    let target: EnemyEntity | null = null;
    let bestScore = Infinity;
    _cEye.set(this.position.x, this.position.y + 1.48, this.position.z);

    for (const e of enemies) {
      if (!e.alive || !e.active) continue;
      const d = this.position.distanceTo(e.position);
      if (d > this.def.range) continue;
      _eEye.set(e.position.x, e.position.y + e.headY * 0.85, e.position.z);
      if (!physics.hasLineOfSight(_cEye, _eEye)) continue;
      const score = e.isBoss ? d * 0.72 : d;
      if (score < bestScore) {
        bestScore = score;
        target = e;
      }
    }

    // Desired position: tactical wingman offset behind/beside player OR hold anchor
    if (mode === 'follow') {
      const slotAngle = playerYaw + (this.formationSlot % 2 === 0 ? -1 : 1) * (1.75 + Math.floor(this.formationSlot / 2) * 0.65);
      const offsetDist = 3.1 + Math.floor(this.formationSlot / 2) * 1.4;
      _tPos.set(
        playerPos.x - Math.sin(slotAngle) * offsetDist,
        playerPos.y,
        playerPos.z - Math.cos(slotAngle) * offsetDist
      );
    } else {
      _tPos.copy(this.holdAnchor);
    }

    const toTargetDist = Math.hypot(_tPos.x - this.position.x, _tPos.z - this.position.z);
    let moveSpeed = 0;

    if (mode === 'follow' && toTargetDist > 16) {
      // Catch up teleport behind player if fallen far behind in twisting mine shafts
      this.position.set(_tPos.x, playerPos.y, _tPos.z);
    } else if (toTargetDist > 1.35) {
      moveSpeed = toTargetDist > 6 ? this.def.speed * 1.25 : this.def.speed;
      const dx = _tPos.x - this.position.x;
      const dz = _tPos.z - this.position.z;
      const len = Math.max(0.01, Math.hypot(dx, dz));
      physics.resolveMove(this.position, (dx / len) * moveSpeed * dt, (dz / len) * moveSpeed * dt, 0.36, 1.7);
      if (!target) {
        const moveYaw = Math.atan2(-dx, -dz);
        this.yaw = lerpAngle(this.yaw, moveYaw, Math.min(1, dt * 7));
      }
    }

    if (target) {
      const dxE = target.position.x - this.position.x;
      const dzE = target.position.z - this.position.z;
      const aimYaw = Math.atan2(-dxE, -dzE);
      this.yaw = lerpAngle(this.yaw, aimYaw, Math.min(1, dt * 11));

      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        this.fireCooldown = this.def.fireCooldown;
        this.rig.muzzlePoint.getWorldPosition(_mPos);
        _eEye.set(target.position.x, target.position.y + target.headY * 0.85, target.position.z);
        _dir.subVectors(_eEye, _mPos).normalize();

        this.rig.muzzleFlash.visible = true;
        this.rig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
        this.flashTimer = 0.055;

        const dist = _mPos.distanceTo(playerPos);
        const vol = Math.max(0.08, Math.min(0.45, 0.55 - dist * 0.015));
        if (this.id === 'medic') audio.playShotgun(vol);
        else if (this.id === 'heavy') audio.playLmg(vol);
        else if (this.id === 'sniper') audio.playRifle(vol * 0.65);
        else audio.playRifle(vol * 0.85);

        effects.spawnTracer(_mPos, _eEye, this.def.accentColor);
        const isHs = Math.random() < (this.id === 'sniper' ? 0.38 : 0.16);
        const dmg = Math.round(this.def.damage * sapperDpsMult * (isHs ? 1.55 : 1.0));
        const killed = onDamageEnemy(target, dmg, isHs, _dir);
        if (killed) this.kills += 1;
      }
    }

    // Walk / Idle animation
    if (moveSpeed > 0.1) {
      this.animPhase += dt * moveSpeed * 3.1;
      const swing = Math.sin(this.animPhase);
      this.rig.legL.rotation.x = swing * 0.54;
      this.rig.legR.rotation.x = -swing * 0.54;
      this.rig.kneeL.rotation.x = Math.max(0, Math.cos(this.animPhase)) * 0.62;
      this.rig.kneeR.rotation.x = Math.max(0, -Math.cos(this.animPhase)) * 0.62;
      this.rig.spine.rotation.y = -swing * 0.07;
    } else {
      this.rig.legL.rotation.x *= 0.82;
      this.rig.legR.rotation.x *= 0.82;
      this.rig.kneeL.rotation.x *= 0.82;
      this.rig.kneeR.rotation.x *= 0.82;
      this.rig.spine.rotation.y *= 0.82;
    }

    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
  }
}

export class CampTurretEntity {
  public readonly group = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly muzzlePoint = new THREE.Object3D();
  private readonly muzzleFlash: THREE.Mesh;
  public readonly position = new THREE.Vector3();
  private yaw = 0;
  private cooldown = 0.25;
  private flashTimer = 0;
  private readonly damage: number;

  constructor(pos: { x: number; y: number; z: number; yaw?: number }, turretLv: number, scene: THREE.Scene) {
    this.position.set(pos.x, pos.y, pos.z);
    this.yaw = pos.yaw ?? 0;
    this.damage = 16 + turretLv * 4;

    const steelMat = new THREE.MeshStandardMaterial({ color: '#39424d', roughness: 0.42, metalness: 0.78 });
    const oliveMat = new THREE.MeshStandardMaterial({ color: '#45543e', roughness: 0.65, metalness: 0.25 });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#4fe3ff' });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.9, 8), steelMat);
    base.position.y = 0.45;
    this.group.add(base);

    this.headPivot.position.y = 1.02;
    this.headPivot.rotation.y = this.yaw;
    this.group.add(this.headPivot);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.56), oliveMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.72, 8), steelMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.02, -0.58);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), glowMat);
    sensor.position.set(0, 0.16, -0.2);
    this.headPivot.add(housing, barrel, sensor);

    this.muzzlePoint.position.set(0, 0.02, -0.96);
    this.headPivot.add(this.muzzlePoint);

    this.muzzleFlash = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ color: '#ffb84d', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.muzzleFlash.position.copy(this.muzzlePoint.position);
    this.muzzleFlash.visible = false;
    this.headPivot.add(this.muzzleFlash);

    this.group.position.copy(this.position);
    scene.add(this.group);
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    enemies: EnemyEntity[],
    physics: PhysicsWorld,
    audio: AudioEngine,
    effects: EffectsPool,
    sapperDpsMult: number,
    onDamageEnemy: (enemy: EnemyEntity, dmg: number, isHeadshot: boolean, dir: THREE.Vector3) => boolean
  ): void {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.muzzleFlash.visible = false;
    }

    let target: EnemyEntity | null = null;
    let bestDist = 34;
    _cEye.set(this.position.x, this.position.y + 1.15, this.position.z);

    for (const e of enemies) {
      if (!e.alive || !e.active) continue;
      const d = this.position.distanceTo(e.position);
      if (d < bestDist) {
        _eEye.set(e.position.x, e.position.y + e.headY * 0.85, e.position.z);
        if (physics.hasLineOfSight(_cEye, _eEye)) {
          bestDist = d;
          target = e;
        }
      }
    }

    if (!target) {
      this.yaw += dt * 0.45;
      this.headPivot.rotation.y = this.yaw;
      return;
    }

    const aimYaw = Math.atan2(-(target.position.x - this.position.x), -(target.position.z - this.position.z));
    this.yaw = lerpAngle(this.yaw, aimYaw, Math.min(1, dt * 10));
    this.headPivot.rotation.y = this.yaw;

    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this.cooldown = 0.28 / sapperDpsMult;
      this.muzzlePoint.getWorldPosition(_mPos);
      _eEye.set(target.position.x, target.position.y + target.headY * 0.82, target.position.z);
      _dir.subVectors(_eEye, _mPos).normalize();
      this.muzzleFlash.visible = true;
      this.flashTimer = 0.05;
      const dist = _mPos.distanceTo(playerPos);
      audio.playRifle(Math.max(0.08, Math.min(0.45, 0.55 - dist * 0.015)));
      effects.spawnTracer(_mPos, _eEye, '#ffb84d');
      onDamageEnemy(target, Math.round(this.damage * sapperDpsMult), false, _dir);
    }
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
