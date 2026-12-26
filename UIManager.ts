import { GameEngine, GameMode, HudState } from '../core/Engine';
import { TouchControls } from './TouchControls';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class UIManager {
  private layer: HTMLElement;
  private engine: GameEngine;
  private touch: TouchControls;

  private menuEl!: HTMLDivElement;
  private stagesEl!: HTMLDivElement;
  private settingsEl!: HTMLDivElement;
  private pauseEl!: HTMLDivElement;
  private deadEl!: HTMLDivElement;
  private victoryEl!: HTMLDivElement;
  private hudEl!: HTMLDivElement;
  private rotateEl!: HTMLDivElement;

  // Dynamic HUD nodes
  private hudObj!: HTMLElement;
  private hudSubObj!: HTMLElement;
  private hudTimer!: HTMLElement;
  private hudKills!: HTMLElement;
  private hudHpVal!: HTMLElement;
  private hudHpFill!: HTMLElement;
  private hudWeapon!: HTMLElement;
  private hudMag!: HTMLElement;
  private hudRes!: HTMLElement;
  private hudPips!: HTMLElement;
  private hudFlashPill!: HTMLElement;
  private hudKeyPill!: HTMLElement;
  private hudPowerPill!: HTMLElement;
  private hudPrompt!: HTMLElement;
  private hudPromptText!: HTMLElement;
  private hudToast!: HTMLElement;
  private hudToastTitle!: HTMLElement;
  private hudToastText!: HTMLElement;
  private hudLockHint!: HTMLElement;
  private chHit!: HTMLElement;
  private chLines: HTMLElement[] = [];

  private lastHud: HudState | null = null;
  private hitTimeout = 0;

  constructor(layer: HTMLElement, engine: GameEngine) {
    this.layer = layer;
    this.engine = engine;
    this.touch = new TouchControls(layer, engine.input);

    this.buildScreens();
    this.buildHud();
    this.buildRotateOverlay();

    this.engine.onModeChange = (mode) => this.handleMode(mode);
    this.engine.onHudUpdate = (state) => this.updateHud(state);
    this.engine.onShowTouchChange = (show) => {
      this.touch.setVisible(show);
      this.hudEl.classList.toggle('touch-hud', show);
    };
    this.engine.onHitmarker = (isKill) => this.flashHitmarker(isKill);
    this.engine.onStoryToast = (title, text) => this.showToast(title, text);

    this.handleMode('menu');
  }

  private buildScreens(): void {
    // === MAIN MENU ===
    this.menuEl = document.createElement('div');
    this.menuEl.className = 'screen-overlay';
    this.menuEl.innerHTML = `
      <div class="brand-tag">GraveZ Studio // gravex.dev</div>
      <h1 class="game-title">ПРОМЗОНА</h1>
      <div class="game-sub">Комплекс «Север-4» · Тактический рейд</div>
      <div class="menu-actions">
        <button class="btn primary" id="btn-play"><span>Начать рейд</span><span class="btn-meta">СЕКТОР 01</span></button>
        <button class="btn" id="btn-stages"><span>Этапы</span><span class="btn-meta">АВТОСЕЙВ</span></button>
        <button class="btn" id="btn-settings"><span>Настройки</span><span class="btn-meta">УПР / ЗВУК</span></button>
      </div>
      <div class="save-badge"><span class="save-dot"></span><span id="menu-save-text">Автосейв готов</span></div>
    `;
    this.layer.appendChild(this.menuEl);

    this.menuEl.querySelector('#btn-play')!.addEventListener('click', () => this.engine.startNewRun());
    this.menuEl.querySelector('#btn-stages')!.addEventListener('click', () => this.openStages());
    this.menuEl.querySelector('#btn-settings')!.addEventListener('click', () => this.openSettings());

    // === STAGES MODAL ===
    this.stagesEl = document.createElement('div');
    this.stagesEl.className = 'screen-overlay centered';
    this.stagesEl.style.display = 'none';
    this.stagesEl.style.zIndex = '40';
    this.layer.appendChild(this.stagesEl);

    // === SETTINGS MODAL ===
    this.settingsEl = document.createElement('div');
    this.settingsEl.className = 'screen-overlay centered';
    this.settingsEl.style.display = 'none';
    this.settingsEl.style.zIndex = '40';
    this.layer.appendChild(this.settingsEl);

    // === PAUSE ===
    this.pauseEl = document.createElement('div');
    this.pauseEl.className = 'screen-overlay centered';
    this.pauseEl.style.display = 'none';
    this.pauseEl.style.zIndex = '25';
    this.pauseEl.innerHTML = `
      <div class="modal-card" style="max-width:360px">
        <div class="modal-header"><span class="modal-title">Пауза</span></div>
        <div class="menu-actions" style="width:100%">
          <button class="btn primary" id="p-resume">Продолжить</button>
          <button class="btn" id="p-restart">Начать заново</button>
          <button class="btn" id="p-settings">Настройки</button>
          <button class="btn danger" id="p-menu">В меню</button>
        </div>
      </div>
    `;
    this.layer.appendChild(this.pauseEl);
    this.pauseEl.querySelector('#p-resume')!.addEventListener('click', () => this.engine.resumeGame());
    this.pauseEl.querySelector('#p-restart')!.addEventListener('click', () => this.engine.restartStage());
    this.pauseEl.querySelector('#p-settings')!.addEventListener('click', () => this.openSettings());
    this.pauseEl.querySelector('#p-menu')!.addEventListener('click', () => this.engine.returnToMenu());

    // === DEATH ===
    this.deadEl = document.createElement('div');
    this.deadEl.className = 'screen-overlay centered';
    this.deadEl.style.display = 'none';
    this.deadEl.innerHTML = `
      <div class="brand-tag" style="color:var(--red)">Сигнал потерян</div>
      <h2 class="game-title" style="font-size:clamp(38px,7vw,66px)">ЛИКВИДИРОВАН</h2>
      <div class="game-sub">Наёмники перехватили сектор</div>
      <div class="menu-actions">
        <button class="btn primary" id="d-retry">Повторить этап</button>
        <button class="btn" id="d-menu">В меню</button>
      </div>
    `;
    this.layer.appendChild(this.deadEl);
    this.deadEl.querySelector('#d-retry')!.addEventListener('click', () => this.engine.restartStage());
    this.deadEl.querySelector('#d-menu')!.addEventListener('click', () => this.engine.returnToMenu());

    // === VICTORY ===
    this.victoryEl = document.createElement('div');
    this.victoryEl.className = 'screen-overlay centered';
    this.victoryEl.style.display = 'none';
    this.layer.appendChild(this.victoryEl);
  }

  private buildHud(): void {
    this.hudEl = document.createElement('div');
    this.hudEl.className = 'hud-root';
    this.hudEl.style.display = 'none';
    this.hudEl.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-sector">СЕКТОР 01 · ЗАПАДНЫЙ ДВОР</div>
        <div class="hud-obj" id="hud-obj">Осмотреть КПП</div>
        <div class="hud-subobj" id="hud-subobj">Доп.: глушилка связи</div>
      </div>

      <div class="hud-top-right">
        <div class="hud-bottom-right" id="hud-ammo-box">
          <div class="weapon-name" id="hud-weapon">МР-133 · 12К</div>
          <div class="ammo-readout"><span id="hud-mag">6</span><span class="ammo-reserve" id="hud-res">/ 24</span></div>
          <div class="shell-pips" id="hud-pips"></div>
        </div>
        <div class="hud-stat" id="hud-timer">00:00</div>
        <div class="hud-stat" id="hud-kills">0/12</div>
        <button class="hud-icon-btn" id="hud-pause-btn" type="button">II</button>
      </div>

      <div class="lock-hint" id="hud-lock-hint" style="display:none">Кликните по экрану для захвата мыши · ESC — пауза</div>

      <div class="crosshair" id="hud-ch">
        <div class="ch-dot"></div>
        <div class="ch-line" data-dir="t" style="width:2px;height:8px;left:-1px;top:-14px"></div>
        <div class="ch-line" data-dir="b" style="width:2px;height:8px;left:-1px;top:6px"></div>
        <div class="ch-line" data-dir="l" style="height:2px;width:8px;top:-1px;left:-14px"></div>
        <div class="ch-line" data-dir="r" style="height:2px;width:8px;top:-1px;left:6px"></div>
        <div class="ch-hit" id="ch-hit"></div>
      </div>

      <div class="interact-prompt" id="hud-prompt" style="display:none">
        <span class="key-cap">E</span><span id="hud-prompt-text"></span>
      </div>

      <div class="story-toast" id="hud-toast" style="display:none">
        <div class="story-toast-title" id="hud-toast-title"></div>
        <div id="hud-toast-text"></div>
      </div>

      <div class="hud-bottom-left">
        <div class="hp-wrap">
          <div class="hp-val" id="hud-hp-val">100</div>
          <div class="hp-bar-bg"><div class="hp-bar-fill" id="hud-hp-fill" style="width:100%"></div></div>
        </div>
        <div class="status-pills">
          <span class="pill active" id="pill-flash">СВЕТ [L]</span>
          <span class="pill" id="pill-key">КАРТА</span>
          <span class="pill" id="pill-power">ПИТАНИЕ</span>
        </div>
      </div>
    `;
    this.layer.appendChild(this.hudEl);

    this.hudObj = this.hudEl.querySelector('#hud-obj')!;
    this.hudSubObj = this.hudEl.querySelector('#hud-subobj')!;
    this.hudTimer = this.hudEl.querySelector('#hud-timer')!;
    this.hudKills = this.hudEl.querySelector('#hud-kills')!;
    this.hudHpVal = this.hudEl.querySelector('#hud-hp-val')!;
    this.hudHpFill = this.hudEl.querySelector('#hud-hp-fill')!;
    this.hudWeapon = this.hudEl.querySelector('#hud-weapon')!;
    this.hudMag = this.hudEl.querySelector('#hud-mag')!;
    this.hudRes = this.hudEl.querySelector('#hud-res')!;
    this.hudPips = this.hudEl.querySelector('#hud-pips')!;
    this.hudFlashPill = this.hudEl.querySelector('#pill-flash')!;
    this.hudKeyPill = this.hudEl.querySelector('#pill-key')!;
    this.hudPowerPill = this.hudEl.querySelector('#pill-power')!;
    this.hudPrompt = this.hudEl.querySelector('#hud-prompt')!;
    this.hudPromptText = this.hudEl.querySelector('#hud-prompt-text')!;
    this.hudToast = this.hudEl.querySelector('#hud-toast')!;
    this.hudToastTitle = this.hudEl.querySelector('#hud-toast-title')!;
    this.hudToastText = this.hudEl.querySelector('#hud-toast-text')!;
    this.hudLockHint = this.hudEl.querySelector('#hud-lock-hint')!;
    this.chHit = this.hudEl.querySelector('#ch-hit')!;
    this.chLines = Array.from(this.hudEl.querySelectorAll('.ch-line'));

    const pauseBtn = this.hudEl.querySelector('#hud-pause-btn')!;
    for (const ev of ['pointerdown', 'mousedown', 'touchstart'] as const) {
      pauseBtn.addEventListener(ev, (e) => e.stopPropagation());
    }
    pauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.engine.pauseGame();
    });
    this.hudLockHint.addEventListener('click', () => this.engine.input.requestPointerLock());
  }

  private buildRotateOverlay(): void {
    this.rotateEl = document.createElement('div');
    this.rotateEl.className = 'rotate-overlay enabled';
    this.rotateEl.innerHTML = `
      <div class="rotate-icon"></div>
      <div class="brand-tag">ПРОМЗОНА</div>
      <p style="font-size:14px;color:var(--text)">Поверните смартфон горизонтально</p>
      <p style="font-size:11px;color:var(--muted);margin-top:6px">Оптимальный тактический режим</p>
    `;
    this.layer.appendChild(this.rotateEl);
  }

  private openStages(): void {
    const save = this.engine.saves.getData();
    const s1 = save.stages[1];
    this.stagesEl.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <span class="modal-title">Выбор этапа</span>
          <button class="hud-icon-btn" id="st-close">Закрыть</button>
        </div>
        <div class="stage-card">
          <div class="stage-info">
            <h3>01 · Западный двор и КПП</h3>
            <p>${s1?.completed ? `Пройден · Лучшее время ${formatTime(s1.bestTimeSec ?? 0)} · Точность ${s1.bestAccuracy ?? 0}%` : 'Не пройден · ~7 мин'}</p>
          </div>
          <button class="btn primary" style="padding:8px 16px;font-size:14px" id="st-play-1">Играть</button>
        </div>
        <div class="stage-card locked">
          <div class="stage-info">
            <h3>02 · Сборочный цех №2</h3>
            <p>Ожидает следующего обновления после теста Сектора 01</p>
          </div>
          <span class="btn-meta">СКОРО</span>
        </div>
        <div class="stage-card locked">
          <div class="stage-info">
            <h3>03 · Административный блок</h3>
            <p>Ожидает следующего обновления после теста Сектора 01</p>
          </div>
          <span class="btn-meta">СКОРО</span>
        </div>
      </div>
    `;
    this.stagesEl.style.display = 'flex';
    this.stagesEl.querySelector('#st-close')!.addEventListener('click', () => (this.stagesEl.style.display = 'none'));
    this.stagesEl.querySelector('#st-play-1')!.addEventListener('click', () => {
      this.stagesEl.style.display = 'none';
      this.engine.startNewRun();
    });
  }

  private openSettings(): void {
    const s = this.engine.saves.getSettings();
    this.settingsEl.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <span class="modal-title">Настройки</span>
          <button class="hud-icon-btn" id="set-close">Готово</button>
        </div>
        <div class="setting-row">
          <span>Громкость звука (<b id="vol-v">${Math.round(s.volume * 100)}%</b>)</span>
          <input type="range" id="set-vol" min="0" max="1" step="0.05" value="${s.volume}" />
        </div>
        <div class="setting-row">
          <span>Чувствительность мыши (<b id="ms-v">${s.mouseSensitivity.toFixed(1)}</b>)</span>
          <input type="range" id="set-ms" min="0.4" max="2.4" step="0.1" value="${s.mouseSensitivity}" />
        </div>
        <div class="setting-row">
          <span>Чувствительность тача (<b id="ts-v">${s.touchSensitivity.toFixed(1)}</b>)</span>
          <input type="range" id="set-ts" min="0.4" max="2.4" step="0.1" value="${s.touchSensitivity}" />
        </div>
        <div class="setting-row">
          <span>Вязкость прицела (тач)</span>
          <input type="checkbox" id="set-assist" ${s.aimAssist ? 'checked' : ''} />
        </div>
        <div class="setting-row">
          <span>Тест тач-кнопок на ПК</span>
          <input type="checkbox" id="set-touchdesk" ${s.showTouchOnDesktop ? 'checked' : ''} />
        </div>
      </div>
    `;
    this.settingsEl.style.display = 'flex';

    const bind = () => {
      const vol = parseFloat((this.settingsEl.querySelector('#set-vol') as HTMLInputElement).value);
      const ms = parseFloat((this.settingsEl.querySelector('#set-ms') as HTMLInputElement).value);
      const ts = parseFloat((this.settingsEl.querySelector('#set-ts') as HTMLInputElement).value);
      const assist = (this.settingsEl.querySelector('#set-assist') as HTMLInputElement).checked;
      const showTouch = (this.settingsEl.querySelector('#set-touchdesk') as HTMLInputElement).checked;
      this.settingsEl.querySelector('#vol-v')!.textContent = `${Math.round(vol * 100)}%`;
      this.settingsEl.querySelector('#ms-v')!.textContent = ms.toFixed(1);
      this.settingsEl.querySelector('#ts-v')!.textContent = ts.toFixed(1);
      this.engine.saves.updateSettings({
        volume: vol,
        mouseSensitivity: ms,
        touchSensitivity: ts,
        aimAssist: assist,
        showTouchOnDesktop: showTouch,
      });
      this.engine.applySettings();
    };
    this.settingsEl.querySelectorAll('input').forEach((el) => el.addEventListener('input', bind));
    this.settingsEl.querySelector('#set-close')!.addEventListener('click', () => (this.settingsEl.style.display = 'none'));
  }

  private handleMode(mode: GameMode): void {
    this.menuEl.style.display = mode === 'menu' ? 'flex' : 'none';
    this.hudEl.style.display = mode === 'playing' ? 'block' : 'none';
    this.pauseEl.style.display = mode === 'paused' ? 'flex' : 'none';
    this.deadEl.style.display = mode === 'dead' ? 'flex' : 'none';
    this.victoryEl.style.display = mode === 'victory' ? 'flex' : 'none';
    if (mode !== 'playing') this.touch.setVisible(false);

    if (mode === 'menu') {
      const s1 = this.engine.saves.getData().stages[1];
      const txt = this.menuEl.querySelector('#menu-save-text');
      if (txt) {
        txt.textContent = s1?.completed
          ? `Сектор 01 пройден · рекорд ${formatTime(s1.bestTimeSec ?? 0)}`
          : 'Автосейв активен · Локация 01 готова к рейду';
      }
    }

    if (mode === 'victory' && this.lastHud) {
      const h = this.lastHud;
      this.victoryEl.innerHTML = `
        <div class="modal-card" style="max-width:460px;text-align:center">
          <div class="brand-tag" style="color:var(--green)">Сектор 01 зачищен · Прогресс сохранён</div>
          <h2 class="game-title" style="font-size:44px">ЦЕХ №2 ОТКРЫТ</h2>
          <div class="stats-grid">
            <div class="stat-box"><label>Время рейда</label><span>${formatTime(h.elapsedSec)}</span></div>
            <div class="stat-box"><label>Устранено</label><span>${h.kills}/${h.totalEnemies}</span></div>
            <div class="stat-box"><label>Точность</label><span>${h.accuracy}%</span></div>
            <div class="stat-box"><label>Хедшоты / Прострелы</label><span>${h.headshots} / ${h.wallbangs}</span></div>
          </div>
          <div class="menu-actions" style="width:100%">
            <button class="btn primary" id="v-replay">Перепройти сектор</button>
            <button class="btn" id="v-menu">В меню</button>
          </div>
        </div>
      `;
      this.victoryEl.querySelector('#v-replay')!.addEventListener('click', () => this.engine.restartStage());
      this.victoryEl.querySelector('#v-menu')!.addEventListener('click', () => this.engine.returnToMenu());
    }
  }

  private updateHud(h: HudState): void {
    this.lastHud = h;
    this.hudObj.textContent = h.objectiveTitle;
    this.hudSubObj.textContent = h.objectiveSub;
    this.hudTimer.textContent = formatTime(h.elapsedSec);
    this.hudKills.textContent = `${h.kills}/${h.totalEnemies}`;

    this.hudHpVal.textContent = String(h.hp);
    this.hudHpFill.style.width = `${Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100))}%`;
    this.hudHpFill.style.background = h.hp < 35 ? 'var(--red)' : h.hp < 65 ? 'var(--amber)' : 'var(--text)';

    this.hudWeapon.textContent = h.reloading ? `${h.weaponName} · ПЕРЕЗ.` : h.weaponName;
    this.hudMag.textContent = String(h.mag);
    this.hudRes.textContent = `/ ${h.reserve}`;

    // Shell pips
    let pipsHtml = '';
    for (let i = 0; i < h.magSize; i++) {
      const full = i < h.mag;
      pipsHtml += `<span class="shell-pip ${full ? 'full' : ''} ${h.weaponId === 1 ? 'brass' : ''}"></span>`;
    }
    this.hudPips.innerHTML = pipsHtml;

    this.hudFlashPill.className = `pill ${h.flashlightOn ? 'active' : ''}`;
    this.hudKeyPill.className = `pill ${h.hasKeycard ? 'ok' : ''}`;
    this.hudPowerPill.className = `pill ${h.hasBreaker ? 'ok' : ''}`;

    // Crosshair gap scaling
    const gap = Math.max(4, Math.min(26, h.crosshairSpread));
    for (const el of this.chLines) {
      const d = el.dataset.dir;
      if (d === 't') el.style.top = `${-gap - 8}px`;
      if (d === 'b') el.style.top = `${gap}px`;
      if (d === 'l') el.style.left = `${-gap - 8}px`;
      if (d === 'r') el.style.left = `${gap}px`;
    }

    // Interact prompt (desktop badge + mobile button)
    if (h.interactPrompt && h.mode === 'playing') {
      if (this.touch.visible) {
        this.hudPrompt.style.display = 'none';
        this.touch.setInteractPrompt(h.interactPrompt);
      } else {
        this.hudPromptText.textContent = h.interactPrompt;
        this.hudPrompt.style.display = 'flex';
        this.touch.setInteractPrompt(null);
      }
    } else {
      this.hudPrompt.style.display = 'none';
      this.touch.setInteractPrompt(null);
    }

    // Show click-to-lock reminder only on desktop when unlocked
    this.hudLockHint.style.display =
      h.mode === 'playing' && !h.isTouch && !h.pointerLocked && !this.touch.visible ? 'block' : 'none';
  }

  private flashHitmarker(isKill: boolean): void {
    this.chHit.classList.toggle('kill', isKill);
    this.chHit.style.opacity = '1';
    window.clearTimeout(this.hitTimeout);
    this.hitTimeout = window.setTimeout(() => {
      this.chHit.style.opacity = '0';
    }, isKill ? 170 : 95);
  }

  private showToast(title: string, text: string | null): void {
    if (!text) {
      this.hudToast.style.display = 'none';
      return;
    }
    this.hudToastTitle.textContent = title;
    this.hudToastText.textContent = text;
    this.hudToast.style.display = 'block';
  }
}
