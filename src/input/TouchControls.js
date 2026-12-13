import Phaser from 'phaser';
import { COLORS, FONT } from '../config.js';

// Joystick flutuante (metade esquerda da tela, só esquerda/direita) + botões à direita:
// AGIR (tocar), CORRER (segurar) e AGACHAR (liga/desliga).
// Vive na UIScene, que não tem rolagem de câmera, então tudo fica fixo na tela.
export class TouchControls {
    constructor (scene, inputState, { onInteract }) {
        this.scene = scene;
        this.input = inputState;
        this.radius = 80;
        this.pointerId = null;
        const { width, height } = scene.scale;

        this.home = { x: 150, y: height - 130 };
        this.track = scene.add.rectangle(this.home.x, this.home.y, this.radius * 2 + 40, 26, COLORS.white, 0.06).setStrokeStyle(2, COLORS.white, 0.25);
        this.base = scene.add.circle(this.home.x, this.home.y, this.radius, COLORS.white, 0.05).setStrokeStyle(3, COLORS.white, 0.3);
        this.thumb = scene.add.circle(this.home.x, this.home.y, 38, COLORS.white, 0.35);
        this.arrows = scene.add.text(this.home.x, this.home.y, '◀      ▶', { fontFamily: FONT, fontSize: '26px', color: '#ffffff' }).setOrigin(0.5).setAlpha(0.6);

        this.btnAct = this._button(width - 120, height - 150, 66, 'AGIR', () => onInteract());
        this.btnRun = this._button(width - 280, height - 80, 50, 'CORRER', null, (down) => { this.input.touch.run = down; });
        this.btnCrouch = this._button(width - 120, height - 310, 50, 'AGACHAR', () => this.setCrouch(!this.input.touch.crouch));
        this.btnCrouch.c.setName('btn-agachar');
        this.btnAct.c.setName('btn-agir');

        scene.input.on(Phaser.Input.Events.POINTER_DOWN, this._down, this);
        scene.input.on(Phaser.Input.Events.POINTER_MOVE, this._move, this);
        scene.input.on(Phaser.Input.Events.POINTER_UP, this._up, this);
        scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this._up, this);
    }

    setCrouch (on) {
        this.input.touch.crouch = on;
        this.btnCrouch.c.setFillStyle(COLORS.white, on ? 0.45 : 0.1);
    }

    _button (x, y, r, label, onTap, onHold) {
        const c = this.scene.add.circle(x, y, r, COLORS.white, 0.1).setStrokeStyle(3, COLORS.white, 0.4);
        const t = this.scene.add.text(x, y, label, { fontFamily: FONT, fontSize: r > 60 ? '24px' : '16px', color: '#ffffff' }).setOrigin(0.5);
        c.setInteractive({ useHandCursor: true });
        c.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (p, lx, ly, event) => {
            event.stopPropagation(); // não deixa o toque virar joystick
            if (onHold) { c.setFillStyle(COLORS.white, 0.35); onHold(true); }
            onTap?.();
        });
        const release = () => { if (onHold) { c.setFillStyle(COLORS.white, 0.1); onHold(false); } };
        c.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, release);
        c.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);
        return { c, t };
    }

    _down (pointer, currentlyOver) {
        if (this.pointerId !== null || currentlyOver.length > 0) { return; }
        if (pointer.x > this.scene.scale.width * 0.5) { return; }
        this.pointerId = pointer.id;
        for (const o of [ this.base, this.thumb, this.track, this.arrows ]) { o.setPosition(pointer.x, pointer.y); }
    }

    _move (pointer) {
        if (pointer.id !== this.pointerId) { return; }
        const dx = Phaser.Math.Clamp(pointer.x - this.base.x, -this.radius, this.radius);
        this.thumb.setPosition(this.base.x + dx, this.base.y);
        // Digital: fora da zona morta anda na velocidade cheia (sem "patinar" devagar com a animação de passo).
        const n = dx / this.radius;
        this.input.touch.x = Math.abs(n) < 0.25 ? 0 : Math.sign(n);
    }

    _up (pointer) {
        if (pointer.id !== this.pointerId) { return; }
        this.pointerId = null;
        this.input.touch.x = 0;
        for (const o of [ this.base, this.thumb, this.track, this.arrows ]) { o.setPosition(this.home.x, this.home.y); }
    }

    setVisible (v) {
        for (const o of [ this.base, this.thumb, this.track, this.arrows, this.btnAct.c, this.btnAct.t, this.btnRun.c, this.btnRun.t, this.btnCrouch.c, this.btnCrouch.t ]) { o.setVisible(v); }
        if (!v) { this._up({ id: this.pointerId }); this.input.touch.run = false; }
    }

    destroy () {
        const i = this.scene.input;
        i.off(Phaser.Input.Events.POINTER_DOWN, this._down, this);
        i.off(Phaser.Input.Events.POINTER_MOVE, this._move, this);
        i.off(Phaser.Input.Events.POINTER_UP, this._up, this);
        i.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this._up, this);
    }
}
