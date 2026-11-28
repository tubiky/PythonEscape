import './styles.css';
import { findRoom } from './content/rooms';
import { Game } from './game/Game';

const app = document.querySelector<HTMLElement>('#app');
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!app || !canvas) throw new Error('Missing #app or #game-canvas element.');

const room = findRoom(new URLSearchParams(location.search).get('room'));
document.title = `파이썬 방탈출 · ${room.title}`;
const game = new Game(app, canvas, room);
game.start();

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}
