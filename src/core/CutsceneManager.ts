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
    chapter: { ru: 'АКТ I · УБЕЖИЩЕ И ШАХТА «ОПЫТНАЯ»', en: 'ACT I · THE REFUGE & OPYTNAYA MINE' },
    title: { ru: 'ПЕРВЫЙ РУБЕЖ ВЫЖИВАНИЯ', en: 'FIRST SURVIVAL PERIMETER' },
    shots: [
      {
        duration: 4.4,
        fromPos: [-22, 16, 48],
        toPos: [-8, 10, 26],
        fromLook: [0, 3, 10],
        toLook: [2, 2.5, -18],
        speaker: { ru: 'РАДИО УБЕЖИЩА', en: 'REFUGE RADIO' },
        text: {
          ru: 'После обвала в шахтах «Север-4» долину накрыла зараза. Частокол лагеря еле держится — за периметром бродит орда и рыщут мародёры.',
          en: 'After the North-4 cave-in, the infection swept the valley. Our palisade barely holds against walkers and marauders.',
        },
        fov: 58,
      },
      {
        duration: 4.4,
        fromPos: [18, 9, 4],
        toPos: [6, 5, -24],
        fromLook: [0, 2.2, -28],
        toLook: [0, 2.5, -56],
        speaker: { ru: 'ВЫЖИВШИЙ · СОЛО', en: 'SURVIVOR · SOLO' },
        text: {
          ru: 'Сначала зачисти карьер и спустись в «Опытную». Собери руду, забери брошенный ствол и вытащи разведчика Вектора.',
          en: 'Clear the quarry first and push into Opytnaya Mine. Mine ore crystals, recover abandoned gear, and rescue Vector.',
        },
        fov: 55,
      },
    ],
  },

  act2_village: {
    id: 'act2_village',
    side: 'raid',
    chapter: { ru: 'АКТ II · ПОСЁЛОК «СТАРОЕ»', en: 'ACT II · STAROE VILLAGE' },
    title: { ru: 'ИЗБЫ, ЦЕРКОВЬ И ЛЕСНЫЕ ТРОПЫ', en: 'CABINS, CHURCH & FOREST TRAILS' },
    shots: [
      {
        duration: 4.4,
        fromPos: [-26, 15, 34],
        toPos: [-6, 8, 8],
        fromLook: [0, 3, -8],
        toLook: [6, 4, -28],
        speaker: { ru: 'ВЕКТОР · РАЗВЕДЧИК', en: 'VECTOR · SCOUT' },
        text: {
          ru: 'В заброшенном посёлке «Старое» осталась группа выживших и медик Док. Банда «Ржавых» перекрыла колодец и дорогу к церкви.',
          en: 'Survivors and field medic Doc are trapped in Staroe Village. Rust Raiders locked down the church road.',
        },
        fov: 60,
      },
      {
        duration: 4.0,
        fromPos: [16, 7, -6],
        toPos: [4, 4.5, -26],
        fromLook: [-6, 2.5, -18],
        toLook: [0, 3.0, -40],
        speaker: { ru: 'ВЫЖИВШИЙ · СОЛО', en: 'SURVIVOR · SOLO' },
        text: {
          ru: 'Выбиваем мародёров из изб, зачищаем орду у разрушенной церкви и ведём Дока в наше убежище.',
          en: 'Clear raiders from the log cabins, purge the church ruins, and escort Doc back to our refuge.',
        },
        fov: 55,
      },
    ],
  },

  act3_city_mines: {
    id: 'act3_city_mines',
    side: 'specops',
    chapter: { ru: 'АКТ III · «КРАСНЫЕ РУИНЫ» И ГЛУБИНА', en: 'ACT III · KRASNAYA RUIN & DEEP SEAM' },
    title: { ru: 'ПАНЕЛЬНЫЙ ГОРОД И ЧЁРНЫЙ ПЛАСТ', en: 'PANEL BLOCKS & BLACK SEAM 400M' },
    shots: [
      {
        duration: 4.6,
        fromPos: [-32, 20, 40],
        toPos: [-12, 12, 10],
        fromLook: [0, 6, -8],
        toLook: [8, 7, -28],
        speaker: { ru: 'ДОК · МЕДИК', en: 'DOC · MEDIC' },
        text: {
          ru: 'В мини-городе «Красные Руины» между панельками идёт бой мародёров с заражёнными. Там же прячутся сапёр Гром и снайпер Ворон.',
          en: 'Inside Krasnaya Ruin, marauders and infected clash between bombed Soviet blocks. Thunder and Raven are pinned nearby.',
        },
        fov: 60,
      },
      {
        duration: 4.4,
        fromPos: [20, 8, -12],
        toPos: [6, 5, -36],
        fromLook: [-8, 2.5, -24],
        toLook: [0, 3.0, -58],
        speaker: { ru: 'ВЫЖИВШИЙ · СОЛО', en: 'SURVIVOR · SOLO' },
        text: {
          ru: 'Глубже под городом просыпаются Тираны из «Чёрного Пласта». Собираем отряд, качаем турели и идём на прорыв.',
          en: 'Deep beneath the blocks, Tyrant horrors awaken in Black Seam. Gear up the squad, build camp defenses, and push in.',
        },
        fov: 56,
      },
    ],
  },

  act4_citadel: {
    id: 'act4_citadel',
    side: 'specops',
    chapter: { ru: 'АКТ IV · ГОРНАЯ ЦИТАДЕЛЬ «ВЫСОТА»', en: 'ACT IV · MOUNTAIN CITADEL VISOTA' },
    title: { ru: 'АПЕКС-ТИРАН НА ВЕРШИНЕ', en: 'APEX TYRANT AT THE SUMMIT' },
    shots: [
      {
        duration: 4.6,
        fromPos: [-28, 18, 42],
        toPos: [-8, 13, 12],
        fromLook: [0, 6, -24],
        toLook: [0, 8, -56],
        speaker: { ru: 'ГРОМ · САПЁР', en: 'THUNDER · SAPPER' },
        text: {
          ru: 'Заснеженный серпантин ведёт прямо к горной цитадели «Высота». На вертолётной площадке замечен главный Апекс-Тиран.',
          en: 'The snow switchback leads straight to Fortified Citadel Visota. An Apex Tyrant holds the summit helipad.',
        },
        fov: 60,
      },
      {
        duration: 4.0,
        fromPos: [14, 12, -16],
        toPos: [0, 7.5, -42],
        fromLook: [0, 5.5, -58],
        toLook: [0, 4.5, -62],
        speaker: { ru: 'ОТРЯД УБЕЖИЩА', en: 'REFUGE SQUAD' },
        text: {
          ru: 'Все стволы на изготовку! Уничтожим Апекс-Тирана — и перевал будет свободен для выживших.',
          en: 'Weapons hot! Bring down the Apex Tyrant and the mountain pass is ours.',
        },
        fov: 56,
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
