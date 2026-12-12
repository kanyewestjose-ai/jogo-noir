# 01. Arquitetura e fluxo de trabalho só pelo celular

## Decisão de tecnologia (verificada em 12/12/2026)

| Item | Escolha | Por quê |
| --- | --- | --- |
| Motor | **Phaser 4.3.0** "Arrakis" (lançado em 10/12/2026, marcado como estável em phaser.io/download/stable) | Feito para jogos 2D no navegador, WebGL com queda para Canvas, física Arcade, câmeras, partículas, luzes 2D, filtros e áudio prontos. |
| Linguagem | JavaScript moderno, módulos ES (`import`/`export`) | Roda direto no navegador, sem compilar. |
| Carregamento do Phaser | `importmap` apontando para `https://cdn.jsdelivr.net/npm/phaser@4.3.0/dist/phaser.esm.min.js` | Zero instalação. Versão fixada: nada muda sozinho. |
| Hospedagem | GitHub Pages | Grátis, HTTPS, liga em 3 toques nas configurações do repositório. |
| Física | Arcade Physics | Leve e suficiente para exploração (caixas e círculos). Matter só se precisar de corpos que giram. |
| Salvamento | `localStorage` com versão e migrações | Funciona offline, sem servidor. |
| Testes | Testes de lógica em `tests/index.html` (abre no celular) + teste de ponta a ponta com Chrome headless (em sessão de nuvem) | Testa sem computador. |

Plano B: se a 4.3.0 mostrar um problema no aparelho, troque o número no importmap para `4.2.1` (estável desde julho de 2026) e rode os testes. Os exemplos desta skill usam só APIs que existem na 4.2 e na 4.3, exceto a queda automática de WebGL para Canvas (nova na 4.3).

**Descartados:** Unity e Unreal (exigem computador e builds pesados); Godot (editor não é prático no celular para este fluxo); bundlers como Vite/Webpack (exigem Node e terminal no fluxo principal). Um build pode ser adicionado depois, se um dia for útil, sem reescrever o jogo.

## O fluxo sem computador

```
Celular (app Claude)                     GitHub                         Celular (Chrome)
 ┌───────────────────────┐   push   ┌──────────────────┐  Pages  ┌──────────────────────┐
 │ Claude Code na nuvem  │ ───────▶ │ repositório      │ ──────▶ │ https://usuario.     │
 │ (aba Code / projeto)  │          │ (código + skill) │         │ github.io/repo/      │
 │ escreve e testa       │ ◀─────── │ histórico, PRs   │         │ jogar e testar       │
 └───────────────────────┘  revisão └──────────────────┘         └──────────────────────┘
           ▲                                                              │
           └──────────── você relata o que viu (print, vídeo, texto) ─────┘
```

1. Você descreve a próxima funcionalidade no app Claude (aba Code ou num projeto ligado ao repositório).
2. Claude escreve o código, roda os testes que consegue rodar na nuvem e envia (push) para o GitHub.
3. O GitHub Pages publica. Você abre o link no Chrome do Android e testa com o checklist manual (`08-testes-e-debug.md`).
4. Você manda print, vídeo ou descrição. Repete.

Para revisar um arquivo rapidamente pelo celular: github.com no navegador (o editor web do GitHub também funciona para mudanças pequenas, como um texto de diálogo).

## Estrutura de pastas do projeto

Use o `templates/projeto-base/` desta skill como ponto de partida. Copie-o inteiro para a raiz do repositório e acrescente a skill em `.claude/skills/`:

```
meu-jogo-noir/
├── index.html
├── css/style.css
├── src/
│   ├── main.js            configuração do Phaser e lista de cenas
│   ├── config.js          constantes e parâmetros de URL
│   ├── core/              lógica pura (sem Phaser): estado, inventário, missões, diálogos, save
│   ├── data/              conteúdo editável: items.json, quests.json, dialogues.json, levels.js
│   ├── scenes/            Boot, Preload, Menu, Exploration, UI, Pause
│   ├── entities/          Player, NPC (e futuros inimigos, veículos...)
│   ├── systems/           interação, áudio (e futuros: cutscenes, horário do dia...)
│   ├── input/             InputState e TouchControls
│   ├── fx/                arte provisória, clima, visual noir, luzes
│   └── debug/             painel de erros na tela
├── assets/
│   ├── images/            sprites, cenários, atlas (PNG/WebP)
│   ├── audio/             efeitos e música (OGG + MP3)
│   └── fonts/
├── tests/
│   ├── index.html         testes de lógica no navegador do celular
│   ├── run-node.mjs       os mesmos testes no Node
│   ├── unit/              arquivos de teste
│   └── e2e/smoke.mjs      ponta a ponta com Chrome headless
├── .claude/skills/noir-game-developer/   esta skill, para o Claude Code usar no repositório
├── CLAUDE.md              regras do projeto para o Claude Code
├── README.md
└── .nojekyll              faz o GitHub Pages servir todos os arquivos como estão
```

## Camadas e quem fala com quem

```
data/*.json, levels.js  ──▶  core/ (GameSession: estado, regras)  ◀──  tests/
                                   ▲  emite eventos (Emitter)
                                   │
scenes/Exploration  ── chama ──────┤
scenes/UI           ── escuta ─────┘   e escreve em input/InputState  ◀── teclado e toque
```

- **core/** não conhece o Phaser. Toda regra do jogo (pode pegar? porta abre? missão terminou?) mora aqui, então é testável sem navegador.
- **Cenas** desenham e reagem. Não guardam estado da história: leem e escrevem na `GameSession` (`this.registry.get('session')`).
- **UIScene** roda em paralelo, por cima da exploração, com câmera própria (sem zoom, sem filtros), e é a única dona dos botões de ação.
- **Eventos** da lógica (`item:received`, `quest:objective`, `ui:dialogue`...) passam pelo `session.emitter`. Toda cena que escuta remove os ouvintes no `SHUTDOWN`.

## Regras de evolução

- Uma funcionalidade por vez, sempre jogável no fim de cada etapa.
- Toda regra nova em `core/` ganha um teste em `tests/unit/`.
- Todo conteúdo novo (fala, item, cenário) entra em `src/data/`, não no meio do código.
- Mudou a forma do estado salvo? Suba `SAVE_VERSION` e escreva a migração (veja `04-sistemas-de-jogo.md`, Salvamento).
