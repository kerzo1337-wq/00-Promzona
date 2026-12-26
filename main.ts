import './ui/hud.css';
import { GameEngine } from './core/Engine';
import { UIManager } from './ui/UIManager';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiLayer = document.getElementById('ui-layer') as HTMLElement;

const engine = new GameEngine(canvas);
new UIManager(uiLayer, engine);

// Clean up on page unload
window.addEventListener('beforeunload', () => {
  engine.dispose();
});
