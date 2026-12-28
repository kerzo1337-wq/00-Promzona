import * as THREE from 'three';
import { EnemyHitboxTarget, PhysicsWorld } from '../core/Physics';
import { AudioEngine } from '../core/AudioEngine';
import { EffectsPool } from '../rendering/EffectsPool';
import { EnemyKind, EnemySpawnDef } from '../levels/types';
import { buildMercenaryRig, MercenaryKind, MercenaryRigParts } from '../models/enemies/MercenaryRig';
import { buildZombieRig, isBossKind, isZombieKind } from '../models/enemies/ZombieRig';

export type EnemyState = 'patrol' | 'alert' | 'attack' | 'stunned' | 'dead';
export type { EnemyKind };

// Reusable scratch vectors (zero per-frame allocations across all enemies)
const _eyePos = new THREE.Vector3();
const _pEye = new THREE.Vector3();
const _desired = new THREE.Vector3();
const _mWorld = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _spread = new THREE.Vector3();
const _end = new THREE.Vector3();
const _toEnemy = new THREE.Vector3();

export class EnemyEntity implements EnemyHitboxTarget {
  public readonly id: string;
  public readonly kind: EnemyKind;
  public readonly isZombie: boolean;
  public readonly isBoss: boolean;
  public readonly wave: string;
  public alive = true;
  public active = true;
  public hp: number;
  public readonly maxHp: number;

  public readonly position = new THREE.Vector3();
  public yaw = 0;
  public readonly radius: number;
  public readonly bodyHeight: number;
  public readonly headY: number;
  public readonly headRadius: number;

  public readonly group = new THREE.Group();
  private rig: MercenaryRigParts;

  private state: EnemyState = 'patrol';
  private patrol: Array<{ x: number; z: number }>;
  private patrolIdx = 0;
  private lastKnownPlayer = new THREE.Vector3();
  private hasLastKnown = false;

  // Anti-instant-shot & fair alertness system
  private spawnGraceTimer = 2.6;
  private suspicion = 0;

  // Grounding & gravity
  private vy = 0;
  private onGround = true;
  private spawnY = 0;
  private keepElevated = false;

  private attackCooldown = 1.1;
  private telegraphTimer = 0;
  private meleeWindupTimer = 0;
  private burstLeft = 0;
  private burstTimer = 0;
  private stunTimer = 0;
  private flinchTimer = 0;
  private flashTimer = 0;
  private recoilKick = 0;
  private strafeDir = 1;
  private strafeTimer = 1.3;
  private dodgeCooldown = 0;
  private dodgeTimer = 0;
  private animPhase = Math.random() * 6.28;
  private deathProgress = 0;

  // Staggered LOS throttle
  private losTimer = 0.2 + Math.random() * 0.2;
  private cachedCanSee = false;

  private speed: number;
  private sprintMult: number;
  private sightRange: number;
  private damage: number;
  private meleeReach: number;
  private isRangedZombie: boolean;
  private fallDir = 1;
  private dismembered = false;

  constructor(def: EnemySpawnDef, scene: THREE.Scene) {
    this.id = def.id;
    this.kind = def.kind;
    this.isZombie = isZombieKind(def.kind);
    this.isBoss = isBossKind(def.kind);
    this.wave = def.wave ?? 'initial';
    this.position.set(def.x, def.y, def.z);
    this.spawnY = def.y;
    this.keepElevated = def.y > 0.35 && !this.isZombie;
    this.yaw = def.yaw;
    this.patrol = def.patrol ?? [{ x: def.x, z: def.z }];
    this.strafeDir = Math.random() > 0.5 ? 1 : -1;

    this.meleeReach = 2.0;
    this.isRangedZombie = false;
    this.sprintMult = 1.48;

    if (def.kind === 'boss_tyrant') {
      this.maxHp = 2900;
      this.speed = 2.45;
      this.sprintMult = 1.82;
      this.sightRange = 42;
      this.damage = 36;
      this.radius = 0.78;
      this.bodyHeight = 3.25;
      this.headY = 3.0;
      this.headRadius = 0.42;
      this.meleeReach = 3.4;
      this.isRangedZombie = true;
    } else if (def.kind === 'boss_goliath') {
      this.maxHp = 2400;
      this.speed = 2.55;
      this.sprintMult = 1.65;
      this.sightRange = 36;
      this.damage = 32;
      this.radius = 0.72;
      this.bodyHeight = 2.95;
      this.headY = 2.75;
      this.headRadius = 0.38;
      this.meleeReach = 3.2;
      this.isRangedZombie = true;
    } else if (def.kind === 'boss_brood') {
      this.maxHp = 2100;
      this.speed = 2.75;
      this.sprintMult = 1.5;
      this.sightRange = 38;
      this.damage = 25;
      this.radius = 0.68;
      this.bodyHeight = 2.8;
      this.headY = 2.6;
      this.headRadius = 0.36;
      this.meleeReach = 3.0;
      this.isRangedZombie = true;
    } else if (def.kind === 'z_armored') {
      this.maxHp = 260;
      this.speed = 2.3;
      this.sprintMult = 1.38;
      this.sightRange = 28;
      this.damage = 22;
      this.radius = 0.44;
      this.bodyHeight = 1.92;
      this.headY = 1.82;
      this.headRadius = 0.25;
      this.meleeReach = 2.25;
    } else if (def.kind === 'z_stalker') {
      this.maxHp = 130;
      this.speed = 4.35;
      this.sprintMult = 1.38;
      this.sightRange = 32;
      this.damage = 17;
      this.radius = 0.38;
      this.bodyHeight = 1.78;
      this.headY = 1.68;
      this.headRadius = 0.24;
      this.meleeReach = 2.1;
    } else if (def.kind === 'z_spitter') {
      this.maxHp = 95;
      this.speed = 2.6;
      this.sprintMult = 1.25;
      this.sightRange = 30;
      this.damage = 14;
      this.radius = 0.37;
      this.bodyHeight = 1.72;
      this.headY = 1.62;
      this.headRadius = 0.23;
      this.isRangedZombie = true;
    } else if (def.kind === 'z_runner') {
      this.maxHp = 65;
      this.speed = 4.85;
      this.sprintMult = 1.22;
      this.sightRange = 30;
      this.damage = 12;
      this.radius = 0.35;
      this.bodyHeight = 1.64;
      this.headY = 1.54;
      this.headRadius = 0.22;
      this.meleeReach = 1.9;
    } else if (def.kind === 'z_shambler') {
      this.maxHp = 108;
      this.speed = 1.55;
      this.sprintMult = 1.15;
      this.sightRange = 24;
      this.damage = 15;
      this.radius = 0.38;
      this.bodyHeight = 1.72;
      this.headY = 1.58;
      this.headRadius = 0.23;
      this.meleeReach = 2.05;
    } else if (def.kind === 'z_walker') {
      this.maxHp = 88;
      this.speed = 2.75;
      this.sprintMult = 1.3;
      this.sightRange = 26;
      this.damage = 13;
      this.radius = 0.37;
      this.bodyHeight = 1.7;
      this.headY = 1.58;
      this.headRadius = 0.23;
      this.meleeReach = 1.95;
    } else if (def.kind === 'heavy' || def.kind === 'raider_heavy') {
      this.maxHp = 245;
      this.speed = 2.15;
      this.sprintMult = 1.34;
      this.sightRange = 27;
      this.damage = 13;
      this.radius = 0.44;
      this.bodyHeight = 1.82;
      this.headY = 1.72;
      this.headRadius = 0.24;
    } else if (def.kind === 'breacher') {
      this.maxHp = 142;
      this.speed = 2.85;
      this.sprintMult = 1.52;
      this.sightRange = 22;
      this.damage = 19;
      this.radius = 0.39;
      this.bodyHeight = 1.7;
      this.headY = 1.58;
      this.headRadius = 0.22;
    } else if (def.kind === 'rifleman' || def.kind === 'raider_gunner') {
      this.maxHp = 112;
      this.speed = 3.25;
      this.sprintMult = 1.5;
      this.sightRange = 28;
      this.damage = 8;
      this.radius = 0.36;
      this.bodyHeight = 1.66;
      this.headY = 1.56;
      this.headRadius = 0.22;
    } else {
      this.maxHp = 80;
      this.speed = 3.0;
      this.sprintMult = 1.48;
      this.sightRange = 23;
      this.damage = 9;
      this.radius = 0.36;
      this.bodyHeight = 1.66;
      this.headY = 1.56;
      this.headRadius = 0.22;
    }
    this.hp = this.maxHp;

    this.rig = isZombieKind(def.kind)
      ? buildZombieRig(def.kind)
      : buildMercenaryRig(def.kind as MercenaryKind);

    this.group.add(this.rig.root);
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    scene.add(this.group);

    if (this.wave !== 'initial') {
      this.active = false;
      this.alive = false;
      this.group.visible = false;
    }
  }

  public activate(): void {
    this.active = true;
    this.alive = true;
    this.group.visible = true;
    this.state = 'alert';
    this.spawnGraceTimer = this.isZombie ? 0.35 : 0.6;
    this.attackCooldown = this.isZombie ? 0.65 : 1.05;
    if (this.isZombie) {
      this.suspicion = 0.85;
    }
  }

  public hearNoise(pos: THREE.Vector3, radius: number): void {
    if (!this.alive || !this.active) return;
    const effectiveR = this.isZombie ? radius * 1.25 : radius;
    if (this.position.distanceTo(pos) <= effectiveR) {
      this.lastKnownPlayer.copy(pos);
      this.hasLastKnown = true;
      this.suspicion = Math.max(this.suspicion, 0.78);
      this.spawnGraceTimer = Math.min(this.spawnGraceTimer, 0.35);
      this.losTimer = 0;
      if (this.state === 'patrol') {
        this.state = 'alert';
      }
    }
  }

  public applyStun(duration: number, pushDir?: THREE.Vector3, physics?: PhysicsWorld): void {
    if (!this.alive || !this.active) return;
    const resist = this.isBoss ? 0.22 : this.kind === 'heavy' || this.kind === 'z_armored' ? 0.55 : 1.0;
    this.stunTimer = Math.max(this.stunTimer, duration * resist);
    this.telegraphTimer = 0;
    this.meleeWindupTimer = 0;
    this.burstLeft = 0;
    this.state = 'stunned';
    if (pushDir && physics) {
      const pushScale = this.isBoss ? 0.28 : this.kind === 'heavy' || this.kind === 'z_armored' ? 0.55 : 1.15;
      physics.resolveMove(this.position, pushDir.x * pushScale, pushDir.z * pushScale, this.radius, this.bodyHeight);
      this.group.position.copy(this.position);
    }
  }

  public takeDamage(amount: number, fromPos: THREE.Vector3, audio: AudioEngine, isHeadshot: boolean): boolean {
    if (!this.alive || !this.active) return false;
    let effective = amount;
    if ((this.kind === 'heavy' || this.kind === 'raider_heavy') && !isHeadshot) effective *= 0.85;
    if (this.kind === 'z_armored' && !isHeadshot) effective *= 0.72;
    if (this.isBoss && isHeadshot) effective *= 1.45;
    this.hp -= effective;
    this.flinchTimer = this.isBoss ? 0.08 : 0.16;
    this.lastKnownPlayer.copy(fromPos);
    this.hasLastKnown = true;
    this.suspicion = 1.0;
    this.spawnGraceTimer = 0;
    this.losTimer = 0;
    audio.playFleshHit(isHeadshot);

    if (this.state === 'patrol' || this.state === 'alert') {
      this.state = 'attack';
      this.attackCooldown = this.isZombie ? 0.45 : 0.65;
    }

    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dead';
      this.fallDir = Math.random() > 0.5 ? 1 : -1;
      this.rig.eyeGlowMat.color.setHex(0x1a1a1a);
      if (this.rig.coneMesh) this.rig.coneMesh.visible = false;
      if (this.rig.telegraphMat) this.rig.telegraphMat.opacity = 0;
      this.rig.muzzleFlash.visible = false;
      return true;
    }
    return false;
  }

  /** Triggers anatomical 3D dismemberment: pops head/limbs with bloody stumps, flying helmets & limbs */
  public dismember(
    isHeadshot: boolean,
    isExplosive: boolean,
    impactDir: THREE.Vector3,
    effects: EffectsPool,
    isOverkillWeapon = false
  ): void {
    if (this.dismembered) return;
    this.dismembered = true;
    const floorY = this.position.y;
    const origin = new THREE.Vector3(
      this.position.x,
      this.position.y + (isHeadshot ? this.headY : this.bodyHeight * 0.56),
      this.position.z
    );

    if (isExplosive && !this.isBoss) {
      this.rig.bodyPivot.visible = false;
      effects.spawnGibBurst(
        origin,
        impactDir,
        floorY,
        isHeadshot,
        true,
        this.rig.armorHex,
        this.rig.helmetHex,
        this.rig.pantsHex
      );
      return;
    }

    if (isHeadshot) {
      this.rig.headPivot.visible = false;
      if (this.rig.stumps?.head) this.rig.stumps.head.visible = true;
      effects.spawnGibBurst(
        origin,
        impactDir,
        floorY,
        true,
        false,
        this.rig.armorHex,
        this.rig.helmetHex,
        this.rig.pantsHex
      );
      return;
    }

    if (isOverkillWeapon) {
      const roll = Math.random();
      if (roll < 0.32) {
        this.rig.armL.visible = false;
        if (this.rig.stumps?.armL) this.rig.stumps.armL.visible = true;
        effects.spawnSeveredLimb('arm', origin, impactDir, floorY, this.rig.armorHex);
      } else if (roll < 0.6) {
        this.rig.armR.visible = false;
        if (this.rig.stumps?.armR) this.rig.stumps.armR.visible = true;
        effects.spawnSeveredLimb('arm', origin, impactDir, floorY, this.rig.armorHex);
      } else if (roll < 0.82) {
        this.rig.kneeL.visible = false;
        if (this.rig.stumps?.legL) this.rig.stumps.legL.visible = true;
        origin.y = this.position.y + 0.55;
        effects.spawnSeveredLimb('leg', origin, impactDir, floorY, this.rig.pantsHex ?? '#262b33');
      } else {
        this.rig.kneeR.visible = false;
        if (this.rig.stumps?.legR) this.rig.stumps.legR.visible = true;
        origin.y = this.position.y + 0.55;
        effects.spawnSeveredLimb('leg', origin, impactDir, floorY, this.rig.pantsHex ?? '#262b33');
      }
      return;
    }

    effects.spawnGibBurst(
      origin,
      impactDir,
      floorY,
      false,
      false,
      this.rig.armorHex,
      this.rig.helmetHex,
      this.rig.pantsHex
    );
  }

  private resolveGroundedMove(physics: PhysicsWorld, dx: number, dz: number): void {
    const prevX = this.position.x;
    const prevZ = this.position.z;
    physics.resolveMove(this.position, dx, dz, this.radius, this.bodyHeight);

    if (this.keepElevated && this.onGround) {
      const floorInfo = physics.getFloorAt(this.position.x, this.position.z, this.position.y);
      if (floorInfo.y < this.position.y - 0.65) {
        this.position.x = prevX;
        this.position.z = prevZ;
        this.strafeDir *= -1;
      }
    }
  }

  private updateGrounding(dt: number, physics: PhysicsWorld): void {
    const floor = physics.getFloorAt(this.position.x, this.position.z, this.position.y + 0.15);
    const targetY = floor.y;

    if (this.position.y > targetY + 0.08) {
      this.onGround = false;
      this.vy = Math.max(-22, this.vy - 24 * dt);
      this.position.y += this.vy * dt;
      if (this.position.y <= targetY) {
        this.position.y = targetY;
        this.vy = 0;
        this.onGround = true;
      }
    } else {
      this.position.y = targetY;
      this.vy = 0;
      this.onGround = true;
    }
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerFlashlightOn: boolean,
    physics: PhysicsWorld,
    audio: AudioEngine,
    effects: EffectsPool,
    onHitPlayer: (damage: number) => void,
    playerLookDir?: THREE.Vector3,
    alliedTargets?: Array<{ pos: THREE.Vector3; onHit: (damage: number) => void }>
  ): void {
    if (!this.active) return;

    this.updateGrounding(dt, physics);

    if (!this.alive) {
      if (this.deathProgress < 1) {
        this.deathProgress = Math.min(1, this.deathProgress + dt * 3.4);
        const ease = 1 - Math.pow(1 - this.deathProgress, 3);
        this.rig.bodyPivot.rotation.x = -ease * (Math.PI * 0.48) * this.fallDir;
        this.rig.bodyPivot.position.y = -ease * 0.12;
        this.rig.kneeL.rotation.x = ease * 0.55;
        this.rig.kneeR.rotation.x = ease * 0.35;
      }
      this.group.position.copy(this.position);
      return;
    }

    // Choose closest hostile target between player and active deployed companions
    let focusPos = playerPos;
    let focusHit = onHitPlayer;
    if (alliedTargets && alliedTargets.length > 0) {
      let bestDistSq = this.position.distanceToSquared(playerPos);
      for (const t of alliedTargets) {
        const dSq = this.position.distanceToSquared(t.pos);
        // Companions draw agro cleanly when noticeably closer than player
        if (dSq * 1.3 < bestDistSq) {
          bestDistSq = dSq;
          focusPos = t.pos;
          focusHit = t.onHit;
        }
      }
    }

    if (this.spawnGraceTimer > 0) this.spawnGraceTimer = Math.max(0, this.spawnGraceTimer - dt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (this.dodgeTimer > 0) this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.rig.muzzleFlash.visible = false;
    }
    if (this.flinchTimer > 0) {
      this.flinchTimer -= dt;
      this.rig.coatMat.emissiveIntensity = this.flinchTimer * 6;
      this.rig.spine.rotation.x = -0.18 * (this.flinchTimer / 0.16);
    } else if (this.rig.coatMat.emissiveIntensity !== 0) {
      this.rig.coatMat.emissiveIntensity = 0;
    }

    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 14, dt);
    if (!this.isZombie) {
      this.rig.weaponPivot.position.z = -0.05 + this.recoilKick * 0.085;
      this.rig.weaponPivot.rotation.x = this.recoilKick * 0.14;
    } else if (this.meleeWindupTimer > 0) {
      const wind = Math.sin((1 - this.meleeWindupTimer / 0.36) * Math.PI);
      this.rig.armL.rotation.x = 1.15 + wind * 0.7;
      this.rig.armR.rotation.x = 1.15 + wind * 0.7;
      this.rig.spine.rotation.x = -wind * 0.25;
    } else if (this.kind === 'z_walker' || this.kind === 'z_runner' || this.kind === 'z_shambler') {
      this.rig.armL.rotation.x = 1.15;
      this.rig.armR.rotation.x = 1.15;
    }

    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.rig.spine.rotation.x = Math.sin(this.stunTimer * 18) * 0.24;
      this.rig.headPivot.rotation.y = Math.sin(this.stunTimer * 24) * 0.28;
      if (this.rig.telegraphMat) this.rig.telegraphMat.opacity = 0;
      if (this.stunTimer <= 0) {
        this.rig.spine.rotation.x = 0;
        this.rig.headPivot.rotation.y = 0;
        this.state = 'attack';
        this.attackCooldown = 0.65;
      }
      this.group.position.copy(this.position);
      return;
    }

    _eyePos.set(this.position.x, this.position.y + (this.isBoss ? 2.2 : 1.48), this.position.z);
    _pEye.set(focusPos.x, focusPos.y + 1.38, focusPos.z);
    const dxP = focusPos.x - this.position.x;
    const dzP = focusPos.z - this.position.z;
    const distToPlayer = Math.hypot(dxP, dzP, focusPos.y - this.position.y);
    const effectiveRange = this.sightRange + (playerFlashlightOn ? 4.5 : 0);

    const verticalGap = Math.abs(focusPos.y - this.position.y);
    let inVisionCone =
      this.state === 'attack' ||
      (this.isZombie && distToPlayer < 12 && verticalGap < 2.4) ||
      (distToPlayer < 5.5 && verticalGap < 1.9);
    if (!inVisionCone && distToPlayer > 0.1) {
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const dot = (fwdX * dxP + fwdZ * dzP) / Math.max(0.01, Math.hypot(dxP, dzP));
      inVisionCone = dot > (this.isZombie ? 0.18 : 0.4);
    }

    if (distToPlayer < effectiveRange && inVisionCone) {
      this.losTimer -= dt;
      if (this.losTimer <= 0) {
        this.losTimer = 0.14 + Math.random() * 0.05;
        this.cachedCanSee = physics.hasLineOfSight(_eyePos, _pEye);
      }
    } else {
      this.cachedCanSee = false;
    }
    const canSee = this.cachedCanSee;

    // Smart aim-cone evasion for Stalkers, Runners, and Riflemen!
    let playerAimingAtMe = false;
    if (playerLookDir && distToPlayer < 26 && distToPlayer > 2.2) {
      _toEnemy.set(this.position.x - playerPos.x, 0, this.position.z - playerPos.z).normalize();
      const lookDot = _toEnemy.x * playerLookDir.x + _toEnemy.z * playerLookDir.z;
      playerAimingAtMe = lookDot > 0.91;
    }

    if (canSee && this.spawnGraceTimer <= 0) {
      this.lastKnownPlayer.copy(focusPos);
      this.hasLastKnown = true;
      if (this.state === 'patrol' || this.state === 'alert') {
        const rate = this.isZombie ? 2.6 : distToPlayer < 9 ? 2.4 : distToPlayer < 17 ? 1.35 : 0.95;
        this.suspicion = Math.min(1, this.suspicion + dt * rate);
        if (this.suspicion >= 1) {
          this.state = 'attack';
          this.attackCooldown = this.isZombie ? 0.45 : this.kind === 'breacher' || this.kind === 'heavy' || this.kind === 'raider_heavy' ? 0.95 : 0.85;
          audio.playEnemyAlert(this.kind);
        } else if (this.suspicion > 0.3 && this.state === 'patrol') {
          this.state = 'alert';
        }
      }
    } else if (this.state !== 'attack') {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.35);
    }

    let moveSpeed = 0;

    if (this.state === 'patrol') {
      const target = this.patrol[this.patrolIdx];
      _desired.set(target.x, this.position.y, target.z);
      const d = Math.hypot(target.x - this.position.x, target.z - this.position.z);
      if (d < 0.7) {
        this.patrolIdx = (this.patrolIdx + 1) % this.patrol.length;
      } else {
        moveSpeed = this.speed * (this.isZombie ? 0.52 : 0.46);
      }
    } else if (this.state === 'alert') {
      if (this.hasLastKnown) {
        _desired.copy(this.lastKnownPlayer);
        const lookYaw = Math.atan2(-dxP, -dzP);
        this.yaw = this.lerpAngle(this.yaw, lookYaw, Math.min(1, dt * 4.5));
        this.group.rotation.y = this.yaw;
        if (this.position.distanceTo(this.lastKnownPlayer) > 2.2 && !this.keepElevated) {
          moveSpeed = this.speed * (this.isZombie ? 1.0 : this.sprintMult * 0.82);
        } else if (this.suspicion <= 0.05) {
          this.state = 'patrol';
        }
      }
    } else if (this.state === 'attack') {
      const targetYaw = Math.atan2(-dxP, -dzP);
      this.yaw = this.lerpAngle(this.yaw, targetYaw, Math.min(1, dt * (this.kind === 'heavy' || this.kind === 'raider_heavy' || this.isBoss ? 5.6 : 8.4)));
      this.group.rotation.y = this.yaw;

      const isTyrantEnraged = this.kind === 'boss_tyrant' && this.hp < this.maxHp * 0.52;

      if (this.isZombie) {
        if (this.isRangedZombie && this.kind === 'z_spitter') {
          if (!canSee && this.hasLastKnown) {
            _desired.copy(this.lastKnownPlayer);
            moveSpeed = this.speed * 1.1;
          } else if (distToPlayer > 14.5) {
            _desired.copy(focusPos);
            moveSpeed = this.speed * 1.05;
          } else {
            this.strafeTimer -= dt;
            if (this.strafeTimer <= 0) {
              this.strafeTimer = 1.1 + Math.random() * 0.9;
              this.strafeDir *= -1;
            }
            const rightX = Math.cos(this.yaw);
            const rightZ = -Math.sin(this.yaw);
            const step = this.speed * 0.72 * this.strafeDir * dt;
            this.resolveGroundedMove(physics, rightX * step, rightZ * step);
          }
        } else {
          const targetPt = canSee ? focusPos : this.hasLastKnown ? this.lastKnownPlayer : focusPos;
          _desired.copy(targetPt);
          if (distToPlayer > this.meleeReach * 0.78) {
            const shouldSprint =
              this.kind === 'z_runner' ||
              this.kind === 'z_stalker' ||
              (this.isBoss && distToPlayer > 5.5) ||
              (this.kind !== 'z_shambler' && distToPlayer > 4.5);
            const rushBonus = isTyrantEnraged ? 1.24 : 1.0;
            moveSpeed = (shouldSprint ? this.speed * this.sprintMult : this.speed) * rushBonus;

            if ((this.kind === 'z_stalker' || this.kind === 'z_runner') && canSee && distToPlayer > 3.2) {
              if (playerAimingAtMe && this.dodgeCooldown <= 0) {
                this.strafeDir *= -1;
                this.dodgeTimer = 0.55;
                this.dodgeCooldown = 1.8;
              }
              const weaveSpeed = this.dodgeTimer > 0 ? this.speed * 1.15 : this.speed * 0.45;
              const rightX = Math.cos(this.yaw);
              const rightZ = -Math.sin(this.yaw);
              this.resolveGroundedMove(physics, rightX * this.strafeDir * weaveSpeed * dt, rightZ * this.strafeDir * weaveSpeed * dt);
            }
          }
        }

        // Zombie & Tyrant Boss attacks
        this.attackCooldown -= dt;
        if (this.meleeWindupTimer > 0) {
          this.meleeWindupTimer -= dt;
          if (this.meleeWindupTimer <= 0) {
            if (distToPlayer <= this.meleeReach + 0.65 && verticalGap < 2.6) {
              focusHit(isTyrantEnraged ? Math.round(this.damage * 1.25) : this.damage);
              audio.playFleshHit(this.isBoss);
            }
            this.attackCooldown = this.isBoss ? (isTyrantEnraged ? 0.88 : 1.12) : this.kind === 'z_runner' ? 0.78 : this.kind === 'z_shambler' ? 1.28 : 1.08;
          }
        } else if (distToPlayer <= this.meleeReach && verticalGap < 2.4 && this.attackCooldown <= 0 && this.spawnGraceTimer <= 0) {
          this.meleeWindupTimer = this.kind === 'z_runner' ? 0.24 : 0.34;
          audio.playEnemyAlert(this.kind);
        } else if (this.isRangedZombie && canSee && distToPlayer > 4.2 && this.spawnGraceTimer <= 0) {
          if (this.telegraphTimer > 0) {
            this.telegraphTimer -= dt;
            if (this.rig.telegraphMat) {
              this.rig.telegraphMat.opacity = 0.5 + Math.sin(this.telegraphTimer * 30) * 0.3;
            }
            if (this.telegraphTimer <= 0) {
              if (this.rig.telegraphMat) this.rig.telegraphMat.opacity = 0;
              if (this.kind === 'boss_brood' || (this.kind === 'boss_tyrant' && isTyrantEnraged)) {
                for (let s = -1; s <= 1; s++) {
                  this.fireSpitBolt(_pEye, physics, audio, effects, focusHit, s * 0.065);
                }
                this.attackCooldown = 2.5;
              } else {
                this.fireSpitBolt(_pEye, physics, audio, effects, focusHit, 0);
                this.attackCooldown = this.isBoss ? 2.9 : 2.25;
              }
            }
          } else if (this.attackCooldown <= 0 && distToPlayer < 28) {
            this.telegraphTimer = 0.52;
            audio.playEnemyAlert(this.kind);
          }
        }
      } else {
        // Raiders & Heavy Marauders tactical movement
        const isRifleKind = this.kind === 'rifleman' || this.kind === 'raider_gunner';
        const isGuardKind = this.kind === 'guard' || this.kind === 'raider_scav';
        const isHeavyKind = this.kind === 'heavy' || this.kind === 'raider_heavy';

        if (!canSee && this.hasLastKnown && !this.keepElevated) {
          _desired.copy(this.lastKnownPlayer);
          moveSpeed = this.speed * this.sprintMult;
        } else if (isRifleKind || isGuardKind) {
          this.strafeTimer -= dt;
          if (this.strafeTimer <= 0 || (playerAimingAtMe && this.dodgeCooldown <= 0)) {
            this.strafeTimer = 0.95 + Math.random() * 1.1;
            this.strafeDir *= -1;
            if (playerAimingAtMe) {
              this.dodgeTimer = 0.65;
              this.dodgeCooldown = 2.2;
            }
          }
          const rightX = Math.cos(this.yaw);
          const rightZ = -Math.sin(this.yaw);
          const strafeMult = this.dodgeTimer > 0 ? this.sprintMult * 0.95 : 0.65;
          const step = this.speed * strafeMult * this.strafeDir * dt;
          this.resolveGroundedMove(physics, rightX * step, rightZ * step);

          if (distToPlayer > 14.5 && !this.keepElevated) {
            _desired.copy(focusPos);
            moveSpeed = this.speed * this.sprintMult * 0.9;
          }
        } else if (this.kind === 'breacher' && distToPlayer > 7.0 && canSee && !this.keepElevated) {
          _desired.copy(focusPos);
          moveSpeed = this.speed * this.sprintMult;
        } else if (isHeavyKind && distToPlayer > 9.5 && canSee && !this.keepElevated) {
          _desired.copy(focusPos);
          moveSpeed = this.speed * 0.78;
        }

        this.attackCooldown -= dt;
        if (canSee && this.spawnGraceTimer <= 0) {
          if (this.kind === 'breacher') {
            if (this.telegraphTimer > 0) {
              this.telegraphTimer -= dt;
              if (this.rig.telegraphMat) {
                this.rig.telegraphMat.opacity = 0.55 + Math.sin(this.telegraphTimer * 40) * 0.3;
              }
              if (this.telegraphTimer <= 0) {
                if (this.rig.telegraphMat) this.rig.telegraphMat.opacity = 0;
                this.fireWeapon(_pEye, physics, audio, effects, focusHit);
                this.attackCooldown = 1.95;
              }
            } else if (this.attackCooldown <= 0 && distToPlayer < 14) {
              this.telegraphTimer = 0.6;
              audio.playEnemyAlert('breacher');
            }
          } else if (isHeavyKind) {
            if (this.telegraphTimer > 0) {
              this.telegraphTimer -= dt;
              if (this.rig.telegraphMat) {
                this.rig.telegraphMat.opacity = 0.5 + Math.sin(this.telegraphTimer * 36) * 0.25;
              }
              if (this.telegraphTimer <= 0) {
                if (this.rig.telegraphMat) this.rig.telegraphMat.opacity = 0;
                this.burstLeft = 4;
                this.burstTimer = 0.05;
                this.attackCooldown = 2.45;
              }
            } else if (this.burstLeft > 0) {
              this.burstTimer -= dt;
              if (this.burstTimer <= 0) {
                this.fireWeapon(_pEye, physics, audio, effects, focusHit);
                this.burstLeft--;
                this.burstTimer = 0.16;
              }
            } else if (this.attackCooldown <= 0) {
              this.telegraphTimer = 0.68;
              audio.playEnemyAlert('heavy');
            }
          } else if (isRifleKind) {
            if (this.burstLeft > 0) {
              this.burstTimer -= dt;
              if (this.burstTimer <= 0) {
                this.fireWeapon(_pEye, physics, audio, effects, focusHit);
                this.burstLeft--;
                this.burstTimer = 0.14;
              }
            } else if (this.attackCooldown <= 0) {
              this.burstLeft = 3;
              this.burstTimer = 0.07;
              this.attackCooldown = 1.85 + Math.random() * 0.55;
            }
          } else {
            if (this.attackCooldown <= 0) {
              this.fireWeapon(_pEye, physics, audio, effects, focusHit);
              this.attackCooldown = 1.38 + Math.random() * 0.45;
            }
          }
        } else {
          this.burstLeft = 0;
          if (this.rig.telegraphMat) {
            this.rig.telegraphMat.opacity = 0;
          }
          this.telegraphTimer = 0;
        }
      }
    }

    // Horizontal movement + full third-person skeletal run/walk animation
    if (moveSpeed > 0.01) {
      const dx = _desired.x - this.position.x;
      const dz = _desired.z - this.position.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.2) {
        const vx = (dx / len) * moveSpeed * dt;
        const vz = (dz / len) * moveSpeed * dt;
        this.resolveGroundedMove(physics, vx, vz);
        if (this.state !== 'attack') {
          const moveYaw = Math.atan2(-dx, -dz);
          this.yaw = this.lerpAngle(this.yaw, moveYaw, Math.min(1, dt * 6));
          this.group.rotation.y = this.yaw;
        }
      }
      const isSprinting = moveSpeed > this.speed * 1.15;
      this.animPhase += dt * moveSpeed * (isSprinting ? 3.4 : 3.0);
      const swing = Math.sin(this.animPhase);
      const liftL = Math.max(0, Math.cos(this.animPhase));
      const liftR = Math.max(0, -Math.cos(this.animPhase));
      const strideAmp = isSprinting ? 0.68 : 0.52;
      this.rig.legL.rotation.x = swing * strideAmp;
      this.rig.legR.rotation.x = -swing * strideAmp;
      this.rig.kneeL.rotation.x = liftL * (isSprinting ? 0.78 : 0.62);
      this.rig.kneeR.rotation.x = liftR * (isSprinting ? 0.78 : 0.62);
      this.rig.pelvis.position.y = 0.81 + Math.abs(Math.sin(this.animPhase)) * (isSprinting ? 0.048 : 0.032);
      this.rig.spine.rotation.y = -swing * (isSprinting ? 0.11 : 0.07);
      this.rig.weaponPivot.rotation.z = swing * 0.032;
      if (this.flinchTimer <= 0 && this.meleeWindupTimer <= 0) {
        this.rig.spine.rotation.x = THREE.MathUtils.damp(this.rig.spine.rotation.x, isSprinting ? 0.16 : 0.07, 8, dt);
      }
    } else {
      this.animPhase += dt * 1.9;
      this.rig.legL.rotation.x *= 0.84;
      this.rig.legR.rotation.x *= 0.84;
      this.rig.kneeL.rotation.x *= 0.84;
      this.rig.kneeR.rotation.x *= 0.84;
      this.rig.pelvis.position.y = 0.81 + Math.sin(this.animPhase) * 0.012;
      this.rig.spine.rotation.y = THREE.MathUtils.damp(this.rig.spine.rotation.y, 0, 8, dt);
      this.rig.weaponPivot.rotation.z = Math.sin(this.animPhase) * 0.014;
      if (this.flinchTimer <= 0 && this.meleeWindupTimer <= 0) {
        this.rig.spine.rotation.x = THREE.MathUtils.damp(this.rig.spine.rotation.x, 0, 8, dt);
      }
    }

    const headPitch = this.state === 'attack' ? Math.max(-0.25, Math.min(0.25, (this.position.y - playerPos.y) * 0.06)) : 0;
    this.rig.headPivot.rotation.x = THREE.MathUtils.damp(this.rig.headPivot.rotation.x, headPitch, 8, dt);
    if (this.isZombie) {
      const twitch = Math.sin(this.animPhase * 1.45) * 0.16 + Math.sin(this.animPhase * 3.1) * 0.07;
      this.rig.headPivot.rotation.z = twitch;
      if (this.flinchTimer <= 0 && this.meleeWindupTimer <= 0) {
        this.rig.spine.rotation.x = Math.max(this.rig.spine.rotation.x, 0.14);
      }
    }

    if (this.position.y < -4) {
      this.position.y = this.spawnY;
      this.vy = 0;
    }

    this.group.position.copy(this.position);
  }

  private fireSpitBolt(
    playerEye: THREE.Vector3,
    physics: PhysicsWorld,
    audio: AudioEngine,
    effects: EffectsPool,
    onHitPlayer: (damage: number) => void,
    yawJitter: number
  ): void {
    this.rig.muzzlePoint.getWorldPosition(_mWorld);
    if (!physics.hasLineOfSight(_mWorld, playerEye)) return;

    this.rig.muzzleFlash.visible = true;
    this.flashTimer = 0.09;
    const dist = _mWorld.distanceTo(playerEye);
    const vol = Math.max(0.25, Math.min(1, 1 - dist / 40));
    audio.playImpact('drywall');
    effects.triggerMuzzleFlash(_mWorld, 4.2, 2);

    _dir.subVectors(playerEye, _mWorld).normalize();
    _spread
      .set(
        _dir.x + yawJitter + (Math.random() - 0.5) * 0.05,
        _dir.y + (Math.random() - 0.5) * 0.035,
        _dir.z - yawJitter + (Math.random() - 0.5) * 0.05
      )
      .normalize();

    const tracerColor = this.kind === 'boss_goliath' || this.kind === 'boss_tyrant' ? '#ff4a28' : '#6bff58';
    const worldHit = physics.raycastWorldOnly(_mWorld, _spread, Math.min(dist + 2, 34));
    if (worldHit && worldHit.t < dist - 0.15) {
      effects.spawnTracer(_mWorld, worldHit.point, tracerColor);
      effects.spawnImpact(worldHit.point, worldHit.normal, worldHit.box.surface, true);
      return;
    }

    _end.copy(_mWorld).addScaledVector(_spread, Math.min(dist + 1.5, 28));
    effects.spawnTracer(_mWorld, _end, tracerColor);

    const hitChance = Math.max(0.25, (this.isBoss ? 0.68 : 0.58) - dist * 0.018);
    if (Math.random() < hitChance) {
      onHitPlayer(Math.round(this.damage * (this.kind === 'boss_brood' ? 0.62 : 0.88)) * (vol > 0 ? 1 : 1));
    }
  }

  private fireWeapon(
    playerEye: THREE.Vector3,
    physics: PhysicsWorld,
    audio: AudioEngine,
    effects: EffectsPool,
    onHitPlayer: (damage: number) => void
  ): void {
    this.rig.muzzlePoint.getWorldPosition(_mWorld);

    if (!physics.hasLineOfSight(_mWorld, playerEye)) {
      this.burstLeft = 0;
      this.cachedCanSee = false;
      this.losTimer = 0.15;
      return;
    }

    this.rig.muzzleFlash.visible = true;
    this.rig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    this.flashTimer = 0.06;
    this.recoilKick = 1.0;

    const dist = _mWorld.distanceTo(playerEye);
    const vol = Math.max(0.2, Math.min(1, 1 - dist / 44));
    if (this.kind === 'breacher') audio.playShotgun(vol * 0.72);
    else if (this.kind === 'heavy') audio.playLmg(vol * 0.78);
    else if (this.kind === 'rifleman') audio.playRifle(vol * 0.72);
    else audio.playPistol(vol * 0.62);

    effects.triggerMuzzleFlash(_mWorld, this.kind === 'heavy' ? 6.5 : 5.5, 2);

    _dir.subVectors(playerEye, _mWorld).normalize();
    const spread = this.kind === 'breacher' ? 0.1 : this.kind === 'heavy' ? 0.095 : this.kind === 'rifleman' ? 0.088 : 0.115;
    _spread
      .set(
        _dir.x + (Math.random() - 0.5) * spread,
        _dir.y + (Math.random() - 0.5) * spread * 0.6,
        _dir.z + (Math.random() - 0.5) * spread
      )
      .normalize();

    const worldHit = physics.raycastWorldOnly(_mWorld, _spread, Math.min(dist + 2, 42));
    if (worldHit && !worldHit.box.penetrable && worldHit.t < dist - 0.12) {
      effects.spawnTracer(_mWorld, worldHit.point, this.kind === 'heavy' ? '#ff9234' : '#ffae55');
      effects.spawnImpact(worldHit.point, worldHit.normal, worldHit.box.surface, true);
      return;
    }

    _end.copy(_mWorld).addScaledVector(_spread, Math.min(dist + 2, 26));
    effects.spawnTracer(_mWorld, _end, this.kind === 'heavy' ? '#ff9234' : '#ffae55');

    const hitChance =
      this.kind === 'breacher'
        ? Math.max(0.25, 0.78 - dist * 0.04)
        : this.kind === 'heavy'
        ? Math.max(0.24, 0.62 - dist * 0.022)
        : Math.max(0.2, 0.58 - dist * 0.022);

    if (Math.random() < hitChance) {
      const dmgFalloff = this.kind === 'breacher' ? Math.max(0.4, 1 - dist * 0.045) : 1.0;
      onHitPlayer(Math.round(this.damage * dmgFalloff));
    }
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }
}
