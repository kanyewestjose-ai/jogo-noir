// Cenários em câmera lateral. Tudo em pixels do mundo; os pés de todos ficam em FLOOR_Y (config.js).
// Cada objeto:
//   layer: 'back' (atrás dos personagens) ou 'front' (na frente; esconde quem está agachado)
//   solid: largura do bloqueio no chão (só use nas pontas do cenário: num corredor lateral,
//          um bloqueio no meio impediria a passagem)
//   inspect: texto ao examinar | hide: 'Esconder-se' | cover: esconde quem está agachado atrás
export const LEVELS = {
    redacao: {
        name: 'Redação do jornal · Fleet Street, outubro de 1905',
        intro: 'intro', introFlag: 'viu_intro',
        width: 3000,
        ambient: 0x666666,
        weather: { lightning: true },
        spawns: { inicio: { x: 300 }, porao: { x: 1580 } },
        walls: [ { x: 0, w: 70 } ],
        // Janelas: aberturas na parede por onde se vê a cidade e a chuva (centro x, largura).
        windows: [ { x: 760, w: 220 }, { x: 1890, w: 220 } ],
        props: [
            { id: 'porta_saida', texture: 'porta', x: 170, layer: 'back' },
            { id: 'carrinho', texture: 'carrinho', x: 440, layer: 'back' },
            { id: 'cortina', texture: 'cortina', x: 610, layer: 'back' },
            { id: 'janela1', x: 760, inspect: 'Chuva sobre Fleet Street. Daqui de cima, a cidade parece um jornal molhado: só manchetes apagadas.', radius: 120 },
            { id: 'mesa_a', texture: 'mesa_frente', x: 980, layer: 'front', cover: 150 },
            { id: 'calendario', texture: 'calendario', x: 1130, y: 380, layer: 'back',
                use: { label: 'Olhar o calendário', once: 'num2', say: 'Outubro de 1905. Um dia circulado a lápis: 7. Embaixo, a letra do arquivista: "o segundo".', doneText: 'O segundo número é 7.' } },
            { id: 'mesa_anne', texture: 'mesa_anne', x: 1380, layer: 'back' },
            // Porão do arquivo: cadeado de 3 números (3 com o tipógrafo, 7 no calendário, 2 atrás do relógio)
            { id: 'porta_porao', texture: 'porta', x: 1580, layer: 'back',
                use: { label: 'Descer ao porão', puzzle: 'cadeado', puzzleData: { code: [ 3, 7, 2 ] }, once: 'cadeado_aberto', goto: 'porao',
                    requires: { all: [ { flag: 'num1' }, { flag: 'num2' }, { flag: 'num3' } ] },
                    lockedText: 'Um cadeado de três números. Ainda não sei todos. O tipógrafo talvez saiba.' } },
            { id: 'arquivo', texture: 'arquivo', x: 1720, layer: 'back', hide: true },
            { id: 'mesa_b', texture: 'mesa_frente', x: 2010, layer: 'front', cover: 150 },
            { id: 'relogio', texture: 'relogio', x: 2230, layer: 'back',
                use: { label: 'Olhar o relógio', once: 'num3', say: 'Onze e cinquenta. Atrás do pêndulo, um papel colado: "o último: 2".', doneText: 'O último número é 2. O chefe sai à meia-noite em ponto.' } },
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
            { id: 'anne', texture: 'anne', x: 1250, dialogue: 'anne', flipX: false },
            { id: 'tipografo', texture: 'tipografo', x: 2700, dialogue: 'tipografo', flipX: true }
        ],
        boss: {
            from: 2560, to: 620, waitMs: 2200,
            // Segunda ronda: depois do porão, o chefe ouviu algo; anda mais rápido e para menos.
            round2: { if: { item: 'edicao_antiga' }, speed: 95, waitMs: 1200, dialogue: 'ronda2', flag: 'viu_ronda2' }
        },
        exits: { saida: { x: 170, requires: { item: 'artigo' }, lockedText: 'Ainda não. O artigo não está pronto.', to: 'fleet_street', setFlag: 'cena1_concluida' } },
        pickups: [ { id: 'caderno', item: 'caderno', x: 440, label: 'Pegar caderno' } ],
        // Antes de escrever: provas do porão e escolher, entre 6 anotações, as 3 verdadeiras.
        writeDesk: {
            x: 1380,
            needs: { item: 'edicao_antiga' }, needsText: 'Sem provas, é só opinião. Preciso de alguma notícia antiga sobre a fábrica: o porão do arquivo.',
            facts: [
                { text: 'Em março de 1894, dois operários morreram dos pulmões.', true: true },
                { text: "A fábrica de alúmen de Ancoats é dos D'Artois.", true: true },
                { text: 'Os vapores já tinham sido denunciados antes das mortes.', true: true },
                { text: 'A fábrica fechou depois das mortes.', true: false },
                { text: 'As famílias receberam indenização.', true: false },
                { text: 'A polícia investigou os donos.', true: false }
            ]
        },
        hideSpots: [ { id: 'arquivo', x: 1720 }, { id: 'cortina', x: 610 } ],
        checkpoint: { x: 440 }
    },

    porao: {
        name: 'Porão do arquivo · Fleet Street',
        theme: 'interior', wall: 'parede_estacao', floor: 'piso',
        width: 1800,
        ambient: 0x4a4a4a,
        weather: { lightning: false },
        windows: [],
        intro: 'porao_intro', introFlag: 'viu_porao',
        spawns: { inicio: { x: 220 } },
        walls: [ { x: 0, w: 60 }, { x: 1740, w: 60 } ],
        props: [
            { id: 'porta', texture: 'porta', x: 130, layer: 'back' },
            { id: 'estante1', texture: 'estante', x: 420, layer: 'back', inspect: '1880 a 1889. Eleições, naufrágios, a rainha. Nada de Ancoats.' },
            { id: 'estante2', texture: 'estante', x: 720, layer: 'back', inspect: '1890 a 1893. Muito papel e pouca coragem.' },
            { id: 'arquivo2', texture: 'arquivo', x: 1000, layer: 'back', inspect: 'Gavetas de fotografias. Ninguém escreveu os nomes atrás.' },
            { id: 'pilha', texture: 'caixotes', x: 1320, layer: 'front',
                use: { label: 'Procurar 1894', give: 'edicao_antiga', once: 'achou_edicao', closeup: 'closeup_edicao', after: 'edicao_fim', doneText: 'O resto da pilha é só poeira.' } },
            { id: 'estante3', texture: 'estante', x: 1580, layer: 'back', inspect: '1895 em diante. Ainda cheira a tinta.' }
        ],
        lights: [ { x: 1320, y: 420, radius: 300, intensity: 1.8 }, { x: 420, y: 420, radius: 260, intensity: 1.0 } ],
        exits: { subir: { x: 130, label: 'Subir para a redação', to: 'redacao', spawn: 'porao' } },
        checkpoint: { x: 220 }
    },

    // ------------------------------------------------------------ Cena 2: Fleet Street
    fleet_street: {
        name: 'Fleet Street · Londres, meia-noite',
        theme: 'street', sky: 'cidade', facade: 'fachada_londres', floor: 'calcada',
        width: 3200,
        ambient: 0x5a5a5a,
        weather: { rain: true, fog: true, lightning: true },
        quest: 'cena2', intro: 'rua_intro', introFlag: 'viu_rua',
        spawns: { inicio: { x: 240 }, pub: { x: 2450 } },
        walls: [ { x: 0, w: 60 } ],
        props: [
            { id: 'porta_jornal', texture: 'porta_jornal', x: 150, layer: 'back', inspect: 'A porta do jornal. Lá dentro, a Anne ainda deve estar tremendo.' },
            { id: 'lampiao1', texture: 'lampiao', x: 520, layer: 'back' },
            { id: 'placa', texture: 'placa_rua', x: 760, layer: 'back', inspect: 'Fleet Street. A rua onde as palavras viram dinheiro, e o dinheiro decide as palavras.' },
            { id: 'lampiao2', texture: 'lampiao', x: 1320, layer: 'back' },
            { id: 'carruagem', texture: 'carruagem', x: 1760, layer: 'back', if: { notFlag: 'informante_ok' }, inspect: 'Uma carruagem preta. Na porta, um brasão que eu já vi no meu caderno. O cocheiro cochila na boleia.' },
            { id: 'lampiao3', texture: 'lampiao', x: 2200, layer: 'back' },
            { id: 'porta_pub', texture: 'porta_pub', x: 2450, layer: 'back' },
            { id: 'lampiao4', texture: 'lampiao', x: 2900, layer: 'back' }
        ],
        lights: [
            { x: 520, y: 260, radius: 360, intensity: 1.8 },
            { x: 1320, y: 260, radius: 360, intensity: 1.8 },
            { x: 2200, y: 260, radius: 360, intensity: 1.8 },
            { x: 2900, y: 260, radius: 360, intensity: 1.8 },
            { x: 1760, y: 480, radius: 300, intensity: 0.9, flicker: false }
        ],
        npcs: [
            { id: 'jornaleiro', texture: 'jornaleiro', x: 1060, dialogue: 'jornaleiro', flipX: true, scale: 0.92 },
            { id: 'passante', texture: 'passante', x: 2760, dialogue: 'passante', flipX: true }
        ],
        exits: {
            pub: { x: 2450, label: 'Entrar no pub', to: 'pub', requires: { flag: 'falou_jornaleiro' }, lockedText: 'Um pub fechando as portas. Antes, quero saber o que o jornaleiro viu.' },
            seguir: { x: 3120, label: 'Seguir a carruagem', to: 'holborn', requires: { flag: 'informante_ok' }, lockedText: 'Antes, quero saber de quem é aquela carruagem.' }
        },
        checkpoint: { x: 240 }
    },

    pub: {
        name: 'Pub The Iron Lamb · Fleet Street',
        theme: 'interior', wall: 'parede_casa', floor: 'piso',
        width: 1900,
        ambient: 0x5a5a5a,
        weather: { lightning: false },
        windows: [ { x: 700, w: 180 } ],
        intro: 'pub_intro', introFlag: 'viu_pub',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 1840, w: 60 } ],
        props: [
            { id: 'porta', texture: 'porta', x: 130, layer: 'back' },
            { id: 'balcao', texture: 'balcao', x: 1000, layer: 'front', inspect: 'O balconista já virou as cadeiras em cima das mesas. Só um freguês ficou.' },
            { id: 'barris', texture: 'barris', x: 520, layer: 'back' },
            { id: 'recorte_quadro', texture: 'foto_parede', x: 1550, y: 420, layer: 'back',
                inspect: 'Um recorte emoldurado, amarelado: "Os pulmões de Ancoats", por A. Quill, 1894. O homem do canto escrevia sobre fábricas.' },
            { id: 'lareira', texture: 'lareira', x: 1700, layer: 'back' }
        ],
        lights: [ { x: 1700, y: 520, radius: 360, intensity: 1.8 }, { x: 1000, y: 420, radius: 320, intensity: 1.4 }, { x: 700, y: 280, radius: 300, intensity: 0.8, flicker: false } ],
        npcs: [ { id: 'informante', texture: 'informante', x: 1350, dialogue: 'informante', flipX: true } ],
        exits: { rua: { x: 130, label: 'Voltar para a rua', to: 'fleet_street', spawn: 'pub' } },
        checkpoint: { x: 200 }
    },
    holborn: {
        name: 'Holborn · a caminho de Euston',
        theme: 'street', sky: 'cidade', facade: 'fachada_londres', floor: 'calcada',
        width: 4300,
        ambient: 0x585858,
        weather: { rain: true, fog: true },
        intro: 'holborn_intro', introFlag: 'viu_holborn',
        spawns: { inicio: { x: 220 } },
        walls: [ { x: 0, w: 60 }, { x: 4240, w: 60 } ],
        // Abaixe atrás de caixotes, barris e bancas, ou entre num vão de porta, quando o cocheiro olhar.
        props: [
            { id: 'lampiao1', texture: 'lampiao', x: 600, layer: 'back' },
            { id: 'barris1', texture: 'barris', x: 1000, layer: 'front', cover: 150 },
            { id: 'vao1', texture: 'vao_porta', x: 1350, layer: 'back' },
            { id: 'caixotes1', texture: 'caixotes', x: 1700, layer: 'front', cover: 150 },
            { id: 'lampiao2', texture: 'lampiao', x: 1900, layer: 'back' },
            { id: 'banca', texture: 'banca_pao', x: 2050, layer: 'front', cover: 200, inspect: 'Uma banca fechada com lona.' },
            { id: 'vao2', texture: 'vao_porta', x: 2400, layer: 'back' },
            { id: 'barris2', texture: 'barris', x: 2750, layer: 'front', cover: 150 },
            { id: 'lampiao3', texture: 'lampiao', x: 2950, layer: 'back' },
            { id: 'caixotes2', texture: 'caixotes', x: 3100, layer: 'front', cover: 150 },
            { id: 'vao3', texture: 'vao_porta', x: 3450, layer: 'back' },
            { id: 'lampiao4', texture: 'lampiao', x: 3900, layer: 'back' }
        ],
        hideSpots: [ { id: 'vao1', x: 1350 }, { id: 'vao2', x: 2400 }, { id: 'vao3', x: 3450 } ],
        lights: [ { x: 600, y: 260, radius: 340, intensity: 1.6 }, { x: 1900, y: 260, radius: 340, intensity: 1.6 }, { x: 2950, y: 260, radius: 340, intensity: 1.6 }, { x: 3900, y: 260, radius: 340, intensity: 1.6 } ],
        follow: {
            texture: 'carruagem', startX: 700, endX: 3900, speed: 120, vision: 650, maxGap: 1000,
            pattern: [ 4200, 3200, 5000, 2800, 3800 ], warnMs: 1300, lookMs: 2200,
            doneFlag: 'seguiu_carruagem', doneDialogue: 'seguiu_fim',
            warnText: 'O cocheiro vai olhar para trás! Esconda-se.',
            seenText: 'Cocheiro: "Quem vem lá?" Ele me viu. Vou ter que tentar de novo.',
            lostText: 'A carruagem sumiu na neblina... Vou tentar de novo.'
        },
        pickups: [ { id: 'carta', item: 'carta_lacrada', x: 3700, label: 'Pegar o envelope', texture: 'envelope', y: 652, if: { flag: 'seguiu_carruagem' }, closeup: 'closeup_carta_lacrada' } ],
        exits: { estacao: { x: 4180, label: 'Ir para a estação', to: 'estacao', requires: { item: 'carta_lacrada' }, lockedText: 'Primeiro, a carruagem. E o que ela deixar cair.' } },
        checkpoint: { x: 220 }
    },

    // ------------------------------------------------------------ Cena 3: estação
    estacao: {
        name: 'Estação de Euston · Londres',
        theme: 'interior', wall: 'parede_estacao', floor: 'calcada',
        width: 2400,
        ambient: 0x6a6a6a,
        weather: { lightning: false },
        windows: [],
        quest: 'cena3', intro: 'estacao_intro', introFlag: 'viu_estacao', enterFlag: 'chegou_estacao',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 } ],
        props: [
            { id: 'bilheteria', texture: 'bilheteria', x: 620, layer: 'back',
                use: { label: 'Comprar bilhete', take: 'xelins', give: 'bilhete_trem', once: 'comprou_bilhete', say: 'Terceira classe para Manchester. Foi tudo o que a florista me pagou, e mais os pence do avental.', doneText: 'Já tenho o bilhete.',
                    requires: { item: 'xelins' }, lockedText: 'Terceira classe para Manchester... Os pence do avental não chegam nem perto.' } },
            { id: 'banco', texture: 'banco_estacao', x: 1120, layer: 'front', inspect: 'Um banco frio. Hoje não dá tempo de sentar.' },
            { id: 'vagao', texture: 'vagao', x: 1900, layer: 'back' }
        ],
        lights: [
            { x: 620, y: 300, radius: 360, intensity: 1.6 },
            { x: 1300, y: 200, radius: 500, intensity: 1.2, flicker: false },
            { x: 1900, y: 320, radius: 420, intensity: 1.4 }
        ],
        npcs: [
            { id: 'passageiro', texture: 'passante', x: 1380, dialogue: 'passageiro', flipX: true },
            { id: 'florista', texture: 'florista', x: 900, dialogue: 'florista', flipX: true }
        ],
        // Os maços de violeta que o vento espalhou pela plataforma (aparecem depois do pedido da florista)
        pickups: [
            { id: 'violeta1', item: 'violetas', x: 300, label: 'Pegar as violetas', texture: 'violetas', y: 652, if: { flag: 'pediu_flores' }, setFlag: 'violeta1' },
            { id: 'violeta2', item: 'violetas', x: 1560, label: 'Pegar as violetas', texture: 'violetas', y: 652, if: { flag: 'pediu_flores' }, setFlag: 'violeta2' },
            { id: 'violeta3', item: 'violetas', x: 2250, label: 'Pegar as violetas', texture: 'violetas', y: 652, if: { flag: 'pediu_flores' }, setFlag: 'violeta3' }
        ],
        exits: { trem: { x: 1900, label: 'Embarcar', to: 'vagao', setFlag: 'embarcou', requires: { item: 'bilhete_trem' }, lockedText: 'Sem bilhete, o fiscal me põe para fora no primeiro vagão.' } },
        checkpoint: { x: 200 }
    },

    vagao: {
        name: 'Vagão de terceira classe · rumo a Manchester',
        theme: 'interior', wall: 'parede_vagao', floor: 'piso',
        width: 2600,
        ambient: 0x5a5a5a,
        weather: { lightning: false },
        windows: [ { x: 500, w: 160 }, { x: 1000, w: 160 }, { x: 1500, w: 160 }, { x: 2000, w: 160 } ],
        intro: 'vagao_intro', introFlag: 'viu_vagao',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 2540, w: 60 } ],
        // Bancos com passageiros dormindo: sentar entre eles esconde; atrás dos encostos, agachada, também.
        props: [
            { id: 'banco1', texture: 'banco_vagao', x: 650, layer: 'front', cover: 170 },
            { id: 'banco2', texture: 'banco_vagao', x: 1250, layer: 'front', cover: 170 },
            { id: 'banco3', texture: 'banco_vagao', x: 1850, layer: 'front', cover: 170 },
            { id: 'bagageiro', texture: 'caixotes', x: 2350, layer: 'back', inspect: 'Malas amarradas com barbante. Uma tem etiqueta de Liverpool.' }
        ],
        hideSpots: [ { id: 'assento1', x: 950 }, { id: 'assento2', x: 1550 } ],
        lights: [ { x: 650, y: 300, radius: 300, intensity: 1.2 }, { x: 1250, y: 300, radius: 300, intensity: 1.2 }, { x: 1850, y: 300, radius: 300, intensity: 1.2 } ],
        npcs: [ { id: 'doyle', texture: 'operario', x: 2200, dialogue: 'doyle', flipX: true } ],
        // O fiscal procura "uma moça de avental": o secretário avisou que perdeu uma carta.
        boss: {
            from: 2450, to: 300, waitMs: 1800, speed: 60, texture: 'fiscal',
            caughtText: 'Fiscal: "Bilhete, moça. E o que é esse envelope?" Escapei por um triz para o começo do vagão.'
        },
        exits: { dormir: { x: 2450, label: 'Sentar e dormir até Manchester', to: 'salford_rua', travel: true, setFlag: 'dormiu_trem', requires: { flag: 'falou_doyle' }, lockedText: 'Aquele senhor do fundo falou de Ancoats. Quero ouvir antes de dormir.' } },
        checkpoint: { x: 200 }
    },

    // ------------------------------------------------------------ Cena 4: Salford
    salford_rua: {
        name: 'Salford · Lancashire, amanhecer',
        theme: 'street', sky: 'cidade_fabricas', facade: 'fachada_salford', floor: 'calcada',
        width: 2600,
        ambient: 0x707070,
        weather: { rain: true, fog: true },
        quest: 'cena4', intro: 'salford_intro', introFlag: 'viu_salford',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 } ],
        props: [
            { id: 'lampiao1', texture: 'lampiao', x: 420, layer: 'back' },
            { id: 'banca', texture: 'banca_pao', x: 760, layer: 'back' },
            { id: 'varal', texture: 'varal', x: 1380, layer: 'back', inspect: 'Lençóis que nunca secam direito com essa fumaça.' },
            { id: 'lampiao2', texture: 'lampiao', x: 1900, layer: 'back' }
        ],
        lights: [ { x: 420, y: 260, radius: 340, intensity: 1.5 }, { x: 1900, y: 260, radius: 340, intensity: 1.5 }, { x: 760, y: 420, radius: 300, intensity: 1.0, flicker: false } ],
        npcs: [
            { id: 'vendedora', texture: 'vendedora', x: 880, dialogue: 'vendedora', flipX: true },
            { id: 'kelly', texture: 'vizinha', x: 1650, dialogue: 'kelly', flipX: true },
            { id: 'booth', texture: 'vizinho', x: 2150, dialogue: 'booth', flipX: true }
        ],
        exits: { casa: { x: 2420, label: 'Entrar em casa', to: 'salford_casa' } },
        checkpoint: { x: 200 }
    },
    salford_casa: {
        name: 'Casa dos Rousseau · Salford',
        theme: 'interior', wall: 'parede_casa', floor: 'piso',
        width: 1800,
        ambient: 0x5c5c5c,
        weather: { lightning: false },
        windows: [ { x: 1000, w: 200 } ],
        enterFlag: 'chegou_casa',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 1740, w: 60 } ],
        props: [
            { id: 'porta', texture: 'porta', x: 130, layer: 'back' },
            { id: 'poltrona', texture: 'poltrona', x: 480, layer: 'back', inspect: 'A poltrona do pai. Ninguém senta nela, nem o Aleksander.' },
            { id: 'mesa_cha', texture: 'mesa_cha', x: 640, layer: 'front' },
            { id: 'bau', texture: 'bau', x: 300, layer: 'front',
                use: { label: 'Abrir o baú dos pais', puzzle: 'fechadura', puzzleData: { pins: 4, title: 'O baú dos pais', openText: 'Clique. O baú abriu, depois de onze anos.' },
                    before: 'grampo', give: 'cartas_pais', once: 'bau_aberto', closeup: 'closeup_cartas_pais', after: 'bau_fim',
                    requires: { flag: 'falou_kelly' }, lockedText: 'O baú do pai. Trancado desde o enterro. Nunca soube onde ficou a chave.', doneText: 'Só sobrou o cheiro de cânfora.' } },
            { id: 'foto', texture: 'foto_parede', x: 1240, y: 420, layer: 'back',
                use: { label: 'Pegar a fotografia', give: 'fotografia_pais', once: 'pegou_foto', closeup: 'closeup_fotografia', requires: { flag: 'falou_aleksander' }, lockedText: 'Primeiro, quero ver o Aleksander.', doneText: 'A fotografia está comigo.' } },
            { id: 'quadro_pistas', texture: 'quadro_pistas', x: 1520, y: 440, layer: 'back',
                use: { label: 'Ligar as pistas', puzzle: 'pistas', once: 'pistas_ligadas', after: 'pistas_fim',
                    // 6 pistas: cada uma da esquerda leva a uma conclusão da direita
                    puzzleData: {
                        left: [
                            { id: 'carta', text: 'Carta lacrada (brasão no lacre)' },
                            { id: 'recorte', text: 'Recorte do jornaleiro (a mansão)' },
                            { id: 'foto', text: 'Fotografia dos pais (o portão atrás)' },
                            { id: 'edicao', text: 'Edição de março de 1894 (dois mortos)' },
                            { id: 'cartas', text: 'Carta do pai à fábrica (sem resposta)' },
                            { id: 'doyle', text: 'Doyle no trem (carroções cheios)' }
                        ],
                        right: [
                            { id: 'doyle', text: 'James esconde alguma coisa' },
                            { id: 'foto', text: 'Fábrica de alúmen de Ancoats' },
                            { id: 'cartas', text: 'Os donos foram avisados' },
                            { id: 'carta', text: "Família D'Artois" },
                            { id: 'edicao', text: 'Os vapores já tinham matado' },
                            { id: 'recorte', text: 'Victoria Park, Manchester' }
                        ],
                        doneText: 'Seis pistas, um fio só: a fábrica, depois a mansão.'
                    },
                    requires: { all: [ { item: 'carta_lacrada' }, { item: 'recorte' }, { item: 'fotografia_pais' }, { item: 'edicao_antiga' }, { item: 'cartas_pais' }, { flag: 'falou_doyle' } ] },
                    lockedText: 'Ainda faltam peças: a fotografia na parede e o que o pai guardou no baú.', doneText: 'Ancoats, depois Victoria Park.' } }
        ],
        lights: [ { x: 640, y: 420, radius: 320, intensity: 1.8 }, { x: 1000, y: 280, radius: 380, intensity: 1.0, flicker: false }, { x: 1500, y: 420, radius: 260, intensity: 1.2 } ],
        npcs: [ { id: 'aleksander', texture: 'aleksander', x: 860, dialogue: 'aleksander', flipX: true, scale: 0.9 } ],
        exits: { ancoats: { x: 130, label: 'Sair para Ancoats', to: 'ancoats_rua', requires: { flag: 'pistas_ligadas' }, lockedText: 'Ainda não terminei aqui.' } },
        checkpoint: { x: 200 }
    },

    // ------------------------------------------------------------ Cena 5: Ancoats
    ancoats_rua: {
        name: 'Ancoats · Manchester',
        theme: 'street', sky: 'cidade_fabricas', facade: 'fachada_fabrica', floor: 'calcada',
        width: 2400,
        ambient: 0x606060,
        weather: { rain: false, fog: true },
        quest: 'cena5', intro: 'ancoats_intro', introFlag: 'viu_ancoats', enterFlag: 'chegou_ancoats',
        spawns: { inicio: { x: 200 }, patio: { x: 1300 } },
        walls: [ { x: 0, w: 60 } ],
        props: [
            { id: 'lampiao1', texture: 'lampiao', x: 420, layer: 'back' },
            { id: 'fabrica', texture: 'fabrica_portao', x: 1100, layer: 'back',
                use: { label: 'Olhar a fábrica', once: 'viu_fabrica', say: 'Foi aqui. Doze horas por dia, respirando o que não se devia respirar.', doneText: 'A fábrica onde meus pais adoeceram.' } },
            { id: 'barris', texture: 'barris', x: 1650, layer: 'front' },
            { id: 'lampiao2', texture: 'lampiao', x: 2000, layer: 'back' }
        ],
        lights: [ { x: 420, y: 260, radius: 340, intensity: 1.4 }, { x: 1100, y: 300, radius: 360, intensity: 1.0, flicker: false }, { x: 2000, y: 260, radius: 340, intensity: 1.4 } ],
        npcs: [ { id: 'operario', texture: 'operario', x: 760, dialogue: 'operario', flipX: true } ],
        // Depois de ler o livro de registros, o ladrãozinho rouba o caderno (com a cópia) e começa a perseguição.
        triggers: [ { x: 1500, if: { flag: 'leu_registro' }, once: 'roubado', action: 'roubo' } ],
        exits: {
            patio: { x: 1300, label: 'Entrar pelo portão lateral', to: 'fabrica_patio', requires: { all: [ { flag: 'viu_fabrica' }, { flag: 'falou_operario' } ] }, lockedText: 'Entrar assim, sem saber nada? Melhor perguntar a quem trabalha aqui.', if: { notFlag: 'leu_registro' } }
        },
        checkpoint: { x: 200 }
    },

    // Pátio da fábrica à noite: o vigia faz a ronda com o lampião; carroções carregados para Liverpool.
    fabrica_patio: {
        name: 'Pátio da fábrica de alúmen · Ancoats',
        theme: 'street', sky: 'cidade_fabricas', facade: 'fachada_fabrica', floor: 'calcada',
        width: 2800,
        ambient: 0x4e4e4e,
        weather: { fog: true },
        intro: 'patio_intro', introFlag: 'viu_patio', enterFlag: 'entrou_patio',
        spawns: { inicio: { x: 200 }, escritorio: { x: 2560 } },
        walls: [ { x: 0, w: 60 }, { x: 2740, w: 60 } ],
        props: [
            { id: 'caixotes1', texture: 'caixotes', x: 620, layer: 'front', cover: 160 },
            { id: 'carrocao', texture: 'carroca', x: 1150, layer: 'front', cover: 220,
                inspect: 'Caixotes marcados "Liverpool · embarque". Cheios, numa fábrica que diz dar prejuízo.' },
            { id: 'barris1', texture: 'barris', x: 1750, layer: 'front', cover: 160 },
            { id: 'tanque', texture: 'barris', x: 2150, layer: 'back', inspect: 'Tonéis de ácido. O cheiro arde no nariz, igual ao casaco do pai.' },
            { id: 'lampiao1', texture: 'lampiao', x: 900, layer: 'back' },
            { id: 'vao1', texture: 'vao_porta', x: 1450, layer: 'back' },
            { id: 'vao2', texture: 'vao_porta', x: 2350, layer: 'back' }
        ],
        hideSpots: [ { id: 'vao_patio1', x: 1450 }, { id: 'vao_patio2', x: 2350 } ],
        lights: [ { x: 900, y: 260, radius: 320, intensity: 1.3 }, { x: 2600, y: 300, radius: 300, intensity: 1.2, flicker: false } ],
        boss: {
            from: 2450, to: 350, waitMs: 2200, speed: 70, texture: 'vigia',
            caughtText: 'Vigia: "Quem está aí? Fora daqui, ou chamo a polícia!" Corri de volta para o portão.'
        },
        exits: {
            rua: { x: 120, label: 'Voltar para a rua', to: 'ancoats_rua', spawn: 'patio' },
            escritorio: { x: 2600, label: 'Entrar no escritório', to: 'fabrica_escritorio' }
        },
        checkpoint: { x: 200 }
    },
    fabrica_escritorio: {
        name: 'Escritório da fábrica · Ancoats',
        theme: 'interior', wall: 'parede_estacao', floor: 'piso',
        width: 1600,
        ambient: 0x585858,
        weather: { lightning: false },
        windows: [ { x: 700, w: 160 } ],
        intro: 'escritorio_intro', introFlag: 'viu_escritorio',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 1540, w: 60 } ],
        props: [
            { id: 'estante_registros', texture: 'estante', x: 480, layer: 'back', inspect: 'Livros de ponto desde 1880. Ninguém jogou nada fora.' },
            { id: 'livro_registro', texture: 'escrivaninha', x: 1050, layer: 'back',
                use: { label: 'Ler o livro de registros', puzzle: 'fatos', once: 'leu_registro', closeup: 'closeup_registro', after: 'registro_fim',
                    doneText: 'Já copiei o que importa para o meu caderno.',
                    puzzleData: {
                        title: 'Livro de registros da fábrica',
                        hint: 'Compare com a carta do pai (2 de outubro de 1893) e com a edição de 1894. Marque as 3 linhas que batem.',
                        button: 'Copiar', okText: 'Está tudo aqui, com assinatura. Vou copiar para o caderno.',
                        wrongText: 'Essa linha não bate com nada do que eu tenho. Olhe as datas de novo.',
                        facts: [
                            { text: 'Mai. 1891: compra de carvão para as caldeiras.' },
                            { text: 'Out. 1893: carta de H. Rousseau sobre os vapores. "Devolver sem abrir." — D\'A.', true: true },
                            { text: 'Ago. 1892: uma semana de folga na fiação.' },
                            { text: 'Nov. 1893: sala de alúmen em turnos dobrados. Ventilação adiada. — D\'A.', true: true },
                            { text: 'Mar. 1894: dois operários mortos na sala de alúmen. Sem inquérito.', true: true },
                            { text: 'Dez. 1895: venda de um carroção velho.' }
                        ]
                    } } }
        ],
        lights: [ { x: 1050, y: 420, radius: 320, intensity: 2.0 }, { x: 700, y: 280, radius: 340, intensity: 0.9, flicker: false } ],
        exits: { patio: { x: 120, label: 'Voltar ao pátio', to: 'fabrica_patio', spawn: 'escritorio' } },
        checkpoint: { x: 200 }
    },
    ancoats_becos: {
        name: 'Becos de Ancoats',
        theme: 'street', sky: 'cidade_fabricas', facade: 'muro_beco', floor: 'calcada',
        width: 4300,
        ambient: 0x585858,
        weather: { fog: true },
        intro: 'chase_intro', introFlag: 'viu_chase',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 4240, w: 60 } ],
        props: [
            { id: 'lampiao1', texture: 'lampiao', x: 1200, layer: 'back' },
            { id: 'lampiao2', texture: 'lampiao', x: 2600, layer: 'back' },
            { id: 'lampiao3', texture: 'lampiao', x: 3800, layer: 'back' }
        ],
        lights: [ { x: 1200, y: 260, radius: 340, intensity: 1.4 }, { x: 2600, y: 260, radius: 340, intensity: 1.4 }, { x: 3800, y: 260, radius: 340, intensity: 1.4 } ],
        // Perseguição, parte 1: caixotes, barris e carroça se pulam (AGIR); varais se passam agachada.
        // No fim do beco ele sobe a escada de incêndio e a perseguição segue pelos telhados.
        chase: {
            thief: { texture: 'ladrao', x: 700, speed: 295, endX: 4130, scale: 0.85 },
            maxGap: 700,
            obstacles: [
                { x: 900, type: 'jump', texture: 'caixotes' },
                { x: 1550, type: 'duck', texture: 'varal' },
                { x: 2150, type: 'jump', texture: 'barris' },
                { x: 2750, type: 'duck', texture: 'varal' },
                { x: 3350, type: 'jump', texture: 'carroca' }
            ],
            next: { to: 'ancoats_telhados', flag: 'subiu_telhado', text: 'Ele subiu a escada de incêndio! Atrás dele!' },
            caughtDialogue: 'ladrao_pego'
        },
        exits: { telhados: { x: 4150, label: 'Subir a escada de incêndio', to: 'ancoats_telhados', requires: { flag: 'subiu_telhado' }, lockedText: 'Primeiro, o ladrão.' } },
        checkpoint: { x: 200 }
    },
    // Perseguição, parte 2: pelos telhados de Ancoats, entre chaminés, claraboias e varais.
    ancoats_telhados: {
        name: 'Telhados de Ancoats',
        theme: 'street', sky: 'cidade_fabricas', facade: 'telhados_fundo', floor: 'telhas',
        width: 3800,
        ambient: 0x5a5a5a,
        weather: { fog: true },
        intro: 'telhados_intro', introFlag: 'viu_telhados',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 3740, w: 60 } ],
        props: [],
        lights: [ { x: 1400, y: 200, radius: 420, intensity: 1.0, flicker: false }, { x: 3000, y: 200, radius: 420, intensity: 1.0, flicker: false } ],
        chase: {
            thief: { texture: 'ladrao', x: 650, speed: 285, endX: 3620, scale: 0.85 },
            maxGap: 650,
            obstacles: [
                { x: 850, type: 'jump', texture: 'chamine' },
                { x: 1400, type: 'duck', texture: 'varal' },
                { x: 1950, type: 'jump', texture: 'claraboia' },
                { x: 2500, type: 'jump', texture: 'chamine' },
                { x: 3000, type: 'duck', texture: 'varal' },
                { x: 3350, type: 'jump', texture: 'claraboia' }
            ],
            caughtDialogue: 'ladrao_pego'
        },
        exits: { victoria: { x: 3650, label: 'Descer e seguir para Victoria Park', to: 'victoria_portao', requires: { flag: 'recuperou_caderno' }, lockedText: 'Primeiro, o meu caderno.' } },
        checkpoint: { x: 200 }
    },

    // ------------------------------------------------------------ Cena 6: Victoria Park
    victoria_portao: {
        name: 'Victoria Park · Manchester',
        theme: 'street', sky: 'cidade_fabricas', facade: 'fachada_mansao', floor: 'calcada',
        width: 2200,
        ambient: 0x6a6a6a,
        weather: { fog: true, rain: true },
        quest: 'cena6', enterFlag: 'chegou_victoria',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 } ],
        props: [
            { id: 'lampiao1', texture: 'lampiao', x: 500, layer: 'back' },
            { id: 'lampiao2', texture: 'lampiao', x: 1100, layer: 'back' },
            { id: 'portao', texture: 'portao', x: 1600, layer: 'back' }
        ],
        lights: [ { x: 500, y: 260, radius: 340, intensity: 1.6 }, { x: 1100, y: 260, radius: 340, intensity: 1.6 }, { x: 1600, y: 300, radius: 380, intensity: 1.0, flicker: false } ],
        npcs: [ { id: 'mordomo', texture: 'mordomo', x: 1420, dialogue: 'mordomo', flipX: true } ],
        // 1905: Victoria Park é um bairro particular, com portões e guardas próprios. O mordomo não deixa entrar;
        // Geneviève contorna o muro do jardim e entra pela cozinha.
        exits: { jardim: { x: 2080, label: 'Contornar o muro do jardim', to: 'mansao_jardim', requires: { flag: 'mordomo_recusou' }, lockedText: 'Primeiro, tento pela porta da frente. Com educação.' } },
        checkpoint: { x: 200 }
    },
    mansao_jardim: {
        name: "Jardim dos D'Artois · Victoria Park",
        theme: 'street', sky: 'cidade_fabricas', facade: 'fachada_mansao', floor: 'calcada',
        width: 2700,
        ambient: 0x585858,
        weather: { fog: true, rain: true },
        intro: 'jardim_intro', introFlag: 'viu_jardim',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 2640, w: 60 } ],
        props: [
            { id: 'sebe1', texture: 'sebe', x: 650, layer: 'front', cover: 200 },
            { id: 'sebe2', texture: 'sebe', x: 1250, layer: 'front', cover: 200 },
            { id: 'estufa', texture: 'vao_porta', x: 1650, layer: 'back', inspect: 'A estufa. Laranjeiras em Manchester, no inverno. Dinheiro faz até isso.' },
            { id: 'sebe3', texture: 'sebe', x: 2000, layer: 'front', cover: 200 },
            { id: 'lampiao1', texture: 'lampiao', x: 1000, layer: 'back' },
            { id: 'porta_cozinha', texture: 'porta_pub', x: 2480, layer: 'back' }
        ],
        hideSpots: [ { id: 'estufa', x: 1650 } ],
        lights: [ { x: 1000, y: 260, radius: 340, intensity: 1.3 }, { x: 2480, y: 300, radius: 300, intensity: 1.4, flicker: false } ],
        // O guarda particular do parque faz a ronda pelo jardim.
        boss: {
            from: 2300, to: 400, waitMs: 2000, speed: 75, texture: 'guarda',
            caughtText: 'Guarda: "Victoria Park é propriedade particular, moça! Para fora do muro!" Voltei para o começo do jardim.'
        },
        exits: { cozinha: { x: 2480, label: 'Entrar pela porta da cozinha', to: 'mansao_cozinha' } },
        checkpoint: { x: 200 }
    },
    mansao_cozinha: {
        name: "Mansão D'Artois · Cozinha",
        theme: 'interior', wall: 'parede_casa', floor: 'piso',
        width: 1900,
        ambient: 0x606060,
        weather: { lightning: false },
        windows: [ { x: 600, w: 160 } ],
        intro: 'cozinha_intro', introFlag: 'viu_cozinha', enterFlag: 'entrou_cozinha',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 1840, w: 60 } ],
        props: [
            { id: 'fogao', texture: 'lareira', x: 900, layer: 'back', inspect: 'O fogão de ferro. Aqui dentro faz mais calor que na minha casa inteira.' },
            { id: 'bandeja', texture: 'mesa_cha', x: 1400, layer: 'front',
                use: { label: 'Pegar a bandeja de chá', give: 'bandeja_cha', once: 'pegou_bandeja', requires: { flag: 'pike_mandou' },
                    lockedText: 'Uma bandeja pronta. Pegar sem ninguém mandar seria pedir para ser expulsa.', doneText: 'A bandeja está comigo.' } }
        ],
        pickups: [ { id: 'touca', item: 'touca', x: 480, label: 'Pegar a touca do cabide', texture: 'touca', if: { flag: 'falou_pike' } } ],
        lights: [ { x: 900, y: 420, radius: 340, intensity: 1.8 }, { x: 1400, y: 320, radius: 300, intensity: 1.2, flicker: false } ],
        npcs: [ { id: 'pike', texture: 'cozinheira', x: 1150, dialogue: 'pike', flipX: true } ],
        exits: { biblioteca: { x: 1760, label: 'Levar o chá à biblioteca', to: 'mansao_biblioteca', setFlag: 'entrou_mansao', requires: { item: 'bandeja_cha' }, lockedText: 'Subir sem motivo? A governanta me põe na rua.' } },
        checkpoint: { x: 200 }
    },
    mansao_biblioteca: {
        name: "Mansão D'Artois · Biblioteca",
        theme: 'interior', wall: 'parede_mansao', floor: 'piso',
        width: 2200,
        ambient: 0x5e5e5e,
        weather: { lightning: true },
        windows: [ { x: 900, w: 200 } ],
        intro: 'biblioteca_intro', introFlag: 'viu_biblioteca',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 2140, w: 60 } ],
        props: [
            { id: 'estante1', texture: 'estante', x: 380, layer: 'back', inspect: 'Livros em francês e em inglês. Alguns nunca foram abertos.' },
            { id: 'estante2', texture: 'estante', x: 660, layer: 'back', inspect: 'Uma lombada sem título, gasta de tanto ser puxada.' },
            { id: 'lareira', texture: 'lareira', x: 1150, layer: 'back', inspect: 'A lareira ainda está morna. Alguém esteve aqui há pouco.' },
            { id: 'escrivaninha', texture: 'escrivaninha', x: 1500, layer: 'back',
                use: { label: 'Abrir a gaveta', puzzle: 'fechadura', give: [ 'documento_dartois', 'chave_latao' ], before: 'grampo', once: 'gaveta_aberta', closeup: 'closeup_documento', after: 'gaveta_fim', doneText: 'A gaveta está vazia agora.' } },
            { id: 'cesto', texture: 'cesto', x: 1700, layer: 'front',
                use: { label: 'Mexer no cesto de papéis', puzzle: 'carta', give: 'carta_aberta', once: 'carta_montada', closeup: 'closeup_carta_aberta', after: 'carta_fim', doneText: 'Só sobraram cinzas e papel em branco.' } }
        ],
        lights: [ { x: 1500, y: 420, radius: 320, intensity: 2.0 }, { x: 1150, y: 520, radius: 320, intensity: 1.4 }, { x: 900, y: 280, radius: 380, intensity: 0.9, flicker: false } ],
        exits: { salao: { x: 2060, label: 'Ir ao salão', to: 'mansao_salao', requires: { all: [ { flag: 'gaveta_aberta' }, { flag: 'carta_montada' } ] }, lockedText: 'Ainda tem segredos nesta biblioteca.' } },
        checkpoint: { x: 200 }
    },
    mansao_salao: {
        name: "Mansão D'Artois · Salão",
        theme: 'interior', wall: 'parede_mansao', floor: 'piso',
        width: 2400,
        ambient: 0x6a6a6a,
        weather: { lightning: true },
        windows: [ { x: 500, w: 220 }, { x: 2000, w: 220 } ],
        intro: 'salao_intro', introFlag: 'viu_salao',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 2340, w: 60 } ],
        props: [
            { id: 'quadro', texture: 'quadro_familia', x: 1200, y: 520, layer: 'back',
                use: { label: 'Olhar o quadro', closeup: 'closeup_quadro', once: 'viu_quadro', after: 'quadro_fim', doneText: "A família D'Artois. Ninguém sorri." } },
            { id: 'poltrona', texture: 'poltrona', x: 820, layer: 'front' },
            { id: 'mesa_cha', texture: 'mesa_cha', x: 1650, layer: 'front' }
        ],
        lights: [ { x: 1200, y: 300, radius: 420, intensity: 2.2, flicker: false }, { x: 500, y: 280, radius: 360, intensity: 1.0, flicker: false }, { x: 2000, y: 280, radius: 360, intensity: 1.0, flicker: false } ],
        npcs: [
            { id: 'edmund', texture: 'edmund', x: 1520, dialogue: 'edmund', flipX: true, if: { flag: 'viu_quadro' } },
            { id: 'beatrice', texture: 'beatrice', x: 1900, dialogue: 'beatrice', flipX: true, if: { flag: 'conheceu_edmund' } }
        ],
        exits: { hall: { x: 2280, label: 'Ir ao hall de entrada', to: 'mansao_hall', requires: { flag: 'falou_beatrice' }, lockedText: 'Ainda não. Tem gente me olhando.' } },
        checkpoint: { x: 200 }
    },
    // Sair sem o mordomo ver: ele faz a ronda no hall, apagando as velas.
    mansao_hall: {
        name: "Mansão D'Artois · Hall de entrada",
        theme: 'interior', wall: 'parede_mansao', floor: 'piso',
        width: 2400,
        ambient: 0x505050,
        weather: { lightning: true },
        windows: [ { x: 900, w: 200 } ],
        intro: 'hall_intro', introFlag: 'viu_hall',
        spawns: { inicio: { x: 200 } },
        walls: [ { x: 0, w: 60 }, { x: 2340, w: 60 } ],
        props: [
            { id: 'poltrona1', texture: 'poltrona', x: 700, layer: 'front', cover: 170 },
            { id: 'cortina_hall', texture: 'cortina', x: 1300, layer: 'back' },
            { id: 'poltrona2', texture: 'poltrona', x: 1750, layer: 'front', cover: 170 },
            { id: 'porta_frente', texture: 'porta', x: 2220, layer: 'back',
                use: { label: 'Sair pela porta da frente', after: 'saida_fim' } }
        ],
        hideSpots: [ { id: 'cortina_hall', x: 1300 } ],
        lights: [ { x: 1300, y: 300, radius: 360, intensity: 1.2 }, { x: 2220, y: 320, radius: 300, intensity: 1.0, flicker: false } ],
        boss: {
            from: 2100, to: 350, waitMs: 1800, speed: 70, texture: 'mordomo',
            caughtText: 'Mordomo: "A senhorita ainda aqui? A saída de criados é pelos fundos." Voltei para o começo do hall.'
        },
        // Fim do capítulo ao sair pela porta da frente
        endFlag: 'cap1_fim',
        exits: {},
        checkpoint: { x: 200 }
    }
};
