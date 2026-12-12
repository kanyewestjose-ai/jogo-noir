---
name: noir-game-developer
description: Desenvolve o jogo 2D noir original em Phaser 4 e JavaScript para navegador Android, com sistemas, física, animação, UI de toque, arte preto e branco, áudio, testes e desempenho.
---

# Noir Game Developer

Skill própria para criar, passo a passo, um jogo 2D **original** de investigação com estética noir em preto e branco, jogado no navegador do Android. Reúne game development, Phaser, JavaScript, física, animação 2D, UI/UX, direção de arte, áudio, testes e otimização mobile.

O dono do projeto trabalha **só pelo celular Android** (app Claude). Todo o fluxo funciona sem computador: Claude Code na nuvem escreve e testa, o GitHub guarda o código, o GitHub Pages publica, e o teste final é no Chrome do Android.

## Stack fixada (verificada em 12/12/2026)

- **Phaser 4.3.0** via importmap: `https://cdn.jsdelivr.net/npm/phaser@4.3.0/dist/phaser.esm.min.js`. Plano B: `4.2.1`.
- JavaScript moderno com módulos ES, sem build, sem bundler, sem TypeScript.
- Física Arcade, `Scale.FIT` em 1280x720, WebGL com queda para Canvas.
- Salvamento em `localStorage` com versão e migrações.
- Hospedagem: GitHub Pages.

Detalhes e justificativa: `references/01-arquitetura-e-fluxo-mobile.md`.

## Como trabalhar

1. **Ler antes de codar.** Para qualquer tarefa no jogo, leia `references/02-phaser4-regras-e-armadilhas.md` (muitos exemplos da web são de Phaser 3 e quebram na v4) e a referência do assunto (mapa abaixo).
2. **Partir do projeto-base.** Num repositório novo, copie `templates/projeto-base/` inteiro para a raiz e copie esta skill para `.claude/skills/noir-game-developer/`. O projeto-base já roda e passou nos testes: menu, exploração, colisão, câmera, NPC com diálogo, pistas, inventário, missão, portas, clima, luzes, filtro noir, pausa, save e controles de toque.
3. **Uma funcionalidade por vez.** Planeje em poucas linhas, implemente o mínimo jogável, teste, publique, peça para o usuário testar no celular.
4. **Regras em `src/core/`, conteúdo em `src/data/`, desenho nas cenas.** `src/core/` nunca importa o Phaser.
5. **Testar de verdade** (`references/08-testes-e-debug.md`): testes de lógica (`node tests/run-node.mjs` ou `tests/index.html`), ponta a ponta (`tests/e2e/smoke.mjs`) quando houver Chrome, e o checklist manual no aparelho. Diga sempre o que foi testado e o que falta testar no celular.
6. **Explicar simples.** O usuário fala português e não é obrigado a saber programar: diga o que mudou, como testar (link + passos) e o que observar.

## Regras inegociáveis

- **Originalidade:** imagens enviadas pelo usuário são só referência visual (clima, luz, composição). Nunca copiar histórias, personagens, mapas, interfaces, nomes ou elementos marcantes de jogos, filmes ou quadrinhos existentes.
- **Honestidade:** não afirmar instalações, conexões ou testes que não aconteceram. Não entregar código incompleto como pronto; marcar `// TODO` e avisar.
- **Mobile primeiro:** todo recurso funciona com toque; alvos grandes; desempenho medido no aparelho.
- **Estabilidade:** recursos WebGL com guarda de renderer; listeners removidos no `SHUTDOWN`; save versionado.
- **Sem dependência de computador** no fluxo principal: nada de Unity, Unreal, ou build obrigatório.

## Mapa das referências

| Assunto | Arquivo |
| --- | --- |
| Stack, fluxo só-celular, estrutura de pastas, camadas | `references/01-arquitetura-e-fluxo-mobile.md` |
| Phaser 4: o que mudou da v3, armadilhas de física e cenas | `references/02-phaser4-regras-e-armadilhas.md` |
| Direção de arte noir: pilares, paleta, legibilidade, especificação de assets, originalidade | `references/03-direcao-de-arte-noir.md` |
| Os 16 sistemas (movimento, animação, colisão, câmera, exploração, interação, NPCs, diálogo, pistas, inventário, missões, transições, menu/pausa, luz/clima, som, save) e variação de rolagem lateral | `references/04-sistemas-de-jogo.md` |
| UI/UX e controles de toque | `references/05-ui-ux-e-toque.md` |
| Áudio: camadas, carregamento, desbloqueio no celular | `references/06-audio.md` |
| Desempenho no Android | `references/07-desempenho-android.md` |
| Testes (3 níveis), checklist manual, depuração | `references/08-testes-e-debug.md` |
| Boas práticas de JavaScript e Git | `references/09-boas-praticas-javascript.md` |

## Projeto-base (código funcional)

`templates/projeto-base/` — leia o `README.md` dele para a lista de arquivos. Pontos de entrada:

- `src/main.js` (config do Phaser), `src/data/levels.js` (cenários como dados), `src/scenes/ExplorationScene.js` (monta qualquer cenário), `src/scenes/UIScene.js` (HUD, diálogo, inventário, toque).
- `src/core/GameSession.js` é a fachada da lógica: `newGame`, `setFlag`, `giveItem`, `createDialogue`, `save`, `load`, `check(condição)`.
- Arte provisória gerada por código em `src/fx/TextureFactory.js`; arte real entra no `PreloadScene` com as mesmas chaves.
- Parâmetros de URL: `?debug=1`, `?touch=1`, `?quality=low`.

## Atalhos de API Phaser 4 mais usados aqui

```js
// Câmera noir (só WebGL)
if (this.renderer.type === Phaser.WEBGL) {
    const cm = this.cameras.main.filters.internal.addColorMatrix();
    cm.colorMatrix.grayscale(1);
    cm.colorMatrix.contrast(0.35, true);
    this.cameras.main.filters.external.addVignette(0.5, 0.5, 0.8, 0.55);
}
// Luzes (só WebGL)
this.lights.enable().setAmbientColor(0x606060);
sprite.setLighting(true);
const lamp = this.lights.addLight(x, y, 420, 0xffffff, 2.6);
// Lanterna / cone
const beam = this.lights.addConeLight(x, y, 360, 0xffffff, 2.5, rotacao, Phaser.Math.DegToRad(35), Phaser.Math.DegToRad(75));
// Partículas
const rain = this.add.particles(0, 0, 'raindrop', { speedY: { min: 900, max: 1200 }, lifespan: 900, quantity: 3 });
// Eventos
this.input.on(Phaser.Input.Events.POINTER_UP, fn);
this.events.once(Phaser.Scenes.Events.SHUTDOWN, limpar);
```

## Fontes oficiais

- https://phaser.io/download/stable — versão estável atual
- https://github.com/phaserjs/phaser — código, `changelog/v4/` e guia de migração
- https://github.com/phaserjs/skills — skills oficiais do Phaser por assunto (detalhes de API conferidos na 4.3.0)

Antes de mudar a versão do Phaser, confira o changelog da nova versão e rode todos os testes.
