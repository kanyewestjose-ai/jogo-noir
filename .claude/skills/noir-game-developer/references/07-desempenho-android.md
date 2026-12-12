# 07. Desempenho e otimização para Android

Meta: 60 FPS em celular intermediário; aceitável estável em 30 FPS em aparelhos fracos, com o modo `?quality=low`.

## Orçamento por cena (ponto de partida)

| Item | Limite inicial |
| --- | --- |
| Luzes dinâmicas visíveis | 4-6 (máximo compilado: `render.maxLights: 8`) |
| Filtros de câmera | 2-3 (ColorMatrix + Vignette) |
| Partículas vivas | ~450 (chuva) / 150 no modo leve |
| Texturas | atlas de até 2048x2048; total da cena < ~64 MB de VRAM |
| Objetos com filtro próprio | evite; filtre a câmera ou uma Layer |

## Técnicas

- **Atlas de textura:** um atlas por cenário. Objetos com luz não usam multitextura, então cada troca de textura é uma chamada de desenho a mais.
- **WebP** para cenários grandes (menor que PNG), PNG para sprites com transparência nítida.
- **Carregar por cenário:** cenas grandes podem ter um pack próprio (`this.load.pack`) carregado na transição.
- **Pool de objetos:** reutilize (Groups com `get()`/`killAndHide`) em vez de criar/destruir a cada quadro.
- **Nada pesado no `update`:** sem `new` de objetos, sem buscas em listas grandes; use eventos e temporizadores.
- **Modo leve automático:** se a média de FPS ficar abaixo de 40 por 5 s, desligue luzes/filtros (`game.loop.actualFps`). O parâmetro `?quality=low` já faz isso manualmente.
- **Resolução lógica fixa** (1280x720) com `FIT`: o custo não cresce em telas de alta densidade. Se ainda pesar, teste 960x540.
- **Texto que muda muito:** prefira BitmapText (fonte em bitmap) a Text, que recria a textura a cada mudança.
- **Filtros só WebGL:** guarde-os; em Canvas o jogo continua sem eles.
- **Bateria e calor:** se o celular esquentar, teste o limite global de quadros no config do jogo (`fps: { limit: 30 }`) e pause animações de fundo em telas paradas (menus, inventário).

## Medir no próprio celular

- `?debug=1` mostra FPS no canto e as caixas de física.
- Chrome do Android não tem console aberto: o painel de erros na tela (`src/debug/errorOverlay.js`) mostra qualquer erro de JavaScript em vermelho.
- Para inspeção profunda, a depuração remota do Chrome exige um computador; no fluxo só-celular, confie no FPS e no painel de erros, e teste em `?quality=low` para comparar.
- Anote o modelo do aparelho e o FPS de cada cenário num arquivo `docs/desempenho.md` ao longo do projeto.
