import './styles/style.css';
import { Game } from './core/Game.js';

const container = document.getElementById('game-container');
const uiRoot = document.getElementById('ui-root');

const game = new Game(container, uiRoot);

// Expose minimal read-only handle for clean teardown on hot reload
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.dispose();
  });
}
