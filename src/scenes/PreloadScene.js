import Phaser from 'phaser';
import { COLORS, FONT } from '../config.js';
import { GameSession } from '../core/GameSession.js';
import { InputState } from '../input/InputState.js';

// Carrega dados e arquivos com barra de progresso, depois cria a sessão de jogo.
export class PreloadScene extends Phaser.Scene {
    constructor () { super('Preload'); }

    preload () {
        const { width, height } = this.scale;
        const bar = this.add.rectangle(width / 2 - 200, height / 2, 0, 6, COLORS.paper).setOrigin(0, 0.5);
        this.add.rectangle(width / 2, height / 2, 400, 6).setStrokeStyle(1, COLORS.fog);
        this.add.text(width / 2, height / 2 - 30, 'carregando...', { fontFamily: FONT, fontSize: '20px', color: '#9a9a9a' }).setOrigin(0.5);
        this.load.on(Phaser.Loader.Events.PROGRESS, (p) => { bar.width = 400 * p; });
        this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file) => {
            console.error('Falha ao carregar', file.key, file.url);
        });

        this.load.json('items', 'src/data/items.json');
        this.load.json('quests', 'src/data/quests.json');
        this.load.json('dialogues', 'src/data/dialogues.json');

        // Arte e áudio reais entram aqui, com as MESMAS chaves dos placeholders. Exemplos:
        // this.load.atlas('gen', 'assets/images/genevieve.png', 'assets/images/genevieve.json'); // quadros 96x192: idle-0, walk-0...
        // this.load.audio('passos', [ 'assets/audio/passos.ogg', 'assets/audio/passos.mp3' ]);
    }

    create () {
        const session = new GameSession({
            items: this.cache.json.get('items'),
            quests: this.cache.json.get('quests'),
            dialogues: this.cache.json.get('dialogues')
        });
        this.registry.set('session', session);
        this.registry.set('input', new InputState());
        this.scene.start('Menu');
    }
}
