import {
  DEFAULT_TOUCH_LAYOUT,
  SettingsManager,
  TOUCH_ELEMENT_IDS,
  TouchHudElementId,
  TouchLayoutMap,
} from '../core/SettingsManager';
import { getTranslations } from '../core/i18n';

interface EditorNodeMeta {
  el: HTMLDivElement;
  id: TouchHudElementId;
}

/**
 * Fullscreen visual Touch HUD editor.
 * Allows dragging, resizing (70%-140%), opacity tuning (30%-100%), optional grid snapping,
 * saving/cancelling/resetting normalized viewport positions across mobile aspect ratios.
 */
export class HudEditor {
  private root: HTMLDivElement;
  private gridEl: HTMLDivElement;
  private stageEl: HTMLDivElement;
  private toolbarEl: HTMLDivElement;
  private inspectorEl: HTMLDivElement;
  private settings: SettingsManager;

  private draft: TouchLayoutMap = structuredClone(DEFAULT_TOUCH_LAYOUT);
  private snapToGrid = false;
  private selectedId: TouchHudElementId = 'fire';
  private nodes = new Map<TouchHudElementId, EditorNodeMeta>();

  private dragId: TouchHudElementId | null = null;
  private dragPointerId: number | null = null;
  private onDoneCallback?: (saved: boolean) => void;
  private onUiClick?: () => void;

  constructor(container: HTMLElement, settings: SettingsManager, onUiClick?: () => void) {
    this.settings = settings;
    this.onUiClick = onUiClick;

    this.root = document.createElement('div');
    this.root.className = 'hud-editor-overlay';
    this.root.style.display = 'none';

    this.gridEl = document.createElement('div');
    this.gridEl.className = 'hud-editor-grid';

    this.stageEl = document.createElement('div');
    this.stageEl.className = 'hud-editor-stage';

    this.toolbarEl = document.createElement('div');
    this.toolbarEl.className = 'hud-editor-toolbar';

    this.inspectorEl = document.createElement('div');
    this.inspectorEl.className = 'hud-editor-inspector';

    this.root.append(this.gridEl, this.stageEl, this.toolbarEl, this.inspectorEl);
    container.appendChild(this.root);

    // Block all pointer/touch/mouse events from leaking to the game canvas underneath
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click'] as const) {
      this.root.addEventListener(ev, (e) => {
        e.stopPropagation();
      });
    }

    this.buildNodes();
  }

  private buildNodes(): void {
    for (const id of TOUCH_ELEMENT_IDS) {
      const el = document.createElement('div');
      el.className = `ed-item ed-${id}`;
      el.dataset.id = id;

      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        this.select(id);
        this.dragId = id;
        this.dragPointerId = e.pointerId;
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
      });

      el.addEventListener('pointermove', (e) => {
        if (this.dragId !== id || e.pointerId !== this.dragPointerId) return;
        e.stopPropagation();
        const rect = this.stageEl.getBoundingClientRect();
        let nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        let ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        if (this.snapToGrid) {
          nx = Math.round(nx * 20) / 20;
          ny = Math.round(ny * 20) / 20;
        }
        this.draft[id].x = Math.min(0.95, Math.max(0.05, nx));
        this.draft[id].y = Math.min(0.94, Math.max(0.06, ny));
        this.applyNodeStyle(id);
      });

      const endDrag = (e: PointerEvent) => {
        if (this.dragId !== id || e.pointerId !== this.dragPointerId) return;
        e.stopPropagation();
        this.dragId = null;
        this.dragPointerId = null;
        el.classList.remove('dragging');
      };
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);

      this.stageEl.appendChild(el);
      this.nodes.set(id, { el, id });
    }
  }

  public open(onDone: (saved: boolean) => void): void {
    this.onDoneCallback = onDone;
    const s = this.settings.get();
    this.draft = structuredClone(s.touchLayout);
    this.snapToGrid = s.touchSnapToGrid;
    this.selectedId = 'fire';

    this.renderChrome();
    this.applyAllStyles();
    this.root.style.display = 'block';
  }

  public close(saved: boolean): void {
    this.root.style.display = 'none';
    this.dragId = null;
    this.dragPointerId = null;
    this.onDoneCallback?.(saved);
    this.onDoneCallback = undefined;
  }

  public isOpen(): boolean {
    return this.root.style.display !== 'none';
  }

  private select(id: TouchHudElementId): void {
    this.selectedId = id;
    for (const [k, meta] of this.nodes) {
      meta.el.classList.toggle('selected', k === id);
    }
    this.renderInspector();
  }

  private renderChrome(): void {
    const tr = getTranslations(this.settings.get().language);
    this.gridEl.style.display = this.snapToGrid ? 'block' : 'none';

    // Update labels inside forced-visible preview controls
    const labelMap: Record<TouchHudElementId, string> = {
      joystick: tr.touchMove,
      fire: tr.touchFire,
      ads: tr.touchAds,
      kick: tr.touchKick,
      reload: tr.touchReload,
      switch: tr.touchSwitch,
      flash: tr.touchFlash,
      jump: tr.touchJump,
      crouch: tr.touchCrouch,
      squad: tr.touchSquad,
      interact: tr.touchInteract,
      pause: 'II',
      ammo: '6 / 24',
      hp: 'HP 100',
    };
    for (const [id, meta] of this.nodes) {
      if (id === 'joystick') {
        meta.el.innerHTML = `<div class="ed-joy-knob"></div><span>${labelMap[id]}</span>`;
      } else {
        meta.el.textContent = labelMap[id];
      }
      meta.el.classList.toggle('selected', id === this.selectedId);
    }

    this.toolbarEl.innerHTML = `
      <div class="ed-title-wrap">
        <span class="ed-title">${tr.editorTitle}</span>
        <span class="ed-hint">${tr.editorHint}</span>
      </div>
      <div class="ed-actions">
        <button type="button" class="ed-chip ${this.snapToGrid ? 'active' : ''}" id="ed-snap">${tr.editorSnap}</button>
        <button type="button" class="ed-chip" id="ed-reset">${tr.editorReset}</button>
        <button type="button" class="ed-chip" id="ed-cancel">${tr.editorCancel}</button>
        <button type="button" class="ed-chip primary" id="ed-save">${tr.editorSave}</button>
      </div>
    `;

    this.toolbarEl.querySelector('#ed-snap')!.addEventListener('click', () => {
      this.onUiClick?.();
      this.snapToGrid = !this.snapToGrid;
      this.gridEl.style.display = this.snapToGrid ? 'block' : 'none';
      this.toolbarEl.querySelector('#ed-snap')!.classList.toggle('active', this.snapToGrid);
    });

    this.toolbarEl.querySelector('#ed-reset')!.addEventListener('click', () => {
      this.onUiClick?.();
      this.draft = structuredClone(DEFAULT_TOUCH_LAYOUT);
      this.applyAllStyles();
      this.renderInspector();
    });

    this.toolbarEl.querySelector('#ed-cancel')!.addEventListener('click', () => {
      this.onUiClick?.();
      this.close(false);
    });

    this.toolbarEl.querySelector('#ed-save')!.addEventListener('click', () => {
      this.onUiClick?.();
      this.settings.setTouchLayout(this.draft, this.snapToGrid);
      this.close(true);
    });

    this.renderInspector();
  }

  private renderInspector(): void {
    const tr = getTranslations(this.settings.get().language);
    const t = this.draft[this.selectedId];
    const name = tr.editorElements[this.selectedId] ?? this.selectedId;

    this.inspectorEl.innerHTML = `
      <span class="ed-sel-name">${name}</span>
      <label class="ed-slider-wrap">
        <span>${tr.editorScale} <b id="ed-sc-val">${Math.round(t.scale * 100)}%</b></span>
        <input type="range" id="ed-sc" min="0.7" max="1.4" step="0.05" value="${t.scale}" />
      </label>
      <label class="ed-slider-wrap">
        <span>${tr.editorOpacity} <b id="ed-op-val">${Math.round(t.opacity * 100)}%</b></span>
        <input type="range" id="ed-op" min="0.3" max="1.0" step="0.05" value="${t.opacity}" />
      </label>
    `;

    const sc = this.inspectorEl.querySelector('#ed-sc') as HTMLInputElement;
    const op = this.inspectorEl.querySelector('#ed-op') as HTMLInputElement;
    const scVal = this.inspectorEl.querySelector('#ed-sc-val')!;
    const opVal = this.inspectorEl.querySelector('#ed-op-val')!;

    sc.addEventListener('input', () => {
      const v = parseFloat(sc.value);
      this.draft[this.selectedId].scale = v;
      scVal.textContent = `${Math.round(v * 100)}%`;
      this.applyNodeStyle(this.selectedId);
    });
    op.addEventListener('input', () => {
      const v = parseFloat(op.value);
      this.draft[this.selectedId].opacity = v;
      opVal.textContent = `${Math.round(v * 100)}%`;
      this.applyNodeStyle(this.selectedId);
    });
  }

  private applyAllStyles(): void {
    for (const id of TOUCH_ELEMENT_IDS) {
      this.applyNodeStyle(id);
    }
  }

  private applyNodeStyle(id: TouchHudElementId): void {
    const meta = this.nodes.get(id);
    if (!meta) return;
    const t = this.draft[id];
    meta.el.style.left = `${t.x * 100}%`;
    meta.el.style.top = `${t.y * 100}%`;
    meta.el.style.transform = `translate3d(-50%, -50%, 0) scale(${t.scale})`;
    meta.el.style.opacity = String(t.opacity);
  }
}
