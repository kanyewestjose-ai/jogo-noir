import Phaser from 'phaser';
import { createPlaceholderTextures, createAnimations } from '../fx/TextureFactory.js';
import { createChapter1Textures, createChapter1Animations } from '../fx/Chapter1Textures.js';

// Primeira cena: prepara o mínimo (arte provisória) e passa para o carregamento.
export class BootScene extends Phaser.Scene {
    constructor () { super('Boot'); }

    create () {
        createPlaceholderTextures(this);
        createAnimations(this);
        createChapter1Textures(this);
        createChapter1Animations(this);
        this.scene.start('Preload');
    }
}
