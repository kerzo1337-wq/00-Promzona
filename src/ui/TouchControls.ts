import { InputManager } from '../core/Input';
import { TouchLayoutMap } from '../core/SettingsManager';
import { getTranslations, Language } from '../core/i18n';

/**
 * Ergonomic multi-touch mobile controls engineered for 2, 3, and 4-finger claw play:
 * - Floating left movement joystick with sprint threshold
 * - Isolated pointer-ID tracking across look zone, fire-drag, ADS, crouch, jump, and squad command
 * - Delta clamping (+/-85px) prevents palm rejection or pointer-swap camera snaps
 * - Blur & visibility guards ensure held buttons never get stuck
 */
export class TouchControls {
  private root: HTMLDivElement;
  private joyBase: HTMLDivElement;
  private joyKnob: HTMLDivElement;
  private joyGhost: HTMLDivElement;
  private fireBtn: HTMLButtonElement;
  private adsBtn: HTMLButtonElement;
  private kickBtn: HTMLButtonElement;
  private reloadBtn: HTMLButtonElement;
  private switchBtn: HTMLButtonElement;
  private flashBtn: HTMLButtonElement;
  private jumpBtn: HTMLButtonElement;
  private crouchBtn: HTMLButtonElement;
  private squadBtn: HTMLButtonElement;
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

    this.joyGhost = document.createElement('div');
    this.joyGhost.className = 'joystick-anchor-hint';

    this.joyBase = document.createElement('div');
    this.joyBase.className = 'joystick-base';
    this.joyKnob = document.createElement('div');
    this.joyKnob.className = 'joystick-knob';
    this.joyBase.appendChild(this.joyKnob);

    this.fireBtn = this.makeBtn('t-btn t-fire', 'ОГОНЬ');
    this.adsBtn = this.makeBtn('t-btn t-ads', 'ADS');
    this.kickBtn = this.makeBtn('t-btn t-kick', 'УДАР');
    this.reloadBtn = this.makeBtn('t-btn t-reload', 'R');
    this.switchBtn = this.makeBtn('t-btn t-switch', '1–8');
    this.flashBtn = this.makeBtn('t-btn t-flash', 'СВЕТ');
    this.jumpBtn = this.makeBtn('t-btn t-jump', 'ПРЫЖОК');
    this.crouchBtn = this.makeBtn('t-btn t-crouch', 'ПРИСЕД');
    this.squadBtn = this.makeBtn('t-btn t-squad', 'ОТРЯД');
    this.interactBtn = this.makeBtn('t-btn t-interact', 'ДЕЙСТВИЕ');

    this.root.append(
      moveZone,
      lookZone,
      this.joyGhost,
      this.joyBase,
      this.fireBtn,
      this.adsBtn,
      this.kickBtn,
      this.reloadBtn,
      this.switchBtn,
      this.flashBtn,
      this.jumpBtn,
      this.crouchBtn,
      this.squadBtn,
      this.interactBtn
    );
    container.appendChild(this.root);

    const clampDelta = (v: number): number => Math.max(-85, Math.min(85, v));

    // Floating left joystick (multi-touch isolated)
    moveZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.movePointerId !== null) return;
      this.movePointerId = e.pointerId;
      try { moveZone.setPointerCapture(e.pointerId); } catch {}
      this.moveOriginX = e.clientX;
      this.moveOriginY = e.clientY;
      this.joyBase.style.left = `${e.clientX}px`;
      this.joyBase.style.top = `${e.clientY}px`;
      this.joyBase.style.display = 'block';
      this.joyGhost.style.opacity = '0';
      this.joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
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
      this.joyKnob.style.transform = `translate3d(${kx}px, ${ky}px, 0px)`;
      const normX = kx / maxR;
      const normZ = -ky / maxR;
      this.input.setTouchMove(normX, normZ, dist > maxR * 0.92 && normZ > 0.65);
    });
    const endMove = (e: PointerEvent) => {
      if (e.pointerId !== this.movePointerId) return;
      this.movePointerId = null;
      this.joyBase.style.display = 'none';
      this.joyGhost.style.opacity = '';
      this.input.setTouchMove(0, 0, false);
    };
    moveZone.addEventListener('pointerup', endMove);
    moveZone.addEventListener('pointercancel', endMove);

    // Right swipe look zone (independent pointer ID from claw action buttons)
    lookZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.lookPointerId !== null) return;
      this.lookPointerId = e.pointerId;
      try { lookZone.setPointerCapture(e.pointerId); } catch {}
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
    });
    lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.lookPointerId) return;
      const dx = clampDelta(e.clientX - this.lookLastX);
      const dy = clampDelta(e.clientY - this.lookLastY);
      this.input.addTouchLook(dx, dy);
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
      if (this.firePointerId !== null) return;
      this.firePointerId = e.pointerId;
      try { this.fireBtn.setPointerCapture(e.pointerId); } catch {}
      this.fireLastX = e.clientX;
      this.fireLastY = e.clientY;
      this.fireBtn.classList.add('active');
      this.input.setTouchFire(true);
    });
    this.fireBtn.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.firePointerId) return;
      const dx = clampDelta(e.clientX - this.fireLastX);
      const dy = clampDelta(e.clientY - this.fireLastY);
      this.input.addTouchLook(dx, dy);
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

    // Independent claw action buttons
    this.adsBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const on = this.input.toggleTouchAds();
      this.adsBtn.classList.toggle('active', on);
    });

    this.crouchBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const on = this.input.toggleTouchCrouch();
      this.crouchBtn.classList.toggle('active', on);
    });

    this.squadBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerSquadCommand();
      this.pulse(this.squadBtn);
    });

    this.kickBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerKick();
      this.pulse(this.kickBtn);
    });
    this.reloadBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerReload();
      this.pulse(this.reloadBtn);
    });
    this.switchBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerSwitchWeapon();
      this.pulse(this.switchBtn);
    });
    this.flashBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerFlashlight();
      this.pulse(this.flashBtn);
    });
    this.jumpBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerJump();
      this.pulse(this.jumpBtn);
    });
    this.interactBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.input.triggerInteract();
      this.pulse(this.interactBtn);
    });

    window.addEventListener('blur', () => this.resetActiveTouches());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetActiveTouches();
    });
  }

  private resetActiveTouches(): void {
    this.movePointerId = null;
    this.lookPointerId = null;
    this.firePointerId = null;
    this.joyBase.style.display = 'none';
    this.joyGhost.style.opacity = '';
    this.fireBtn.classList.remove('active');
    this.input.setTouchFire(false);
    this.input.setTouchMove(0, 0, false);
  }

  public applyLanguage(lang: Language): void {
    const tr = getTranslations(lang);
    this.fireBtn.textContent = tr.touchFire;
    this.adsBtn.textContent = tr.touchAds;
    this.kickBtn.textContent = tr.touchKick;
    this.reloadBtn.textContent = tr.touchReload;
    this.switchBtn.textContent = tr.touchSwitch;
    this.flashBtn.textContent = tr.touchFlash;
    this.jumpBtn.textContent = tr.touchJump;
    this.crouchBtn.textContent = tr.touchCrouch;
    this.squadBtn.textContent = tr.touchSquad;
    if (!this.interactBtn.textContent) {
      this.interactBtn.textContent = tr.touchInteract;
    }
  }

  public applyLayout(layout: TouchLayoutMap): void {
    const place = (el: HTMLElement, t: { x: number; y: number; scale: number; opacity: number }) => {
      el.style.left = `${t.x * 100}%`;
      el.style.top = `${t.y * 100}%`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = `translate3d(-50%, -50%, 0) scale(${t.scale})`;
      el.style.opacity = String(t.opacity);
    };
    place(this.fireBtn, layout.fire);
    place(this.adsBtn, layout.ads);
    place(this.kickBtn, layout.kick);
    place(this.reloadBtn, layout.reload);
    place(this.switchBtn, layout.switch);
    place(this.flashBtn, layout.flash);
    place(this.jumpBtn, layout.jump);
    place(this.crouchBtn, layout.crouch);
    place(this.squadBtn, layout.squad);
    place(this.interactBtn, layout.interact);
    place(this.joyGhost, layout.joystick);
    this.joyGhost.style.opacity = String(Math.min(0.45, layout.joystick.opacity * 0.45));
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
      this.resetActiveTouches();
      this.adsBtn.classList.remove('active');
      this.crouchBtn.classList.remove('active');
      this.input.setTouchAds(false);
      this.input.setTouchCrouch(false);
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
