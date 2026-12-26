export interface InputSnapshot {
  moveX: number; // -1..1 right
  moveZ: number; // -1..1 forward (positive = forward)
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  adsHeld: boolean;
  kickJustPressed: boolean;
  reloadJustPressed: boolean;
  interactJustPressed: boolean;
  flashlightJustPressed: boolean;
  switchWeaponJustPressed: boolean;
  selectWeapon: 0 | 1 | null;
  pauseJustPressed: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private mouseFireHeld = false;
  private mouseFireJust = false;
  private mouseAdsHeld = false;
  private lookDX = 0;
  private lookDY = 0;

  private kickJust = false;
  private reloadJust = false;
  private interactJust = false;
  private flashJust = false;
  private switchJust = false;
  private pauseJust = false;
  private selectWeapon: 0 | 1 | null = null;

  // Touch state driven by TouchControls
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;
  private touchFireHeld = false;
  private touchFireJust = false;
  private touchAdsToggled = false;
  private touchLookDX = 0;
  private touchLookDY = 0;

  private enabled = false;
  private pointerLocked = false;
  private canvas: HTMLCanvasElement;
  public onPointerLockChange?: (locked: boolean) => void;
  public onFirstGesture?: () => void;

  public mouseSensitivity = 1.0;
  public touchSensitivity = 1.0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.mouseFireHeld = false;
      this.mouseAdsHeld = false;
      this.touchFireHeld = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchSprint = false;
      this.lookDX = 0;
      this.lookDY = 0;
      this.touchLookDX = 0;
      this.touchLookDY = 0;
    }
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public requestPointerLock(): void {
    if (this.isTouchDevice()) return;
    try {
      this.canvas.requestPointerLock?.();
    } catch {
      // Ignore pointer lock rejection
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  public isTouchDevice(): boolean {
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0
    );
  }

  public setTouchMove(x: number, z: number, sprint: boolean): void {
    this.touchMoveX = x;
    this.touchMoveZ = z;
    this.touchSprint = sprint;
  }

  public addTouchLook(dx: number, dy: number): void {
    this.touchLookDX += dx;
    this.touchLookDY += dy;
  }

  public setTouchFire(held: boolean): void {
    if (held && !this.touchFireHeld) this.touchFireJust = true;
    this.touchFireHeld = held;
  }

  public toggleTouchAds(): boolean {
    this.touchAdsToggled = !this.touchAdsToggled;
    return this.touchAdsToggled;
  }

  public setTouchAds(held: boolean): void {
    this.touchAdsToggled = held;
  }

  public triggerKick(): void {
    this.kickJust = true;
  }

  public triggerReload(): void {
    this.reloadJust = true;
  }

  public triggerInteract(): void {
    this.interactJust = true;
  }

  public triggerFlashlight(): void {
    this.flashJust = true;
  }

  public triggerSwitchWeapon(): void {
    this.switchJust = true;
  }

  public triggerPause(): void {
    this.pauseJust = true;
  }

  public consume(): InputSnapshot {
    let moveX = this.touchMoveX;
    let moveZ = this.touchMoveZ;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const snap: InputSnapshot = {
      moveX,
      moveZ,
      lookDeltaX: this.lookDX * 0.0022 * this.mouseSensitivity + this.touchLookDX * 0.0052 * this.touchSensitivity,
      lookDeltaY: this.lookDY * 0.0022 * this.mouseSensitivity + this.touchLookDY * 0.0044 * this.touchSensitivity,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint,
      fireHeld: this.mouseFireHeld || this.touchFireHeld,
      fireJustPressed: this.mouseFireJust || this.touchFireJust,
      adsHeld: this.mouseAdsHeld || this.touchAdsToggled,
      kickJustPressed: this.kickJust,
      reloadJustPressed: this.reloadJust,
      interactJustPressed: this.interactJust,
      flashlightJustPressed: this.flashJust,
      switchWeaponJustPressed: this.switchJust,
      selectWeapon: this.selectWeapon,
      pauseJustPressed: this.pauseJust,
    };

    this.lookDX = 0;
    this.lookDY = 0;
    this.touchLookDX = 0;
    this.touchLookDY = 0;
    this.mouseFireJust = false;
    this.touchFireJust = false;
    this.kickJust = false;
    this.reloadJust = false;
    this.interactJust = false;
    this.flashJust = false;
    this.switchJust = false;
    this.pauseJust = false;
    this.selectWeapon = null;

    return snap;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', this.onPointerLock);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.onFirstGesture?.();
    if (e.code === 'Escape') {
      this.pauseJust = true;
      return;
    }
    if (!this.enabled) return;

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'KeyF' || e.code === 'KeyV') this.kickJust = true;
      if (e.code === 'KeyR') this.reloadJust = true;
      if (e.code === 'KeyE') this.interactJust = true;
      if (e.code === 'KeyL' || e.code === 'KeyT') this.flashJust = true;
      if (e.code === 'KeyQ') this.switchJust = true;
      if (e.code === 'Digit1') this.selectWeapon = 0;
      if (e.code === 'Digit2') this.selectWeapon = 1;
    }
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.pointerLocked) return;
    // Guard against huge browser jumps upon lock
    if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
    this.lookDX += e.movementX;
    this.lookDY += e.movementY;
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.onFirstGesture?.();
    if (!this.enabled) return;
    if (!this.pointerLocked && !this.isTouchDevice()) {
      this.requestPointerLock();
      return;
    }
    if (e.button === 0) {
      this.mouseFireHeld = true;
      this.mouseFireJust = true;
    } else if (e.button === 2) {
      this.mouseAdsHeld = true;
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseFireHeld = false;
    if (e.button === 2) this.mouseAdsHeld = false;
  };

  private onPointerLock = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    this.onPointerLockChange?.(this.pointerLocked);
  };

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('pointerlockchange', this.onPointerLock);
  }
}
