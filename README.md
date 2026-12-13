# A Sombra de Nossos Corações

Jogo 2D noir original, em preto e branco, com câmera lateral.
Feito em Phaser 4.3.0 + JavaScript (módulos ES), sem etapa de build. Roda no navegador e é publicado no GitHub Pages.

**Estado atual:** protótipo do **Capítulo 1 inteiro** (6 cenas). A Geneviève já usa a arte desenhada aprovada (`assets/images/genevieve/`). O resto da arte ainda é provisório (gerado por código em `src/fx/TextureFactory.js` e `src/fx/Chapter1Textures.js`) e será trocado pelas artes definitivas. As falas das cenas 2 a 6 são **rascunho** para o Henri revisar (`src/data/dialogues.json`).

## Como jogar no celular

1. Abra o link do GitHub Pages no Chrome do Android.
2. Gire o celular na horizontal.
3. Toque em **Novo jogo**.

Controles de toque:
- **Metade esquerda da tela:** arraste o dedo para a esquerda ou para a direita para andar.
- **AGIR:** falar, pegar, examinar, esconder-se, escrever e avançar diálogos.
- **CORRER:** segure enquanto anda.
- **AGACHAR:** liga e desliga. Agachada atrás das mesas da frente, o chefe não te vê.
- **▤** abre o caderno (inventário) e **❚❚** pausa e salva.

No computador: setas ou A/D andam, Shift corre, C ou seta para baixo agacha, E/Espaço age, I abre o caderno, Esc pausa.

## O que acontece no Capítulo 1

### Cena 1: a redação

Geneviève, que trabalha na limpeza do jornal, quer escrever seu artigo escondida na máquina de escrever da colega Anne, enquanto o chefe faz a ronda com um lampião.

1. Fale com a Anne.
2. Pegue o caderno no carrinho de limpeza.
3. Escreva o artigo na mesa da Anne. Se o chefe olhar para você, o olho no topo da tela enche; cheio, ele te pega e você volta ao carrinho.
4. Para fugir da vista: agache atrás das mesas da frente ou esconda-se atrás do arquivo ou da cortina. A Anne também pode distrair o chefe uma vez.
5. Com o artigo pronto, saia pela porta da escada.

### Cena 2: Fleet Street
Na rua, o menino jornaleiro conta que uma carruagem deixou cair um envelope e dá um recorte de jornal sobre os D'Artois. Pegue a carta lacrada (close-up) e siga para a estação.

### Cena 3: a estação
Compre o bilhete na bilheteria e embarque. A viagem Londres → Manchester aparece num mapa com o trem andando (toque para pular).

### Cena 4: Salford
Volte para casa, converse com o irmão Aleksander, pegue a fotografia dos pais e ligue as pistas no quadro (toque numa pista e depois no lugar a que ela leva).

### Cena 5: Ancoats
Veja a fábrica onde os pais trabalharam. Um ladrãozinho rouba o caderno e começa a perseguição pelos becos: ela corre sozinha; AGIR pula caixotes, barris e carroça; nos varais, passe agachada. A barra no topo mostra a distância; se ele se afastar demais, a perseguição recomeça.

### Cena 6: Victoria Park
O lenço do ladrão convence o mordomo. Na biblioteca: abra a gaveta trancada com o grampo (toque quando o pino passar na marca, 3 pinos) e monte a carta rasgada (arraste os 6 pedaços). No salão: olhe o quadro da família, conheça Edmund e cruze com Beatrice. Fim do capítulo.

## Testar

- Parâmetros de URL: `?debug=1` (física e FPS), `?touch=1` (toque no computador), `?quality=low` (sem luzes e filtros, para aparelhos fracos), `?canvas=1` (desenha sem WebGL, se a tela ficar preta).
- No menu, **Gráficos: completo/leve** troca a qualidade e fica guardado no aparelho. Ao tocar em Novo jogo/Continuar no celular, o jogo tenta abrir em tela cheia na horizontal. Ao sair do app, o jogo salva e pausa sozinho.
- Testes de lógica no celular: abra `tests/index.html`. O título da aba vira PASSOU ou FALHOU.
- Testes de lógica no Node: `node tests/run-node.mjs`.
- Teste de ponta a ponta (precisa de Chrome e puppeteer-core): veja o topo de `tests/e2e/smoke.mjs`.

Abrir `index.html` direto do arquivo (file://) não funciona: módulos ES exigem um servidor.

## Estrutura

```
index.html           página do jogo (importmap fixa o Phaser 4.3.0)
css/style.css        tela cheia, sem zoom de toque
src/main.js          configuração do Phaser e lista de cenas
src/config.js        constantes (tamanho, chão, velocidades, visão do chefe, cores)
src/core/            lógica pura, sem Phaser: estado, inventário, missões, diálogos, save, furtividade
src/data/            conteúdo: itens, missões, diálogos (JSON) e cenários (levels.js)
src/scenes/          Boot, Preload, Menu, Exploration (qualquer cenário lateral), UI, Pause,
                     Overlay (close-ups e desafios), Travel (viagem de trem no mapa)
src/entities/        Player (Geneviève), NPC (Anne, Aleksander, Edmund...), Boss (chefe)
src/systems/         interação, áudio
src/input/           InputState (teclado + toque) e TouchControls
src/fx/              arte provisória, clima, visual noir e luzes
src/debug/           painel de erros na tela
assets/              imagens, áudio e fontes definitivos (vazio por enquanto)
tests/               testes de lógica (navegador e Node) e teste de ponta a ponta
```

## Trocar a arte provisória pela definitiva

Cada desenho provisório tem uma chave (`gen`, `anne`, `chefe`, `parede`, `mesa_anne`...). Coloque o arquivo definitivo em `assets/images/` e carregue-o em `src/scenes/PreloadScene.js` com a mesma chave. Personagens provisórios usam quadros de 96x192, virados para a direita (`idle-0`, `walk-0`...).

A Geneviève desenhada segue o modelo para os próximos personagens: uma faixa PNG por animação em `assets/images/<personagem>/`, quadros de 260x330 com fundo transparente, vista lateral olhando para a direita, pés a 4 px da base. As faixas são carregadas e ligadas às animações (`gen-idle`, `gen-walk`...) em `src/scenes/PreloadScene.js`.
