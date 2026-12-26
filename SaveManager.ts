export interface StageRecord {
  completed: boolean;
  bestTimeSec: number | null;
  bestAccuracy: number | null;
  bestKills: number;
}

export interface GameSettings {
  mouseSensitivity: number;
  touchSensitivity: number;
  volume: number;
  aimAssist: boolean;
  quality: 'auto' | 'high' | 'medium';
  showTouchOnDesktop: boolean;
}

export interface SaveData {
  version: number;
  unlockedStage: number; // 1-indexed
  lastStage: number;
  stages: Record<number, StageRecord>;
  settings: GameSettings;
}

const SAVE_KEY = 'promzona_sever4_save_v1';

const DEFAULT_SAVE: SaveData = {
  version: 1,
  unlockedStage: 1,
  lastStage: 1,
  stages: {
    1: { completed: false, bestTimeSec: null, bestAccuracy: null, bestKills: 0 },
    2: { completed: false, bestTimeSec: null, bestAccuracy: null, bestKills: 0 },
    3: { completed: false, bestTimeSec: null, bestAccuracy: null, bestKills: 0 },
  },
  settings: {
    mouseSensitivity: 1.0,
    touchSensitivity: 1.0,
    volume: 0.78,
    aimAssist: true,
    quality: 'auto',
    showTouchOnDesktop: false,
  },
};

export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        version: 1,
        unlockedStage: Math.max(1, Math.min(3, parsed.unlockedStage ?? 1)),
        lastStage: Math.max(1, Math.min(3, parsed.lastStage ?? 1)),
        stages: {
          1: { ...DEFAULT_SAVE.stages[1], ...(parsed.stages?.[1] ?? {}) },
          2: { ...DEFAULT_SAVE.stages[2], ...(parsed.stages?.[2] ?? {}) },
          3: { ...DEFAULT_SAVE.stages[3], ...(parsed.stages?.[3] ?? {}) },
        },
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings ?? {}),
        },
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  public save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private mode restrictions.
    }
  }

  public getData(): SaveData {
    return this.data;
  }

  public getSettings(): GameSettings {
    return this.data.settings;
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
  }

  public recordStageComplete(stageId: number, timeSec: number, accuracy: number, kills: number): void {
    const prev = this.data.stages[stageId] ?? {
      completed: false,
      bestTimeSec: null,
      bestAccuracy: null,
      bestKills: 0,
    };
    this.data.stages[stageId] = {
      completed: true,
      bestTimeSec: prev.bestTimeSec === null ? timeSec : Math.min(prev.bestTimeSec, timeSec),
      bestAccuracy: prev.bestAccuracy === null ? accuracy : Math.max(prev.bestAccuracy, accuracy),
      bestKills: Math.max(prev.bestKills, kills),
    };
    this.data.lastStage = stageId;
    if (stageId >= this.data.unlockedStage && stageId < 3) {
      this.data.unlockedStage = stageId + 1;
    }
    this.save();
  }

  public reset(): void {
    this.data = structuredClone(DEFAULT_SAVE);
    this.save();
  }
}
