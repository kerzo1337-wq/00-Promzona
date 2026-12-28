import * as THREE from 'three';
import { PhysicsWorld, WorldBox } from '../core/Physics';
import { PBRMaterialSet } from '../rendering/TextureGen';
import { BarrelDef, InteractableDef, PropInstanceDef } from './types';

export interface ExplosiveBarrelObject {
  def: BarrelDef;
  mesh: THREE.Group;
  collider: WorldBox;
  exploded: boolean;
  hp: number;
  fuseTimer: number; // > 0 when triggered via chain reaction
}

/**
 * Reusable detailed procedural prop kit for all 10 Promzona maps.
 * Tracks every created geometry/material/texture so switching maps frees memory cleanly.
 * Shared PBRMaterialSet instances are never disposed here.
 */
export class PropKit {
  private mats: PBRMaterialSet;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(mats: PBRMaterialSet) {
    this.mats = mats;
  }

  private track<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  private boxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
    return this.track(new THREE.BoxGeometry(w, h, d));
  }

  private cylGeo(rt: number, rb: number, h: number, seg = 12, open = false): THREE.CylinderGeometry {
    return this.track(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
  }

  private stdMat(color: string, roughness = 0.72, metalness = 0.2, extra: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
    return this.track(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));
  }

  public addProp(
    def: PropInstanceDef,
    parent: THREE.Group,
    physics: PhysicsWorld
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(def.x, def.y, def.z);
    if (def.rotationY) g.rotation.y = def.rotationY;
    const s = def.scale ?? 1;
    if (s !== 1) g.scale.setScalar(s);

    const collide = def.collide !== false;
    const addCol = (hw: number, hh: number, hd: number, surface: import('../core/Physics').SurfaceType = 'metal', pen = false) => {
      if (!collide) return;
      const rot = def.rotationY ?? 0;
      const c = Math.abs(Math.cos(rot));
      const sn = Math.abs(Math.sin(rot));
      const ex = (hw * c + hd * sn) * s;
      const ez = (hw * sn + hd * c) * s;
      physics.addBox({
        minX: def.x - ex,
        maxX: def.x + ex,
        minY: def.y,
        maxY: def.y + hh * 2 * s,
        minZ: def.z - ez,
        maxZ: def.z + ez,
        surface,
        penetrable: pen,
        penetrationFactor: 0.65,
        blocksMovement: true,
        blocksSight: hh > 0.7,
      });
    };

    switch (def.kind) {
      case 'concrete_fence': {
        const len = def.length ?? 6;
        const h = def.height ?? 2.8;
        const slab = new THREE.Mesh(this.boxGeo(len, h, 0.26), this.mats.concrete);
        slab.position.y = h * 0.5;
        slab.castShadow = true;
        slab.receiveShadow = true;
        g.add(slab);
        // Posts & top barbed-wire brackets
        const wireMat = this.stdMat('#4a5056', 0.5, 0.85);
        for (let px = -len * 0.5 + 0.15; px <= len * 0.5; px += 3) {
          const post = new THREE.Mesh(this.boxGeo(0.28, h + 0.45, 0.36), this.mats.concrete);
          post.position.set(px, (h + 0.45) * 0.5, 0);
          g.add(post);
          const arm = new THREE.Mesh(this.boxGeo(0.06, 0.55, 0.06), wireMat);
          arm.position.set(px, h + 0.35, 0.18);
          arm.rotation.x = 0.5;
          g.add(arm);
        }
        for (let strand = 0; strand < 2; strand++) {
          const wire = new THREE.Mesh(this.boxGeo(len, 0.025, 0.025), wireMat);
          wire.position.set(0, h + 0.24 + strand * 0.22, 0.22 + strand * 0.1);
          g.add(wire);
        }
        addCol(len * 0.5, h * 0.5, 0.18, 'concrete');
        break;
      }

      case 'fbs_block': {
        const len = def.length ?? 2.4;
        const h = def.height ?? 0.9;
        const block = new THREE.Mesh(this.boxGeo(len, h, 0.62), this.mats.concrete);
        block.position.y = h * 0.5;
        block.castShadow = true;
        block.receiveShadow = true;
        g.add(block);
        // Hazard end stripe
        const stripe = new THREE.Mesh(this.boxGeo(len * 0.96, 0.18, 0.64), this.mats.hazard);
        stripe.position.y = h * 0.72;
        g.add(stripe);
        // Lifting rebar loops
        const loopMat = this.stdMat('#3c3e40', 0.6, 0.8);
        for (const lx of [-len * 0.3, len * 0.3]) {
          const loop = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.08, 0.02, 6, 10, Math.PI)), loopMat);
          loop.position.set(lx, h, 0);
          g.add(loop);
        }
        addCol(len * 0.5, h * 0.5, 0.32, 'concrete');
        break;
      }

      case 'watchtower': {
        // Steel legs, elevated cabin deck, railings, roof
        const deckH = def.height ?? 3.6;
        const legMat = this.mats.metal_rust;
        for (const [lx, lz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
          const leg = new THREE.Mesh(this.boxGeo(0.22, deckH, 0.22), legMat);
          leg.position.set(lx, deckH * 0.5, lz);
          leg.castShadow = true;
          g.add(leg);
        }
        // Cross braces
        for (let side = 0; side < 4; side++) {
          const b = new THREE.Mesh(this.boxGeo(3.2, 0.1, 0.08), legMat);
          b.position.set(side < 2 ? 0 : side === 2 ? -1.6 : 1.6, deckH * 0.5, side < 2 ? (side === 0 ? -1.6 : 1.6) : 0);
          if (side >= 2) b.rotation.y = Math.PI * 0.5;
          b.rotation.z = 0.55;
          g.add(b);
        }
        const deck = new THREE.Mesh(this.boxGeo(3.8, 0.24, 3.8), this.mats.metal_dark);
        deck.position.y = deckH;
        deck.castShadow = true;
        deck.receiveShadow = true;
        g.add(deck);
        // Waist-high parapet rails
        const railPositions: Array<[number, number, number, number]> = [
          [0, 1.9, 3.8, 0.12], [0, -1.9, 3.8, 0.12],
          [1.9, 0, 0.12, 3.8], [-1.9, 0, 0.12, 3.8],
        ];
        for (const [rx, rz, rw, rd] of railPositions) {
          if (rz > 1.0 && Math.abs(rx) < 0.1) continue; // front stair entry opening
          const r = new THREE.Mesh(this.boxGeo(rw, 1.0, rd), this.mats.container_olive);
          r.position.set(rx, deckH + 0.55, rz);
          g.add(r);
        }
        // Roof & 4 corner posts
        for (const [lx, lz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
          const p = new THREE.Mesh(this.boxGeo(0.14, 2.5, 0.14), this.mats.metal_dark);
          p.position.set(lx, deckH + 1.25, lz);
          g.add(p);
        }
        const roof = new THREE.Mesh(this.boxGeo(4.3, 0.18, 4.3), this.mats.metal_rust);
        roof.position.y = deckH + 2.55;
        roof.castShadow = true;
        g.add(roof);
        break;
      }

      case 'electrical_panel': {
        const body = new THREE.Mesh(this.boxGeo(0.85, 1.65, 0.42), this.stdMat('#4a5658', 0.55, 0.65));
        body.position.y = 0.825;
        body.castShadow = true;
        g.add(body);
        const warning = new THREE.Mesh(this.boxGeo(0.45, 0.18, 0.02), this.mats.hazard);
        warning.position.set(0, 1.38, 0.22);
        const meter = new THREE.Mesh(this.boxGeo(0.24, 0.16, 0.04), this.stdMat('#c8d4dc', 0.3, 0.2, { emissive: '#224433', emissiveIntensity: 0.4 }));
        meter.position.set(-0.14, 1.12, 0.21);
        const led = new THREE.Mesh(this.boxGeo(0.06, 0.06, 0.03), this.track(new THREE.MeshBasicMaterial({ color: '#ff5533' })));
        led.position.set(0.22, 1.12, 0.22);
        g.add(warning, meter, led);
        addCol(0.44, 0.84, 0.22, 'metal');
        break;
      }

      case 'office_desk': {
        const top = new THREE.Mesh(this.boxGeo(1.75, 0.07, 0.82), this.mats.wood);
        top.position.y = 0.76;
        top.castShadow = true;
        top.receiveShadow = true;
        const sideL = new THREE.Mesh(this.boxGeo(0.38, 0.74, 0.74), this.stdMat('#3b4046', 0.75, 0.4));
        sideL.position.set(-0.66, 0.37, 0);
        const sideR = new THREE.Mesh(this.boxGeo(0.06, 0.74, 0.74), this.stdMat('#3b4046', 0.75, 0.4));
        sideR.position.set(0.8, 0.37, 0);
        // Monitor + papers
        const mon = new THREE.Mesh(this.boxGeo(0.52, 0.34, 0.04), this.stdMat('#1e242b', 0.5, 0.4));
        mon.position.set(-0.15, 1.04, -0.18);
        const stand = new THREE.Mesh(this.boxGeo(0.14, 0.14, 0.12), this.stdMat('#22272c', 0.6, 0.5));
        stand.position.set(-0.15, 0.84, -0.2);
        const paper = new THREE.Mesh(this.boxGeo(0.26, 0.015, 0.34), this.stdMat('#d2cec2', 0.9, 0.0));
        paper.position.set(0.42, 0.805, 0.08);
        paper.rotation.y = 0.22;
        g.add(top, sideL, sideR, mon, stand, paper);
        addCol(0.88, 0.4, 0.42, 'wood', true);
        break;
      }

      case 'office_chair': {
        const seatMat = this.stdMat('#2b3036', 0.85, 0.1);
        const seat = new THREE.Mesh(this.boxGeo(0.48, 0.08, 0.48), seatMat);
        seat.position.y = 0.48;
        const back = new THREE.Mesh(this.boxGeo(0.46, 0.52, 0.07), seatMat);
        back.position.set(0, 0.76, -0.21);
        const pole = new THREE.Mesh(this.cylGeo(0.035, 0.035, 0.42, 8), this.mats.metal_dark);
        pole.position.y = 0.24;
        const base = new THREE.Mesh(this.cylGeo(0.28, 0.28, 0.04, 5), this.mats.metal_dark);
        base.position.y = 0.04;
        g.add(seat, back, pole, base);
        break;
      }

      case 'filing_cabinet': {
        const cab = new THREE.Mesh(this.boxGeo(0.62, 1.48, 0.54), this.stdMat(def.color ?? '#4b555c', 0.58, 0.55));
        cab.position.y = 0.74;
        cab.castShadow = true;
        g.add(cab);
        const handleMat = this.mats.metal_dark;
        for (let i = 0; i < 4; i++) {
          const seam = new THREE.Mesh(this.boxGeo(0.56, 0.015, 0.02), handleMat);
          seam.position.set(0, 0.22 + i * 0.34, 0.275);
          const hnd = new THREE.Mesh(this.boxGeo(0.14, 0.03, 0.04), this.stdMat('#8b959e', 0.35, 0.85));
          hnd.position.set(0, 0.36 + i * 0.34, 0.28);
          g.add(seam, hnd);
        }
        addCol(0.32, 0.74, 0.28, 'metal');
        break;
      }

      case 'blinds_partition': {
        const len = def.length ?? 4.0;
        const frame = new THREE.Mesh(this.boxGeo(len, 1.15, 0.14), this.mats.drywall);
        frame.position.y = 0.575;
        const top = new THREE.Mesh(this.boxGeo(len, 0.45, 0.14), this.mats.drywall);
        top.position.y = 2.65;
        const pane = new THREE.Mesh(this.boxGeo(len - 0.1, 1.28, 0.04), this.mats.glass);
        pane.position.y = 1.79;
        g.add(frame, top, pane);
        const blindMat = this.stdMat('#b8bec4', 0.7, 0.2);
        for (let y = 1.28; y < 2.38; y += 0.18) {
          const slat = new THREE.Mesh(this.boxGeo(len - 0.16, 0.03, 0.06), blindMat);
          slat.position.set(0, y, 0.04);
          slat.rotation.x = 0.35;
          g.add(slat);
        }
        addCol(len * 0.5, 0.58, 0.09, 'drywall', true);
        break;
      }

      case 'server_rack': {
        const body = new THREE.Mesh(this.boxGeo(0.95, 2.25, 0.82), this.stdMat('#1e242c', 0.45, 0.72));
        body.position.y = 1.125;
        body.castShadow = true;
        g.add(body);
        const ledColors = ['#44ff88', '#42a5f5', '#f5a623', '#44ff88'];
        for (let i = 0; i < 6; i++) {
          const slot = new THREE.Mesh(this.boxGeo(0.8, 0.22, 0.03), this.stdMat('#12161c', 0.4, 0.8));
          slot.position.set(0, 0.4 + i * 0.32, 0.415);
          const led = new THREE.Mesh(
            this.boxGeo(0.06, 0.035, 0.02),
            this.track(new THREE.MeshBasicMaterial({ color: ledColors[i % ledColors.length] }))
          );
          led.position.set(-0.28 + (i % 2) * 0.09, 0.4 + i * 0.32, 0.435);
          g.add(slot, led);
        }
        addCol(0.49, 1.12, 0.42, 'metal');
        break;
      }

      case 'steel_shelf': {
        const len = def.length ?? 3.0;
        const h = def.height ?? 2.3;
        const frameMat = this.stdMat(def.color ?? '#445058', 0.6, 0.72);
        const boxMat = this.stdMat('#8b7a5d', 0.9, 0.05);
        for (const [px, pz] of [[-len * 0.48, -0.35], [len * 0.48, -0.35], [-len * 0.48, 0.35], [len * 0.48, 0.35]]) {
          const post = new THREE.Mesh(this.boxGeo(0.07, h, 0.07), frameMat);
          post.position.set(px, h * 0.5, pz);
          post.castShadow = true;
          g.add(post);
        }
        for (let lv = 0; lv < 4; lv++) {
          const y = 0.22 + lv * (h * 0.28);
          const deck = new THREE.Mesh(this.boxGeo(len, 0.05, 0.76), frameMat);
          deck.position.y = y;
          g.add(deck);
          if (lv < 3) {
            for (let b = 0; b < 3; b++) {
              const bx = -len * 0.32 + b * (len * 0.31) + ((lv + b) % 2) * 0.06;
              const bw = 0.42 + ((lv * 3 + b) % 3) * 0.12;
              const bh = 0.28 + ((lv + b * 2) % 2) * 0.14;
              const folderBox = new THREE.Mesh(this.boxGeo(bw, bh, 0.46), boxMat);
              folderBox.position.set(bx, y + bh * 0.5 + 0.025, 0);
              g.add(folderBox);
            }
          }
        }
        addCol(len * 0.5, h * 0.5, 0.4, 'metal', false);
        break;
      }

      case 'vent_duct': {
        const len = def.length ?? 6;
        const duct = new THREE.Mesh(this.boxGeo(len, 0.68, 0.85), this.stdMat('#5d6870', 0.48, 0.78));
        duct.position.y = 0;
        g.add(duct);
        for (let x = -len * 0.4; x <= len * 0.4; x += 2) {
          const rib = new THREE.Mesh(this.boxGeo(0.08, 0.76, 0.94), this.mats.metal_dark);
          rib.position.x = x;
          g.add(rib);
        }
        break;
      }

      case 'pipe_run': {
        const len = def.length ?? 8;
        const r = def.scale ? 0.32 : 0.26;
        const pMat = this.stdMat(def.color ?? '#584e42', 0.55, 0.72);
        const pipe = new THREE.Mesh(this.cylGeo(r, r, len, 12), pMat);
        pipe.rotation.z = Math.PI * 0.5;
        pipe.position.y = r + 0.1;
        g.add(pipe);
        for (let x = -len * 0.4; x <= len * 0.4; x += 2.6) {
          const flange = new THREE.Mesh(this.cylGeo(r * 1.28, r * 1.28, 0.14, 12), this.mats.metal_dark);
          flange.rotation.z = Math.PI * 0.5;
          flange.position.set(x, r + 0.1, 0);
          g.add(flange);
        }
        break;
      }

      case 'fuel_tank': {
        const r = 2.6;
        const len = def.length ?? 8.5;
        const tankMat = this.stdMat(def.color ?? '#b8b4aa', 0.62, 0.45);
        const body = new THREE.Mesh(this.cylGeo(r, r, len, 20), tankMat);
        body.rotation.z = Math.PI * 0.5;
        body.position.y = r + 1.05;
        body.castShadow = true;
        body.receiveShadow = true;
        g.add(body);
        // End caps & support cradles
        for (const ex of [-len * 0.5, len * 0.5]) {
          const cap = new THREE.Mesh(this.track(new THREE.SphereGeometry(r, 16, 12)), tankMat);
          cap.scale.set(0.45, 1, 1);
          cap.position.set(ex, r + 1.05, 0);
          g.add(cap);
        }
        for (const sx of [-len * 0.3, len * 0.3]) {
          const cradle = new THREE.Mesh(this.boxGeo(0.75, 1.5, r * 1.6), this.mats.concrete);
          cradle.position.set(sx, 0.75, 0);
          g.add(cradle);
        }
        // Hazard band & top catwalk rail
        const band = new THREE.Mesh(this.cylGeo(r + 0.03, r + 0.03, 0.7, 20, true), this.stdMat('#b0352a', 0.65, 0.3));
        band.rotation.z = Math.PI * 0.5;
        band.position.set(0, r + 1.05, 0);
        g.add(band);
        addCol(len * 0.5, r * 0.9 + 0.5, r * 0.9, 'metal');
        break;
      }

      case 'railcar': {
        // Hollow walkable freight railcar with open side doors!
        const len = def.length ?? 11.5;
        const w = 3.0;
        const deckY = 0.85;
        const bodyH = 2.9;
        const carMat = this.stdMat(def.color ?? '#5a3a30', 0.75, 0.35);

        // Undercarriage & steel wheels
        const chassis = new THREE.Mesh(this.boxGeo(len, 0.3, w + 0.1), this.mats.metal_dark);
        chassis.position.y = deckY - 0.15;
        g.add(chassis);
        for (const wx of [-len * 0.36, -len * 0.24, len * 0.24, len * 0.36]) {
          for (const wz of [-1.05, 1.05]) {
            const wheel = new THREE.Mesh(this.cylGeo(0.42, 0.42, 0.16, 12), this.mats.metal_rust);
            wheel.rotation.x = Math.PI * 0.5;
            wheel.position.set(wx, 0.42, wz);
            g.add(wheel);
          }
        }
        // Floor plank inside
        const floor = new THREE.Mesh(this.boxGeo(len, 0.12, w), this.mats.wood);
        floor.position.y = deckY;
        floor.receiveShadow = true;
        g.add(floor);
        // Roof
        const roof = new THREE.Mesh(this.boxGeo(len + 0.1, 0.18, w + 0.1), this.mats.metal_rust);
        roof.position.y = deckY + bodyH;
        roof.castShadow = true;
        g.add(roof);
        // End walls
        for (const ex of [-len * 0.5 + 0.1, len * 0.5 - 0.1]) {
          const endW = new THREE.Mesh(this.boxGeo(0.2, bodyH, w), carMat);
          endW.position.set(ex, deckY + bodyH * 0.5, 0);
          endW.castShadow = true;
          g.add(endW);
        }
        // Side walls with 2.6m open walk-through doorways in center
        for (const side of [-1, 1]) {
          const zW = side * (w * 0.5 - 0.1);
          const wingLen = (len - 2.8) * 0.5;
          for (const sign of [-1, 1]) {
            const wing = new THREE.Mesh(this.boxGeo(wingLen, bodyH, 0.2), carMat);
            wing.position.set(sign * (1.4 + wingLen * 0.5), deckY + bodyH * 0.5, zW);
            wing.castShadow = true;
            g.add(wing);
          }
        }
        if (def.walkable) {
          physics.addFloor(def.x - len * 0.5, def.x + len * 0.5, def.z - w * 0.5, def.z + w * 0.5, def.y + deckY + 0.06, 'wood');
        } else {
          addCol(len * 0.5, (deckY + bodyH) * 0.5, w * 0.5, 'metal');
        }
        break;
      }

      case 'turbine': {
        const drum = new THREE.Mesh(this.cylGeo(1.45, 1.45, 3.2, 16), this.stdMat('#3b4c52', 0.52, 0.72));
        drum.rotation.z = Math.PI * 0.5;
        drum.position.y = 1.65;
        drum.castShadow = true;
        const base = new THREE.Mesh(this.boxGeo(3.6, 0.55, 2.2), this.mats.concrete);
        base.position.y = 0.275;
        const ring = new THREE.Mesh(this.cylGeo(1.56, 1.56, 0.28, 16, true), this.mats.hazard);
        ring.rotation.z = Math.PI * 0.5;
        ring.position.set(-0.9, 1.65, 0);
        g.add(drum, base, ring);
        addCol(1.8, 1.45, 1.35, 'metal');
        break;
      }

      case 'blast_frame': {
        const w = def.length ?? 4.4;
        const h = def.height ?? 3.6;
        const sideL = new THREE.Mesh(this.boxGeo(0.5, h, 0.8), this.mats.metal_dark);
        sideL.position.set(-w * 0.5, h * 0.5, 0);
        const sideR = sideL.clone();
        sideR.position.x = w * 0.5;
        const top = new THREE.Mesh(this.boxGeo(w + 0.8, 0.55, 0.9), this.mats.hazard);
        top.position.set(0, h + 0.15, 0);
        g.add(sideL, sideR, top);
        break;
      }

      case 'lamp_post': {
        const h = def.height ?? 6.2;
        const pole = new THREE.Mesh(this.cylGeo(0.08, 0.12, h, 8), this.mats.metal_dark);
        pole.position.y = h * 0.5;
        pole.castShadow = true;
        const arm = new THREE.Mesh(this.boxGeo(1.5, 0.1, 0.1), this.mats.metal_dark);
        arm.position.set(0.65, h - 0.1, 0);
        const hood = new THREE.Mesh(this.boxGeo(0.55, 0.16, 0.34), this.mats.metal_rust);
        hood.position.set(1.25, h - 0.18, 0);
        g.add(pole, arm, hood);
        addCol(0.14, h * 0.5, 0.14, 'metal');
        break;
      }

      case 'pallet_stack': {
        for (let i = 0; i < 3; i++) {
          const p = new THREE.Mesh(this.boxGeo(1.25, 0.14, 0.95), this.mats.wood);
          p.position.set((i % 2) * 0.04, 0.07 + i * 0.15, 0);
          p.rotation.y = (i - 1) * 0.05;
          p.castShadow = true;
          p.receiveShadow = true;
          g.add(p);
        }
        const crate = new THREE.Mesh(this.boxGeo(0.85, 0.62, 0.72), this.mats.wood);
        crate.position.set(0, 0.76, 0);
        crate.castShadow = true;
        g.add(crate);
        addCol(0.65, 0.55, 0.5, 'wood', true);
        break;
      }

      case 'oil_drum': {
        const drum = new THREE.Mesh(this.cylGeo(0.32, 0.32, 0.92, 12), this.stdMat(def.color ?? '#4b3b34', 0.62, 0.58));
        drum.position.y = 0.46;
        drum.castShadow = true;
        drum.receiveShadow = true;
        g.add(drum);
        for (const ry of [0.3, 0.62]) {
          const rib = new THREE.Mesh(this.cylGeo(0.335, 0.335, 0.04, 12), this.mats.metal_dark);
          rib.position.y = ry;
          g.add(rib);
        }
        addCol(0.34, 0.46, 0.34, 'metal');
        break;
      }

      case 'helipad': {
        // Painted concrete circle + bold "H" + perimeter amber lights
        const r = def.scale ?? 7.0;
        const padMat = this.track(new THREE.MeshStandardMaterial({
          map: this.createHelipadTexture(),
          roughness: 0.78,
          metalness: 0.1,
        }));
        const disc = new THREE.Mesh(this.track(new THREE.CircleGeometry(r, 32)), padMat);
        disc.rotation.x = -Math.PI * 0.5;
        disc.position.y = 0.03;
        disc.receiveShadow = true;
        g.add(disc);
        const lightMat = this.track(new THREE.MeshBasicMaterial({ color: '#ffad38' }));
        const bulbGeo = this.track(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 8));
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const b = new THREE.Mesh(bulbGeo, lightMat);
          b.position.set(Math.cos(a) * (r + 0.35), 0.08, Math.sin(a) * (r + 0.35));
          g.add(b);
        }
        break;
      }

      case 'control_console': {
        const base = new THREE.Mesh(this.boxGeo(2.8, 0.95, 0.95), this.stdMat('#2a3138', 0.52, 0.65));
        base.position.y = 0.475;
        base.castShadow = true;
        const panel = new THREE.Mesh(this.boxGeo(2.7, 0.55, 0.12), this.stdMat('#1d242a', 0.4, 0.7));
        panel.position.set(0, 1.15, -0.35);
        panel.rotation.x = 0.25;
        g.add(base, panel);
        const scrColors = ['#3c8cd8', '#e69d3c', '#45c470'];
        for (let i = 0; i < 3; i++) {
          const scr = new THREE.Mesh(
            this.boxGeo(0.72, 0.42, 0.03),
            this.track(new THREE.MeshBasicMaterial({ color: scrColors[i] }))
          );
          scr.position.set((i - 1) * 0.85, 1.17, -0.28);
          scr.rotation.x = 0.25;
          g.add(scr);
        }
        addCol(1.4, 0.55, 0.5, 'metal');
        break;
      }

      case 'sign_board': {
        const w = def.length ?? 2.6;
        const h = def.height ?? 0.72;
        const tex = this.createSignTexture(def.text ?? 'СЕВЕР-4', def.color ?? '#e69d3c');
        const faceMat = this.track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.2 }));
        const plate = new THREE.Mesh(this.boxGeo(w, h, 0.08), faceMat);
        g.add(plate);
        break;
      }

      case 'crane_gantry': {
        const span = def.length ?? 18;
        const h = def.height ?? 7.8;
        const yellowMat = this.stdMat('#c8922c', 0.65, 0.5);
        const beam = new THREE.Mesh(this.boxGeo(span, 0.75, 0.9), yellowMat);
        beam.position.y = h;
        beam.castShadow = true;
        const trolley = new THREE.Mesh(this.boxGeo(1.8, 0.65, 1.3), this.mats.metal_dark);
        trolley.position.set(1.5, h - 0.55, 0);
        const cable = new THREE.Mesh(this.cylGeo(0.03, 0.03, 3.8, 6), this.mats.metal_dark);
        cable.position.set(1.5, h - 2.6, 0);
        g.add(beam, trolley, cable);
        break;
      }

      case 'hvac_unit': {
        const body = new THREE.Mesh(this.boxGeo(2.8, 1.65, 1.6), this.stdMat('#6c747a', 0.6, 0.6));
        body.position.y = 0.825;
        body.castShadow = true;
        body.receiveShadow = true;
        const fan1 = new THREE.Mesh(this.cylGeo(0.55, 0.55, 0.12, 12), this.mats.metal_dark);
        fan1.position.set(-0.65, 1.68, 0);
        const fan2 = fan1.clone();
        fan2.position.x = 0.65;
        g.add(body, fan1, fan2);
        addCol(1.42, 0.84, 0.82, 'metal');
        break;
      }

      case 'cable_reel': {
        const wMat = this.mats.wood;
        const flangeL = new THREE.Mesh(this.cylGeo(0.85, 0.85, 0.1, 14), wMat);
        flangeL.rotation.z = Math.PI * 0.5;
        flangeL.position.set(-0.42, 0.85, 0);
        const flangeR = flangeL.clone();
        flangeR.position.x = 0.42;
        const core = new THREE.Mesh(this.cylGeo(0.58, 0.58, 0.78, 14), this.stdMat('#1e2226', 0.75, 0.25));
        core.rotation.z = Math.PI * 0.5;
        core.position.y = 0.85;
        g.add(flangeL, flangeR, core);
        addCol(0.48, 0.85, 0.85, 'wood', true);
        break;
      }

      case 'pine_tree': {
        const sc = def.scale ?? 1.0;
        const h = (def.height ?? 10.5) * sc;
        const trunkMat = this.mats.bark;
        const trunk = new THREE.Mesh(this.cylGeo(0.2 * sc, 0.34 * sc, h * 0.62, 8), trunkMat);
        trunk.position.y = h * 0.31;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        g.add(trunk);

        const needleColor = def.color ?? '#223d28';
        const needleDark = this.stdMat(needleColor, 0.92, 0.02);
        const needleLight = this.stdMat('#2e4f32', 0.9, 0.02);
        const tiers = 4;
        for (let i = 0; i < tiers; i++) {
          const t = i / (tiers - 1);
          const rad = (2.65 - t * 1.45) * sc;
          const th = (2.9 - t * 0.5) * sc;
          const cone = new THREE.Mesh(
            this.track(new THREE.ConeGeometry(rad, th, 9)),
            i % 2 === 0 ? needleDark : needleLight
          );
          cone.position.y = h * (0.34 + t * 0.19);
          cone.rotation.y = i * 0.85;
          cone.castShadow = true;
          cone.receiveShadow = true;
          g.add(cone);
        }
        if (def.collide !== false) addCol(0.36 * sc, 2.2, 0.36 * sc, 'wood');
        break;
      }

      case 'birch_tree': {
        const sc = def.scale ?? 1.0;
        const h = (def.height ?? 9.0) * sc;
        const birchMat = this.stdMat('#d8d4c8', 0.86, 0.02);
        const knotMat = this.stdMat('#2c2a26', 0.9, 0.02);
        const trunk = new THREE.Mesh(this.cylGeo(0.14 * sc, 0.22 * sc, h * 0.72, 8), birchMat);
        trunk.position.y = h * 0.36;
        trunk.castShadow = true;
        g.add(trunk);
        for (let i = 0; i < 4; i++) {
          const band = new THREE.Mesh(this.cylGeo(0.175 * sc, 0.185 * sc, 0.18 * sc, 8), knotMat);
          band.position.y = (1.1 + i * 1.35) * sc;
          g.add(band);
        }
        const leafMat = this.stdMat(def.color ?? '#586e34', 0.88, 0.02);
        const crownGeo = this.track(new THREE.DodecahedronGeometry(1.75 * sc, 0));
        const c1 = new THREE.Mesh(crownGeo, leafMat);
        c1.position.set(0, h * 0.74, 0);
        c1.scale.set(1.15, 1.05, 1.15);
        c1.castShadow = true;
        const c2 = new THREE.Mesh(crownGeo, leafMat);
        c2.position.set(0.9 * sc, h * 0.64, 0.45 * sc);
        c2.scale.set(0.75, 0.68, 0.75);
        const c3 = new THREE.Mesh(crownGeo, leafMat);
        c3.position.set(-0.85 * sc, h * 0.66, -0.5 * sc);
        c3.scale.set(0.72, 0.65, 0.72);
        g.add(c1, c2, c3);
        if (def.collide !== false) addCol(0.28 * sc, 2.2, 0.28 * sc, 'wood');
        break;
      }

      case 'log_pile': {
        const len = def.length ?? 4.2;
        const logMat = this.mats.bark;
        const cutMat = this.stdMat('#9c7b52', 0.88, 0.02);
        const rows = [
          { count: 4, y: 0.28 },
          { count: 3, y: 0.74 },
          { count: 2, y: 1.18 },
        ];
        for (const row of rows) {
          for (let i = 0; i < row.count; i++) {
            const zOff = (i - (row.count - 1) * 0.5) * 0.54;
            const log = new THREE.Mesh(this.cylGeo(0.26, 0.27, len, 8), logMat);
            log.rotation.z = Math.PI * 0.5;
            log.position.set(0, row.y, zOff);
            log.castShadow = true;
            log.receiveShadow = true;
            g.add(log);
            const capL = new THREE.Mesh(this.track(new THREE.CircleGeometry(0.25, 8)), cutMat);
            capL.rotation.y = -Math.PI * 0.5;
            capL.position.set(-len * 0.5 - 0.01, row.y, zOff);
            const capR = capL.clone();
            capR.rotation.y = Math.PI * 0.5;
            capR.position.x = len * 0.5 + 0.01;
            g.add(capL, capR);
          }
        }
        addCol(len * 0.5, 0.72, 1.15, 'wood', true);
        break;
      }

      case 'boulder': {
        const sc = def.scale ?? 1.0;
        const rockMat = this.stdMat(def.color ?? '#585c57', 0.9, 0.04);
        const geo = this.track(new THREE.DodecahedronGeometry(1.15 * sc, 1));
        const rock = new THREE.Mesh(geo, rockMat);
        rock.scale.set(1.28, 0.78, 1.05);
        rock.position.y = 0.62 * sc;
        rock.castShadow = true;
        rock.receiveShadow = true;
        g.add(rock);
        const sub = new THREE.Mesh(geo, rockMat);
        sub.scale.set(0.65, 0.5, 0.6);
        sub.position.set(0.9 * sc, 0.34 * sc, 0.5 * sc);
        g.add(sub);
        if (def.collide !== false) addCol(1.38 * sc, 0.85 * sc, 1.12 * sc, 'concrete');
        break;
      }

      case 'sandbag_wall': {
        const len = def.length ?? 3.6;
        const bagMat = this.stdMat('#7a7054', 0.94, 0.02);
        const bagCount = Math.max(2, Math.round(len / 0.72));
        for (let row = 0; row < 3; row++) {
          const offset = row % 2 === 1 ? 0.32 : 0;
          const n = row % 2 === 1 ? bagCount - 1 : bagCount;
          for (let i = 0; i < n; i++) {
            const x = -len * 0.5 + 0.36 + i * 0.72 + offset;
            const bag = new THREE.Mesh(this.boxGeo(0.68, 0.3, 0.52), bagMat);
            bag.position.set(x, 0.15 + row * 0.29, 0);
            bag.castShadow = true;
            bag.receiveShadow = true;
            g.add(bag);
          }
        }
        addCol(len * 0.5, 0.48, 0.32, 'concrete');
        break;
      }

      case 'wood_cabin': {
        const w = def.length ?? 6.5;
        const d = def.scale ? def.scale * 4.8 : 4.8;
        const h = def.height ?? 3.4;
        const wallMat = this.mats.wood;
        const roofMat = this.stdMat('#342a24', 0.88, 0.14);
        const frameMat = this.mats.bark;

        const base = new THREE.Mesh(this.boxGeo(w + 0.3, 0.35, d + 0.3), this.mats.concrete);
        base.position.y = 0.175;
        const body = new THREE.Mesh(this.boxGeo(w, h, d), wallMat);
        body.position.y = 0.35 + h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        g.add(base, body);

        // Corner log posts
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const post = new THREE.Mesh(this.cylGeo(0.18, 0.18, h + 0.3, 7), frameMat);
            post.position.set(sx * (w * 0.5), 0.35 + h * 0.5, sz * (d * 0.5));
            g.add(post);
          }
        }
        // Pitched roof
        const roofL = new THREE.Mesh(this.boxGeo(w + 0.9, 0.22, d * 0.68), roofMat);
        roofL.position.set(0, 0.35 + h + 0.55, -d * 0.26);
        roofL.rotation.x = 0.42;
        roofL.castShadow = true;
        const roofR = new THREE.Mesh(this.boxGeo(w + 0.9, 0.22, d * 0.68), roofMat);
        roofR.position.set(0, 0.35 + h + 0.55, d * 0.26);
        roofR.rotation.x = -0.42;
        roofR.castShadow = true;
        g.add(roofL, roofR);

        // Door & warm lit window accents
        const door = new THREE.Mesh(this.boxGeo(1.15, 2.15, 0.14), this.stdMat('#2d2219', 0.8, 0.08));
        door.position.set(0, 1.42, d * 0.5 + 0.04);
        const winMat = this.track(new THREE.MeshBasicMaterial({ color: '#d89c48' }));
        const win = new THREE.Mesh(this.boxGeo(1.3, 0.9, 0.08), winMat);
        win.position.set(-w * 0.28, 2.05, d * 0.5 + 0.03);
        const win2 = win.clone();
        win2.position.x = w * 0.28;
        g.add(door, win, win2);

        addCol(w * 0.5, (h + 0.35) * 0.5, d * 0.5, 'wood', true);
        break;
      }

      case 'forest_fence': {
        const len = def.length ?? 6.0;
        const posts = Math.max(2, Math.round(len / 2.2) + 1);
        for (let i = 0; i < posts; i++) {
          const px = -len * 0.5 + (i / (posts - 1)) * len;
          const post = new THREE.Mesh(this.cylGeo(0.08, 0.09, 1.25, 6), this.mats.bark);
          post.position.set(px, 0.625, 0);
          post.castShadow = true;
          g.add(post);
        }
        const rail1 = new THREE.Mesh(this.boxGeo(len, 0.12, 0.08), this.mats.wood);
        rail1.position.y = 0.52;
        const rail2 = rail1.clone();
        rail2.position.y = 0.98;
        g.add(rail1, rail2);
        addCol(len * 0.5, 0.55, 0.14, 'wood', true);
        break;
      }

      case 'campfire': {
        const stoneMat = this.stdMat('#4f534e', 0.92, 0.04);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const stone = new THREE.Mesh(this.boxGeo(0.32, 0.2, 0.28), stoneMat);
          stone.position.set(Math.cos(a) * 0.58, 0.1, Math.sin(a) * 0.58);
          stone.rotation.y = a;
          g.add(stone);
        }
        for (let i = 0; i < 3; i++) {
          const log = new THREE.Mesh(this.cylGeo(0.08, 0.09, 0.92, 6), this.mats.bark);
          log.rotation.z = Math.PI * 0.5;
          log.rotation.y = (i / 3) * Math.PI;
          log.position.y = 0.14;
          g.add(log);
        }
        const emberMat = this.track(new THREE.MeshBasicMaterial({ color: '#ff7b24' }));
        const flameMat = this.track(
          new THREE.MeshBasicMaterial({ color: '#ffba48', transparent: true, opacity: 0.85 })
        );
        const ember = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.32, 0.55, 7)), emberMat);
        ember.position.y = 0.34;
        const flame = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.18, 0.82, 6)), flameMat);
        flame.position.y = 0.5;
        g.add(ember, flame);
        break;
      }

      case 'palisade_wall': {
        const len = def.length ?? 6.0;
        const h = def.height ?? 3.4;
        const count = Math.max(4, Math.round(len / 0.52));
        const logGeo = this.cylGeo(0.22, 0.24, h - 0.35, 7);
        const tipGeo = this.track(new THREE.ConeGeometry(0.22, 0.6, 7));
        const tipMat = this.stdMat('#876b48', 0.88, 0.02);
        for (let i = 0; i < count; i++) {
          const lx = -len * 0.5 + (i + 0.5) * (len / count);
          const jitter = ((i * 7) % 3 - 1) * 0.14;
          const log = new THREE.Mesh(logGeo, this.mats.palisade_wood);
          log.position.set(lx, (h - 0.35) * 0.5 + jitter * 0.4, (i % 2) * 0.04);
          log.castShadow = true;
          log.receiveShadow = true;
          const tip = new THREE.Mesh(tipGeo, tipMat);
          tip.position.set(lx, h - 0.08 + jitter * 0.4, (i % 2) * 0.04);
          tip.castShadow = true;
          g.add(log, tip);
        }
        for (const ry of [0.85, 2.25]) {
          const brace = new THREE.Mesh(this.boxGeo(len, 0.16, 0.14), this.mats.timber);
          brace.position.set(0, ry, -0.22);
          g.add(brace);
        }
        addCol(len * 0.5, h * 0.5, 0.28, 'wood');
        break;
      }

      case 'tent': {
        const w = def.length ?? 4.6;
        const d = def.scale ? def.scale * 3.8 : 3.8;
        const h = def.height ?? 2.6;
        const canvasMat = this.stdMat(def.color ?? '#4b553f', 0.92, 0.03);
        const wallH = h * 0.52;
        const sideL = new THREE.Mesh(this.boxGeo(w, wallH, 0.12), canvasMat);
        sideL.position.set(0, wallH * 0.5, -d * 0.5);
        sideL.castShadow = true;
        const sideR = sideL.clone();
        sideR.position.z = d * 0.5;
        const backW = new THREE.Mesh(this.boxGeo(0.12, wallH, d), canvasMat);
        backW.position.set(-w * 0.5, wallH * 0.5, 0);
        const roofSpan = Math.hypot(d * 0.52, h * 0.48);
        const roofPitch = Math.atan2(h * 0.48, d * 0.52);
        const roofL = new THREE.Mesh(this.boxGeo(w + 0.35, 0.1, roofSpan), canvasMat);
        roofL.position.set(0, wallH + h * 0.23, -d * 0.25);
        roofL.rotation.x = roofPitch;
        roofL.castShadow = true;
        const roofR = new THREE.Mesh(this.boxGeo(w + 0.35, 0.1, roofSpan), canvasMat);
        roofR.position.set(0, wallH + h * 0.23, d * 0.25);
        roofR.rotation.x = -roofPitch;
        roofR.castShadow = true;
        const ridge = new THREE.Mesh(this.cylGeo(0.05, 0.05, w + 0.4, 6), this.mats.timber);
        ridge.rotation.z = Math.PI * 0.5;
        ridge.position.y = h - 0.06;
        g.add(sideL, sideR, backW, roofL, roofR, ridge);
        // Guy ropes / wooden stakes
        for (const sx of [-w * 0.42, 0, w * 0.42]) {
          for (const sz of [-1, 1]) {
            const pole = new THREE.Mesh(this.cylGeo(0.04, 0.04, wallH + 0.15, 6), this.mats.timber);
            pole.position.set(sx, (wallH + 0.15) * 0.5, sz * (d * 0.5 + 0.06));
            g.add(pole);
          }
        }
        addCol(w * 0.48, h * 0.45, d * 0.48, 'wood', true);
        break;
      }

      case 'workbench_prop': {
        const top = new THREE.Mesh(this.boxGeo(2.3, 0.12, 0.96), this.mats.wood);
        top.position.y = 0.94;
        top.castShadow = true;
        top.receiveShadow = true;
        g.add(top);
        for (const [lx, lz] of [[-1.02, -0.38], [1.02, -0.38], [-1.02, 0.38], [1.02, 0.38]]) {
          const leg = new THREE.Mesh(this.boxGeo(0.11, 0.9, 0.11), this.mats.metal_dark);
          leg.position.set(lx, 0.45, lz);
          g.add(leg);
        }
        const shelf = new THREE.Mesh(this.boxGeo(2.05, 0.06, 0.8), this.mats.metal_rust);
        shelf.position.y = 0.28;
        const vice = new THREE.Mesh(this.boxGeo(0.24, 0.22, 0.26), this.stdMat('#354c5c', 0.45, 0.78));
        vice.position.set(-0.78, 1.11, 0.26);
        const crate = new THREE.Mesh(this.boxGeo(0.62, 0.34, 0.44), this.mats.container_olive);
        crate.position.set(0.55, 1.17, -0.1);
        const pegboard = new THREE.Mesh(this.boxGeo(2.2, 0.85, 0.06), this.mats.metal_dark);
        pegboard.position.set(0, 1.44, -0.45);
        const lamp = new THREE.Mesh(this.boxGeo(0.55, 0.08, 0.14), this.track(new THREE.MeshBasicMaterial({ color: '#ffcb6b' })));
        lamp.position.set(0, 1.82, -0.32);
        g.add(shelf, vice, crate, pegboard, lamp);
        addCol(1.16, 0.65, 0.5, 'metal', false);
        break;
      }

      case 'generator_prop': {
        const body = new THREE.Mesh(this.boxGeo(2.5, 1.45, 1.25), this.stdMat(def.color ?? '#9d2d24', 0.58, 0.48));
        body.position.y = 0.86;
        body.castShadow = true;
        body.receiveShadow = true;
        const skid = new THREE.Mesh(this.boxGeo(2.7, 0.16, 1.38), this.mats.metal_dark);
        skid.position.y = 0.08;
        const stack = new THREE.Mesh(this.cylGeo(0.11, 0.13, 1.15, 8), this.mats.metal_rust);
        stack.position.set(-0.85, 2.05, 0.18);
        const grill = new THREE.Mesh(this.boxGeo(0.1, 1.0, 0.96), this.mats.metal_dark);
        grill.position.set(1.26, 0.9, 0);
        const gauge = new THREE.Mesh(this.boxGeo(0.45, 0.35, 0.08), this.track(new THREE.MeshBasicMaterial({ color: '#5ce68a' })));
        gauge.position.set(0.35, 1.08, 0.63);
        const spool = new THREE.Mesh(this.cylGeo(0.38, 0.38, 0.32, 10), this.mats.wood);
        spool.rotation.x = Math.PI * 0.5;
        spool.position.set(1.65, 0.38, 0.32);
        g.add(body, skid, stack, grill, gauge, spool);
        addCol(1.36, 0.85, 0.72, 'metal', false);
        break;
      }

      case 'wrecked_car': {
        const carMat = this.stdMat(def.color ?? '#58646e', 0.74, 0.42);
        const rustHoodMat = this.mats.container_rust;
        const lower = new THREE.Mesh(this.boxGeo(4.2, 0.68, 1.72), carMat);
        lower.position.y = 0.58;
        lower.castShadow = true;
        lower.receiveShadow = true;
        const cabin = new THREE.Mesh(this.boxGeo(2.05, 0.62, 1.54), carMat);
        cabin.position.set(-0.15, 1.21, 0);
        cabin.castShadow = true;
        const hood = new THREE.Mesh(this.boxGeo(1.15, 0.08, 1.56), rustHoodMat);
        hood.position.set(1.35, 0.98, 0);
        hood.rotation.z = 0.14;
        const windshield = new THREE.Mesh(this.boxGeo(0.06, 0.52, 1.44), this.mats.glass);
        windshield.position.set(0.84, 1.18, 0);
        windshield.rotation.z = -0.35;
        g.add(lower, cabin, hood, windshield);
        for (const [wx, wz] of [[-1.32, -0.84], [1.32, -0.84], [-1.32, 0.84], [1.32, 0.84]]) {
          const tire = new THREE.Mesh(this.cylGeo(0.34, 0.34, 0.22, 12), this.mats.metal_dark);
          tire.rotation.x = Math.PI * 0.5;
          tire.position.set(wx, 0.34, wz);
          g.add(tire);
        }
        addCol(2.15, 0.76, 0.92, 'metal', false);
        break;
      }

      case 'wrecked_bus': {
        // Rusted Soviet PAZ-672 hull
        const hullMat = this.stdMat(def.color ?? '#8b743c', 0.76, 0.38);
        const body = new THREE.Mesh(this.boxGeo(7.1, 1.25, 2.45), hullMat);
        body.position.y = 0.96;
        body.castShadow = true;
        body.receiveShadow = true;
        const roof = new THREE.Mesh(this.boxGeo(6.95, 0.22, 2.4), this.mats.container_rust);
        roof.position.y = 2.66;
        roof.castShadow = true;
        const stripe = new THREE.Mesh(this.boxGeo(7.14, 0.24, 2.47), this.stdMat('#3c5264', 0.72, 0.35));
        stripe.position.y = 1.22;
        g.add(body, roof, stripe);
        // Window pillars & dirty glass bays
        for (let px = -3.35; px <= 3.35; px += 1.34) {
          for (const pz of [-1.18, 1.18]) {
            const pillar = new THREE.Mesh(this.boxGeo(0.18, 1.0, 0.12), hullMat);
            pillar.position.set(px, 2.08, pz);
            g.add(pillar);
          }
        }
        for (const pz of [-1.16, 1.16]) {
          const pane = new THREE.Mesh(this.boxGeo(6.4, 0.85, 0.05), this.mats.glass);
          pane.position.set(0, 2.08, pz);
          g.add(pane);
        }
        for (const wx of [-2.05, 2.05]) {
          for (const wz of [-1.12, 1.12]) {
            const wheel = new THREE.Mesh(this.cylGeo(0.46, 0.46, 0.28, 12), this.mats.metal_dark);
            wheel.rotation.x = Math.PI * 0.5;
            wheel.position.set(wx, 0.46, wz);
            g.add(wheel);
          }
        }
        addCol(3.6, 1.4, 1.28, 'metal', false);
        break;
      }

      case 'wrecked_truck': {
        // GAZ-53 cargo truck
        const cabMat = this.stdMat(def.color ?? '#4b5a42', 0.78, 0.36);
        const bedMat = this.mats.wood;
        const chassis = new THREE.Mesh(this.boxGeo(6.2, 0.28, 2.05), this.mats.metal_dark);
        chassis.position.y = 0.64;
        const cab = new THREE.Mesh(this.boxGeo(1.75, 1.45, 2.05), cabMat);
        cab.position.set(1.9, 1.48, 0);
        cab.castShadow = true;
        const snout = new THREE.Mesh(this.boxGeo(0.95, 0.82, 1.78), cabMat);
        snout.position.set(2.85, 1.18, 0);
        snout.castShadow = true;
        const bed = new THREE.Mesh(this.boxGeo(3.65, 0.92, 2.2), bedMat);
        bed.position.set(-1.15, 1.24, 0);
        bed.castShadow = true;
        bed.receiveShadow = true;
        g.add(chassis, cab, snout, bed);
        for (const wx of [-2.15, -0.85, 2.25]) {
          for (const wz of [-0.98, 0.98]) {
            const w = new THREE.Mesh(this.cylGeo(0.46, 0.46, 0.28, 12), this.mats.metal_dark);
            w.rotation.x = Math.PI * 0.5;
            w.position.set(wx, 0.46, wz);
            g.add(w);
          }
        }
        addCol(3.2, 1.15, 1.15, 'metal', false);
        break;
      }

      case 'tractor': {
        const paint = this.stdMat(def.color ?? '#8b3528', 0.74, 0.45);
        const body = new THREE.Mesh(this.boxGeo(2.8, 0.85, 1.05), paint);
        body.position.set(0.35, 1.05, 0);
        body.castShadow = true;
        const cab = new THREE.Mesh(this.boxGeo(1.35, 1.38, 1.25), paint);
        cab.position.set(-0.75, 1.85, 0);
        cab.castShadow = true;
        const exhaust = new THREE.Mesh(this.cylGeo(0.06, 0.07, 1.1, 8), this.mats.metal_rust);
        exhaust.position.set(1.25, 1.95, 0.28);
        g.add(body, cab, exhaust);
        for (const wz of [-0.88, 0.88]) {
          const rearW = new THREE.Mesh(this.cylGeo(0.76, 0.76, 0.36, 14), this.mats.metal_dark);
          rearW.rotation.x = Math.PI * 0.5;
          rearW.position.set(-0.78, 0.76, wz);
          const frontW = new THREE.Mesh(this.cylGeo(0.44, 0.44, 0.24, 12), this.mats.metal_dark);
          frontW.rotation.x = Math.PI * 0.5;
          frontW.position.set(1.25, 0.44, wz * 0.82);
          g.add(rearW, frontW);
        }
        addCol(1.85, 1.2, 1.08, 'metal', false);
        break;
      }

      case 'gas_station': {
        // Forecourt canopy on 4 pillars + 2 fuel islands + pumps + kiosk booth
        const w = def.length ?? 13.0;
        const d = 8.4;
        const h = 4.6;
        const roof = new THREE.Mesh(this.boxGeo(w, 0.62, d), this.mats.concrete);
        roof.position.y = h;
        roof.castShadow = true;
        roof.receiveShadow = true;
        const trim = new THREE.Mesh(this.boxGeo(w + 0.16, 0.26, d + 0.16), this.stdMat('#9c3329', 0.65, 0.3));
        trim.position.y = h + 0.22;
        g.add(roof, trim);
        for (const [px, pz] of [[-w * 0.34, -d * 0.32], [w * 0.34, -d * 0.32], [-w * 0.34, d * 0.32], [w * 0.34, d * 0.32]]) {
          const col = new THREE.Mesh(this.boxGeo(0.46, h, 0.46), this.mats.metal_rust);
          col.position.set(px, h * 0.5, pz);
          col.castShadow = true;
          g.add(col);
          physics.addBox({
            minX: def.x + px - 0.26,
            maxX: def.x + px + 0.26,
            minY: def.y,
            maxY: def.y + h,
            minZ: def.z + pz - 0.26,
            maxZ: def.z + pz + 0.26,
            surface: 'metal',
            penetrable: false,
            blocksMovement: true,
            blocksSight: false,
          });
        }
        // Fuel pumps on center curb
        const pumpMat = this.stdMat('#b3382c', 0.55, 0.4);
        for (const fx of [-2.4, 2.4]) {
          const curb = new THREE.Mesh(this.boxGeo(2.2, 0.2, 1.15), this.mats.concrete);
          curb.position.set(fx, 0.1, 0);
          const pump = new THREE.Mesh(this.boxGeo(0.85, 1.55, 0.52), pumpMat);
          pump.position.set(fx, 0.96, 0);
          pump.castShadow = true;
          g.add(curb, pump);
          physics.addBox({
            minX: def.x + fx - 0.52,
            maxX: def.x + fx + 0.52,
            minY: def.y,
            maxY: def.y + 1.7,
            minZ: def.z - 0.35,
            maxZ: def.z + 0.35,
            surface: 'metal',
            penetrable: false,
            blocksMovement: true,
            blocksSight: false,
          });
        }
        break;
      }

      case 'ruined_house': {
        const w = def.length ?? 7.4;
        const d = def.scale ? def.scale * 5.6 : 5.6;
        const h = def.height ?? 3.6;
        const base = new THREE.Mesh(this.boxGeo(w + 0.4, 0.35, d + 0.4), this.mats.concrete);
        base.position.y = 0.175;
        const wallMat = this.mats.cabin_log;
        const wallFront = new THREE.Mesh(this.boxGeo(w, h * 0.72, 0.36), wallMat);
        wallFront.position.set(0, 0.35 + h * 0.36, d * 0.5);
        wallFront.castShadow = true;
        const wallBack = new THREE.Mesh(this.boxGeo(w, h, 0.36), wallMat);
        wallBack.position.set(0, 0.35 + h * 0.5, -d * 0.5);
        wallBack.castShadow = true;
        const wallL = new THREE.Mesh(this.boxGeo(0.36, h * 0.88, d), wallMat);
        wallL.position.set(-w * 0.5, 0.35 + h * 0.44, 0);
        const wallR = new THREE.Mesh(this.boxGeo(0.36, h * 0.65, d), wallMat);
        wallR.position.set(w * 0.5, 0.35 + h * 0.325, 0);
        // Half-collapsed roof rafters
        const roofL = new THREE.Mesh(this.boxGeo(w * 0.62, 0.18, d * 0.72), this.stdMat('#362c25', 0.9, 0.1));
        roofL.position.set(-w * 0.2, 0.35 + h + 0.3, -d * 0.2);
        roofL.rotation.x = 0.38;
        roofL.rotation.z = -0.09;
        g.add(base, wallFront, wallBack, wallL, wallR, roofL);
        addCol(w * 0.5, h * 0.5, d * 0.5, 'wood', true);
        break;
      }

      case 'ruined_church': {
        // Weathered village stone church with bell tower & gold Orthodox cross
        const naveW = 8.4;
        const naveD = 11.2;
        const naveH = 5.4;
        const stoneMat = this.mats.rock;
        const trimMat = this.mats.concrete;
        const domeMat = this.stdMat('#2a424d', 0.45, 0.65);
        const goldMat = this.stdMat('#d8a63c', 0.32, 0.85);

        const floor = new THREE.Mesh(this.boxGeo(naveW + 0.8, 0.45, naveD + 0.8), trimMat);
        floor.position.y = 0.22;
        const nave = new THREE.Mesh(this.boxGeo(naveW, naveH, naveD), stoneMat);
        nave.position.set(0, naveH * 0.5 + 0.4, 0);
        nave.castShadow = true;
        nave.receiveShadow = true;
        // Bell tower rising from south facade
        const tower = new THREE.Mesh(this.boxGeo(4.2, 10.2, 4.2), stoneMat);
        tower.position.set(0, 5.1, naveD * 0.5 + 1.4);
        tower.castShadow = true;
        // Onion cupola + gold cross
        const cupola = new THREE.Mesh(this.track(new THREE.SphereGeometry(1.55, 12, 10)), domeMat);
        cupola.scale.set(1, 1.35, 1);
        cupola.position.set(0, 11.2, naveD * 0.5 + 1.4);
        const spire = new THREE.Mesh(this.cylGeo(0.06, 0.1, 2.2, 6), goldMat);
        spire.position.set(0, 13.4, naveD * 0.5 + 1.4);
        const crossArm = new THREE.Mesh(this.boxGeo(0.95, 0.08, 0.08), goldMat);
        crossArm.position.set(0, 13.85, naveD * 0.5 + 1.4);
        g.add(floor, nave, tower, cupola, spire, crossArm);
        addCol(naveW * 0.5, naveH * 0.55, naveD * 0.5 + 1.5, 'concrete', false);
        break;
      }

      case 'stone_well': {
        const ring = new THREE.Mesh(this.cylGeo(1.05, 1.12, 0.95, 12), this.mats.rock);
        ring.position.y = 0.475;
        ring.castShadow = true;
        ring.receiveShadow = true;
        const inner = new THREE.Mesh(this.cylGeo(0.84, 0.84, 0.98, 10), this.stdMat('#0a0e12', 0.95, 0.0));
        inner.position.y = 0.48;
        g.add(ring, inner);
        for (const px of [-0.95, 0.95]) {
          const post = new THREE.Mesh(this.cylGeo(0.08, 0.09, 2.15, 7), this.mats.timber);
          post.position.set(px, 1.1, 0);
          g.add(post);
        }
        const roofL = new THREE.Mesh(this.boxGeo(2.3, 0.1, 1.1), this.mats.wood);
        roofL.position.set(0, 2.38, -0.4);
        roofL.rotation.x = 0.46;
        const roofR = new THREE.Mesh(this.boxGeo(2.3, 0.1, 1.1), this.mats.wood);
        roofR.position.set(0, 2.38, 0.4);
        roofR.rotation.x = -0.46;
        const axle = new THREE.Mesh(this.cylGeo(0.07, 0.07, 1.85, 8), this.mats.timber);
        axle.rotation.z = Math.PI * 0.5;
        axle.position.y = 1.65;
        g.add(roofL, roofR, axle);
        addCol(1.12, 0.75, 1.12, 'concrete', false);
        break;
      }

      case 'minecart': {
        const tubMat = this.mats.container_rust;
        const tub = new THREE.Mesh(this.boxGeo(1.75, 0.78, 1.08), tubMat);
        tub.position.y = 0.78;
        tub.castShadow = true;
        tub.receiveShadow = true;
        const rim = new THREE.Mesh(this.boxGeo(1.84, 0.09, 1.16), this.mats.metal_dark);
        rim.position.y = 1.16;
        const coal = new THREE.Mesh(this.track(new THREE.DodecahedronGeometry(0.55, 0)), this.mats.rock);
        coal.scale.set(1.35, 0.55, 0.78);
        coal.position.y = 1.14;
        const oreGlow = new THREE.Mesh(
          this.track(new THREE.OctahedronGeometry(0.22, 0)),
          this.track(new THREE.MeshBasicMaterial({ color: def.color ?? '#42f5d8' }))
        );
        oreGlow.position.set(0.24, 1.32, 0.08);
        g.add(tub, rim, coal, oreGlow);
        for (const [wx, wz] of [[-0.55, -0.52], [0.55, -0.52], [-0.55, 0.52], [0.55, 0.52]]) {
          const wheel = new THREE.Mesh(this.cylGeo(0.22, 0.22, 0.1, 10), this.mats.metal_dark);
          wheel.rotation.x = Math.PI * 0.5;
          wheel.position.set(wx, 0.22, wz);
          g.add(wheel);
        }
        addCol(0.92, 0.62, 0.58, 'metal', false);
        break;
      }

      case 'crystal_cluster': {
        const sc = def.scale ?? 1.0;
        const hex = def.color ?? '#42f5d8';
        const cMat = this.track(
          new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 1.45,
            roughness: 0.15,
            metalness: 0.35,
          })
        );
        const shardGeo = this.track(new THREE.OctahedronGeometry(0.24 * sc, 0));
        const offsets: Array<[number, number, number, number, number]> = [
          [0, 0.38 * sc, 0, 0.1, 0.05],
          [-0.22 * sc, 0.28 * sc, 0.14 * sc, 0.35, -0.4],
          [0.24 * sc, 0.32 * sc, -0.1 * sc, -0.25, 0.45],
        ];
        for (const [sx, sy, sz, rx, rz] of offsets) {
          const shard = new THREE.Mesh(shardGeo, cMat);
          shard.position.set(sx, sy, sz);
          shard.rotation.set(rx, 0, rz);
          shard.scale.set(0.6, 1.85, 0.6);
          g.add(shard);
        }
        break;
      }

      case 'mountain_cliff': {
        const sc = def.scale ?? 1.0;
        const h = (def.height ?? 14) * sc;
        const r = 4.6 * sc;
        const crag = new THREE.Mesh(this.track(new THREE.ConeGeometry(r, h, 7)), this.mats.snow_rock);
        crag.position.y = h * 0.5;
        crag.castShadow = true;
        crag.receiveShadow = true;
        const shoulder = new THREE.Mesh(this.track(new THREE.DodecahedronGeometry(r * 0.68, 0)), this.mats.rock);
        shoulder.position.set(r * 0.55, h * 0.24, r * 0.2);
        shoulder.scale.set(1.2, 0.85, 1.1);
        g.add(crag, shoulder);
        if (def.collide !== false) addCol(r * 0.72, h * 0.42, r * 0.72, 'concrete', false);
        break;
      }

      case 'snow_pine': {
        const sc = def.scale ?? 1.0;
        const h = (def.height ?? 10.5) * sc;
        const trunk = new THREE.Mesh(this.cylGeo(0.2 * sc, 0.34 * sc, h * 0.6, 8), this.mats.bark);
        trunk.position.y = h * 0.3;
        trunk.castShadow = true;
        g.add(trunk);
        const pineMat = this.stdMat('#1d3326', 0.9, 0.02);
        const snowMat = this.mats.snow;
        for (let i = 0; i < 4; i++) {
          const t = i / 3;
          const rad = (2.6 - t * 1.45) * sc;
          const th = (2.7 - t * 0.45) * sc;
          const cone = new THREE.Mesh(this.track(new THREE.ConeGeometry(rad, th, 9)), pineMat);
          cone.position.y = h * (0.34 + t * 0.19);
          cone.castShadow = true;
          const cap = new THREE.Mesh(this.track(new THREE.ConeGeometry(rad * 0.78, th * 0.42, 9)), snowMat);
          cap.position.y = h * (0.34 + t * 0.19) + th * 0.32;
          g.add(cone, cap);
        }
        if (def.collide !== false) addCol(0.36 * sc, 2.2, 0.36 * sc, 'wood');
        break;
      }

      case 'bunker_pillbox': {
        const body = new THREE.Mesh(this.boxGeo(5.6, 2.5, 4.8), this.mats.concrete);
        body.position.y = 1.25;
        body.castShadow = true;
        body.receiveShadow = true;
        const roof = new THREE.Mesh(this.boxGeo(6.1, 0.48, 5.3), this.mats.snow_rock);
        roof.position.y = 2.65;
        const slit = new THREE.Mesh(this.boxGeo(3.8, 0.36, 0.35), this.stdMat('#0c0f12', 0.95, 0.1));
        slit.position.set(0, 1.45, 2.28);
        const sandbag = new THREE.Mesh(this.boxGeo(4.8, 0.55, 0.55), this.stdMat('#786e54', 0.92, 0.02));
        sandbag.position.set(0, 0.28, 2.65);
        g.add(body, roof, slit, sandbag);
        addCol(2.9, 1.45, 2.5, 'concrete', false);
        break;
      }

      case 'streetlamp_crooked': {
        const h = def.height ?? 6.4;
        const tiltGroup = new THREE.Group();
        tiltGroup.rotation.z = 0.11;
        tiltGroup.rotation.x = -0.05;
        const pole = new THREE.Mesh(this.cylGeo(0.09, 0.14, h, 8), this.mats.concrete);
        pole.position.y = h * 0.5;
        pole.castShadow = true;
        const arm = new THREE.Mesh(this.boxGeo(1.65, 0.1, 0.1), this.mats.metal_rust);
        arm.position.set(0.75, h - 0.12, 0);
        arm.rotation.z = -0.22;
        const head = new THREE.Mesh(this.boxGeo(0.54, 0.18, 0.32), this.mats.metal_dark);
        head.position.set(1.48, h - 0.3, 0);
        // Hanging slack wire
        const wire = new THREE.Mesh(this.cylGeo(0.015, 0.015, 4.2, 5), this.mats.metal_dark);
        wire.rotation.z = Math.PI * 0.5;
        wire.rotation.y = 0.4;
        wire.position.set(-2.0, h * 0.72, 0.4);
        tiltGroup.add(pole, arm, head, wire);
        g.add(tiltGroup);
        addCol(0.18, h * 0.5, 0.18, 'concrete', false);
        break;
      }
    }

    parent.add(g);
    return g;
  }

  public createBarrel(def: BarrelDef, parent: THREE.Group, physics: PhysicsWorld): ExplosiveBarrelObject {
    const g = new THREE.Group();
    g.position.set(def.x, def.y, def.z);

    const bodyColor = def.explosive ? '#b82e24' : (def.color ?? '#4a3d35');
    const body = new THREE.Mesh(this.cylGeo(0.35, 0.35, 1.02, 14), this.stdMat(bodyColor, 0.52, 0.5));
    body.position.y = 0.51;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const bandMat = def.explosive ? this.mats.hazard : this.mats.metal_dark;
    const band = new THREE.Mesh(this.cylGeo(0.365, 0.365, def.explosive ? 0.22 : 0.05, 14), bandMat);
    band.position.y = 0.52;
    g.add(band);

    const topRim = new THREE.Mesh(this.cylGeo(0.36, 0.36, 0.04, 14), this.mats.metal_dark);
    topRim.position.y = 1.0;
    g.add(topRim);

    if (def.explosive) {
      const cap = new THREE.Mesh(this.cylGeo(0.08, 0.08, 0.06, 8), this.track(new THREE.MeshBasicMaterial({ color: '#ffae42' })));
      cap.position.set(0.14, 1.04, 0.08);
      g.add(cap);
    }

    parent.add(g);

    const collider = physics.addBox({
      id: def.explosive ? `exp_barrel:${def.id}` : `barrel:${def.id}`,
      minX: def.x - 0.36,
      maxX: def.x + 0.36,
      minY: def.y,
      maxY: def.y + 1.02,
      minZ: def.z - 0.36,
      maxZ: def.z + 0.36,
      surface: 'metal',
      penetrable: false,
      blocksMovement: true,
      blocksSight: false,
    });

    return { def, mesh: g, collider, exploded: false, hp: 35, fuseTimer: 0 };
  }

  private createHelipadTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2d3338';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#e6b13c';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(256, 256, 210, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e6eef4';
    ctx.fillRect(156, 126, 46, 260);
    ctx.fillRect(310, 126, 46, 260);
    ctx.fillRect(156, 232, 200, 46);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.track(tex);
  }

  private createSignTexture(text: string, accent: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#182026';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#edf2f6';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.track(tex);
  }

  public createInteractableMesh(def: InteractableDef): { mesh: THREE.Group; beacon?: THREE.Mesh } {
    const g = new THREE.Group();
    g.position.set(def.x, def.y, def.z);
    if (def.rotationY) g.rotation.y = def.rotationY;

    let beacon: THREE.Mesh | undefined;

    if (def.kind === 'keycard') {
      const card = new THREE.Mesh(
        this.boxGeo(0.18, 0.015, 0.12),
        this.stdMat('#e6b83a', 0.3, 0.4, { emissive: '#a87810', emissiveIntensity: 0.65 })
      );
      g.add(card);
      beacon = this.makeBeacon('#ffd34d', 0.28);
      g.add(beacon);
    } else if (def.kind === 'note') {
      const sheet = new THREE.Mesh(this.boxGeo(0.28, 0.01, 0.36), this.stdMat('#d4ccb8', 0.92, 0.0));
      sheet.rotation.y = 0.22;
      g.add(sheet);
      beacon = this.makeBeacon('#a8d8ff', 0.24);
      g.add(beacon);
    } else if (def.kind === 'radio') {
      const body = new THREE.Mesh(this.boxGeo(0.36, 0.22, 0.22), this.mats.metal_dark);
      body.position.y = 0.11;
      g.add(body);
      const ant = new THREE.Mesh(this.cylGeo(0.008, 0.008, 0.42, 6), this.mats.metal_rust);
      ant.position.set(0.12, 0.36, -0.05);
      g.add(ant);
      const led = new THREE.Mesh(this.boxGeo(0.05, 0.03, 0.01), this.track(new THREE.MeshBasicMaterial({ color: '#44ff77' })));
      led.position.set(-0.08, 0.14, 0.115);
      g.add(led);
      beacon = this.makeBeacon('#44ff77', 0.45);
      g.add(beacon);
    } else if (def.kind === 'breaker') {
      const box = new THREE.Mesh(this.boxGeo(0.75, 1.05, 0.36), this.mats.metal_rust);
      g.add(box);
      const hazardStrip = new THREE.Mesh(this.boxGeo(0.7, 0.12, 0.02), this.mats.hazard);
      hazardStrip.position.set(0, 0.36, 0.19);
      g.add(hazardStrip);
      const lever = new THREE.Mesh(this.boxGeo(0.08, 0.34, 0.1), this.stdMat('#bb2820', 0.4, 0.4));
      lever.position.set(0.24, -0.08, 0.22);
      lever.name = 'breaker-lever';
      g.add(lever);
      const led = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.06, 8, 8)),
        this.track(new THREE.MeshBasicMaterial({ color: '#ff3322' }))
      );
      led.position.set(-0.18, 0.18, 0.2);
      led.name = 'breaker-led';
      g.add(led);
      beacon = this.makeBeacon('#ff4433', 0.9);
      g.add(beacon);
    } else if (def.kind === 'jammer') {
      const tripod = new THREE.Mesh(this.boxGeo(0.45, 0.85, 0.45), this.mats.metal_dark);
      tripod.position.y = 0.425;
      g.add(tripod);
      const mast = new THREE.Mesh(this.cylGeo(0.03, 0.05, 1.35, 8), this.mats.metal_rust);
      mast.position.y = 1.45;
      g.add(mast);
      const led = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.09, 8, 8)),
        this.track(new THREE.MeshBasicMaterial({ color: '#ff2b22' }))
      );
      led.position.y = 2.15;
      led.name = 'jammer-led';
      g.add(led);
      beacon = this.makeBeacon('#ff3322', 2.45);
      g.add(beacon);
    } else if (def.kind === 'ammo_shotgun') {
      const box = new THREE.Mesh(this.boxGeo(0.32, 0.18, 0.22), this.stdMat('#8a2520', 0.55, 0.15));
      box.position.y = 0.09;
      g.add(box);
      const strip = new THREE.Mesh(this.boxGeo(0.33, 0.035, 0.23), this.mats.hazard);
      strip.position.y = 0.11;
      g.add(strip);
      beacon = this.makeBeacon('#ff8c52', 0.42);
      g.add(beacon);
    } else if (def.kind === 'ammo_pistol') {
      const box = new THREE.Mesh(this.boxGeo(0.24, 0.14, 0.18), this.stdMat('#465239', 0.65, 0.35));
      box.position.y = 0.07;
      g.add(box);
      beacon = this.makeBeacon('#b8c882', 0.36);
      g.add(beacon);
    } else if (
      def.kind === 'ammo_rifle' ||
      def.kind === 'ammo_smg' ||
      def.kind === 'ammo_sniper' ||
      def.kind === 'ammo_saiga' ||
      def.kind === 'ammo_lmg' ||
      def.kind === 'ammo_vss'
    ) {
      const isHeavy = def.kind === 'ammo_lmg' || def.kind === 'ammo_saiga';
      const boxCol =
        def.kind === 'ammo_sniper'
          ? '#344132'
          : def.kind === 'ammo_vss'
          ? '#2e3842'
          : def.kind === 'ammo_smg'
          ? '#383d46'
          : '#3b4a32';
      const beaconCol =
        def.kind === 'ammo_sniper' || def.kind === 'ammo_vss'
          ? '#7ee0b8'
          : def.kind === 'ammo_saiga'
          ? '#ff8c52'
          : '#d6bd6e';
      const box = new THREE.Mesh(
        this.boxGeo(isHeavy ? 0.38 : 0.28, isHeavy ? 0.22 : 0.16, isHeavy ? 0.24 : 0.2),
        this.stdMat(boxCol, 0.58, 0.28)
      );
      box.position.y = isHeavy ? 0.11 : 0.08;
      g.add(box);
      const band = new THREE.Mesh(
        this.boxGeo(isHeavy ? 0.39 : 0.29, 0.032, isHeavy ? 0.25 : 0.21),
        this.mats.hazard
      );
      band.position.y = isHeavy ? 0.13 : 0.095;
      g.add(band);
      beacon = this.makeBeacon(beaconCol, 0.42);
      g.add(beacon);
    } else if (def.kind === 'medkit') {
      const bag = new THREE.Mesh(this.boxGeo(0.34, 0.22, 0.16), this.stdMat('#c8bfb0', 0.72, 0.02));
      bag.position.y = 0.11;
      g.add(bag);
      const crossMat = this.track(new THREE.MeshBasicMaterial({ color: '#b82520' }));
      const c1 = new THREE.Mesh(this.boxGeo(0.12, 0.035, 0.02), crossMat);
      c1.position.set(0, 0.11, 0.082);
      const c2 = new THREE.Mesh(this.boxGeo(0.035, 0.12, 0.02), crossMat);
      c2.position.set(0, 0.11, 0.082);
      g.add(c1, c2);
      beacon = this.makeBeacon('#ff5555', 0.45);
      g.add(beacon);
    } else if (def.kind === 'crystal_vein') {
      const rock = new THREE.Mesh(
        this.track(new THREE.DodecahedronGeometry(0.45, 0)),
        this.stdMat('#363b42', 0.9, 0.08)
      );
      rock.scale.set(1.2, 0.65, 1.1);
      rock.position.y = 0.2;
      g.add(rock);

      const crystalHex = def.color ?? 0x3ef0d0;
      const crysMat = this.track(
        new THREE.MeshStandardMaterial({
          color: crystalHex,
          emissive: crystalHex,
          emissiveIntensity: 1.35,
          roughness: 0.16,
          metalness: 0.35,
        })
      );
      const shardGeo = this.track(new THREE.OctahedronGeometry(0.18, 0));
      const shardOffsets: Array<[number, number, number, number, number, number]> = [
        [0, 0.52, 0, 0.1, 0, 0.05],
        [-0.18, 0.42, 0.12, 0.35, 0.4, 0.4],
        [0.2, 0.44, -0.1, -0.25, -0.3, -0.45],
        [0.08, 0.38, 0.18, 0.42, 0.2, -0.15],
        [-0.12, 0.36, -0.16, -0.38, -0.2, 0.3],
      ];
      for (const [sx, sy, sz, rx, ry, rz] of shardOffsets) {
        const shard = new THREE.Mesh(shardGeo, crysMat);
        shard.position.set(sx, sy, sz);
        shard.rotation.set(rx, ry, rz);
        shard.scale.set(0.62, 1.55, 0.62);
        g.add(shard);
      }
      beacon = this.makeBeacon('#4ef7dc', 1.12);
      g.add(beacon);
    } else if (def.kind === 'drill_core') {
      const base = new THREE.Mesh(this.boxGeo(1.5, 0.35, 1.5), this.mats.metal_dark);
      base.position.y = 0.175;
      const tower = new THREE.Mesh(this.boxGeo(0.95, 1.85, 0.95), this.stdMat('#b88928', 0.52, 0.55));
      tower.position.y = 1.25;
      const auger = new THREE.Mesh(this.cylGeo(0.24, 0.08, 1.3, 10), this.mats.metal_rust);
      auger.position.set(0, 0.65, 0.72);
      const panel = new THREE.Mesh(
        this.boxGeo(0.55, 0.32, 0.05),
        this.track(new THREE.MeshBasicMaterial({ color: '#45e6ff' }))
      );
      panel.position.set(0, 1.38, 0.49);
      const lamp = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 10)),
        this.track(new THREE.MeshBasicMaterial({ color: '#ffb838' }))
      );
      lamp.position.y = 2.28;
      lamp.name = 'drill-beacon';
      g.add(base, tower, auger, panel, lamp);
      beacon = this.makeBeacon('#3ef0d0', 2.75);
      g.add(beacon);
    } else if (def.kind === 'exit_gate') {
      const panel = new THREE.Mesh(this.boxGeo(0.36, 0.5, 0.18), this.mats.metal_dark);
      g.add(panel);
      const led = new THREE.Mesh(this.boxGeo(0.18, 0.12, 0.04), this.track(new THREE.MeshBasicMaterial({ color: '#ff3322' })));
      led.position.set(0, 0.12, 0.095);
      led.name = 'exit-led';
      g.add(led);
      beacon = this.makeBeacon('#ff3322', 0.65);
      g.add(beacon);
    } else if (def.kind === 'weapon_cache') {
      const base = new THREE.Mesh(this.boxGeo(1.08, 0.36, 0.56), this.mats.container_olive);
      base.position.y = 0.18;
      base.castShadow = true;
      const lid = new THREE.Mesh(this.boxGeo(1.06, 0.1, 0.52), this.mats.metal_dark);
      lid.position.set(0, 0.44, -0.22);
      lid.rotation.x = -0.65;
      const trim = new THREE.Mesh(this.boxGeo(1.1, 0.06, 0.58), this.mats.hazard);
      trim.position.y = 0.28;
      const gun = new THREE.Mesh(this.boxGeo(0.72, 0.14, 0.09), this.stdMat('#2c333c', 0.4, 0.85, { emissive: '#a6621c', emissiveIntensity: 0.45 }));
      gun.position.set(0, 0.42, 0.04);
      gun.rotation.y = 0.18;
      g.add(base, lid, trim, gun);
      beacon = this.makeBeacon('#ffae42', 0.92);
      g.add(beacon);
    } else if (def.kind === 'survivor_npc') {
      const torso = new THREE.Mesh(this.boxGeo(0.46, 0.65, 0.32), this.stdMat('#3c4a3e', 0.8, 0.12));
      torso.position.y = 0.72;
      torso.rotation.x = 0.22;
      const legs = new THREE.Mesh(this.boxGeo(0.44, 0.42, 0.44), this.stdMat('#2c343d', 0.85, 0.08));
      legs.position.y = 0.22;
      const head = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.16, 8, 8)), this.stdMat('#c8a484', 0.78, 0.02));
      head.position.set(0, 1.18, 0.08);
      const pack = new THREE.Mesh(this.boxGeo(0.36, 0.44, 0.18), this.mats.container_rust);
      pack.position.set(0, 0.76, -0.2);
      const flare = new THREE.Mesh(this.cylGeo(0.03, 0.03, 0.2, 6), this.track(new THREE.MeshBasicMaterial({ color: '#45e6ff' })));
      flare.position.set(0.34, 0.1, 0.28);
      g.add(torso, legs, head, pack, flare);
      beacon = this.makeBeacon('#45e6ff', 1.65);
      g.add(beacon);
    } else if (def.kind === 'zone_portal') {
      const postL = new THREE.Mesh(this.boxGeo(0.28, 2.5, 0.28), this.mats.metal_dark);
      postL.position.set(-1.1, 1.25, 0);
      const postR = postL.clone();
      postR.position.x = 1.1;
      const bar = new THREE.Mesh(this.boxGeo(2.5, 0.3, 0.32), this.mats.hazard);
      bar.position.y = 2.48;
      const pad = new THREE.Mesh(this.boxGeo(2.0, 0.06, 1.4), this.track(new THREE.MeshBasicMaterial({ color: '#3ef0d0', transparent: true, opacity: 0.48 })));
      pad.position.y = 0.04;
      g.add(postL, postR, bar, pad);
      beacon = this.makeBeacon('#44ff88', 2.85);
      g.add(beacon);
    } else if (def.kind === 'supply_crate') {
      const crate = new THREE.Mesh(this.boxGeo(0.68, 0.42, 0.48), this.mats.wood);
      crate.position.y = 0.21;
      crate.castShadow = true;
      const band = new THREE.Mesh(this.boxGeo(0.7, 0.06, 0.5), this.stdMat('#4c8c54', 0.55, 0.3));
      band.position.y = 0.24;
      g.add(crate, band);
      beacon = this.makeBeacon('#78eb8c', 0.72);
      g.add(beacon);
    }

    return { mesh: g, beacon };
  }

  private makeBeacon(color: string, y: number): THREE.Mesh {
    const m = new THREE.Mesh(
      this.track(new THREE.OctahedronGeometry(0.075, 0)),
      this.track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 }))
    );
    m.position.y = y;
    return m;
  }

  public createLampFixture(
    kind: 'flood' | 'fluorescent' | 'beacon' | 'bulb',
    colorHex: number
  ): { group: THREE.Group; bulbMat: THREE.MeshStandardMaterial } {
    const group = new THREE.Group();
    const bulbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: kind === 'beacon' ? 2.4 : 1.9,
        roughness: 0.2,
      })
    );

    if (kind === 'flood') {
      const pole = new THREE.Mesh(this.cylGeo(0.09, 0.14, 7.6, 8), this.mats.metal_rust);
      pole.position.y = -3.8;
      group.add(pole);
      const head = new THREE.Mesh(this.boxGeo(0.85, 0.34, 0.5), this.mats.metal_dark);
      head.position.y = 0.08;
      group.add(head);
      const lens = new THREE.Mesh(this.boxGeo(0.72, 0.12, 0.38), bulbMat);
      lens.position.y = -0.08;
      group.add(lens);
    } else if (kind === 'fluorescent') {
      const casing = new THREE.Mesh(this.boxGeo(1.4, 0.09, 0.26), this.mats.metal_dark);
      casing.position.y = 0.05;
      group.add(casing);
      const tube = new THREE.Mesh(this.boxGeo(1.24, 0.07, 0.12), bulbMat);
      tube.position.y = -0.02;
      group.add(tube);
    } else {
      const bulb = new THREE.Mesh(this.track(new THREE.SphereGeometry(kind === 'beacon' ? 0.14 : 0.1, 8, 8)), bulbMat);
      group.add(bulb);
    }

    return { group, bulbMat };
  }

  public dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }
}
