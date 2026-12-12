import Phaser from 'phaser';
import { PLAYER_WALK_SPEED, PLAYER_RUN_SPEED, PLAYER_CROUCH_SPEED, FLOOR_Y, CHAR_SCALE } from '../config.js';

// Geneviève em câmera lateral: anda para os lados, corre, agacha, se esconde e escreve.
// Estados: 'normal' | 'hidden' (dentro de esconderijo) | 'writing' (na máquina de escrever)
export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor (scene, x) {
        super(scene, x, FLOOR_Y, 'gen', 'idle-0');
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.setOrigin(0.5, 1).setScale(CHAR_SCALE); // o pé fica em (x, FLOOR_Y)
        this.body.setSize(34, 150).setOffset(31, 40);
        this.setCollideWorldBounds(true);
        this.setDepth(10);
        this.state = 'normal';
        this.crouching = false;
        this.play('gen-idle');
    }

    move (input) {
        if (this.state !== 'normal') { this.setVelocity(0, 0); return; }
        this.crouching = input.crouch;
        let speed = input.run ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;
        if (this.crouching) { speed = PLAYER_CROUCH_SPEED; }
        this.setVelocity(input.x * speed, 0);
        // O corpo de física encolhe ao agachar (fica atrás das mesas da frente).
        if (this.crouching) { this.body.setSize(34, 84).setOffset(31, 106); } else { this.body.setSize(34, 150).setOffset(31, 40); }
        if (input.x !== 0) { this.setFlipX(input.x < 0); }
        let anim;
        if (this.crouching) { anim = input.x ? 'gen-crouchwalk' : 'gen-crouch'; } else if (!input.x) { anim = 'gen-idle'; } else { anim = input.run ? 'gen-run' : 'gen-walk'; }
        this.play(anim, true);
    }

    hideIn (x) {
        this.state = 'hidden';
        this.stop();
        this.x = x;
        this.setAlpha(0.3);
        this.setDepth(-40);                     // atrás do móvel
    }

    leaveHiding () {
        this.state = 'normal';
        this.setAlpha(1);
        this.setDepth(10);
    }

    startWriting (x) {
        this.state = 'writing';
        this.setVelocity(0, 0);
        this.x = x;
        this.setFlipX(false);
        this.play('gen-write', true);
    }

    stopWriting () {
        this.state = 'normal';
        this.play('gen-idle', true);
    }

    stop () {
        this.setVelocity(0, 0);
        this.crouching = false;
        this.play('gen-idle', true);
    }
}
