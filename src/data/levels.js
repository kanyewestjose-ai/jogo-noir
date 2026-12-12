// Cenários em câmera lateral. Tudo em pixels do mundo; os pés de todos ficam em FLOOR_Y (config.js).
// Cada objeto:
//   layer: 'back' (atrás dos personagens) ou 'front' (na frente; esconde quem está agachado)
//   solid: largura do bloqueio no chão (só use nas pontas do cenário: num corredor lateral,
//          um bloqueio no meio impediria a passagem)
//   inspect: texto ao examinar | hide: 'Esconder-se' | cover: esconde quem está agachado atrás
export const LEVELS = {
    redacao: {
        name: 'Redação do jornal · Fleet Street, 23h50',
        width: 3000,
        ambient: 0x666666,
        weather: { lightning: true },
        spawns: { inicio: { x: 300 } },
        walls: [ { x: 0, w: 70 } ],
        // Janelas: aberturas na parede por onde se vê a cidade e a chuva (centro x, largura).
        windows: [ { x: 760, w: 220 }, { x: 1890, w: 220 } ],
        props: [
            { id: 'porta_saida', texture: 'porta', x: 170, layer: 'back' },
            { id: 'carrinho', texture: 'carrinho', x: 440, layer: 'back' },
            { id: 'cortina', texture: 'cortina', x: 610, layer: 'back' },
            { id: 'janela1', x: 760, inspect: 'Chuva sobre Fleet Street. Daqui de cima, a cidade parece um jornal molhado: só manchetes apagadas.', radius: 120 },
            { id: 'mesa_a', texture: 'mesa_frente', x: 980, layer: 'front', cover: 150 },
            { id: 'mesa_anne', texture: 'mesa_anne', x: 1380, layer: 'back' },
            { id: 'arquivo', texture: 'arquivo', x: 1720, layer: 'back', hide: true },
            { id: 'mesa_b', texture: 'mesa_frente', x: 2010, layer: 'front', cover: 150 },
            { id: 'relogio', texture: 'relogio', x: 2230, layer: 'back', inspect: 'Onze e cinquenta. O chefe sempre sai à meia-noite em ponto.' },
            { id: 'mesa_c', texture: 'mesa_frente', x: 2380, layer: 'front', cover: 150 },
            { id: 'porta_chefe', texture: 'porta_chefe', x: 2600, layer: 'back', inspect: 'A sala do chefe. A luz por trás do vidro diz que ele ainda está acordado.' },
            { id: 'prensa', texture: 'prensa', x: 2850, layer: 'back', inspect: 'A prensa dorme. Amanhã cedo ela vai imprimir as palavras dos outros. Um dia, as minhas.', solid: 260 }
        ],
        // Luminárias de mesa e luz da janela (só em WebGL). x, y em pixels do mundo.
        lights: [
            { x: 1400, y: 470, radius: 360, intensity: 2.2 },
            { x: 980, y: 520, radius: 260, intensity: 1.2 },
            { x: 2010, y: 520, radius: 260, intensity: 1.2 },
            { x: 760, y: 300, radius: 420, intensity: 1.0, flicker: false },
            { x: 2600, y: 420, radius: 240, intensity: 1.4 }
        ],
        npcs: [
            { id: 'anne', texture: 'anne', x: 1250, dialogue: 'anne', flipX: false }
        ],
        boss: { from: 2560, to: 620, waitMs: 2200 },
        exits: { saida: { x: 170, requires: { item: 'artigo' }, lockedText: 'Ainda não. O artigo não está pronto.' } },
        pickups: [ { id: 'caderno', item: 'caderno', x: 440, label: 'Pegar caderno' } ],
        writeDesk: { x: 1380 },
        hideSpots: [ { id: 'arquivo', x: 1720 }, { id: 'cortina', x: 610 } ],
        checkpoint: { x: 440 }
    }
};
