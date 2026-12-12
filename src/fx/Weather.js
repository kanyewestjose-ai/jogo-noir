import Phaser from 'phaser';

// Chuva, neblina e relâmpagos. Tudo preso à tela (scrollFactor 0), então custa o mesmo
// em qualquer tamanho de cenário.
export class Weather {
    constructor (scene, config, { lowQuality = false } = {}) {
        this.scene = scene;
        this.config = config;
        const { width, height } = scene.scale;
        const cam = scene.cameras.main;

        if (config.rain) {
            this.rain = scene.add.particles(0, 0, 'raindrop', {
                emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-100, -40, width + 200, 20) },
                speedY: { min: 900, max: 1200 },
                speedX: { min: -160, max: -120 },
                rotate: 8,
                lifespan: 900,
                alpha: { min: 0.15, max: 0.45 },
                scaleY: { min: 0.6, max: 1.2 },
                quantity: lowQuality ? 1 : 3,
                frequency: 16,
                maxParticles: lowQuality ? 150 : 450
            }).setScrollFactor(0).setDepth(200000);

            this.splash = scene.add.particles(0, 0, 'splash', {
                emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 80, width, height - 80) },
                lifespan: 200,
                alpha: { start: 0.6, end: 0 },
                scale: { start: 0.6, end: 1.4 },
                quantity: lowQuality ? 1 : 2,
                frequency: 40
            }).setScrollFactor(0).setDepth(199999);
        }

        if (config.fog) {
            this.fog = scene.add.tileSprite(width / 2, height / 2, width, height, 'fog')
                .setScrollFactor(0).setAlpha(0.22).setDepth(199998);
            this.fog.setBlendMode(Phaser.BlendModes.SCREEN);
        }

        if (config.lightning) { this._scheduleLightning(); }
        this.cam = cam;
    }

    _scheduleLightning () {
        this.scene.time.delayedCall(Phaser.Math.Between(9000, 20000), () => {
            this.cam.flash(90, 255, 255, 255);
            this.scene.time.delayedCall(140, () => this.cam.flash(60, 200, 200, 200));
            this.scene.events.emit('weather:lightning');
            this._scheduleLightning();
        });
    }

    update (time, delta) {
        if (this.fog) {
            // A neblina anda sozinha e também acompanha a câmera mais devagar (parallax).
            this.fog.tilePositionX = this.cam.scrollX * 0.35 + time * 0.012;
            this.fog.tilePositionY = this.cam.scrollY * 0.35;
        }
    }
}
