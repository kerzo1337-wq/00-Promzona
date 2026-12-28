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
  zonesBtn: string;
  zonesMeta: string;
  campBtn: string;
  campMeta: string;
  zonesModalTitle: string;
  campModalTitle: string;
  squadSectionTitle: string;
  campDefenseLaunch: string;
  claimSuppliesBtn: (jt: number, crystals: number) => string;
  suppliesEmptyBtn: string;
  levelLabel: string;
  tierBadge: (tier: number) => string;
  deployBtn: string;
  deployedTag: string;
  stationedTag: string;
  notRecruitedTag: string;
  squadHudFollow: string;
  squadHudHold: string;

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
  touchCrouch: string;
  touchSquad: string;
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
  brandTag: 'GraveZ Studio · Север-4',
  gameTitle: 'ПРОМЗОНА',
  gameSub: 'Пост-апокалипсис · Убежище, Шахты и Орда',
  playBtn: 'Начать игру',
  playMeta: 'ВЫЖИВАНИЕ',
  settingsBtn: 'Настройки',
  settingsMeta: 'ГРАФИКА / ПРИЦЕЛ / ЗВУК',
  saveReady: 'Убежище активно · Уровень 1 · Отряд готов',
  saveProgress: (cleared, total, unlocked) =>
    `Зоны ${cleared}/${total} · Открыто до ${String(unlocked).padStart(2, '0')}`,
  opStripLabel: 'МАРШРУТ ВЫЖИВАНИЯ',
  opLockedHint: 'ЗАКРЫТО',
  modeCampaign: 'ЗОНЫ (5)',
  modeRaid: 'ШАХТЫ',
  modeContract: 'ЛАГЕРЬ',
  playRaidBtn: 'Начать игру',
  playContractBtn: 'Оборона лагеря',
  raidMeta: 'ОРДА',
  contractMeta: 'ЛАГЕРЬ',
  controlsHint: 'WASD Шаг · C Присед · G Отряд · ЛКМ Огонь · ПКМ Прицел · R Перезарядка · 1–8 Стволы',
  devBadgeText: 'Режим разработчика · Открыты все зоны, 5 спутников, лагерь и 50 стволов',
  zonesBtn: 'Карта зон',
  zonesMeta: 'ЛАГЕРЬ / ШАХТЫ / ГОРЫ',
  campBtn: 'Убежище и отряд',
  campMeta: 'БАЗА / ДО 5 СПУТНИКОВ',
  zonesModalTitle: 'КАРТА ПОСТ-АПОКАЛИПТИЧЕСКОЙ ДОЛИНЫ',
  campModalTitle: 'УБЕЖИЩЕ И ОТРЯД ВЫЖИВШИХ',
  squadSectionTitle: 'СПУТНИКИ (ДО 4 В РЕЙД · 5 В ЛАГЕРЕ)',
  campDefenseLaunch: 'ОБОРОНА УБЕЖИЩА (ВОЛНЫ)',
  claimSuppliesBtn: (jt, crystals) => `Забрать припасы (+${jt} ЖТ, +${crystals} ◈)`,
  suppliesEmptyBtn: 'Склад копит припасы…',
  levelLabel: 'УР.',
  tierBadge: (tier) => `ТИР ${tier}`,
  deployBtn: 'В отряд',
  deployedTag: 'В РЕЙДЕ',
  stationedTag: 'В ЛАГЕРЕ',
  notRecruitedTag: 'НЕ НАЙДЕН',
  squadHudFollow: 'ЗА МНОЙ',
  squadHudHold: 'ДЕРЖАТЬ',

  close: 'Закрыть',
  done: 'Готово',
  play: 'В бой',
  nextStage: 'Следующая зона',

  pauseTitle: 'Пауза',
  resume: 'Продолжить',
  restart: 'Начать заново',
  toMenu: 'В главное меню',
  deadTag: 'Сигнал потерян',
  deadTitle: 'ПОГИБ В ЗОНЕ',
  deadSub: 'Заражённые или мародёры прорвали защиту',
  retryStage: 'Повторить зону',
  statTime: 'Время вылазки',
  statKills: 'Устранено',
  statAccuracy: 'Точность',
  statHeadWall: 'Хедшоты / Прострелы',
  replaySector: 'Зачистить снова',

  rotateTitle: 'Поверните смартфон горизонтально',
  rotateSub: 'Оптимальный режим для игры в 3–4 пальца',

  sectorLabel: 'УБЕЖИЩЕ · СЕВЕР-4',
  lockHint: 'Кликните по экрану для захвата мыши · ESC — пауза',
  reloadingTag: 'ПЕРЕЗ.',
  pillFlash: 'СВЕТ',
  pillFlashKey: 'СВЕТ [L]',
  pillKey: 'КЛЮЧ',
  pillPower: 'ТОК',
  fpsAuto: 'Авто',
  hordeWaveLabel: 'ВОЛНА',
  hordeAliveLabel: 'ВРАГИ',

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

  toastStartTitle: 'ВЫЛАЗКА НАЧАТА',
  toastStartBody: 'Зачищай заражённых и мародёров, ищи тайники с оружием и спасай выживших для отряда.',
  toastKeycardTitle: 'ДОСТУП ПОЛУЧЕН',
  toastKeycardBody: 'Ключ-пропуск в инвентаре. Можно пробиваться к проходу дальше.',
  toastFullHpTitle: 'ЗДОРОВЬЕ ПОЛНОЕ',
  toastFullHpBody: 'Аптечка не требуется.',
  toastJammerTitle: 'ГЛУШИЛКА ОТКЛЮЧЕНА',
  toastJammerBody: 'Сигнал убежища чист — подкрепления слышат маяк.',
  toastPowerTitle: 'ГЕНЕРАТОР ЗАПУЩЕН!',
  toastPowerBody: 'Внимание: шум привлёк орду из темноты!',
  toastDeniedTitle: 'ПРОХОД ЗАБЛОКИРОВАН',
  toastDeniedBody: 'Зачисти сектор и найди ключ или рубильник питания.',
  toastNoPowerTitle: 'НЕТ ПИТАНИЯ',
  toastNoPowerBody: 'Запусти дизель-генератор или главный рубильник.',
  toastGateTitle: 'ПРОХОД ОТКРЫТ',
  toastGateBody: 'Путь в следующую зону свободен!',

  doorOpenDesk: (label) => `Открыть / Выбить [F]: ${label}`,
  doorCloseDesk: (label) => `Закрыть: ${label}`,
  doorOpenTouch: (label) => label,
  doorCloseTouch: (label) => `Закрыть: ${label}`,
  doors: {
    kpp_south_door: 'Калитка поста',
    kpp_east_door: 'Выход к тропе',
    trans_door: 'Щитовая',
  },
  items: {
    keycard_kpp: { prompt: 'Взять ключ от ворот', touchPrompt: 'Ключ', title: 'Ключ сектора' },
    note_kpp: {
      prompt: 'Читать дневник выжившего',
      touchPrompt: 'Дневник',
      title: 'ЗАПИСЬ · СЕВЕР-4',
      text: '«Мародёры перегородили дорогу к старой церкви, а в глубине шахт слышен рёв Тирана. Ищите тайники с оружием и собирайте отряд в Убежище.»',
    },
    radio_kpp: {
      prompt: 'Включить рацию',
      touchPrompt: 'Рация',
      title: 'ЧАСТОТА УБЕЖИЩА',
      text: '«…Кто слышит на четвёртом канале: наш частокол ещё держится. Приводите выживших, тащите кристаллы и патроны.»',
    },
    jammer_west: { prompt: 'Отключить маяк мародёров', touchPrompt: 'Отключить маяк', title: 'Радиомаяк' },
    breaker_east: { prompt: 'Запустить генератор', touchPrompt: 'Генератор', title: 'Дизель-генератор' },
    exit_keypad: { prompt: 'Открыть ворота / эвакуацию', touchPrompt: 'Открыть ворота', title: 'Выход из зоны' },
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
  touchCrouch: 'ПРИСЕД',
  touchSquad: 'ОТРЯД',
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
    crouch: 'Присед',
    squad: 'Команда отряду',
    interact: 'Действие',
    pause: 'Пауза',
    ammo: 'Патроны',
    hp: 'Здоровье',
  },
};

const EN: TranslationBundle = {
  brandTag: 'GraveZ Studio · Sever-4',
  gameTitle: 'PROMZONA',
  gameSub: 'Post-Apocalyptic Survival · Refuge, Mines & Horde',
  playBtn: 'Start Game',
  playMeta: 'SURVIVAL',
  settingsBtn: 'Settings',
  settingsMeta: 'GFX / CROSSHAIR / SFX',
  saveReady: 'Refuge active · Level 1 · Squad ready',
  saveProgress: (cleared, total, unlocked) =>
    `Zones ${cleared}/${total} · Unlocked up to ${String(unlocked).padStart(2, '0')}`,
  opStripLabel: 'SURVIVAL ROUTE',
  opLockedHint: 'LOCKED',
  modeCampaign: 'ZONES (5)',
  modeRaid: 'MINES',
  modeContract: 'CAMP',
  playRaidBtn: 'Start Game',
  playContractBtn: 'Defend Refuge',
  raidMeta: 'HORDE',
  contractMeta: 'REFUGE',
  controlsHint: 'WASD Move · C Crouch · G Squad · LMB Fire · RMB Aim · R Reload · 1–8 Guns',
  devBadgeText: 'Developer mode · All zones, 5 companions, maxed camp & 50 weapons unlocked',
  zonesBtn: 'Zone Map',
  zonesMeta: 'CAMP / MINES / PEAKS',
  campBtn: 'Refuge & Squad',
  campMeta: 'BASE / UP TO 5 ALLIES',
  zonesModalTitle: 'POST-APOCALYPTIC VALLEY MAP',
  campModalTitle: 'SURVIVOR REFUGE & SQUAD',
  squadSectionTitle: 'COMPANIONS (UP TO 4 IN FIELD · 5 AT BASE)',
  campDefenseLaunch: 'DEFEND REFUGE (WAVES)',
  claimSuppliesBtn: (jt, crystals) => `Claim Supplies (+${jt} JT, +${crystals} ◈)`,
  suppliesEmptyBtn: 'Camp stockpiling supplies…',
  levelLabel: 'LV.',
  tierBadge: (tier) => `TIER ${tier}`,
  deployBtn: 'Deploy',
  deployedTag: 'ACTIVE',
  stationedTag: 'AT CAMP',
  notRecruitedTag: 'MISSING',
  squadHudFollow: 'FOLLOW',
  squadHudHold: 'HOLD',

  close: 'Close',
  done: 'Done',
  play: 'Deploy',
  nextStage: 'Next Zone',

  pauseTitle: 'Paused',
  resume: 'Resume',
  restart: 'Restart Zone',
  toMenu: 'Main Menu',
  deadTag: 'Signal lost',
  deadTitle: 'FALLEN IN THE ZONE',
  deadSub: 'Infected horde or marauders overwhelmed you',
  retryStage: 'Retry Zone',
  statTime: 'Run Time',
  statKills: 'Eliminated',
  statAccuracy: 'Accuracy',
  statHeadWall: 'Headshots / Wallbangs',
  replaySector: 'Replay Zone',

  rotateTitle: 'Rotate your phone to landscape',
  rotateSub: 'Optimal 3–4 finger claw layout',

  sectorLabel: 'REFUGE · SEVER-4',
  lockHint: 'Click screen to lock mouse · ESC — pause',
  reloadingTag: 'RELOAD',
  pillFlash: 'LIGHT',
  pillFlashKey: 'LIGHT [L]',
  pillKey: 'KEY',
  pillPower: 'POWER',
  fpsAuto: 'Auto',
  hordeWaveLabel: 'WAVE',
  hordeAliveLabel: 'HOSTILES',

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

  toastStartTitle: 'ZONE DEPLOYMENT',
  toastStartBody: 'Purge infected and raiders, loot hidden weapon caches, and rescue survivors for your squad.',
  toastKeycardTitle: 'ACCESS SECURED',
  toastKeycardBody: 'Passkey acquired. Push toward the exit gate.',
  toastFullHpTitle: 'HEALTH FULL',
  toastFullHpBody: 'Medkit not needed.',
  toastJammerTitle: 'BEACON DISABLED',
  toastJammerBody: 'Refuge comms clear — squad relays are online.',
  toastPowerTitle: 'GENERATOR ONLINE!',
  toastPowerBody: 'Warning: noise alerted nearby infected!',
  toastDeniedTitle: 'GATE LOCKED',
  toastDeniedBody: 'Clear the sector and secure the gate key or generator.',
  toastNoPowerTitle: 'NO POWER',
  toastNoPowerBody: 'Start the diesel generator or main breaker first.',
  toastGateTitle: 'GATE OPENING',
  toastGateBody: 'Path to the next zone is clear!',

  doorOpenDesk: (label) => `Open / Breach [F]: ${label}`,
  doorCloseDesk: (label) => `Close: ${label}`,
  doorOpenTouch: (label) => label,
  doorCloseTouch: (label) => `Close: ${label}`,
  doors: {
    kpp_south_door: 'Watchpost Gate',
    kpp_east_door: 'Trail Exit',
    trans_door: 'Breaker Shed',
  },
  items: {
    keycard_kpp: { prompt: 'Take gate key', touchPrompt: 'Gate Key', title: 'Sector Key' },
    note_kpp: {
      prompt: 'Read survivor note',
      touchPrompt: 'Note',
      title: 'SURVIVOR LOG · SEVER-4',
      text: '"Marauders barricaded the church road, and Tyrant roars shake the deep seam. Check houses and mine drifts for abandoned weapons."',
    },
    radio_kpp: {
      prompt: 'Listen to radio',
      touchPrompt: 'Radio',
      title: 'REFUGE FREQUENCY',
      text: '"...Anyone on Channel 4: our palisade still holds. Bring rescued survivors back to the Refuge camp."',
    },
    jammer_west: { prompt: 'Disable raider beacon', touchPrompt: 'Disable Beacon', title: 'Raider Beacon' },
    breaker_east: { prompt: 'Start generator', touchPrompt: 'Generator', title: 'Diesel Generator' },
    exit_keypad: { prompt: 'Open exit gate / extract', touchPrompt: 'Open Gate', title: 'Zone Exit' },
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
  touchCrouch: 'CROUCH',
  touchSquad: 'SQUAD',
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
    crouch: 'Crouch',
    squad: 'Squad Command',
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
