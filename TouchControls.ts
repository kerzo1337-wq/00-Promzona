import { InputManager } from '../core/Input';

/**
 * Ergonomic landscape mobile touch controls:
 * - Floating left movement joystick with sprint threshold
 * - Right swipe look zone
 * - FIRE button supports dragging while held for seamless target tracking
 * - Context-sensitive INTERACT button appears only near doors/switches/items
 */
export class TouchControls {
  private root: HTMLDivElement;
  private joyBase: HTMLDivElement;
  private joyKnob: HTMLDivElement;
  private fireBtn: HTMLButtonElement;
  private adsBtn: HTMLButtonElement;
  private interactBtn: HTMLButtonElement;
  private input: InputManager;

  private movePointerId: number | null = null;
  private moveOriginX = 0;
  private moveOriginY = 0;

  private lookPointerId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;

  private firePointerId: number | null = null;
  private fireLastX = 0;
  private fireLastY = 0;

  public visible = false;

  constructor(container: HTMLElement, input: InputManager) {
    this.input = input;
    this.root = document.createElement('div');
    this.root.className = 'touch-layer';
    this.root.style.display = 'none';

    const moveZone = document.createElement('div');
    moveZone.className = 'touch-move-zone';
    const lookZone = document.createElement('div');
    lookZone.className = 'touch-look-zone';

    this.joyBase = document.createElement('div');
    this.joyBase.className = 'joystick-base';
    this.joyKnob = document.createElement('div');
    this.joyKnob.className = 'joystick-knob';
    this.joyBase.appendChild(this.joyKnob);

    this.fireBtn = this.makeBtn('t-btn t-fire', 'ОГОНЬ');
    this.adsBtn = this.makeBtn('t-btn t-ads', 'ADS');
    const kickBtn = this.makeBtn('t-btn t-kick', 'УДАР');
    const reloadBtn = this.makeBtn('t-btn t-reload', 'R');
    const switchBtn = this.makeBtn('t-btn t-switch', '1 / 2');
    const flashBtn = this.makeBtn('t-btn t-flash', 'СВЕТ');
    this.interactBtn = this.makeBtn('t-btn t-interact', 'ДЕЙСТВИЕ');

    this.root.append(
      moveZone,
      lookZone,
      this.joyBase,
      this.fireBtn,
      this.adsBtn,
      kickBtn,
      reloadBtn,
      switchBtn,
      flashBtn,
      this.interactBtn
    );
    container.appendChild(this.root);

    // Floating left joystick
    moveZone.addEventListener('pointerdown', (e) => {
      if (this.movePointerId !== null) return;
      this.movePointerId = e.pointerId;
      moveZone.setPointerCapture(e.pointerId);
      this.moveOriginX = e.clientX;
      this.moveOriginY = e.clientY;
      this.joyBase.style.left = `${e.clientX}px`;
      this.joyBase.style.top = `${e.clientY}px`;
      this.joyBase.style.display = 'block';
      this.joyKnob.style.transform = 'translate(0px, 0px)';
    });
    moveZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.movePointerId) return;
      const dx = e.clientX - this.moveOriginX;
      const dy = e.clientY - this.moveOriginY;
      const maxR = 46;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      this.joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
      const normX = kx / maxR;
      const normZ = -ky / maxR;
      this.input.setTouchMove(normX, normZ, dist > maxR * 0.92 && normZ > 0.65);
    });
    const endMove = (e: PointerEvent) => {
      if (e.pointerId !== this.movePointerId) return;
      this.movePointerId = null;
      this.joyBase.style.display = 'none';
      this.input.setTouchMove(0, 0, false);
    };
    moveZone.addEventListener('pointerup', endMove);
    moveZone.addEventListener('pointercancel', endMove);

    // Right swipe look zone
    lookZone.addEventListener('pointerdown', (e) => {
      if (this.lookPointerId !== null) return;
      this.lookPointerId = e.pointerId;
      lookZone.setPointerCapture(e.pointerId);
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
    });
    lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.lookPointerId) return;
      this.input.addTouchLook(e.clientX - this.lookLastX, e.clientY - this.lookLastY);
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
    });
    const endLook = (e: PointerEvent) => {
      if (e.pointerId !== this.lookPointerId) return;
      this.lookPointerId = null;
    };
    lookZone.addEventListener('pointerup', endLook);
    lookZone.addEventListener('pointercancel', endLook);

    // FIRE button with simultaneous drag-to-aim tracking
    this.fireBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.firePointerId = e.pointerId;
      this.fireBtn.setPointerCapture(e.pointerId);
      this.fireLastX = e.clientX;
      this.fireLastY = e.clientY;
      this.fireBtn.classList.add('active');
      this.input.setTouchFire(true);
    });
    this.fireBtn.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.firePointerId) return;
      this.input.addTouchLook(e.clientX - this.fireLastX, e.clientY - this.fireLastY);
      this.fireLastX = e.clientX;
      this.fireLastY = e.clientY;
    });
    const endFire = (e: PointerEvent) => {
      if (e.pointerId !== this.firePointerId) return;
      this.firePointerId = null;
      this.fireBtn.classList.remove('active');
      this.input.setTouchFire(false);
    };
    this.fireBtn.addEventListener('pointerup', endFire);
    this.fireBtn.addEventListener('pointercancel', endFire);

    // ADS toggle button
    this.adsBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const on = this.input.toggleTouchAds();
      this.adsBtn.classList.toggle('active', on);
    });

    kickBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerKick();
      this.pulse(kickBtn);
    });
    reloadBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerReload();
      this.pulse(reloadBtn);
    });
    switchBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerSwitchWeapon();
      this.pulse(switchBtn);
    });
    flashBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerFlashlight();
      this.pulse(flashBtn);
    });
    this.interactBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerInteract();
      this.pulse(this.interactBtn);
    });
  }

  private makeBtn(cls: string, label: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = cls;
    b.type = 'button';
    b.textContent = label;
    return b;
  }

  private pulse(el: HTMLElement): void {
    el.classList.add('active');
    window.setTimeout(() => el.classList.remove('active'), 110);
  }

  public setVisible(show: boolean): void {
    this.visible = show;
    this.root.style.display = show ? 'block' : 'none';
    if (!show) {
      this.joyBase.style.display = 'none';
      this.adsBtn.classList.remove('active');
      this.input.setTouchAds(false);
    }
  }

  public setInteractPrompt(label: string | null): void {
    if (label && this.visible) {
      this.interactBtn.textContent = label;
      this.interactBtn.style.display = 'flex';
    } else {
      this.interactBtn.style.display = 'none';
    }
  }
}
