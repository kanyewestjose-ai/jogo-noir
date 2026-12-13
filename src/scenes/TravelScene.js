import Phaser from 'phaser';
import { FONT, LOW_QUALITY } from '../config.js';
import { applyNoirCamera, updateGrain } from '../fx/NoirLook.js';

// Viagem de trem Londres -> Manchester num mapa ilustrado (arte provisória).
// Recebe { to }: o cenário onde ela chega. Toque para pular.
export class TravelScene extends Phaser.Scene {
    constructor () { super('Travel'); }

    init (data) { this.to = data.to; this.leaving = false; }

    create () {
        const { width, height } = this.scale;
        this.add.rectangle(width / 2, height / 2, width, height, 0xcfcfcf);
        const g = this.add.graphics();
        // Contorno simplificado da Inglaterra (desenho à mão, não é um mapa exato)
        const land = [ [ 520, 40 ], [ 600, 60 ], [ 640, 150 ], [ 700, 200 ], [ 720, 300 ], [ 780, 360 ], [ 820, 470 ], [ 900, 520 ], [ 880, 600 ],
            [ 760, 640 ], [ 600, 660 ], [ 470, 690 ], [ 420, 640 ], [ 500, 590 ], [ 470, 520 ], [ 520, 470 ], [ 480, 400 ], [ 440, 330 ], [ 470, 250 ], [ 430, 170 ], [ 480, 110 ] ];
        g.fillStyle(0xe8e8e8, 1).lineStyle(4, 0x1a1a1a, 1);
        g.beginPath();
        g.moveTo(land[0][0], land[0][1]);
        for (const [ x, y ] of land.slice(1)) { g.lineTo(x, y); }
        g.closePath();
        g.fillPath();
        g.strokePath();
        // Hachura do mar
        g.lineStyle(1, 0x8a8a8a, 0.6);
        for (let x = -height; x < width; x += 22) { g.lineBetween(x, height, x + height, 0); }
        g.fillStyle(0xe8e8e8, 1);
        g.beginPath(); g.moveTo(land[0][0], land[0][1]); for (const [ x, y ] of land.slice(1)) { g.lineTo(x, y); } g.closePath(); g.fillPath();
        g.lineStyle(4, 0x1a1a1a, 1); g.strokePath();

        const london = { x: 760, y: 590 };
        const manchester = { x: 560, y: 330 };
        const ctrl = { x: 720, y: 440 };
        const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(london.x, london.y), new Phaser.Math.Vector2(ctrl.x, ctrl.y), new Phaser.Math.Vector2(manchester.x, manchester.y));
        // Trilho tracejado
        g.lineStyle(3, 0x2a2a2a, 1);
        const pts = curve.getPoints(40);
        for (let i = 0; i < pts.length - 1; i += 2) { g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y); }
        const city = (p, name, dx) => {
            this.add.circle(p.x, p.y, 10, 0x111111);
            this.add.text(p.x + dx, p.y, name, { fontFamily: FONT, fontSize: '30px', color: '#111111', fontStyle: 'italic' }).setOrigin(dx < 0 ? 1 : 0, 0.5);
        };
        city(london, 'Londres', 22);
        city(manchester, 'Manchester', -22);

        this.add.text(width / 2, 50, 'Noite de trem, terceira classe', { fontFamily: FONT, fontSize: '38px', color: '#111111' }).setOrigin(0.5);
        this.add.text(width - 60, height - 40, 'Toque para pular', { fontFamily: FONT, fontSize: '22px', color: '#3a3a3a', fontStyle: 'italic' }).setOrigin(1, 0.5);
        const thought = this.add.text(980, 260, '', { fontFamily: FONT, fontSize: '24px', color: '#1a1a1a', fontStyle: 'italic', wordWrap: { width: 260 }, lineSpacing: 6 }).setOrigin(0.5);

        // Trenzinho: locomotiva + vagão, com fumaça
        const train = this.add.container(london.x, london.y);
        train.add([
            this.add.rectangle(-26, 0, 34, 20, 0x2a2a2a).setStrokeStyle(2, 0x000000),
            this.add.rectangle(10, 0, 40, 22, 0x111111).setStrokeStyle(2, 0x000000),
            this.add.rectangle(24, -16, 8, 12, 0x111111)
        ]);
        const smoke = this.add.particles(0, 0, 'fog', {
            follow: train, followOffset: { x: 24, y: -24 }, lifespan: 1200, speedY: { min: -40, max: -20 }, speedX: { min: 10, max: 30 },
            scale: { start: 0.04, end: 0.12 }, alpha: { start: 0.7, end: 0 }, frequency: 120, tint: 0x555555
        });

        const lines = [ 'O balanço do trem não me deixa dormir.', 'O envelope pesa no bolso como uma pedra.', 'Aleksander... faz tanto tempo.' ];
        lines.forEach((l, i) => this.time.delayedCall(400 + i * 1800, () => { thought.setText(l).setAlpha(0); this.tweens.add({ targets: thought, alpha: 1, duration: 400 }); }));

        const t = { v: 0 };
        this.tweens.add({
            targets: t, v: 1, duration: 6000, ease: 'Sine.easeInOut',
            onUpdate: () => {
                const p = curve.getPoint(t.v);
                const ahead = curve.getPoint(Math.min(1, t.v + 0.01));
                train.setPosition(p.x, p.y);
                train.setRotation(Math.atan2(ahead.y - p.y, ahead.x - p.x) + Math.PI);
            },
            onComplete: () => this.arrive()
        });
        this.time.delayedCall(400, () => {
            this.input.once(Phaser.Input.Events.POINTER_UP, () => this.arrive());
            this.input.keyboard?.once('keydown', () => this.arrive());
        });
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => smoke.destroy());
        this.look = applyNoirCamera(this, { lowQuality: LOW_QUALITY, vignette: 0.5 });
        this.cameras.main.fadeIn(500, 0, 0, 0);
    }

    arrive () {
        if (this.leaving) { return; }
        this.leaving = true;
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Exploration', { level: this.to }));
    }

    update () { updateGrain(this.look); }
}
