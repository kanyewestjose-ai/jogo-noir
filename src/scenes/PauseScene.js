import Phaser from 'phaser';
import { COLORS, FONT } from '../config.js';

// Pausa: roda por cima da ExplorationScene pausada.
export class PauseScene extends Phaser.Scene {
    constructor () { super('Pause'); }

    create () {
        const { width, height } = this.scale;
        const session = this.registry.get('session');
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.black, 0.75).setInteractive(); // bloqueia toques no jogo
        this.add.text(width / 2, 150, 'PAUSA', { fontFamily: FONT, fontSize: '64px', color: '#ffffff' }).setOrigin(0.5);
        const status = this.add.text(width / 2, height - 80, '', { fontFamily: FONT, fontSize: '22px', color: '#9a9a9a' }).setOrigin(0.5);

        const options = [
            [ 'Continuar', () => this.resumeGame() ],
            [ 'Salvar', () => {
                this.scene.get('Exploration').storePlayerPosition();
                const r = session.save();
                status.setText(r.ok ? 'Jogo salvo.' : 'Não foi possível salvar: ' + r.error);
            } ],
            [ 'Menu principal', () => {
                this.scene.stop('UI');
                this.scene.stop('Exploration');
                this.scene.start('Menu');
            } ]
        ];
        options.forEach(([ label, fn ], i) => {
            const t = this.add.text(width / 2, 280 + i * 80, label, { fontFamily: FONT, fontSize: '40px', color: '#d8d8d8' })
                .setOrigin(0.5).setPadding(16, 8, 16, 8).setInteractive({ useHandCursor: true });
            t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, fn);
        });

        this.input.keyboard?.on('keydown-ESC', () => this.resumeGame());
    }

    resumeGame () {
        this.registry.get('input').locked = false;
        this.scene.resume('Exploration');
        this.scene.stop();
    }
}
