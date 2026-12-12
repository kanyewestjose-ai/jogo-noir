# 04. Sistemas de jogo: como cada um funciona e como estender

Cada sistema aponta para o arquivo do `templates/projeto-base/` que já o implementa (testado).

## 1. Movimentação do protagonista
**Arquivo:** `src/entities/Player.js`, `src/input/InputState.js`.
- `InputState.getMove()` junta teclado e joystick num vetor normalizado (-1..1) com zona morta de 0.15.
- `Player.move(input)` aplica velocidade (andar 150, correr 270 px/s em `config.js`), escolhe a animação e vira o sprite.
- Movimento por **velocidade**, nunca mudando `x/y` (atravessaria paredes).
- Estender: aceleração suave (`body.setDrag`, `setMaxVelocity`), passos com som em `ANIMATION_UPDATE` nos frames 0 e 2, 8 direções com `Math.atan2`.

## 2. Animações de caminhada e corrida
**Arquivo:** `src/fx/TextureFactory.js` (`createAnimations`).
- Chaves: `player-idle`, `player-walk`, `player-run`; frames nomeados `walk-0..3`.
- `play(key, true)` (o `true` ignora se já está tocando).
- Corrida: frameRate maior (13 contra 8) e passada maior.
- Arte real: `this.load.spritesheet('player', 'assets/images/detetive.png', { frameWidth: 48, frameHeight: 72 })` e troque os frames por `this.anims.generateFrameNumbers('player', { start: 2, end: 5 })`.
- Transições: anime a escala (squash leve ao parar) ou use um frame de "freada" quando passar de correr para parado.

## 3. Colisões com cenários e objetos
**Arquivo:** `src/scenes/ExplorationScene.js` (`_addWall`, `_addSolidZone`).
- Paredes: TileSprite com corpo estático. Objetos e NPCs: uma **zona invisível nos pés** (visão 3/4), para o personagem poder passar "atrás" do topo do objeto.
- Um único `this.physics.add.collider(this.player, this.solids)`.
- Ordenação de profundidade por `y` (`setDepth(y)`, origem no pé) dá a ilusão de profundidade.
- Mapas maiores: use **Tiled** (editor gratuito; no celular, gere o JSON com Claude) e `this.make.tilemap`, `layer.setCollisionByProperty({ collides: true })`.

## 4. Câmera acompanhando o personagem
- `cam.startFollow(player, true, 0.12, 0.12)` (suavização), `setDeadzone(80, 50)`, `setBounds(0, 0, largura, altura)`, `setZoom(1.5)`.
- Efeitos: `cam.shake(150, 0.004)` (impacto), `cam.flash` (relâmpago), `cam.fadeOut/fadeIn` (transições), `cam.pan` (mostrar algo numa cutscene).

## 5. Exploração de ambientes
- Cenários são **dados** em `src/data/levels.js`: tamanho, chão, fachadas/paredes, postes, objetos, NPCs, pistas, portas, clima e luz ambiente.
- Uma única `ExplorationScene` monta qualquer cenário. Para um cenário novo: novo bloco em `LEVELS` + uma porta levando a ele.

## 6. Interação com objetos
**Arquivo:** `src/systems/InteractionSystem.js`.
- Alvos `{ x, y, label, radius, onInteract, enabled? }`. A cada quadro escolhe o mais próximo dentro do raio e mostra o ícone "!".
- A tecla E/Espaço ou o botão AGIR chamam `InputState.queueInteract()` (pela UIScene); a ExplorationScene consome uma vez por quadro.
- Tipos já existentes: examinar (texto curto), falar (diálogo), pegar (pista), porta (troca de cenário, com trava por condição).

## 7. Personagens secundários
**Arquivo:** `src/entities/NPC.js`.
- Sprite + zona sólida nos pés + diálogo por id. Vira para o jogador ao falar.
- Estender: patrulha com `this.tweens.chain` entre pontos, horários (flags de hora), reação a pistas (entradas condicionais do diálogo).

## 8. Sistema de diálogos
**Arquivos:** `src/core/DialogueRunner.js` (lógica), `src/scenes/UIScene.js` (caixa), `src/data/dialogues.json` (conteúdo).
- Grafo de nós: `speaker`, `text`, `next` ou `choices`; efeitos `set` (flags), `give` (item), `startQuest`.
- `entries` escolhem o nó inicial por condição (o NPC fala diferente depois).
- Escolhas podem ter `if` (só aparecem se a condição valer). Ex.: "Mostrar o bilhete" exige `{ "item": "bilhete" }`.
- Caixa: efeito máquina de escrever; primeiro toque completa o texto, segundo avança; 1/2/3 escolhem no teclado.
- Estender: retrato por `speaker`, nome de emoção no nó (`"mood": "irritado"`) trocando o retrato, sons de fala curtos.

## 9. Investigação e coleta de pistas
- Pistas são itens `"type": "clue"` em `items.json`, colocadas em `levels.js` (`clues`).
- Ao pegar: vai para o inventário, é marcada como removida do cenário (`state.removed`) e o jogo salva sozinho.
- Examinar objeto (`inspect` em `props`) dá informação sem item.
- Estender: **dedução** combinando pistas (regra em `core/`: `{ all: [ { item: 'a' }, { item: 'b' } ] }` liga uma flag), quadro de cortiça na UI, interrogatório usando pista como argumento (escolha com `if: { item }`).

## 10. Inventário
**Arquivos:** `src/core/Inventory.js`, painel em `UIScene` ("Caderno de pistas").
- Lista `{ id, qty }` no estado; definições em `items.json`. Pistas não empilham; itens com `stackable: true` sim.
- Estender: grade com ícones, selecionar item e "usar em" um alvo da interação.

## 11. Missões e objetivos
**Arquivos:** `src/core/QuestSystem.js`, `src/data/quests.json`.
- Cada objetivo tem uma condição `done`. `evaluate()` roda depois de toda mudança de flag ou inventário (a `GameSession` já faz isso).
- O HUD mostra o primeiro objetivo pendente. `onComplete.setFlag` encadeia o próximo caso.

## 12. Transições entre cenários
- `goTo(level, spawn)`: trava a entrada, `cam.fadeOut(350)`, salva, `this.scene.restart({ level, spawn })`.
- Pontos de entrada nomeados em `spawns` de cada cenário.
- Alternativa só WebGL: filtro Wipe (`cam.filters.external.addWipe` + tween de `progress`).

## 13. Menu inicial e pausa
**Arquivos:** `MenuScene.js`, `PauseScene.js`.
- "Continuar" só aparece se houver save. Ações em `POINTER_UP` (conta como gesto do usuário para áudio e tela cheia).
- Pausa: `this.scene.pause('Exploration')` + `launch('Pause')`. A pausa bloqueia toques com um retângulo interativo.
- Estender: opções (volume de música/efeitos, tamanho do texto, vibração), créditos.

## 14. Efeitos de iluminação e clima
Veja `03-direcao-de-arte-noir.md`. Luzes: `this.lights.enable().setAmbientColor(cinza)` + `obj.setLighting(true)` em cada objeto que recebe luz + `addLight(x, y, raio, cor, intensidade)`. Limite de luzes em `render.maxLights` (8 no projeto); cada luz visível custa em todo pixel iluminado.

## 15. Efeitos sonoros e música ambiente
Veja `06-audio.md`.

## 16. Salvamento e carregamento
**Arquivos:** `src/core/SaveSystem.js`, `GameState.js`, `GameSession.js`.
- Formato: `{ version, savedAt, data }` em `localStorage['noir-save:slot1']`.
- Só dados simples no estado (sem objetos do Phaser). Posição do jogador salva como `{ x, y }`.
- Autosave ao pegar pista e ao trocar de cenário; save manual na pausa.
- Save corrompido ou de versão mais nova: retorna `null` sem quebrar o jogo.
- **Mudou o formato?** Suba `SAVE_VERSION` em `GameState.js` e registre a migração:
  ```js
  new SaveSystem({ migrations: { 1: (data) => ({ ...data, horario: 'noite' }) } });
  ```
  e escreva um teste para ela (já há um exemplo em `tests/unit/logic.test.js`).
- Vários slots: troque `slot` da `GameSession` (`'slot1'`, `'slot2'`...).

## Variação: jogo de rolagem lateral
Se a direção mudar para visão lateral (personagem anda para a esquerda/direita numa rua, estilo cinematográfico):
- `physics.arcade.gravity.y = 900`, chão como corpo estático, pulo opcional (`body.blocked.down`).
- `InputState.getMove()` passa a usar só `x`; "para cima" vira "interagir/entrar em porta".
- Parallax: várias TileSprites com `setScrollFactor(0.2, 0)`, `(0.5, 0)`, `(1, 0)`.
- O resto (diálogo, inventário, missões, save, UI, toque) não muda: é justamente por isso que a lógica fica em `core/`.
