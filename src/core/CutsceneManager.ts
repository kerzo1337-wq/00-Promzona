import * as THREE from 'three';
import { Language } from './i18n';

export interface CutsceneShot {
  duration: number;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  speaker: { ru: string; en: string };
  text: { ru: string; en: string };
  fov?: number;
}

export interface CutsceneDefinition {
  id: string;
  chapter: { ru: string; en: string };
  title: { ru: string; en: string };
  shots: CutsceneShot[];
  side: 'raid' | 'specops';
}

export const CUTSCENES: Record<string, CutsceneDefinition> = {
  act1_intro: {
    id: 'act1_intro',
    side: 'raid',
    chapter: { ru: 'АКТ I · ПРОМЗОНА СЕВЕР-4', en: 'ACT I · NORTH-4 INDUSTRIAL' },
    title: { ru: 'КОМПЛЕКС «СЕВЕР-4»', en: 'COMPLEX NORTH-4' },
    shots: [
      {
        duration: 4.4,
        fromPos: [-28, 16, 30],
        toPos: [-12, 9, 14],
        fromLook: [0, 2, -6],
        toLook: [4, 2, -16],
        speaker: { ru: 'ШТАБ · ВОЛНА-1', en: 'HQ · WAVE-1' },
        text: {
          ru: 'Синдикат «Чёрный Периметр» захватил комплекс «Север-4» и заблокировал северную магистраль.',
          en: 'The Black Perimeter syndicate seized Complex North-4 and locked down the northern rail corridor.',
        },
        fov: 58,
      },
      {
        duration: 4.6,
        fromPos: [20, 7, 16],
        toPos: [10, 4.5, -4],
        fromLook: [-2, 1.5, -18],
        toLook: [0, 2.2, -30],
        speaker: { ru: 'ОПЕРАТИВНИК «СОКОЛ»', en: 'OPERATIVE FALCON' },
        text: {
          ru: 'Задача проста: зачистить КПП, восстановить питание ворот и вскрыть охраняемые цеха синдиката.',
          en: 'Objective is clear: clear the yard, restore gate power, and breach the syndicate halls.',
        },
        fov: 54,
      },
      {
        duration: 3.8,
        fromPos: [-6, 3.2, 24],
        toPos: [0, 2.3, 18],
        fromLook: [0, 1.8, -8],
        toLook: [0, 2.0, -24],
        speaker: { ru: 'ШТАБ · ВОЛНА-1', en: 'HQ · WAVE-1' },
        text: {
          ru: 'Внимание: патрульные держат периметр и не откроют огонь, пока не заметят тебя. Бей первым.',
          en: 'Heads up: patrol guards hold fire until they spot you. Move smart and strike first.',
        },
        fov: 62,
      },
    ],
  },

  act2_alleys: {
    id: 'act2_alleys',
    side: 'raid',
    chapter: { ru: 'АКТ II · ПЕРЕУЛКИ И ДВОРЫ', en: 'ACT II · ALLEYS & COURTYARDS' },
    title: { ru: 'ПРОМЫШЛЕННЫЕ ДВОРЫ', en: 'INDUSTRIAL ALLEYS' },
    shots: [
      {
        duration: 4.4,
        fromPos: [-16, 13, 24],
        toPos: [4, 7.5, 8],
        fromLook: [0, 2, -8],
        toLook: [0, 2, -24],
        speaker: { ru: 'РАЗВЕДКА', en: 'RECON' },
        text: {
          ru: 'Боевики отошли через кирпичные переулки и таможенные дворы к подстанции. Прострелы на каждом углу.',
          en: 'Syndicate squads fell back through the brick alleys and customs yards toward the substation.',
        },
        fov: 60,
      },
      {
        duration: 4.2,
        fromPos: [14, 7, -4],
        toPos: [4, 4, -18],
        fromLook: [-6, 1.8, -14],
        toLook: [0, 2.0, -29],
        speaker: { ru: 'ОПЕРАТИВНИК «СОКОЛ»', en: 'OPERATIVE FALCON' },
        text: {
          ru: 'Зачищаем дворы и берём ключ-шифры. Дальше — общий штурм укрепрайона «Север-4».',
          en: 'Sweep the courtyards and pull the access ciphers. Next up — the North-4 Special Ops assault.',
        },
        fov: 55,
      },
    ],
  },

  act3_specops: {
    id: 'act3_specops',
    side: 'specops',
    chapter: { ru: 'АКТ III · СПЕЦОПЕРАЦИЯ', en: 'ACT III · SPECIAL OPS' },
    title: { ru: 'ШТУРМ «СЕВЕР-4»', en: 'NORTH-4 ASSAULT' },
    shots: [
      {
        duration: 4.8,
        fromPos: [-42, 22, 44],
        toPos: [-14, 13, 16],
        fromLook: [0, 2.5, -10],
        toLook: [4, 3.0, -28],
        speaker: { ru: 'ШТАБ · ВОЛНА-1', en: 'HQ · WAVE-1' },
        text: {
          ru: 'Начинаем полномасштабный штурм укрепрайона: три корпуса, крыша штаба и волны контратаки синдиката.',
          en: 'Full-scale district assault is green: three tactical blocks, command rooftop, and enemy counterattack waves.',
        },
        fov: 60,
      },
      {
        duration: 4.2,
        fromPos: [26, 11, 10],
        toPos: [8, 5.5, -18],
        fromLook: [-6, 2.5, -10],
        toLook: [0, 3.0, -44],
        speaker: { ru: 'ОПЕРАТИВНИК «СОКОЛ»', en: 'OPERATIVE FALCON' },
        text: {
          ru: 'Забираем коды доступа, поднимаем три боевых узла и прорываемся к северному шлюзу эвакуации.',
          en: 'Securing HQ codes, activating all three tactical nodes, and breaking out at the north gate.',
        },
        fov: 56,
      },
    ],
  },

  finale_dual: {
    id: 'finale_dual',
    side: 'specops',
    chapter: { ru: 'АКТ IV · ФИНАЛ ОПЕРАЦИИ', en: 'ACT IV · OPERATION FINALE' },
    title: { ru: 'ЭВАКУАЦИЯ · СЕВЕР-4', en: 'EXTRACTION · NORTH-4' },
    shots: [
      {
        duration: 4.6,
        fromPos: [-22, 16, -24],
        toPos: [16, 12, -46],
        fromLook: [0, 4, -36],
        toLook: [0, 5, -56],
        speaker: { ru: 'ОПЕРАТИВНИК «СОКОЛ»', en: 'OPERATIVE FALCON' },
        text: {
          ru: 'Укрепрайон «Север-4» полностью очищен. Все узлы связи и архивы синдиката под нашим контролем.',
          en: 'District North-4 is secured. All relay nodes and syndicate archives are under our control.',
        },
        fov: 60,
      },
      {
        duration: 4.0,
        fromPos: [0, 10, -34],
        toPos: [0, 5.5, -48],
        fromLook: [0, 3.5, -58],
        toLook: [0, 4.5, -60],
        speaker: { ru: 'ШТАБ · ВОЛНА-1', en: 'HQ · WAVE-1' },
        text: {
          ru: 'Отличная работа, «Сокол». Все 8 операций завершены. Эвакуационная группа на подходе.',
          en: 'Clean work, Falcon. All 8 operations cleared. Extraction team inbound to your beacon.',
        },
        fov: 58,
      },
    ],
  },
};

export interface CutsceneStateView {
  active: boolean;
  chapter: string;
  title: string;
  speaker: string;
  text: string;
  shotIndex: number;
  shotCount: number;
  progress: number;
}

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

/**
 * Live in-engine 3D camera cutscene player.
 * Drives the actual Three.js world camera over real geometry with damped sweeps and zero allocations.
 */
export class CutsceneManager {
  private activeDef: CutsceneDefinition | null = null;
  private shotIdx = 0;
  private shotElapsed = 0;
  private onFinish?: () => void;
  private lastLang: Language = 'ru';

  public isActive(): boolean {
    return this.activeDef !== null;
  }

  public start(id: string, lang: Language, onFinish?: () => void): boolean {
    const def = CUTSCENES[id];
    if (!def || def.shots.length === 0) return false;
    this.activeDef = def;
    this.shotIdx = 0;
    this.shotElapsed = 0;
    this.lastLang = lang;
    this.onFinish = onFinish;
    return true;
  }

  public skip(): void {
    if (!this.activeDef) return;
    const done = this.onFinish;
    this.activeDef = null;
    this.onFinish = undefined;
    done?.();
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    lang: Language
  ): CutsceneStateView | null {
    if (!this.activeDef) return null;
    this.lastLang = lang;

    const shot = this.activeDef.shots[this.shotIdx];
    this.shotElapsed += dt;

    if (this.shotElapsed >= shot.duration) {
      this.shotElapsed -= shot.duration;
      this.shotIdx += 1;
      if (this.shotIdx >= this.activeDef.shots.length) {
        this.skip();
        return null;
      }
    }

    const cur = this.activeDef.shots[this.shotIdx];
    const rawT = Math.max(0, Math.min(1, this.shotElapsed / Math.max(0.1, cur.duration)));
    const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

    _camPos.set(
      THREE.MathUtils.lerp(cur.fromPos[0], cur.toPos[0], t),
      THREE.MathUtils.lerp(cur.fromPos[1], cur.toPos[1], t),
      THREE.MathUtils.lerp(cur.fromPos[2], cur.toPos[2], t)
    );
    _camLook.set(
      THREE.MathUtils.lerp(cur.fromLook[0], cur.toLook[0], t),
      THREE.MathUtils.lerp(cur.fromLook[1], cur.toLook[1], t),
      THREE.MathUtils.lerp(cur.fromLook[2], cur.toLook[2], t)
    );
    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    const targetFov = cur.fov ?? 58;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
      camera.updateProjectionMatrix();
    }

    const fullText = cur.text[this.lastLang];
    const revealChars = Math.min(
      fullText.length,
      Math.floor((this.shotElapsed / Math.max(0.6, cur.duration * 0.62)) * fullText.length)
    );

    return {
      active: true,
      chapter: this.activeDef.chapter[this.lastLang],
      title: this.activeDef.title[this.lastLang],
      speaker: cur.speaker[this.lastLang],
      text: fullText.slice(0, Math.max(8, revealChars)),
      shotIndex: this.shotIdx,
      shotCount: this.activeDef.shots.length,
      progress: rawT,
    };
  }
}
