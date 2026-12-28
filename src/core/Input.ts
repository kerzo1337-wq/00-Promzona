export interface InputSnapshot {
  moveX: number; // -1..1 right
  moveZ: number; // -1..1 forward (positive = forward)
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  crouch: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  adsHeld: boolean;
  kickJustPressed: boolean;
  reloadJustPressed: boolean;
  interactJustPressed: boolean;
  flashlightJustPressed: boolean;
  switchWeaponJustPressed: boolean;
  squadCommandJustPressed: boolean;
  selectWeapon: number | null;
  wheelDelta: -1 | 0 | 1;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  inspectJustPressed: boolean;
  armoryJustPressed: boolean;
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
  private squadJust = false;
  private jumpJust = false;
  private inspectJust = false;
  private armoryJust = false;
  private pauseJust = false;
  private selectWeapon: number | null = null;
  private wheelDelta: -1 | 0 | 1 = 0;

  // Touch state driven by TouchControls
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;
  private touchCrouch = false;
  private touchFireHeld = false;
  private touchFireJust = false;
  private touchAdsToggled = false;
  private touchLookDX = 0;
  private touchLookDY = 0;

  private enabled = false;
  private uiBlocked = false;
  private pointerLocked = false;
  private canvas: HTMLCanvasElement;
  public onPointerLockChange?: (locked: boolean) => void;
  public onFirstGesture?: () => void;

  public mouseSensitivity = 1.0;
  public touchSensitivity = 1.0;
  public adsSensitivity = 0.7;
  public invertY = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  public setUiBlocked(blocked: boolean): void {
    this.uiBlocked = blocked;
    if (blocked) {
      this.clearHeldState();
    }
  }

  public isUiBlocked(): boolean {
    return this.uiBlocked;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clearHeldState();
    }
  }

  public clearHeldState(): void {
    this.keys.clear();
    this.mouseFireHeld = false;
    this.mouseFireJust = false;
    this.mouseAdsHeld = false;
    this.touchFireHeld = false;
    this.touchFireJust = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    this.lookDX = 0;
    this.lookDY = 0;
    this.touchLookDX = 0;
    this.touchLookDY = 0;
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public requestPointerLock(): void {
    if (this.isTouchDevice()) return;
    try {
      const maybePromise = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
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

  public toggleTouchCrouch(): boolean {
    this.touchCrouch = !this.touchCrouch;
    return this.touchCrouch;
  }

  public setTouchCrouch(held: boolean): void {
    this.touchCrouch = held;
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

  public triggerSquadCommand(): void {
    this.squadJust = true;
  }

  public triggerJump(): void {
    this.jumpJust = true;
  }

  public triggerInspect(): void {
    this.inspectJust = true;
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

    const adsActive = this.mouseAdsHeld || this.touchAdsToggled;
    const adsMult = adsActive ? this.adsSensitivity : 1.0;
    const ySign = this.invertY ? -1 : 1;

    const snap: InputSnapshot = {
      moveX,
      moveZ,
      lookDeltaX: (this.lookDX * 0.0022 * this.mouseSensitivity + this.touchLookDX * 0.0052 * this.touchSensitivity) * adsMult,
      lookDeltaY: (this.lookDY * 0.0022 * this.mouseSensitivity + this.touchLookDY * 0.0044 * this.touchSensitivity) * adsMult * ySign,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint,
      crouch: this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.touchCrouch,
      fireHeld: this.mouseFireHeld || this.touchFireHeld,
      fireJustPressed: this.mouseFireJust || this.touchFireJust,
      adsHeld: adsActive,
      kickJustPressed: this.kickJust,
      reloadJustPressed: this.reloadJust,
      interactJustPressed: this.interactJust,
      flashlightJustPressed: this.flashJust,
      switchWeaponJustPressed: this.switchJust,
      squadCommandJustPressed: this.squadJust,
      selectWeapon: this.selectWeapon,
      wheelDelta: this.wheelDelta,
      jumpJustPressed: this.jumpJust,
      jumpHeld: this.keys.has('Space'),
      inspectJustPressed: this.inspectJust,
      armoryJustPressed: this.armoryJust,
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
    this.squadJust = false;
    this.jumpJust = false;
    this.inspectJust = false;
    this.armoryJust = false;
    this.pauseJust = false;
    this.selectWeapon = null;
    this.wheelDelta = 0;

    return snap;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', this.onPointerLock);
  }

  private onWindowBlur = (): void => {
    this.clearHeldState();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldState();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.onFirstGesture?.();
    if (e.code === 'Escape') {
      if (!this.uiBlocked) this.pauseJust = true;
      return;
    }
    if (!this.enabled || this.uiBlocked) return;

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
      if (e.code === 'KeyG') this.squadJust = true;
      if (e.code === 'Space') this.jumpJust = true;
      if (e.code === 'KeyY' || e.code === 'KeyH') this.inspectJust = true;
      if (e.code === 'KeyB' || e.code === 'KeyU') this.armoryJust = true;
      if (e.code === 'Digit1') this.selectWeapon = 0;
      if (e.code === 'Digit2') this.selectWeapon = 1;
      if (e.code === 'Digit3') this.selectWeapon = 2;
      if (e.code === 'Digit4') this.selectWeapon = 3;
      if (e.code === 'Digit5') this.selectWeapon = 4;
      if (e.code === 'Digit6') this.selectWeapon = 5;
      if (e.code === 'Digit7') this.selectWeapon = 6;
      if (e.code === 'Digit8') this.selectWeapon = 7;
    }
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || this.uiBlocked || !this.pointerLocked) return;
    // Guard against huge browser jumps upon lock
    if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
    this.lookDX += e.movementX;
    this.lookDY += e.movementY;
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.onFirstGesture?.();
    if (!this.enabled || this.uiBlocked) return;
    if (e.target !== this.canvas) return;
    if (!this.pointerLocked && !this.isTouchDevice() && e.button === 0) {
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

  private onWheel = (e: WheelEvent): void => {
    if (!this.enabled || this.uiBlocked) return;
    if (Math.abs(e.deltaY) < 4) return;
    this.wheelDelta = e.deltaY > 0 ? 1 : -1;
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
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onPointerLock);
  }
}
