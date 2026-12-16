import Phaser from 'phaser';
import { FLOOR_Y, BOSS_SPEED, CHAR_SCALE } from '../config.js';

const HAND_X = 28;           // lampião em relação ao centro do chefe
export const LANTERN_Y = FLOOR_Y - 100;

// O chefe faz a ronda entre a sala dele e o fundo da redação, com um lampião na mão.
// Estados: 'walk' | 'wait' | 'away' (dentro da sala, distraído pela Anne)
export class Boss extends Phaser.GameObjects.Sprite {
    constructor (scene, { from, to, waitMs, speed, texture = 'chefe' }) {
        super(scene, from, FLOOR_Y, texture, 'idle-0');
        this.key = texture;
        scene.add.existing(this);
        this.setOrigin(0.5, 1).setScale(CHAR_SCALE).setDepth(8);
        this.home = from;
        this.ends = [ from, to ];
        this.waitMs = waitMs;
        this.speed = speed ?? BOSS_SPEED;
        this.target = 1;            // índice de this.ends para onde está indo
        this.facing = -1;
        this.mode = 'wait';
        this.timer = 1200;
        this.awayUntil = 0;
        this.setFlipX(true);
        this.play(`${this.key}-idle`);
        // Facho de luz do lampião (visual; a regra de visão está em core/Stealth.js)
        this.beam = scene.add.image(from, LANTERN_Y, 'facho').setOrigin(0, 0.5).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
    }

    get distracted () { return this.mode === 'away'; }

    // Vai para a sala e fica lá por ms milissegundos.
    sendAway (now, ms) {
        this.mode = 'away';
        this.awayUntil = now + ms;
        this.setVisible(false);
        this.beam.setVisible(false);
        this.x = this.home;
    }

    resetToOffice (now) {
        this.x = this.home;
        this.target = 1;
        this.mode = 'wait';
        this.timer = 3000;
        this.facing = -1;
        this.setVisible(true);
        this.awayUntil = now;
    }

    update (now, delta) {
        if (this.mode === 'away') {
            if (now < this.awayUntil) { return; }
            this.mode = 'wait';
            this.timer = 800;
            this.target = 1;
            this.facing = -1;
            this.setVisible(true);
        }
        if (this.mode === 'wait') {
            this.timer -= delta;
            this.play(`${this.key}-idle`, true);
            if (this.timer <= 0) { this.mode = 'walk'; }
        } else {
            const goal = this.ends[this.target];
            const dir = Math.sign(goal - this.x);
            this.facing = dir || this.facing;
            this.x += dir * this.speed * (delta / 1000);
            this.play(`${this.key}-walk`, true);
            if ((dir > 0 && this.x >= goal) || (dir < 0 && this.x <= goal) || dir === 0) {
                this.x = goal;
                this.target = 1 - this.target;
                this.mode = 'wait';
                this.timer = this.waitMs;
                this.facing = Math.sign(this.ends[this.target] - this.x) || this.facing; // vira e olha para a sala
            }
        }
        this.setFlipX(this.facing < 0);
        this.beam.setVisible(this.visible);
        this.beam.setPosition(this.lanternX, LANTERN_Y);
        this.beam.setScale(this.facing, 1);
    }

    get lanternX () { return this.x + this.facing * HAND_X; }
}
