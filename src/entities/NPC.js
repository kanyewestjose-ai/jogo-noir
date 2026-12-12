import Phaser from 'phaser';
import { FLOOR_Y, CHAR_SCALE } from '../config.js';

// Personagem secundário parado, com diálogo (câmera lateral).
export class NPC extends Phaser.GameObjects.Sprite {
    constructor (scene, def) {
        super(scene, def.x, FLOOR_Y, def.texture, 'idle-0');
        scene.add.existing(this);
        this.def = def;
        this.key = def.texture;
        this.setOrigin(0.5, 1).setScale(CHAR_SCALE).setFlipX(Boolean(def.flipX)).setDepth(5);
        this.play(`${this.key}-idle`);
    }

    facePlayer (player) { this.setFlipX(player.x < this.x); }

    talk (on) { this.play(on ? `${this.key}-talk` : `${this.key}-idle`, true); }
}
