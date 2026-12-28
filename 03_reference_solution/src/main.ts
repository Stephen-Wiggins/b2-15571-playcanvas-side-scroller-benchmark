import './style.css';
import spec from './config/spec_15571_cybermetro_str.json';
import { GameController } from './game/GameController';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : spec.defaultSeed;

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const controller = new GameController(canvas, seed);
controller.start();
