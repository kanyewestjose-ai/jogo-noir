# 09. Boas práticas de JavaScript para este projeto

## Organização

- **Módulos ES pequenos**, um assunto por arquivo, com `export` nomeado (`export class Inventory`). Caminhos relativos com extensão: `import { Player } from '../entities/Player.js'`.
- **Nomes de arquivo = nome da classe** (`Player.js` exporta `Player`). O GitHub Pages diferencia maiúsculas e minúsculas.
- **Lógica separada da apresentação:** `src/core/` não importa o Phaser. As cenas traduzem toques e desenham; as regras ficam no core.
- **Dados fora do código:** textos, itens, missões e cenários em `src/data/`. JSON válido (aspas duplas, sem vírgula sobrando).
- **Constantes nomeadas** em `config.js` (`PLAYER_RUN_SPEED`, `COLORS.paper`) em vez de números soltos.
- **Uma cena = uma responsabilidade.** Exploração não desenha UI; UI não move personagem.

## Estilo

- `const` por padrão, `let` só quando reatribui. Nunca `var`.
- Funções curtas; retorno antecipado (`if (!x) { return; }`) em vez de `if` aninhado.
- `?.` e `??` para valores opcionais (`def.solid?.w ?? 0`).
- Erros cedo e claros: `throw new Error('Item desconhecido: ' + id)` em dados inválidos (aparece no painel vermelho).
- Comentários explicam **por quê**, não o quê. Em português, como o resto do projeto.
- Sem dependências externas além do Phaser, a menos que haja motivo forte.

## Estado e eventos

- Estado salvável é só JSON simples (números, textos, listas, objetos). Nada de referências a sprites.
- Mudanças no estado passam pela `GameSession` (`setFlag`, `giveItem`), que reavalia missões e emite eventos.
- Todo `on(...)` em emissor que vive mais que a cena tem um `off(...)` no `SHUTDOWN`.
- Evite variáveis globais; o `registry` do Phaser guarda a sessão e o `InputState`. `window.__game` só em `?debug=1`.

## Phaser

- Classe por entidade (`class Player extends Phaser.Physics.Arcade.Sprite`).
- Use as fábricas (`this.add.*`, `this.physics.add.*`) e as constantes de evento (`Phaser.Input.Events.*`).
- Recursos WebGL sempre com guarda de renderer.
- Nada de alocação no `update()`.

## Git e versões (pelo GitHub)

- Commits pequenos e descritivos em português ("Adiciona diálogo do jornaleiro").
- Uma branch e um PR por funcionalidade quando trabalhar com Claude Code na nuvem; revise o diff no celular antes do merge.
- Tag a cada marco jogável (`v0.1-prototipo`), para poder voltar.
- Nunca commitar senhas ou chaves. Este jogo não precisa de nenhuma.

## Checklist antes de dizer "pronto"

- [ ] `node tests/run-node.mjs` passou (ou `tests/index.html` no celular).
- [ ] Teste de ponta a ponta passou, se havia Chrome disponível; capturas de tela conferidas.
- [ ] Nenhum erro no console/painel.
- [ ] Funciona com toque e com teclado.
- [ ] Recursos WebGL com guarda; listeners limpos no SHUTDOWN.
- [ ] Conteúdo novo nos arquivos de `src/data/`.
- [ ] Disse ao usuário o que foi testado e o que precisa ser testado no aparelho.
