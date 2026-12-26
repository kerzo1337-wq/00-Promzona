import * as THREE from 'three';
import { PBRMaterialSet } from '../rendering/TextureGen';
import { InteractableDef } from './levels/types';

/** Builds grounded Soviet industrial props without flat cartoon placeholders */
export class PropsFactory {
  private mats: PBRMaterialSet;

  constructor(mats: PBRMaterialSet) {
    this.mats = mats;
  }

  public createInteractableMesh(def: InteractableDef): { mesh: THREE.Group; beacon?: THREE.Mesh } {
    const g = new THREE.Group();
    g.position.set(def.x, def.y, def.z);
    if (def.rotationY) g.rotation.y = def.rotationY;

    let beacon: THREE.Mesh | undefined;

    if (def.kind === 'keycard') {
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.015, 0.12),
        new THREE.MeshStandardMaterial({ color: '#e6b83a', emissive: '#a87810', emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.4 })
      );
      g.add(card);
      beacon = this.makeBeacon('#ffd34d', 0.28);
      g.add(beacon);
    } else if (def.kind === 'note') {
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.01, 0.36),
        new THREE.MeshStandardMaterial({ color: '#d4ccb8', roughness: 0.92 })
      );
      sheet.rotation.y = 0.22;
      g.add(sheet);
      beacon = this.makeBeacon('#a8d8ff', 0.24);
      g.add(beacon);
    } else if (def.kind === 'radio') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.22), this.mats.metal_dark);
      body.position.y = 0.11;
      g.add(body);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), this.mats.metal_rust);
      ant.position.set(0.12, 0.36, -0.05);
      g.add(ant);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.03, 0.01),
        new THREE.MeshBasicMaterial({ color: '#44ff77' })
      );
      led.position.set(-0.08, 0.14, 0.115);
      g.add(led);
      beacon = this.makeBeacon('#44ff77', 0.45);
      g.add(beacon);
    } else if (def.kind === 'breaker') {
      // Heavy industrial wall electrical cabinet + red lever
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.36), this.mats.metal_rust);
      g.add(box);
      const hazardStrip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.02), this.mats.hazard);
      hazardStrip.position.set(0, 0.36, 0.19);
      g.add(hazardStrip);
      const lever = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.34, 0.1),
        new THREE.MeshStandardMaterial({ color: '#bb2820', roughness: 0.4, metalness: 0.4 })
      );
      lever.position.set(0.24, -0.08, 0.22);
      lever.name = 'breaker-lever';
      g.add(lever);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ff3322' })
      );
      led.position.set(-0.18, 0.18, 0.2);
      led.name = 'breaker-led';
      g.add(led);
      beacon = this.makeBeacon('#ff4433', 0.9);
      g.add(beacon);
    } else if (def.kind === 'jammer') {
      const tripod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 0.45), this.mats.metal_dark);
      tripod.position.y = 0.425;
      g.add(tripod);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.35, 8), this.mats.metal_rust);
      mast.position.y = 1.45;
      g.add(mast);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ff2b22' })
      );
      led.position.y = 2.15;
      led.name = 'jammer-led';
      g.add(led);
      beacon = this.makeBeacon('#ff3322', 2.45);
      g.add(beacon);
    } else if (def.kind === 'ammo_shotgun') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.18, 0.22),
        new THREE.MeshStandardMaterial({ color: '#8a2520', roughness: 0.55, metalness: 0.15 })
      );
      box.position.y = 0.09;
      g.add(box);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.035, 0.23), this.mats.hazard);
      strip.position.y = 0.11;
      g.add(strip);
      beacon = this.makeBeacon('#ff8c52', 0.42);
      g.add(beacon);
    } else if (def.kind === 'ammo_pistol') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, 0.18),
        new THREE.MeshStandardMaterial({ color: '#465239', roughness: 0.65, metalness: 0.35 })
      );
      box.position.y = 0.07;
      g.add(box);
      beacon = this.makeBeacon('#b8c882', 0.36);
      g.add(beacon);
    } else if (def.kind === 'medkit') {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.22, 0.16),
        new THREE.MeshStandardMaterial({ color: '#c8bfb0', roughness: 0.72 })
      );
      bag.position.y = 0.11;
      g.add(bag);
      const crossMat = new THREE.MeshBasicMaterial({ color: '#b82520' });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.02), crossMat);
      c1.position.set(0, 0.11, 0.082);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.02), crossMat);
      c2.position.set(0, 0.11, 0.082);
      g.add(c1, c2);
      beacon = this.makeBeacon('#ff5555', 0.45);
      g.add(beacon);
    } else if (def.kind === 'exit_gate') {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.18), this.mats.metal_dark);
      g.add(panel);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 0.04),
        new THREE.MeshBasicMaterial({ color: '#ff3322' })
      );
      led.position.set(0, 0.12, 0.095);
      led.name = 'exit-led';
      g.add(led);
      beacon = this.makeBeacon('#ff3322', 0.65);
      g.add(beacon);
    }

    return { mesh: g, beacon };
  }

  private makeBeacon(color: string, y: number): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 })
    );
    m.position.y = y;
    return m;
  }

  /** Creates industrial floodlight pole or ceiling lamp fixture */
  public createLampFixture(
    kind: 'flood' | 'fluorescent' | 'beacon' | 'bulb',
    colorHex: number,
    intensity: number,
    distance: number
  ): { group: THREE.Group; light: THREE.PointLight; bulbMat: THREE.MeshStandardMaterial } {
    const group = new THREE.Group();
    const bulbMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: kind === 'beacon' ? 2.4 : 1.9,
      roughness: 0.2,
    });

    if (kind === 'flood') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 8), this.mats.metal_rust);
      pole.position.y = -3.8;
      group.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.5), this.mats.metal_dark);
      head.position.y = 0.08;
      group.add(head);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.38), bulbMat);
      lens.position.y = -0.08;
      group.add(lens);
    } else if (kind === 'fluorescent') {
      const casing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 0.26), this.mats.metal_dark);
      casing.position.y = 0.05;
      group.add(casing);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.12), bulbMat);
      tube.position.y = -0.02;
      group.add(tube);
    } else {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(kind === 'beacon' ? 0.14 : 0.1, 8, 8), bulbMat);
      group.add(bulb);
    }

    const light = new THREE.PointLight(colorHex, intensity, distance, 1.6);
    light.position.y = kind === 'flood' ? -0.45 : -0.18;
    group.add(light);

    return { group, light, bulbMat };
  }

  public createOilDrum(x: number, y: number, z: number, colorHex: string): THREE.Mesh {
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.96, 12),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62, metalness: 0.55 })
    );
    drum.position.set(x, y + 0.48, z);
    drum.castShadow = true;
    drum.receiveShadow = true;
    return drum;
  }
}
