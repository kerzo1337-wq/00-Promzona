import * as THREE from 'three';
import { WeaponId } from '../gameplay/WeaponCatalog';
import { buildWeaponMesh, BuiltWeaponMesh } from '../models/weapons/WeaponMeshFactory';

/**
 * Interactive 3D Weapon Shop Preview studio renderer.
 * Supports pointer orbit drag, wheel zoom, smooth idle turntable, and instant 50-weapon switching.
 */
export class WeaponPreview3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private pivot = new THREE.Group();
  private currentWeaponGroup: THREE.Group | null = null;
  private currentBuilt: BuiltWeaponMesh | null = null;
  private localGeoms: THREE.BufferGeometry[] = [];
  private localMats: THREE.Material[] = [];

  private yaw = 0.58;
  private pitch = 0.14;
  private targetYaw = 0.58;
  private targetPitch = 0.14;
  private distance = 1.02;
  private targetDistance = 1.02;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private autoRotateTimer = 0;
  private rafId: number | null = null;
  private lastTime = performance.now();
  private canvas: HTMLCanvasElement;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, initialWeaponId: WeaponId) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 20);
    this.scene.add(this.pivot);

    // 3-Point studio lighting for crisp PS3-grade metal/polymer definition
    const hemi = new THREE.HemisphereLight('#bfd9ff', '#271e16', 1.45);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff1db', 2.4);
    key.position.set(1.8, 2.2, 2.1);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#6eb8ff', 1.65);
    rim.position.set(-2.2, 0.9, -1.7);
    this.scene.add(rim);

    const fill = new THREE.PointLight('#ff9c42', 1.15, 6);
    fill.position.set(0.4, -0.7, 1.4);
    this.scene.add(fill);

    // Tactical brushed metal display turntable ring
    const ringGeo = new THREE.RingGeometry(0.32, 0.355, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#e59a38',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -0.22;
    this.scene.add(ring);
    this.localGeoms.push(ringGeo);
    this.localMats.push(ringMat);

    const plateGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.024, 36);
    const plateMat = new THREE.MeshStandardMaterial({
      color: '#171c22',
      roughness: 0.45,
      metalness: 0.72,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.y = -0.235;
    this.scene.add(plate);
    this.localGeoms.push(plateGeo);
    this.localMats.push(plateMat);

    this.bindEvents();
    this.setWeapon(initialWeaponId);
    this.resize();
    this.loop(performance.now());
  }

  public setWeapon(weaponId: WeaponId): void {
    if (this.disposed) return;
    if (this.currentWeaponGroup) {
      this.pivot.remove(this.currentWeaponGroup);
      this.disposeWeaponGeometries(this.currentWeaponGroup);
      this.currentWeaponGroup = null;
      this.currentBuilt = null;
    }

    const built = buildWeaponMesh(weaponId);
    this.currentBuilt = built;
    const holder = new THREE.Group();
    // Orient weapon profile cleanly horizontal in studio showcase
    built.root.rotation.set(0, Math.PI / 2, 0);
    holder.add(built.root);

    // Auto-center and normalize scale to fit display pedestal
    const box = new THREE.Box3().setFromObject(holder);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(0.2, size.x, size.y, size.z);
    const targetSpan = 0.72;
    const scale = targetSpan / maxDim;
    holder.scale.setScalar(scale);
    holder.position.set(-center.x * scale, -center.y * scale + 0.02, -center.z * scale);

    this.pivot.add(holder);
    this.currentWeaponGroup = holder;
    if (this.currentBuilt?.muzzleFlash) {
      this.currentBuilt.muzzleFlash.visible = false;
    }
    this.targetDistance = 0.98;
    this.autoRotateTimer = 0.35;
  }

  private disposeWeaponGeometries(group: THREE.Object3D): void {
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
    });
  }

  public resize(): void {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width || this.canvas.width || 460));
    const h = Math.max(160, Math.floor(rect.height || this.canvas.height || 260));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.dragging = true;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.autoRotateTimer = 1.6;
    this.canvas.setPointerCapture?.(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.targetYaw += dx * 0.011;
    this.targetPitch = Math.max(-0.55, Math.min(0.68, this.targetPitch + dy * 0.008));
    this.autoRotateTimer = 1.8;
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.dragging = false;
    try {
      this.canvas.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.targetDistance = Math.max(0.58, Math.min(1.55, this.targetDistance + e.deltaY * 0.0009));
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onWindowResize);
  }

  private onWindowResize = (): void => {
    this.resize();
  };

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.autoRotateTimer > 0) {
      this.autoRotateTimer -= dt;
    } else if (!this.dragging) {
      this.targetYaw += dt * 0.42;
    }

    const alpha = 1 - Math.exp(-12 * dt);
    this.yaw += (this.targetYaw - this.yaw) * alpha;
    this.pitch += (this.targetPitch - this.pitch) * alpha;
    this.distance += (this.targetDistance - this.distance) * alpha;

    this.pivot.rotation.y = this.yaw;
    this.pivot.rotation.x = this.pitch;
    this.camera.position.set(0, 0.03, this.distance);
    this.camera.lookAt(0, 0.0, 0);

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onWindowResize);
    if (this.currentWeaponGroup) {
      this.disposeWeaponGeometries(this.currentWeaponGroup);
      this.currentWeaponGroup = null;
    }
    for (const g of this.localGeoms) g.dispose();
    for (const m of this.localMats) m.dispose();
    this.renderer.dispose();
  }
}
