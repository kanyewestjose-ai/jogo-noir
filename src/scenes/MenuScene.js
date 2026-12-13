import Phaser from 'phaser';
import { COLORS, FONT, LOW_QUALITY } from '../config.js';
import { applyNoirCamera, updateGrain } from '../fx/NoirLook.js';

// Android: tela cheia esconde a barra do Chrome e trava na horizontal. Precisa vir de um toque.
// Se o aparelho recusar, o jogo segue normalmente.
function enterFullscreenLandscape (scene) {
    if (!scene.sys.game.device.input.touch || scene.scale.isFullscreen) { return; }
    try {
        const req = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
        req?.then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    } catch { /* sem tela cheia */ }
}

// Menu inicial: Novo jogo, Continuar (se houver save) e Som.
export class MenuScene extends Phaser.Scene {
    constructor () { super('Menu'); }

    create () {
        const { width, height } = this.scale;
        const session = this.registry.get('session');

        // Fundo: cidade na chuva vista por uma janela da redação.
        this.city = this.add.tileSprite(width / 2, height / 2, width, height, 'cidade');
        this.rain = this.add.tileSprite(width / 2, height / 2, width, height, 'chuva');
        this.add.image(width * 0.72, 120, 'janela').setOrigin(0.5, 0).setScale(1.6);
        // Faixa escura atrás do texto: legibilidade vem antes do clima.
        this.add.rectangle(0, 0, 700, height, COLORS.black, 0.82).setOrigin(0, 0);

        this.add.text(80, 90, 'A Sombra de', { fontFamily: FONT, fontSize: '54px', color: '#d8d8d8', fontStyle: 'italic' });
        this.add.text(80, 150, 'Nossos Corações', { fontFamily: FONT, fontSize: '68px', color: '#f4f4f4' }).setShadow(5, 5, '#000', 0, true, true);
        this.add.text(84, 250, 'Capítulo 1 · Cena 1: A redação (protótipo)', { fontFamily: FONT, fontSize: '22px', color: '#9a9a9a', fontStyle: 'italic' });

        const items = [ [ 'Novo jogo', () => this.startGame(false) ] ];
        if (session.hasSave()) { items.push([ 'Continuar', () => this.startGame(true) ]); }
        items.push([ this.soundLabel(), (t) => { this.sound.mute = !this.sound.mute; t.setText(this.soundLabel()); } ]);
        // Gráficos leves desligam luzes e filtros (celular fraco ou lento). Recarrega a página para valer.
        items.push([ LOW_QUALITY ? 'Gráficos: leve' : 'Gráficos: completo', () => {
            try { localStorage.setItem('noir-quality', LOW_QUALITY ? 'high' : 'low'); } catch { /* sem armazenamento */ }
            const url = new URL(location.href);
            url.searchParams.delete('quality');
            location.replace(url.toString());
        } ]);

        items.forEach(([ label, fn ], i) => {
            const t = this.add.text(90, 340 + i * 72, label, { fontFamily: FONT, fontSize: '40px', color: '#e8e8e8' })
                .setPadding(12, 6, 12, 6) // área de toque maior que o texto
                .setInteractive({ useHandCursor: true });
            t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => t.setColor('#ffffff').setX(100));
            t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => t.setColor('#d8d8d8').setX(90));
            t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => fn(t)); // "up" conta como gesto do usuário (áudio)
            t.setName('menu-' + i);
        });
        this.add.text(90, height - 50, 'Arte provisória. Gire o celular na horizontal.', { fontFamily: FONT, fontSize: '18px', color: '#7a7a7a' });

        this.input.keyboard?.once('keydown-ENTER', () => this.startGame(session.hasSave()));
        this.look = applyNoirCamera(this, { lowQuality: LOW_QUALITY, vignette: 0 });
    }

    soundLabel () { return this.sound.mute ? 'Som: desligado' : 'Som: ligado'; }

    startGame (continueSave) {
        const session = this.registry.get('session');
        enterFullscreenLandscape(this);
        if (continueSave && session.load()) {
            this.scene.start('Exploration', { level: session.state.level, fromSave: true });
        } else {
            session.newGame();
            this.scene.start('Exploration', { level: 'redacao' });
        }
    }

    update (time) {
        this.city.tilePositionX = time * 0.004;
        this.rain.tilePositionY = -time * 0.9;
        updateGrain(this.look);
    }
}
