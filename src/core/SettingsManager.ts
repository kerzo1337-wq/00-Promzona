import { Language } from './i18n';

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra' | 'custom';
export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';
export type WeatherDensity = 0.25 | 0.5 | 0.75 | 1.0;
export type DecalLimit = 'low' | 'medium' | 'high' | 'ultra';
export type FpsLimit = 0 | 30 | 60 | 90 | 120 | 144;
export type FpsOverlayMode = 'off' | 'fps' | 'fps_ms';

export interface CrosshairSettings {
  color: string;
  thickness: number; // 1..6 px
  length: number;    // 3..22 px
  gap: number;       // 2..16 px
  dot: boolean;
  dotSize: number;   // 2..8 px
  outline: boolean;
  opacity: number;   // 0.25..1.0
  dynamic: boolean;
}

export type TouchHudElementId =
  | 'joystick'
  | 'fire'
  | 'kick'
  | 'reload'
  | 'jump'
  | 'crouch'
  | 'squad'
  | 'ads'
  | 'flash'
  | 'switch'
  | 'interact'
  | 'pause'
  | 'ammo'
  | 'hp';

export interface TouchElementTransform {
  /** Normalized center X (0..1 within safe viewport) */
  x: number;
  /** Normalized center Y (0..1 within safe viewport) */
  y: number;
  /** Size multiplier 0.7..1.4 */
  scale: number;
  /** Opacity 0.3..1.0 */
  opacity: number;
}

export type TouchLayoutMap = Record<TouchHudElementId, TouchElementTransform>;

export interface AppSettings {
  version: 2;
  // Graphics
  preset: GraphicsPreset;
  pixelRatioScale: number; // 0.55..1.0
  shadowQuality: ShadowQuality;
  weatherDensity: WeatherDensity;
  decalLimit: DecalLimit;
  // Performance & display
  fpsLimit: FpsLimit;
  fpsOverlay: FpsOverlayMode;
  // Crosshair
  crosshair: CrosshairSettings;
  // Camera & controls
  fov: number; // 65..95
  lookSensitivity: number; // 0.3..2.5
  adsSensitivity: number; // 0.2..2.0
  invertY: boolean;
  headBob: number; // 0..1
  aimAssist: boolean;
  showTouchOnDesktop: boolean;
  // Audio
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
  uiVolume: number; // 0..1
  // Language
  language: Language;
  // Touch HUD layout
  touchLayout: TouchLayoutMap;
  touchSnapToGrid: boolean;
}

const STORAGE_KEY = 'promzona_settings_v2';

export const DEFAULT_CROSSHAIR: CrosshairSettings = {
  color: '#f2f5f7',
  thickness: 2,
  length: 8,
  gap: 5,
  dot: true,
  dotSize: 3,
  outline: true,
  opacity: 0.9,
  dynamic: true,
};

export const GRAPHICS_PRESETS: Record<
  Exclude<GraphicsPreset, 'custom'>,
  Pick<AppSettings, 'pixelRatioScale' | 'shadowQuality' | 'weatherDensity' | 'decalLimit'>
> = {
  low: {
    pixelRatioScale: 0.65,
    shadowQuality: 'off',
    weatherDensity: 0.25,
    decalLimit: 'low',
  },
  medium: {
    pixelRatioScale: 0.8,
    shadowQuality: 'low',
    weatherDensity: 0.5,
    decalLimit: 'medium',
  },
  high: {
    pixelRatioScale: 0.9,
    shadowQuality: 'medium',
    weatherDensity: 0.75,
    decalLimit: 'high',
  },
  ultra: {
    pixelRatioScale: 1.0,
    shadowQuality: 'high',
    weatherDensity: 1.0,
    decalLimit: 'ultra',
  },
};

export const DEFAULT_TOUCH_LAYOUT: TouchLayoutMap = {
  joystick: { x: 0.12, y: 0.68, scale: 1.0, opacity: 0.85 },
  fire: { x: 0.91, y: 0.78, scale: 1.0, opacity: 0.92 },
  ads: { x: 0.79, y: 0.83, scale: 1.0, opacity: 0.85 },
  kick: { x: 0.79, y: 0.64, scale: 1.0, opacity: 0.85 },
  reload: { x: 0.91, y: 0.54, scale: 1.0, opacity: 0.85 },
  jump: { x: 0.81, y: 0.44, scale: 1.0, opacity: 0.86 },
  crouch: { x: 0.71, y: 0.74, scale: 0.94, opacity: 0.86 },
  squad: { x: 0.73, y: 0.23, scale: 0.92, opacity: 0.86 },
  switch: { x: 0.92, y: 0.23, scale: 1.0, opacity: 0.85 },
  flash: { x: 0.83, y: 0.23, scale: 1.0, opacity: 0.85 },
  interact: { x: 0.5, y: 0.73, scale: 1.0, opacity: 0.95 },
  pause: { x: 0.95, y: 0.08, scale: 1.0, opacity: 0.9 },
  ammo: { x: 0.74, y: 0.08, scale: 1.0, opacity: 0.9 },
  hp: { x: 0.12, y: 0.88, scale: 1.0, opacity: 0.92 },
};

export const TOUCH_ELEMENT_IDS: TouchHudElementId[] = [
  'joystick',
  'fire',
  'ads',
  'kick',
  'reload',
  'jump',
  'crouch',
  'squad',
  'switch',
  'flash',
  'interact',
  'pause',
  'ammo',
  'hp',
];

function isMobileHeuristic(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export function createDefaultSettings(): AppSettings {
  const mobile = isMobileHeuristic();
  const preset: Exclude<GraphicsPreset, 'custom'> = mobile ? 'medium' : 'high';
  return {
    version: 2,
    preset,
    ...GRAPHICS_PRESETS[preset],
    fpsLimit: 0,
    fpsOverlay: 'off',
    crosshair: { ...DEFAULT_CROSSHAIR },
    fov: 72,
    lookSensitivity: 1.0,
    adsSensitivity: 0.7,
    invertY: false,
    headBob: 0.7,
    aimAssist: true,
    showTouchOnDesktop: false,
    masterVolume: 0.78,
    sfxVolume: 1.0,
    ambienceVolume: 0.65,
    uiVolume: 0.8,
    language: 'ru',
    touchLayout: structuredClone(DEFAULT_TOUCH_LAYOUT),
    touchSnapToGrid: false,
  };
}

function clamp(v: number, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeCrosshair(raw: unknown): CrosshairSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CROSSHAIR };
  const c = raw as Partial<CrosshairSettings>;
  return {
    color: typeof c.color === 'string' && HEX_COLOR_RE.test(c.color) ? c.color : DEFAULT_CROSSHAIR.color,
    thickness: Math.round(clamp(c.thickness as number, 1, 6, DEFAULT_CROSSHAIR.thickness)),
    length: Math.round(clamp(c.length as number, 3, 22, DEFAULT_CROSSHAIR.length)),
    gap: Math.round(clamp(c.gap as number, 2, 16, DEFAULT_CROSSHAIR.gap)),
    dot: typeof c.dot === 'boolean' ? c.dot : DEFAULT_CROSSHAIR.dot,
    dotSize: Math.round(clamp(c.dotSize as number, 2, 8, DEFAULT_CROSSHAIR.dotSize)),
    outline: typeof c.outline === 'boolean' ? c.outline : DEFAULT_CROSSHAIR.outline,
    opacity: Math.round(clamp(c.opacity as number, 0.25, 1.0, DEFAULT_CROSSHAIR.opacity) * 20) / 20,
    dynamic: typeof c.dynamic === 'boolean' ? c.dynamic : DEFAULT_CROSSHAIR.dynamic,
  };
}

function sanitizeTouchLayout(raw: unknown): TouchLayoutMap {
  const result = structuredClone(DEFAULT_TOUCH_LAYOUT);
  if (!raw || typeof raw !== 'object') return result;
  const obj = raw as Record<string, Partial<TouchElementTransform> | undefined>;
  for (const id of TOUCH_ELEMENT_IDS) {
    const entry = obj[id];
    if (!entry || typeof entry !== 'object') continue;
    const def = DEFAULT_TOUCH_LAYOUT[id];
    result[id] = {
      x: clamp(entry.x as number, 0.04, 0.96, def.x),
      y: clamp(entry.y as number, 0.05, 0.95, def.y),
      scale: clamp(entry.scale as number, 0.7, 1.4, def.scale),
      opacity: clamp(entry.opacity as number, 0.3, 1.0, def.opacity),
    };
  }
  return result;
}

export function sanitizeSettings(raw: unknown): AppSettings {
  const def = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return def;
  const p = raw as Partial<AppSettings>;

  const validPresets: GraphicsPreset[] = ['low', 'medium', 'high', 'ultra', 'custom'];
  const validShadows: ShadowQuality[] = ['off', 'low', 'medium', 'high'];
  const validWeather: WeatherDensity[] = [0.25, 0.5, 0.75, 1.0];
  const validDecals: DecalLimit[] = ['low', 'medium', 'high', 'ultra'];
  const validFps: FpsLimit[] = [0, 30, 60, 90, 120, 144];
  const validOverlay: FpsOverlayMode[] = ['off', 'fps', 'fps_ms'];
  const validLang: Language[] = ['ru', 'en'];

  return {
    version: 2,
    preset: validPresets.includes(p.preset as GraphicsPreset) ? (p.preset as GraphicsPreset) : def.preset,
    pixelRatioScale: Math.round(clamp(p.pixelRatioScale as number, 0.55, 1.0, def.pixelRatioScale) * 20) / 20,
    shadowQuality: validShadows.includes(p.shadowQuality as ShadowQuality) ? (p.shadowQuality as ShadowQuality) : def.shadowQuality,
    weatherDensity: validWeather.includes(p.weatherDensity as WeatherDensity) ? (p.weatherDensity as WeatherDensity) : def.weatherDensity,
    decalLimit: validDecals.includes(p.decalLimit as DecalLimit) ? (p.decalLimit as DecalLimit) : def.decalLimit,
    fpsLimit: validFps.includes(p.fpsLimit as FpsLimit) ? (p.fpsLimit as FpsLimit) : def.fpsLimit,
    fpsOverlay: validOverlay.includes(p.fpsOverlay as FpsOverlayMode) ? (p.fpsOverlay as FpsOverlayMode) : def.fpsOverlay,
    crosshair: sanitizeCrosshair(p.crosshair),
    fov: Math.round(clamp(p.fov as number, 65, 95, def.fov)),
    lookSensitivity: Math.round(clamp(p.lookSensitivity as number, 0.3, 2.5, def.lookSensitivity) * 10) / 10,
    adsSensitivity: Math.round(clamp(p.adsSensitivity as number, 0.2, 2.0, def.adsSensitivity) * 10) / 10,
    invertY: typeof p.invertY === 'boolean' ? p.invertY : def.invertY,
    headBob: Math.round(clamp(p.headBob as number, 0, 1, def.headBob) * 20) / 20,
    aimAssist: typeof p.aimAssist === 'boolean' ? p.aimAssist : def.aimAssist,
    showTouchOnDesktop: typeof p.showTouchOnDesktop === 'boolean' ? p.showTouchOnDesktop : def.showTouchOnDesktop,
    masterVolume: Math.round(clamp(p.masterVolume as number, 0, 1, def.masterVolume) * 100) / 100,
    sfxVolume: Math.round(clamp(p.sfxVolume as number, 0, 1, def.sfxVolume) * 100) / 100,
    ambienceVolume: Math.round(clamp(p.ambienceVolume as number, 0, 1, def.ambienceVolume) * 100) / 100,
    uiVolume: Math.round(clamp(p.uiVolume as number, 0, 1, def.uiVolume) * 100) / 100,
    language: validLang.includes(p.language as Language) ? (p.language as Language) : def.language,
    touchLayout: sanitizeTouchLayout(p.touchLayout),
    touchSnapToGrid: typeof p.touchSnapToGrid === 'boolean' ? p.touchSnapToGrid : def.touchSnapToGrid,
  };
}

export type SettingsListener = (settings: AppSettings) => void;

export class SettingsManager {
  private data: AppSettings;
  private listeners = new Set<SettingsListener>();

  constructor() {
    this.data = this.load();
  }

  private load(): AppSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSettings();
      const parsed = JSON.parse(raw);
      return sanitizeSettings(parsed);
    } catch {
      return createDefaultSettings();
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }

  private emit(): void {
    this.persist();
    for (const fn of this.listeners) {
      fn(this.data);
    }
  }

  public get(): AppSettings {
    return this.data;
  }

  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public update(patch: Partial<AppSettings>): void {
    const merged: AppSettings = {
      ...this.data,
      ...patch,
      crosshair: patch.crosshair ? sanitizeCrosshair({ ...this.data.crosshair, ...patch.crosshair }) : this.data.crosshair,
      touchLayout: patch.touchLayout ? sanitizeTouchLayout(patch.touchLayout) : this.data.touchLayout,
    };

    const gfxKeys: Array<keyof AppSettings> = [
      'pixelRatioScale',
      'shadowQuality',
      'weatherDensity',
      'decalLimit',
    ];
    if (!patch.preset && gfxKeys.some((k) => k in patch)) {
      merged.preset = 'custom';
    }

    this.data = sanitizeSettings(merged);
    this.emit();
  }

  public updateCrosshair(patch: Partial<CrosshairSettings>): void {
    this.data = {
      ...this.data,
      crosshair: sanitizeCrosshair({ ...this.data.crosshair, ...patch }),
    };
    this.emit();
  }

  public resetCrosshair(): void {
    this.data = {
      ...this.data,
      crosshair: { ...DEFAULT_CROSSHAIR },
    };
    this.emit();
  }

  public applyPreset(preset: Exclude<GraphicsPreset, 'custom'>): void {
    const values = GRAPHICS_PRESETS[preset];
    this.data = {
      ...this.data,
      preset,
      ...values,
    };
    this.emit();
  }

  public setTouchLayout(layout: TouchLayoutMap, snapToGrid?: boolean): void {
    this.data = {
      ...this.data,
      touchLayout: sanitizeTouchLayout(layout),
      touchSnapToGrid: snapToGrid ?? this.data.touchSnapToGrid,
    };
    this.emit();
  }

  public resetTouchLayout(): void {
    this.data = {
      ...this.data,
      touchLayout: structuredClone(DEFAULT_TOUCH_LAYOUT),
    };
    this.emit();
  }

  public resetAll(): void {
    const layout = this.data.touchLayout;
    this.data = {
      ...createDefaultSettings(),
      touchLayout: layout,
    };
    this.emit();
  }
}
