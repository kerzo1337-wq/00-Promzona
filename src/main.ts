import './ui/hud.css';
import { GameEngine } from './core/Engine';
import { UIManager } from './ui/UIManager';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiLayer = document.getElementById('ui-layer') as HTMLElement;

const engine = new GameEngine(canvas);
new UIManager(uiLayer, engine);

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  const reqStage = parseInt(params.get('stage') ?? '1', 10);
  const stageId = Number.isFinite(reqStage) && reqStage >= 1 ? reqStage : 1;
  engine.startInstantNoCutscene(stageId, params.has('stage'));
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
  engine.dispose();
});
