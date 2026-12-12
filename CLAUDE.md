# Regras deste projeto (lidas pelo Claude Code)

- "A Sombra de Nossos Corações": jogo 2D noir original em Phaser 4.3.0 + JavaScript ES modules. Sem build, sem bundler, sem TypeScript.
- Câmera LATERAL (decisão oficial do projeto). Todos pisam em FLOOR_Y; só há movimento horizontal.
- Só Geneviève é jogável. Roteiro e lista de imagens aprovados estão no documento "Direção do jogo" do projeto.
- Não avance para outras cenas ou capítulos sem aprovação do dono do projeto.
- O Phaser vem do importmap em `index.html`. Para mudar a versão, mude só ali e rode todos os testes.
- O dono do projeto trabalha só pelo celular Android: tudo deve ser testável no Chrome do Android via GitHub Pages.
- Use a skill `noir-game-developer` (em `.claude/skills/`) antes de mexer no jogo.
- `src/core/` não pode importar o Phaser: é a lógica testável.
- Conteúdo (diálogos, itens, missões, cenários) fica em `src/data/`, não espalhado no código.
- Visual só em tons de cinza. Nada copiado de outros jogos: histórias, personagens, mapas e interfaces são originais.
- Antes de dizer que algo está pronto: rode `node tests/run-node.mjs` e, se houver Chrome, `tests/e2e/smoke.mjs`; diga o que foi e o que não foi testado.
- Mudanças pequenas e incrementais, uma funcionalidade por vez, cada uma testada.
