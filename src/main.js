import Phaser from 'phaser';
import { installErrorOverlay } from './debug/errorOverlay.js';
import { GAME_WIDTH, GAME_HEIGHT, DEBUG, COLORS, FORCE_CANVAS } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { ExplorationScene } from './scenes/ExplorationScene.js';
import { UIScene } from './scenes/UIScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { OverlayScene } from './scenes/OverlayScene.js';
import { TravelScene } from './scenes/TravelScene.js';

installErrorOverlay();

const game = new Phaser.Game({
    type: FORCE_CANVAS ? Phaser.CANVAS : Phaser.AUTO, // WebGL; desde a 4.3 cai para Canvas se o WebGL falhar
    parent: 'game',
    backgroundColor: COLORS.black,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: GAME_WIDTH,
        height: GAME_HEIGHT
    },
    physics: {
        default: 'arcade',
        arcade: { gravity: { x: 0, y: 0 }, debug: DEBUG }
    },
    input: { activePointers: 3 }, // joystick + botão + mais um dedo
    render: { maxLights: 8 },
    scene: [ BootScene, PreloadScene, MenuScene, ExplorationScene, UIScene, PauseScene, OverlayScene, TravelScene ]
});

if (DEBUG) {
    window.__game = game;
}
