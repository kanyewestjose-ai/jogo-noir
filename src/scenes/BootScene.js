import Phaser from 'phaser';
import { createPlaceholderTextures, createAnimations } from '../fx/TextureFactory.js';

// Primeira cena: prepara o mínimo (arte provisória) e passa para o carregamento.
export class BootScene extends Phaser.Scene {
    constructor () { super('Boot'); }

    create () {
        createPlaceholderTextures(this);
        createAnimations(this);
        this.scene.start('Preload');
    }
}
