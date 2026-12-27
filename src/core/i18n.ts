export type Language = 'ru' | 'en';

export interface TranslationBundle {
  // Brand & menu
  brandTag: string;
  gameTitle: string;
  gameSub: string;
  playBtn: string;
  playMeta: string;
  settingsBtn: string;
  settingsMeta: string;
  saveReady: string;
  saveProgress: (cleared: number, total: number, unlocked: number) => string;
  opStripLabel: string;
  opLockedHint: string;
  modeCampaign: string;
  modeRaid: string;
  modeContract: string;
  playRaidBtn: string;
  playContractBtn: string;
  raidMeta: string;
  contractMeta: string;
  controlsHint: string;
  devBadgeText: string;

  // Common modals
  close: string;
  done: string;
  play: string;
  nextStage: string;

  // Pause / Death / Victory
  pauseTitle: string;
  resume: string;
  restart: string;
  toMenu: string;
  deadTag: string;
  deadTitle: string;
  deadSub: string;
  retryStage: string;
  statTime: string;
  statKills: string;
  statAccuracy: string;
  statHeadWall: string;
  replaySector: string;

  // Rotate overlay
  rotateTitle: string;
  rotateSub: string;

  // HUD
  sectorLabel: string;
  lockHint: string;
  reloadingTag: string;
  pillFlash: string;
  pillFlashKey: string;
  pillKey: string;
  pillPower: string;
  fpsAuto: string;
  hordeWaveLabel: string;
  hordeAliveLabel: string;

  // Weapons
  weaponShotgun: string;
  weaponPistol: string;
  weaponCarbine: string;
  weaponSmg: string;
  weaponSniper: string;
  weaponAutoShotgun: string;
  weaponLmg: string;
  weaponDmr: string;

  // Armory & Shop & Currencies
  armoryBtn: string;
  armoryMeta: string;
  armoryTitle: string;
  creditsLabel: string;
  crystalsLabel: string;
  currencyJt: string;
  buyUpgrade: string;
  buyWithJt: string;
  buyWithCrystals: string;
  equipSlot: string;
  unequipSlot: string;
  inSlotsLabel: string;
  ownedTag: string;
  exchangeBtn: (crystals: number, jt: number) => string;
  previewHint: string;
  statDamage: string;
  statRpm: string;
  statSpread: string;
  statMag: string;
  statReload: string;
  statPen: string;
  adBoostShopBtn: string;
  adBoostVictoryBtn: (jt: number, crystals: number) => string;
  adModalTitle: string;
  adModalBody: string;
  adClaimedTag: string;
  raidProgressHint: (pct: number) => string;
  bossLabel: string;
  crystalsHudLabel: string;
  drillHudLabel: string;
  maxLevel: string;
  notEnoughCredits: string;
  trackDamage: string;
  trackFireRate: string;
  trackReload: string;
  trackMag: string;
  trackStability: string;

  // Story & Cutscenes
  storyBtn: string;
  storyMeta: string;
  storyTitle: string;
  storyRaidTab: string;
  storySpecopsTab: string;
  playCutscene: string;
  skipCutscene: string;

  // Objectives
  objKeycard: string;
  objJammerActive: string;
  objJammerDone: string;
  objEnterGate: string;
  objNorthDock: string;
  objOpenTerminal: string;
  objNorthYard: string;
  objFlipBreaker: string;
  objEastYard: string;
  objTakeKeycard: string;
  objSouthWestYard: string;

  // Story toasts
  toastStartTitle: string;
  toastStartBody: string;
  toastKeycardTitle: string;
  toastKeycardBody: string;
  toastFullHpTitle: string;
  toastFullHpBody: string;
  toastJammerTitle: string;
  toastJammerBody: string;
  toastPowerTitle: string;
  toastPowerBody: string;
  toastDeniedTitle: string;
  toastDeniedBody: string;
  toastNoPowerTitle: string;
  toastNoPowerBody: string;
  toastGateTitle: string;
  toastGateBody: string;

  // Doors & Interactables
  doorOpenDesk: (label: string) => string;
  doorCloseDesk: (label: string) => string;
  doorOpenTouch: (label: string) => string;
  doorCloseTouch: (label: string) => string;
  doors: Record<string, string>;
  items: Record<string, { prompt: string; touchPrompt?: string; title?: string; text?: string }>;

  // Touch buttons
  touchFire: string;
  touchAds: string;
  touchKick: string;
  touchReload: string;
  touchSwitch: string;
  touchFlash: string;
  touchJump: string;
  touchInteract: string;
  touchMove: string;

  // Settings modal
  settingsTitle: string;
  tabGraphics: string;
  tabCrosshair: string;
  tabControls: string;
  tabAudio: string;
  tabGame: string;

  presetLabel: string;
  presetLow: string;
  presetMedium: string;
  presetHigh: string;
  presetUltra: string;
  presetCustom: string;
  pixelRatioLabel: string;
  shadowsLabel: string;
  shadowOff: string;
  shadowLow: string;
  shadowMed: string;
  shadowHigh: string;
  weatherDensityLabel: string;
  decalLimitLabel: string;
  decalLow: string;
  decalMed: string;
  decalHigh: string;
  decalUltra: string;

  // Crosshair editor
  chPreviewLabel: string;
  chColorLabel: string;
  chThicknessLabel: string;
  chLengthLabel: string;
  chGapLabel: string;
  chDotLabel: string;
  chDotSizeLabel: string;
  chOutlineLabel: string;
  chOpacityLabel: string;
  chDynamicLabel: string;
  chResetBtn: string;

  fovLabel: string;
  lookSensLabel: string;
  adsSensLabel: string;
  invertYLabel: string;
  headBobLabel: string;
  aimAssistLabel: string;
  showTouchDeskLabel: string;
  editHudBtn: string;

  masterVolLabel: string;
  sfxVolLabel: string;
  ambienceVolLabel: string;
  uiVolLabel: string;

  languageLabel: string;
  fpsLimitLabel: string;
  fpsOverlayLabel: string;
  fpsOff: string;
  fpsOnly: string;
  fpsAndMs: string;
  resetSettingsBtn: string;
  devCodeTitle: string;
  devCodeHint: string;
  devCodePlaceholder: string;
  devCodeApply: string;
  devCodeReset: string;
  devCodeActive: string;
  devCodeInvalid: string;
  on: string;
  off: string;

  // HUD Editor
  editorTitle: string;
  editorHint: string;
  editorScale: string;
  editorOpacity: string;
  editorSnap: string;
  editorSave: string;
  editorCancel: string;
  editorReset: string;
  editorElements: Record<string, string>;
}

const RU: TranslationBundle = {
  brandTag: 'GraveZ Studio · gravex.dev',
  gameTitle: 'ПРОМЗОНА',
  gameSub: 'Комплекс «Север-4» · Тактический штурм',
  playBtn: 'Начать операцию',
  playMeta: 'ОПЕРАЦИЯ',
  settingsBtn: 'Настройки',
  settingsMeta: 'ГРАФИКА / ПРИЦЕЛ / ЗВУК',
  saveReady: 'Автосейв активен · Операции 01 и 08 открыты',
  saveProgress: (cleared, total, unlocked) =>
    `Операций ${cleared}/${total} · Доступ до ${String(unlocked).padStart(2, '0')}`,
  opStripLabel: 'ОПЕРАЦИИ · СВАЙП ВБОК',
  opLockedHint: 'ЗАКРЫТО',
  modeCampaign: 'ОПЕРАЦИИ (8)',
  modeRaid: 'ШАХТЫ (3)',
  modeContract: 'КОНТРАКТЫ (2)',
  playRaidBtn: 'Спуск в шахту',
  playContractBtn: 'Начать контракт',
  raidMeta: 'ОРДА',
  contractMeta: 'КОНТРАКТ',
  controlsHint: 'WASD Движение · ЛКМ Огонь · ПКМ Прицел · R Перезарядка · 1–8 Оружие · Esc Пауза',
  devBadgeText: 'Режим разработчика активен · Открыты все 8 операций и 50 стволов',

  close: 'Закрыть',
  done: 'Готово',
  play: 'В бой',
  nextStage: 'Следующая операция',

  pauseTitle: 'Пауза',
  resume: 'Продолжить',
  restart: 'Начать заново',
  toMenu: 'В меню',
  deadTag: 'Сигнал потерян',
  deadTitle: 'ЛИКВИДИРОВАН',
  deadSub: 'Наёмники перехватили сектор',
  retryStage: 'Повторить этап',
  statTime: 'Время рейда',
  statKills: 'Устранено',
  statAccuracy: 'Точность',
  statHeadWall: 'Хедшоты / Прострелы',
  replaySector: 'Перепройти операцию',

  rotateTitle: 'Поверните смартфон горизонтально',
  rotateSub: 'Оптимальный тактический режим',

  sectorLabel: 'СЕКТОР 01 · ЗАПАДНЫЙ ДВОР',
  lockHint: 'Кликните по экрану для захвата мыши · ESC — пауза',
  reloadingTag: 'ПЕРЕЗ.',
  pillFlash: 'СВЕТ',
  pillFlashKey: 'СВЕТ [L]',
  pillKey: 'КАРТА',
  pillPower: 'ПИТАНИЕ',
  fpsAuto: 'Авто',
  hordeWaveLabel: 'ВОЛНА',
  hordeAliveLabel: 'ОРДА',

  weaponShotgun: 'МР-133 · 12 КАЛИБР',
  weaponPistol: 'ПМ · 9×18 ММ',
  weaponCarbine: 'АКС-74У · 5.45 ММ',
  weaponSmg: 'ПП-19 · 9×19 ММ',
  weaponSniper: 'СВ-98 · 7.62×54R',
  weaponAutoShotgun: 'САЙГА-12К · 12 КАЛИБР',
  weaponLmg: 'ПКМ · 7.62×54R',
  weaponDmr: 'ВСС «ВИНТОРЕЗ» · 9×39',

  armoryBtn: 'Магазин оружия',
  armoryMeta: '50 СТВОЛОВ · 3D',
  armoryTitle: 'МАГАЗИН И ПРОКАЧКА (50)',
  creditsLabel: 'ЖЕТОНЫ',
  crystalsLabel: 'КРИСТАЛЛЫ',
  currencyJt: 'ЖТ',
  buyUpgrade: 'УЛУЧШИТЬ',
  buyWithJt: 'Купить за',
  buyWithCrystals: 'Открыть за',
  equipSlot: 'В слот',
  unequipSlot: 'Убрать из слота',
  inSlotsLabel: 'БОЕКОМПЛЕКТ (ДО 8 СЛОТОВ)',
  ownedTag: 'КУПЛЕНО',
  exchangeBtn: (crystals, jt) => `Обмен ${crystals} ◈ → +${jt} ЖТ`,
  previewHint: 'Тяните модель мышью или пальцем для осмотра 3D · Колесо — зум',
  statDamage: 'Урон',
  statRpm: 'Скоростр.',
  statSpread: 'Разброс',
  statMag: 'Магазин',
  statReload: 'Перезарядка',
  statPen: 'Пробитие',
  adBoostShopBtn: 'Снабжение (+180 ЖТ и +3 ◈)',
  adBoostVictoryBtn: (jt, crystals) => `Смотреть рекламу (+${jt} ЖТ и +${crystals} ◈)`,
  adModalTitle: 'ДЕСАНТ СНАБЖЕНИЯ',
  adModalBody: 'Приём тактического контейнера от спонсора…',
  adClaimedTag: 'БОНУС ЗАЧИСЛЕН',
  raidProgressHint: (pct) => `До среднего ствола в магазине: +${pct}%`,
  bossLabel: 'БОСС СЕКТОРА',
  crystalsHudLabel: 'КРИСТАЛЛЫ',
  drillHudLabel: 'ОБОРОНА БУРА',
  maxLevel: 'МАКС.',
  notEnoughCredits: 'МАЛО ЖТ',
  trackDamage: 'Урон',
  trackFireRate: 'Темп стрельбы',
  trackReload: 'Перезарядка',
  trackMag: 'Магазин',
  trackStability: 'Стабильность',

  storyBtn: 'Сюжет и сцены',
  storyMeta: '4 АКТА · 4 СЦЕНЫ',
  storyTitle: 'СЮЖЕТ И КАТСЦЕНЫ',
  storyRaidTab: 'АКТЫ I–II · ПРОМЗОНА И ДВОРЫ',
  storySpecopsTab: 'АКТЫ III–IV · СПЕЦОПЕРАЦИЯ',
  playCutscene: 'Смотреть сцену',
  skipCutscene: 'ПРОПУСТИТЬ [SPACE]',

  objKeycard: 'Осмотреть КПП и забрать ключ-карту',
  objJammerActive: 'Доп.: отключить глушилку (запад)',
  objJammerDone: 'Глушилка отключена',
  objEnterGate: 'Войти в открытые ворота Цеха №2',
  objNorthDock: 'Северный погрузочный терминал',
  objOpenTerminal: 'Открыть терминал ворот Цеха №2',
  objNorthYard: 'Северная сторона двора',
  objFlipBreaker: 'Включить рубильник в трансформаторной',
  objEastYard: 'Восточная сторона двора',
  objTakeKeycard: 'Забрать ключ-карту в здании КПП',
  objSouthWestYard: 'Юго-запад двора',

  toastStartTitle: 'ВХОД В СЕКТОР 01',
  toastStartBody: 'Забери ключ-карту в КПП (слева), включи питание в восточной будке и открой ворота цеха №2.',
  toastKeycardTitle: 'КЛЮЧ-КАРТА ПОЛУЧЕНА',
  toastKeycardBody: 'Теперь пробивайся к восточной трансформаторной будке и включи питание ворот.',
  toastFullHpTitle: 'ЗДОРОВЬЕ ПОЛНОЕ',
  toastFullHpBody: 'Аптечка не требуется.',
  toastJammerTitle: 'ГЛУШИЛКА ОТКЛЮЧЕНА',
  toastJammerBody: 'Эфир чист. Основная цель — питание ворот и выход в цех №2.',
  toastPowerTitle: 'ПИТАНИЕ ВОССТАНОВЛЕНО!',
  toastPowerBody: 'Внимание: наёмники выдвинулись к северным воротам цеха №2!',
  toastDeniedTitle: 'ДОСТУП ЗАКРЫТ',
  toastDeniedBody: 'Нужна ключ-карта охраны из КПП (юго-запад двора).',
  toastNoPowerTitle: 'НЕТ ПИТАНИЯ',
  toastNoPowerBody: 'Включи главный рубильник в восточной трансформаторной будке.',
  toastGateTitle: 'ВОРОТА ОТКРЫВАЮТСЯ',
  toastGateBody: 'Проходи в Цех №2!',

  doorOpenDesk: (label) => `Открыть / Выбить [F]: ${label}`,
  doorCloseDesk: (label) => `Закрыть: ${label}`,
  doorOpenTouch: (label) => label,
  doorCloseTouch: (label) => `Закрыть: ${label}`,
  doors: {
    kpp_south_door: 'Дверь КПП',
    kpp_east_door: 'Выход во двор',
    trans_door: 'Трансформаторная',
  },
  items: {
    keycard_kpp: { prompt: 'Взять ключ-карту КПП', touchPrompt: 'Ключ-карта КПП', title: 'Ключ-карта охраны' },
    note_kpp: {
      prompt: 'Читать запись смены',
      touchPrompt: 'Журнал смены',
      title: 'ЖУРНАЛ КПП · 01:47',
      text: '«Группа без знаков зашла с севера. Замкнули ворота цеха №2, обесточили линию и поставили глушилку у контейнеров. Карта у меня под столом — рубильник в восточной будке.»',
    },
    radio_kpp: {
      prompt: 'Прослушать рацию',
      touchPrompt: 'Рация',
      title: 'ПЕРЕХВАТ · КАНАЛ 4',
      text: '«…Ликвидатору: связь забита помехой с западного двора. Подними питание на трансформаторной и уходи в цех №2 — наёмники уже готовят заслон у рампы.»',
    },
    jammer_west: { prompt: 'Отключить глушилку (доп. цель)', touchPrompt: 'Отключить глушилку', title: 'Глушилка связи' },
    breaker_east: { prompt: 'Включить питание ворот', touchPrompt: 'Рубильник ворот', title: 'Главный рубильник' },
    exit_keypad: { prompt: 'Открыть ворота Цеха №2', touchPrompt: 'Открыть ворота', title: 'Терминал ворот' },
    ammo_sg_kpp: { prompt: 'Патроны 12К (+8)', touchPrompt: '12К (+8)' },
    med_kpp: { prompt: 'Аптечка (+45 HP)', touchPrompt: 'Аптечка (+45)' },
    ammo_pm_mid: { prompt: 'Патроны 9×18 (+16)', touchPrompt: '9×18 (+16)' },
    ammo_sg_trans: { prompt: 'Патроны 12К (+10)', touchPrompt: '12К (+10)' },
    med_trans: { prompt: 'Аптечка (+45 HP)', touchPrompt: 'Аптечка (+45)' },
    ammo_sg_north: { prompt: 'Патроны 12К (+8)', touchPrompt: '12К (+8)' },
  },

  touchFire: 'ОГОНЬ',
  touchAds: 'ADS',
  touchKick: 'УДАР',
  touchReload: 'R',
  touchSwitch: '1–8',
  touchFlash: 'СВЕТ',
  touchJump: 'ПРЫЖОК',
  touchInteract: 'ДЕЙСТВИЕ',
  touchMove: 'СТИК',

  settingsTitle: 'Настройки',
  tabGraphics: 'ГРАФИКА',
  tabCrosshair: 'ПРИЦЕЛ',
  tabControls: 'УПРАВЛЕНИЕ',
  tabAudio: 'ЗВУК',
  tabGame: 'ИГРА',

  presetLabel: 'Пресет графики',
  presetLow: 'Low',
  presetMedium: 'Medium',
  presetHigh: 'High',
  presetUltra: 'Ultra',
  presetCustom: 'Custom',
  pixelRatioLabel: 'Масштаб рендера',
  shadowsLabel: 'Тени',
  shadowOff: 'Выкл',
  shadowLow: 'Низк. 512',
  shadowMed: 'Сред. 1024',
  shadowHigh: 'Выс. 2048',
  weatherDensityLabel: 'Плотность погоды и дыма',
  decalLimitLabel: 'Лимит декалей и гильз',
  decalLow: 'Эконом',
  decalMed: 'Средний',
  decalHigh: 'Высокий',
  decalUltra: 'Макс.',

  chPreviewLabel: 'ПРЕВЬЮ ПРИЦЕЛА',
  chColorLabel: 'Цвет прицела',
  chThicknessLabel: 'Толщина рисок',
  chLengthLabel: 'Длина рисок',
  chGapLabel: 'Зазор в центре',
  chDotLabel: 'Точка в центре',
  chDotSizeLabel: 'Размер точки',
  chOutlineLabel: 'Тёмная обводка',
  chOpacityLabel: 'Непрозрачность',
  chDynamicLabel: 'Динамика разброса',
  chResetBtn: 'Сбросить прицел',

  fovLabel: 'Поле зрения (FOV)',
  lookSensLabel: 'Чувствительность обзора',
  adsSensLabel: 'Чувствительность ADS',
  invertYLabel: 'Инверсия оси Y',
  headBobLabel: 'Покачивание камеры',
  aimAssistLabel: 'Вязкость прицела (тач)',
  showTouchDeskLabel: 'Показать тач-кнопки на ПК',
  editHudBtn: 'НАСТРОИТЬ КНОПКИ',

  masterVolLabel: 'Общая громкость',
  sfxVolLabel: 'Эффекты и оружие (SFX)',
  ambienceVolLabel: 'Погода и окружение',
  uiVolLabel: 'Интерфейс (UI)',

  languageLabel: 'Язык интерфейса',
  fpsLimitLabel: 'Лимит FPS',
  fpsOverlayLabel: 'Счётчик FPS / ms',
  fpsOff: 'Выкл',
  fpsOnly: 'FPS',
  fpsAndMs: 'FPS + ms',
  resetSettingsBtn: 'Сбросить настройки',
  devCodeTitle: 'Код разработчика',
  devCodeHint: '4-значный цифровой код разблокировки всего контента',
  devCodePlaceholder: '4 цифры',
  devCodeApply: 'Активировать',
  devCodeReset: 'Отключить',
  devCodeActive: 'Режим разработчика активен — весь арсенал и карты открыты',
  devCodeInvalid: 'Неверный код (требуется 4 цифры)',
  on: 'ВКЛ',
  off: 'ВЫКЛ',

  editorTitle: 'РЕДАКТОР ТАЧ-HUD',
  editorHint: 'Перетащите элемент · Нажмите для настройки',
  editorScale: 'Размер',
  editorOpacity: 'Прозрачность',
  editorSnap: 'Сетка',
  editorSave: 'СОХРАНИТЬ',
  editorCancel: 'ОТМЕНА',
  editorReset: 'СБРОСИТЬ',
  editorElements: {
    joystick: 'Стик движения',
    fire: 'Огонь',
    kick: 'Удар / Пинок',
    reload: 'Перезарядка',
    ads: 'Прицел (ADS)',
    flash: 'Фонарь',
    switch: 'Смена оружия',
    jump: 'Прыжок',
    interact: 'Действие',
    pause: 'Пауза',
    ammo: 'Патроны',
    hp: 'Здоровье',
  },
};

const EN: TranslationBundle = {
  brandTag: 'GraveZ Studio · gravex.dev',
  gameTitle: 'PROMZONA',
  gameSub: 'North-4 Complex · Tactical Assault',
  playBtn: 'Start Operation',
  playMeta: 'OP',
  settingsBtn: 'Settings',
  settingsMeta: 'GFX / CROSSHAIR / SFX',
  saveReady: 'Autosave active · Operations 01 & 08 unlocked',
  saveProgress: (cleared, total, unlocked) =>
    `Operations ${cleared}/${total} · Unlocked up to ${String(unlocked).padStart(2, '0')}`,
  opStripLabel: 'OPERATIONS · SWIPE TO SELECT',
  opLockedHint: 'LOCKED',
  modeCampaign: 'OPERATIONS (8)',
  modeRaid: 'MINES (3)',
  modeContract: 'CONTRACTS (2)',
  playRaidBtn: 'Enter Mine',
  playContractBtn: 'Start Contract',
  raidMeta: 'HORDE',
  contractMeta: 'CONTRACT',
  controlsHint: 'WASD Move · LMB Fire · RMB Aim · R Reload · 1–8 Weapons · Esc Pause',
  devBadgeText: 'Developer mode active · All 8 operations and 50 weapons unlocked',

  close: 'Close',
  done: 'Done',
  play: 'Play',
  nextStage: 'Next Operation',

  pauseTitle: 'Paused',
  resume: 'Resume',
  restart: 'Restart Operation',
  toMenu: 'Main Menu',
  deadTag: 'Signal lost',
  deadTitle: 'KIA',
  deadSub: 'Mercenaries secured the sector',
  retryStage: 'Retry Operation',
  statTime: 'Raid Time',
  statKills: 'Eliminated',
  statAccuracy: 'Accuracy',
  statHeadWall: 'Headshots / Wallbangs',
  replaySector: 'Replay Operation',

  rotateTitle: 'Rotate your phone to landscape',
  rotateSub: 'Optimal tactical layout',

  sectorLabel: 'SECTOR 01 · WEST YARD',
  lockHint: 'Click screen to lock mouse · ESC — pause',
  reloadingTag: 'RELOAD',
  pillFlash: 'LIGHT',
  pillFlashKey: 'LIGHT [L]',
  pillKey: 'KEYCARD',
  pillPower: 'POWER',
  fpsAuto: 'Auto',
  hordeWaveLabel: 'WAVE',
  hordeAliveLabel: 'HORDE',

  weaponShotgun: 'MP-133 · 12 GAUGE',
  weaponPistol: 'PM · 9×18 MM',
  weaponCarbine: 'AKS-74U · 5.45 MM',
  weaponSmg: 'PP-19 · 9×19 MM',
  weaponSniper: 'SV-98 · 7.62×54R',
  weaponAutoShotgun: 'SAIGA-12K · 12 GAUGE',
  weaponLmg: 'PKM · 7.62×54R',
  weaponDmr: 'VSS VINTOREZ · 9×39',

  armoryBtn: 'Weapon Shop',
  armoryMeta: '50 GUNS · 3D PREVIEW',
  armoryTitle: 'WEAPON SHOP & UPGRADES (50)',
  creditsLabel: 'TOKENS',
  crystalsLabel: 'CRYSTALS',
  currencyJt: 'JT',
  buyUpgrade: 'UPGRADE',
  buyWithJt: 'Buy for',
  buyWithCrystals: 'Unlock for',
  equipSlot: 'Equip',
  unequipSlot: 'Unequip',
  inSlotsLabel: 'LOADOUT SLOTS (UP TO 8)',
  ownedTag: 'OWNED',
  exchangeBtn: (crystals, jt) => `Swap ${crystals} ◈ → +${jt} JT`,
  previewHint: 'Drag to orbit 3D weapon preview · Wheel to zoom',
  statDamage: 'Damage',
  statRpm: 'Fire Rate',
  statSpread: 'Spread',
  statMag: 'Magazine',
  statReload: 'Reload',
  statPen: 'Penetration',
  adBoostShopBtn: 'Supply Ad (+180 JT & +3 ◈)',
  adBoostVictoryBtn: (jt, crystals) => `Watch Ad (+${jt} JT & +${crystals} ◈)`,
  adModalTitle: 'SUPPLY DROP INBOUND',
  adModalBody: 'Receiving tactical drop from sponsor…',
  adClaimedTag: 'BONUS CREDITED',
  raidProgressHint: (pct) => `Progress toward average shop gun: +${pct}%`,
  bossLabel: 'SECTOR BOSS',
  crystalsHudLabel: 'CRYSTALS',
  drillHudLabel: 'DRILL HOLD',
  maxLevel: 'MAX',
  notEnoughCredits: 'LOW JT',
  trackDamage: 'Damage',
  trackFireRate: 'Fire Rate',
  trackReload: 'Reload Speed',
  trackMag: 'Magazine',
  trackStability: 'Stability',

  storyBtn: 'Story & Cutscenes',
  storyMeta: '4 ACTS · 4 SCENES',
  storyTitle: 'STORY & CUTSCENES',
  storyRaidTab: 'ACTS I–II · INDUSTRIAL & ALLEYS',
  storySpecopsTab: 'ACTS III–IV · SPECIAL OPS',
  playCutscene: 'Watch Scene',
  skipCutscene: 'SKIP [SPACE]',

  objKeycard: 'Search checkpoint and grab keycard',
  objJammerActive: 'Opt.: disable jammer (west)',
  objJammerDone: 'Jammer disabled',
  objEnterGate: 'Enter the open gate to Hall No. 2',
  objNorthDock: 'North loading dock',
  objOpenTerminal: 'Open Hall No. 2 gate terminal',
  objNorthYard: 'North side of the yard',
  objFlipBreaker: 'Flip breaker in transformer shack',
  objEastYard: 'East side of the yard',
  objTakeKeycard: 'Grab keycard in the checkpoint',
  objSouthWestYard: 'Southwest yard',

  toastStartTitle: 'ENTERING SECTOR 01',
  toastStartBody: 'Grab the keycard in the checkpoint (left), restore power in the east shack, and open Hall No. 2 gate.',
  toastKeycardTitle: 'KEYCARD ACQUIRED',
  toastKeycardBody: 'Push to the east transformer shack and restore gate power.',
  toastFullHpTitle: 'HEALTH FULL',
  toastFullHpBody: 'Medkit not needed.',
  toastJammerTitle: 'JAMMER DISABLED',
  toastJammerBody: 'Comms clear. Primary objective: gate power and exit to Hall No. 2.',
  toastPowerTitle: 'POWER RESTORED!',
  toastPowerBody: 'Alert: mercenaries advancing on the north gate!',
  toastDeniedTitle: 'ACCESS DENIED',
  toastDeniedBody: 'Security keycard required from checkpoint (southwest yard).',
  toastNoPowerTitle: 'NO POWER',
  toastNoPowerBody: 'Flip the main breaker in the east transformer shack.',
  toastGateTitle: 'GATE OPENING',
  toastGateBody: 'Proceed into Hall No. 2!',

  doorOpenDesk: (label) => `Open / Breach [F]: ${label}`,
  doorCloseDesk: (label) => `Close: ${label}`,
  doorOpenTouch: (label) => label,
  doorCloseTouch: (label) => `Close: ${label}`,
  doors: {
    kpp_south_door: 'KPP Door',
    kpp_east_door: 'Yard Exit',
    trans_door: 'Transformer Room',
  },
  items: {
    keycard_kpp: { prompt: 'Take KPP keycard', touchPrompt: 'KPP Keycard', title: 'Security Keycard' },
    note_kpp: {
      prompt: 'Read shift log',
      touchPrompt: 'Shift Log',
      title: 'KPP LOG · 01:47',
      text: '"Unmarked squad came from the north. Locked Hall No. 2 gate, cut power, dropped a jammer by the containers. Card is under my desk — breaker is in the east shack."',
    },
    radio_kpp: {
      prompt: 'Listen to radio',
      touchPrompt: 'Radio',
      title: 'INTERCEPT · CH 4',
      text: '"...Liquidator: comms jammed from west yard. Restore transformer power and extract through Hall No. 2 — hostiles are setting up a block at the ramp."',
    },
    jammer_west: { prompt: 'Disable jammer (opt.)', touchPrompt: 'Disable Jammer', title: 'Signal Jammer' },
    breaker_east: { prompt: 'Restore gate power', touchPrompt: 'Main Breaker', title: 'Main Breaker' },
    exit_keypad: { prompt: 'Open Hall No. 2 gate', touchPrompt: 'Open Gate', title: 'Gate Terminal' },
    ammo_sg_kpp: { prompt: '12GA Shells (+8)', touchPrompt: '12GA (+8)' },
    med_kpp: { prompt: 'Medkit (+45 HP)', touchPrompt: 'Medkit (+45)' },
    ammo_pm_mid: { prompt: '9×18 Ammo (+16)', touchPrompt: '9×18 (+16)' },
    ammo_sg_trans: { prompt: '12GA Shells (+10)', touchPrompt: '12GA (+10)' },
    med_trans: { prompt: 'Medkit (+45 HP)', touchPrompt: 'Medkit (+45)' },
    ammo_sg_north: { prompt: '12GA Shells (+8)', touchPrompt: '12GA (+8)' },
  },

  touchFire: 'FIRE',
  touchAds: 'ADS',
  touchKick: 'KICK',
  touchReload: 'R',
  touchSwitch: '1–8',
  touchFlash: 'LIGHT',
  touchJump: 'JUMP',
  touchInteract: 'USE',
  touchMove: 'MOVE',

  settingsTitle: 'Settings',
  tabGraphics: 'GRAPHICS',
  tabCrosshair: 'CROSSHAIR',
  tabControls: 'CONTROLS',
  tabAudio: 'AUDIO',
  tabGame: 'GAME',

  presetLabel: 'Graphics Preset',
  presetLow: 'Low',
  presetMedium: 'Medium',
  presetHigh: 'High',
  presetUltra: 'Ultra',
  presetCustom: 'Custom',
  pixelRatioLabel: 'Render Scale',
  shadowsLabel: 'Shadows',
  shadowOff: 'Off',
  shadowLow: 'Low 512',
  shadowMed: 'Med 1024',
  shadowHigh: 'High 2048',
  weatherDensityLabel: 'Weather & Smoke Density',
  decalLimitLabel: 'Decals & Shells Limit',
  decalLow: 'Eco',
  decalMed: 'Medium',
  decalHigh: 'High',
  decalUltra: 'Max',

  chPreviewLabel: 'LIVE CROSSHAIR PREVIEW',
  chColorLabel: 'Color',
  chThicknessLabel: 'Line Thickness',
  chLengthLabel: 'Line Length',
  chGapLabel: 'Center Gap',
  chDotLabel: 'Center Dot',
  chDotSizeLabel: 'Dot Size',
  chOutlineLabel: 'Dark Outline',
  chOpacityLabel: 'Opacity',
  chDynamicLabel: 'Dynamic Spread',
  chResetBtn: 'Reset Crosshair',

  fovLabel: 'Field of View (FOV)',
  lookSensLabel: 'Look Sensitivity',
  adsSensLabel: 'ADS Sensitivity',
  invertYLabel: 'Invert Y Axis',
  headBobLabel: 'Camera Bob / Sway',
  aimAssistLabel: 'Aim Friction (Touch)',
  showTouchDeskLabel: 'Show Touch HUD on PC',
  editHudBtn: 'EDIT CONTROLS',

  masterVolLabel: 'Master Volume',
  sfxVolLabel: 'SFX & Weapons',
  ambienceVolLabel: 'Weather & Ambience',
  uiVolLabel: 'UI Sounds',

  languageLabel: 'Language',
  fpsLimitLabel: 'FPS Limit',
  fpsOverlayLabel: 'FPS / ms Counter',
  fpsOff: 'Off',
  fpsOnly: 'FPS',
  fpsAndMs: 'FPS + ms',
  resetSettingsBtn: 'Reset Settings',
  devCodeTitle: 'Developer Code',
  devCodeHint: '4-digit code to unlock all weapons, upgrades and maps',
  devCodePlaceholder: '4 digits',
  devCodeApply: 'Activate',
  devCodeReset: 'Disable',
  devCodeActive: 'Developer mode active — all content unlocked',
  devCodeInvalid: 'Invalid code (4 digits required)',
  on: 'ON',
  off: 'OFF',

  editorTitle: 'TOUCH HUD EDITOR',
  editorHint: 'Drag to move · Tap to adjust',
  editorScale: 'Size',
  editorOpacity: 'Opacity',
  editorSnap: 'Snap Grid',
  editorSave: 'SAVE',
  editorCancel: 'CANCEL',
  editorReset: 'RESET',
  editorElements: {
    joystick: 'Move Stick',
    fire: 'Fire',
    kick: 'Kick / Melee',
    reload: 'Reload',
    ads: 'Aim (ADS)',
    flash: 'Flashlight',
    switch: 'Switch Weapon',
    jump: 'Jump',
    interact: 'Interact',
    pause: 'Pause',
    ammo: 'Ammo Box',
    hp: 'Health Bar',
  },
};

export function getTranslations(lang: Language): TranslationBundle {
  return lang === 'en' ? EN : RU;
}

export function getDoorLabel(lang: Language, doorId: string, fallback: string): string {
  return getTranslations(lang).doors[doorId] ?? fallback;
}

export function getDoorPrompt(lang: Language, doorId: string, fallbackLabel: string, open: boolean, isTouch: boolean): string {
  const tr = getTranslations(lang);
  const label = tr.doors[doorId] ?? fallbackLabel;
  if (isTouch) return open ? tr.doorCloseTouch(label) : tr.doorOpenTouch(label);
  return open ? tr.doorCloseDesk(label) : tr.doorOpenDesk(label);
}

export function getItemPrompt(lang: Language, itemId: string, fallback: string, isTouch: boolean): string {
  const entry = getTranslations(lang).items[itemId];
  if (!entry) return isTouch ? stripKeyTags(fallback) : fallback;
  return isTouch ? entry.touchPrompt ?? stripKeyTags(entry.prompt) : entry.prompt;
}

export function stripKeyTags(text: string): string {
  return text.replace(/\s*\[[A-Z0-9]+\]/g, '').trim();
}
