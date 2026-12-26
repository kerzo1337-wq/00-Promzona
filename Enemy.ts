import * as THREE from 'three';
import { EnemyHitboxTarget, PhysicsWorld } from '../core/Physics';
import { AudioEngine } from '../core/AudioEngine';
import { EffectsPool } from '../rendering/EffectsPool';
import { EnemySpawnDef } from '../world/levels/types';

export type EnemyState = 'patrol' | 'alert' | 'attack' | 'stunned' | 'dead';

export class EnemyEntity implements EnemyHitboxTarget {
  public readonly id: string;
  public readonly kind: 'guard' | 'breacher' | 'rifleman';
  public readonly wave: 'initial' | 'breaker_reinforce';
  public alive = true;
  public active = true;
  public hp: number;
  public readonly maxHp: number;

  public readonly position = new THREE.Vector3();
  public yaw = 0;
  public readonly radius = 0.36;
  public readonly bodyHeight = 1.66;
  public readonly headY = 1.56;
  public readonly headRadius = 0.22;

  public readonly group = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private legL!: THREE.Mesh;
  private legR!: THREE.Mesh;
  private muzzlePoint = new THREE.Object3D();
  private muzzleFlash!: THREE.Mesh;
  private eyeGlowMat!: THREE.MeshBasicMaterial;
  private coneMesh?: THREE.Mesh;
  private telegraphMat?: THREE.MeshBasicMaterial;
  private coatMat: THREE.MeshStandardMaterial;

  private state: EnemyState = 'patrol';
  private patrol: Array<{ x: number; z: number }>;
  private patrolIdx = 0;
  private lastKnownPlayer = new THREE.Vector3();
  private hasLastKnown = false;

  private attackCooldown = 0.8;
  private telegraphTimer = 0;
  private burstLeft = 0;
  private burstTimer = 0;
  private stunTimer = 0;
  private flinchTimer = 0;
  private flashTimer = 0;
  private strafeDir = 1;
  private strafeTimer = 1.5;
  private animPhase = Math.random() * 6.28;
  private deathProgress = 0;

  private speed: number;
  private sightRange: number;
  private damage: number;
  private fallDir = 1;

  constructor(def: EnemySpawnDef, scene: THREE.Scene) {
    this.id = def.id;
    this.kind = def.kind;
    this.wave = def.wave ?? 'initial';
    this.position.set(def.x, def.y, def.z);
    this.yaw = def.yaw;
    this.patrol = def.patrol ?? [{ x: def.x, z: def.z }];
    this.strafeDir = Math.random() > 0.5 ? 1 : -1;

    if (def.kind === 'breacher') {
      this.maxHp = 135;
      this.speed = 2.65;
      this.sightRange = 17;
      this.damage = 22;
      this.coatMat = new THREE.MeshStandardMaterial({ color: '#3b372c', roughness: 0.86, metalness: 0.12 });
    } else if (def.kind === 'rifleman') {
      this.maxHp = 95;
      this.speed = 3.2;
      this.sightRange = 24;
      this.damage = 9;
      this.coatMat = new THREE.MeshStandardMaterial({ color: '#2b353e', roughness: 0.82, metalness: 0.18 });
    } else {
      this.maxHp = 68;
      this.speed = 2.85;
      this.sightRange = 19;
      this.damage = 11;
      this.coatMat = new THREE.MeshStandardMaterial({ color: '#292c30', roughness: 0.88, metalness: 0.08 });
    }
    this.hp = this.maxHp;

    this.buildMesh();
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    scene.add(this.group);

    if (this.wave === 'breaker_reinforce') {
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
  }

  private buildMesh(): void {
    this.group.add(this.bodyPivot);

    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.65, metalness: 0.25 });
    const vestMat = new THREE.MeshStandardMaterial({ color: '#1f2321', roughness: 0.78, metalness: 0.25 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#3a4046', roughness: 0.35, metalness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#7a6354', roughness: 0.85 });

    // Legs
    const legGeo = new THREE.BoxGeometry(0.18, 0.74, 0.2);
    this.legL = new THREE.Mesh(legGeo, pantsMat);
    this.legL.position.set(-0.12, 0.42, 0);
    this.legR = new THREE.Mesh(legGeo, pantsMat);
    this.legR.position.set(0.12, 0.42, 0);
    this.bodyPivot.add(this.legL, this.legR);

    const bootGeo = new THREE.BoxGeometry(0.19, 0.14, 0.28);
    const bootL = new THREE.Mesh(bootGeo, bootMat);
    bootL.position.set(0, -0.34, -0.04);
    const bootR = bootL.clone();
    this.legL.add(bootL);
    this.legR.add(bootR);

    // Torso / winter jacket + plate carrier
    const bulk = this.kind === 'breacher' ? 1.18 : 1.0;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46 * bulk, 0.62, 0.28 * bulk), this.coatMat);
    torso.position.set(0, 1.08, 0);
    this.bodyPivot.add(torso);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.49 * bulk, 0.4, 0.32 * bulk), vestMat);
    vest.position.set(0, 1.12, 0);
    this.bodyPivot.add(vest);

    // Shoulders
    const shGeo = new THREE.BoxGeometry(0.62 * bulk, 0.16, 0.24 * bulk);
    const shoulders = new THREE.Mesh(shGeo, this.coatMat);
    shoulders.position.set(0, 1.32, 0);
    this.bodyPivot.add(shoulders);

    // Head + balaclava/helmet/mask
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.25), skinMat);
    head.position.set(0, 1.54, 0);
    this.bodyPivot.add(head);

    const maskColor = this.kind === 'breacher' ? '#24221e' : '#181a1e';
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.27), new THREE.MeshStandardMaterial({ color: maskColor, roughness: 0.78 }));
    mask.position.set(0, 1.51, -0.01);
    this.bodyPivot.add(mask);

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.29), metalMat);
    helmet.position.set(0, 1.65, 0);
    this.bodyPivot.add(helmet);

    // Readable glowing headlamp / optic slit so silhouettes pop in wet dark corridors
    const glowColor = this.kind === 'breacher' ? '#ff4433' : this.kind === 'rifleman' ? '#ffaa44' : '#d8ebff';
    this.eyeGlowMat = new THREE.MeshBasicMaterial({ color: glowColor });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(this.kind === 'breacher' ? 0.16 : 0.08, 0.055, 0.04), this.eyeGlowMat);
    lamp.position.set(0, 1.64, -0.155);
    this.bodyPivot.add(lamp);

    // Soft atmospheric headlamp beam cone (fades out cleanly at edges and tip)
    if (this.kind === 'guard') {
      const coneGeo = new THREE.ConeGeometry(0.95, 4.4, 16, 1, true);
      coneGeo.translate(0, -2.2, 0);
      coneGeo.rotateX(Math.PI / 2);
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      const g = ctx.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, 'rgba(185,215,245,0.42)');
      g.addColorStop(0.35, 'rgba(170,205,240,0.16)');
      g.addColorStop(1, 'rgba(170,205,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 64);
      const beamTex = new THREE.CanvasTexture(c);
      const coneMat = new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      this.coneMesh = new THREE.Mesh(coneGeo, coneMat);
      this.coneMesh.position.set(0, 1.62, -0.22);
      this.bodyPivot.add(this.coneMesh);
    }

    // Arms & weapon pointing forward (-Z)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.42), this.coatMat);
    arm.position.set(0.24 * bulk, 1.18, -0.2);
    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.085, this.kind === 'guard' ? 0.28 : 0.62),
      metalMat
    );
    gun.position.set(0.22 * bulk, 1.18, this.kind === 'guard' ? -0.44 : -0.56);
    this.bodyPivot.add(arm, gun);

    this.muzzlePoint.position.set(0.22 * bulk, 1.19, this.kind === 'guard' ? -0.58 : -0.88);
    this.bodyPivot.add(this.muzzlePoint);

    // Muzzle flash star
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#ffbb55',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.muzzleFlash = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), flashMat);
    this.muzzleFlash.position.copy(this.muzzlePoint.position);
    this.muzzleFlash.visible = false;
    this.bodyPivot.add(this.muzzleFlash);

    // Breacher red laser/telegraph beam before shotgun blast
    if (this.kind === 'breacher') {
      this.telegraphMat = new THREE.MeshBasicMaterial({
        color: '#ff2b22',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 7.5), this.telegraphMat);
      beam.position.set(0.22 * bulk, 1.19, -4.6);
      this.bodyPivot.add(beam);
    }
  }

  public hearNoise(pos: THREE.Vector3, radius: number): void {
    if (!this.alive || !this.active) return;
    if (this.position.distanceTo(pos) <= radius) {
      this.lastKnownPlayer.copy(pos);
      this.hasLastKnown = true;
      if (this.state === 'patrol') {
        this.state = 'alert';
      }
    }
  }

  public applyStun(duration: number, pushDir?: THREE.Vector3, physics?: PhysicsWorld): void {
    if (!this.alive || !this.active) return;
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.telegraphTimer = 0;
    this.burstLeft = 0;
    this.state = 'stunned';
    if (pushDir && physics) {
      physics.resolveMove(this.position, pushDir.x * 1.15, pushDir.z * 1.15, this.radius, this.bodyHeight);
      this.group.position.copy(this.position);
    }
  }

  public takeDamage(amount: number, fromPos: THREE.Vector3, audio: AudioEngine, isHeadshot: boolean): boolean {
    if (!this.alive || !this.active) return false;
    this.hp -= amount;
    this.flinchTimer = 0.14;
    this.lastKnownPlayer.copy(fromPos);
    this.hasLastKnown = true;
    audio.playFleshHit(isHeadshot);

    if (this.state === 'patrol') {
      this.state = 'attack';
      this.attackCooldown = 0.45;
    }

    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dead';
      this.fallDir = Math.random() > 0.5 ? 1 : -1;
      this.eyeGlowMat.color.set('#1a1a1a');
      if (this.coneMesh) this.coneMesh.visible = false;
      if (this.telegraphMat) this.telegraphMat.opacity = 0;
      this.muzzleFlash.visible = false;
      return true;
    }
    return false;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerFlashlightOn: boolean,
    physics: PhysicsWorld,
    audio: AudioEngine,
    effects: EffectsPool,
    onHitPlayer: (damage: number) => void
  ): void {
    if (!this.active) return;

    // Death collapse animation
    if (!this.alive) {
      if (this.deathProgress < 1) {
        this.deathProgress = Math.min(1, this.deathProgress + dt * 3.8);
        const ease = 1 - Math.pow(1 - this.deathProgress, 3);
        this.bodyPivot.rotation.x = -ease * (Math.PI * 0.48) * this.fallDir;
        this.bodyPivot.position.y = -ease * 0.12;
      }
      return;
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.muzzleFlash.visible = false;
    }
    if (this.flinchTimer > 0) {
      this.flinchTimer -= dt;
      this.coatMat.emissive.set('#4a1212');
      this.coatMat.emissiveIntensity = this.flinchTimer * 6;
    } else {
      this.coatMat.emissiveIntensity = 0;
    }

    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.bodyPivot.rotation.x = Math.sin(this.stunTimer * 18) * 0.22;
      if (this.telegraphMat) this.telegraphMat.opacity = 0;
      if (this.stunTimer <= 0) {
        this.bodyPivot.rotation.x = 0;
        this.state = 'attack';
        this.attackCooldown = 0.65;
      }
      return;
    }

    const eyePos = new THREE.Vector3(this.position.x, this.position.y + 1.48, this.position.z);
    const pEye = new THREE.Vector3(playerPos.x, playerPos.y + 1.38, playerPos.z);
    const distToPlayer = this.position.distanceTo(playerPos);
    const effectiveRange = this.sightRange + (playerFlashlightOn ? 4.0 : 0);

    let canSee = false;
    if (distToPlayer < effectiveRange) {
      canSee = physics.hasLineOfSight(eyePos, pEye);
    }

    if (canSee) {
      this.lastKnownPlayer.copy(playerPos);
      this.hasLastKnown = true;
      if (this.state === 'patrol' || this.state === 'alert') {
        this.state = 'attack';
        this.attackCooldown = this.kind === 'breacher' ? 0.8 : 0.65;
        audio.playEnemyAlert(this.kind);
      }
    }

    const desiredPos = new THREE.Vector3();
    let moveSpeed = 0;

    if (this.state === 'patrol') {
      const target = this.patrol[this.patrolIdx];
      desiredPos.set(target.x, this.position.y, target.z);
      const d = Math.hypot(target.x - this.position.x, target.z - this.position.z);
      if (d < 0.7) {
        this.patrolIdx = (this.patrolIdx + 1) % this.patrol.length;
      } else {
        moveSpeed = this.speed * 0.45;
      }
    } else if (this.state === 'alert') {
      if (this.hasLastKnown) {
        desiredPos.copy(this.lastKnownPlayer);
        if (this.position.distanceTo(this.lastKnownPlayer) > 2.2) {
          moveSpeed = this.speed * 0.82;
        } else {
          this.state = 'patrol';
        }
      }
    } else if (this.state === 'attack') {
      const targetYaw = Math.atan2(-(playerPos.x - this.position.x), -(playerPos.z - this.position.z));
      this.yaw = this.lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 8.0));
      this.group.rotation.y = this.yaw;

      // Tactical positioning
      if (!canSee && this.hasLastKnown) {
        desiredPos.copy(this.lastKnownPlayer);
        moveSpeed = this.speed * 0.88;
      } else if (this.kind === 'rifleman') {
        this.strafeTimer -= dt;
        if (this.strafeTimer <= 0) {
          this.strafeTimer = 1.2 + Math.random() * 1.4;
          this.strafeDir *= -1;
        }
        const rightX = Math.cos(this.yaw);
        const rightZ = -Math.sin(this.yaw);
        const step = this.speed * 0.56 * this.strafeDir * dt;
        physics.resolveMove(this.position, rightX * step, rightZ * step, this.radius, this.bodyHeight);
      } else if (this.kind === 'breacher' && distToPlayer > 7.5 && canSee) {
        desiredPos.copy(playerPos);
        moveSpeed = this.speed * 0.78;
      } else if (this.kind === 'guard' && distToPlayer > 11 && canSee) {
        desiredPos.copy(playerPos);
        moveSpeed = this.speed * 0.65;
      }

      // Firing logic with honest telegraphs
      this.attackCooldown -= dt;
      if (canSee) {
        if (this.kind === 'breacher') {
          if (this.telegraphTimer > 0) {
            this.telegraphTimer -= dt;
            if (this.telegraphMat) {
              this.telegraphMat.opacity = 0.55 + Math.sin(this.telegraphTimer * 40) * 0.3;
            }
            if (this.telegraphTimer <= 0) {
              if (this.telegraphMat) this.telegraphMat.opacity = 0;
              this.fireWeapon(pEye, audio, effects, onHitPlayer);
              this.attackCooldown = 1.95;
            }
          } else if (this.attackCooldown <= 0 && distToPlayer < 13.5) {
            this.telegraphTimer = 0.58; // honest reaction window!
            audio.playEnemyAlert('breacher');
          }
        } else if (this.kind === 'rifleman') {
          if (this.burstLeft > 0) {
            this.burstTimer -= dt;
            if (this.burstTimer <= 0) {
              this.fireWeapon(pEye, audio, effects, onHitPlayer);
              this.burstLeft--;
              this.burstTimer = 0.14;
            }
          } else if (this.attackCooldown <= 0) {
            this.burstLeft = 3;
            this.burstTimer = 0.05;
            this.attackCooldown = 1.85 + Math.random() * 0.6;
          }
        } else {
          if (this.attackCooldown <= 0) {
            this.fireWeapon(pEye, audio, effects, onHitPlayer);
            this.attackCooldown = 1.25 + Math.random() * 0.5;
          }
        }
      } else if (this.telegraphMat) {
        this.telegraphMat.opacity = 0;
        this.telegraphTimer = 0;
      }
    }

    if (moveSpeed > 0.01) {
      const dx = desiredPos.x - this.position.x;
      const dz = desiredPos.z - this.position.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.2) {
        const vx = (dx / len) * moveSpeed * dt;
        const vz = (dz / len) * moveSpeed * dt;
        physics.resolveMove(this.position, vx, vz, this.radius, this.bodyHeight);
        if (this.state !== 'attack') {
          const moveYaw = Math.atan2(-dx, -dz);
          this.yaw = this.lerpAngle(this.yaw, moveYaw, Math.min(1, dt * 6));
          this.group.rotation.y = this.yaw;
        }
      }
      this.animPhase += dt * moveSpeed * 3.0;
      this.legL.rotation.x = Math.sin(this.animPhase) * 0.45;
      this.legR.rotation.x = -Math.sin(this.animPhase) * 0.45;
    } else {
      this.legL.rotation.x *= 0.85;
      this.legR.rotation.x *= 0.85;
    }

    this.group.position.copy(this.position);
  }

  private fireWeapon(
    playerEye: THREE.Vector3,
    audio: AudioEngine,
    effects: EffectsPool,
    onHitPlayer: (damage: number) => void
  ): void {
    const mWorld = new THREE.Vector3();
    this.muzzlePoint.getWorldPosition(mWorld);
    this.muzzleFlash.visible = true;
    this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    this.flashTimer = 0.06;

    const dist = mWorld.distanceTo(playerEye);
    const vol = Math.max(0.2, Math.min(1, 1 - dist / 42));
    if (this.kind === 'breacher') audio.playShotgun(vol * 0.72);
    else if (this.kind === 'rifleman') audio.playRifle(vol * 0.72);
    else audio.playPistol(vol * 0.62);

    effects.triggerMuzzleFlash(mWorld, 5.5, 2);

    // Distance & spread based fair accuracy
    const dir = playerEye.clone().sub(mWorld).normalize();
    const spread = this.kind === 'breacher' ? 0.1 : this.kind === 'rifleman' ? 0.085 : 0.11;
    const targetEnd = mWorld
      .clone()
      .addScaledVector(
        dir
          .clone()
          .add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread * 0.6, (Math.random() - 0.5) * spread))
          .normalize(),
        Math.min(dist + 2, 26)
      );
    effects.spawnTracer(mWorld, targetEnd, '#ffae55');

    const hitChance =
      this.kind === 'breacher'
        ? Math.max(0.28, 0.86 - dist * 0.04)
        : Math.max(0.22, 0.68 - dist * 0.02);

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
