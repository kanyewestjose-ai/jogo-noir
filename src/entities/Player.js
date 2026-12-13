import Phaser from 'phaser';
import { PLAYER_WALK_SPEED, PLAYER_RUN_SPEED, PLAYER_CROUCH_SPEED, FLOOR_Y, GEN_SCALE } from '../config.js';

// Corpo de física em pixels do quadro (260x330, pés a 4 px da base).
const FOOT = 326;
const BODY_W = 52;
const BODY_STAND = 230;
const BODY_CROUCH = 130;

// Geneviève em câmera lateral: anda para os lados, corre, agacha, se esconde e escreve.
// Estados: 'normal' | 'hidden' (dentro de esconderijo) | 'writing' (na máquina de escrever)
export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor (scene, x) {
        super(scene, x, FLOOR_Y, 'gen-parada', 0);
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.setOrigin(0.5, FOOT / 330).setScale(GEN_SCALE); // o pé fica em (x, FLOOR_Y)
        this._standBody();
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
        if (this.crouching) { speed = input.dash ? PLAYER_WALK_SPEED : PLAYER_CROUCH_SPEED; } // na perseguição, passa agachada mais rápido
        this.setVelocity(input.x * speed, 0);
        // O corpo de física encolhe ao agachar (fica atrás das mesas da frente).
        if (this.crouching) { this._crouchBody(); } else { this._standBody(); }
        if (input.x !== 0) { this.setFlipX(input.x < 0); }
        let anim;
        if (this.crouching) { anim = input.x ? 'gen-crouchwalk' : 'gen-crouch'; } else if (!input.x) { anim = 'gen-idle'; } else { anim = input.run ? 'gen-run' : 'gen-walk'; }
        // Não reinicia uma animação de uma vez só (agachar) que já terminou parada no último quadro.
        if (this.anims.currentAnim?.key !== anim) { this.play(anim); }
    }

    _standBody () { this.body.setSize(BODY_W, BODY_STAND).setOffset((260 - BODY_W) / 2, FOOT - BODY_STAND); }
    _crouchBody () { this.body.setSize(BODY_W, BODY_CROUCH).setOffset((260 - BODY_W) / 2, FOOT - BODY_CROUCH); }

    // Ação curta que segura a personagem parada (pegar objeto, pensar). Depois volta ao normal.
    act (anim, ms, done) {
        if (this.state !== 'normal') { done?.(); return; }
        this.state = 'acting';
        this.setVelocity(0, 0);
        this.play(anim);
        this.scene.time.delayedCall(ms, () => {
            if (this.state === 'acting') { this.state = 'normal'; this.play('gen-idle'); }
            done?.();
        });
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

    // Pulo por cima de um obstáculo (perseguição): vai até toX num arco, sem física no caminho.
    vault (toX, done) {
        if (this.state !== 'normal') { return false; }
        this.state = 'acting';
        this.crouching = false;
        this.setVelocity(0, 0);
        this.body.enable = false;
        this.setFlipX(toX < this.x);
        this.play('gen-jump');
        const fromX = this.x;
        const arc = { t: 0 };
        this.scene.tweens.add({
            targets: arc, t: 1, duration: 520, ease: 'Linear',
            onUpdate: () => {
                this.x = fromX + (toX - fromX) * arc.t;
                this.y = FLOOR_Y - Math.sin(Math.PI * arc.t) * 120;
            },
            onComplete: () => {
                this.body.enable = true;
                this.body.reset(toX, FLOOR_Y);
                this._standBody();
                this.state = 'normal';
                this.play('gen-run');
                done?.();
            }
        });
        return true;
    }

    // Tropeço (bateu num varal em pé): fica parada um instante e volta um pouco.
    stumble (ms = 800) {
        if (this.state !== 'normal') { return; }
        this.state = 'acting';
        this.setVelocity(-90, 0);
        this.play('gen-crouch');
        this.scene.time.delayedCall(ms, () => {
            if (this.state === 'acting') { this.state = 'normal'; this.setVelocity(0, 0); this.play('gen-idle'); }
        });
    }

    stop () {
        this.setVelocity(0, 0);
        this.crouching = false;
        this.play('gen-idle', true);
    }
}
