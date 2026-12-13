import Phaser from 'phaser';
import { COLORS, FONT } from '../config.js';
import { GameSession } from '../core/GameSession.js';
import { InputState } from '../input/InputState.js';

// Faixas da Geneviève e quantos quadros cada uma tem.
const GEN_SHEETS = { parada: 5, andar: 8, correr: 6, agachar: 3, agachada: 6, escrever: 5, pegar: 5, poses: 3, pular: 6 };

// Nomes das animações que o resto do jogo usa (gen-idle, gen-walk...) apontando para a arte nova.
function createGenevieveAnimations (scene) {
    const make = (key, sheet, frames, frameRate, repeat = -1, extra = {}) => {
        if (scene.anims.exists(key)) { return; }
        scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(`gen-${sheet}`, { frames }), frameRate, repeat, ...extra });
    };
    make('gen-idle', 'parada', [ 0, 1, 2, 3, 4 ], 5, -1, { yoyo: true });
    make('gen-walk', 'andar', [ 0, 1, 2, 3, 4, 5, 6, 7 ], 10);
    make('gen-run', 'correr', [ 0, 1, 2, 3, 4, 5 ], 13);
    make('gen-crouch', 'agachar', [ 1, 2 ], 12, 0);           // desce e fica agachada
    make('gen-crouchwalk', 'agachada', [ 0, 1, 2, 3, 4, 5 ], 8);
    make('gen-write', 'escrever', [ 0, 1, 2, 3, 4 ], 7);      // a faixa já traz cadeira, mesa e máquina
    make('gen-pickup', 'pegar', [ 0, 1, 2, 3, 4 ], 10, 0);
    make('gen-think', 'poses', [ 2 ], 1, 0);                  // mão no queixo, ao examinar algo
    make('gen-jump', 'pular', [ 0, 1, 2, 3, 4, 5 ], 12, 0);   // pulo da perseguição (o arco vem do código)
}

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

        // Geneviève: arte desenhada aprovada pelo Henri (13/12/2026). Uma faixa por animação,
        // quadros de 260x330, vista lateral olhando para a direita, pés a 4 px da base.
        for (const name of Object.keys(GEN_SHEETS)) {
            this.load.spritesheet(`gen-${name}`, `assets/images/genevieve/${name}.png`, { frameWidth: 260, frameHeight: 330 });
        }

        // Outras artes e áudios reais entram aqui, com as MESMAS chaves dos placeholders. Exemplo:
        // this.load.audio('passos', [ 'assets/audio/passos.ogg', 'assets/audio/passos.mp3' ]);
    }

    create () {
        createGenevieveAnimations(this);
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
