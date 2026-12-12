# 03. Direção de arte noir

## Pilares visuais

1. **Preto e branco de verdade.** Arte final pintada em tons de cinza, não colorida e convertida. O filtro de câmera (`fx/NoirLook.js`) é rede de segurança, não estilo.
2. **Contraste alto, poucas meias-luzes.** Cada cena tem uma área clara principal (o foco) e o resto afunda em sombra.
3. **Sombras profundas e duras.** Persianas, grades e janelas projetam faixas de luz. Personagens têm um lado iluminado e outro no escuro.
4. **Luz dramática e motivada.** Toda luz tem uma fonte visível: poste, letreiro, abajur, farol, relâmpago, fósforo.
5. **Aparência artesanal.** Traço de nanquim, hachuras, textura de papel e granulação de filme. Bordas levemente irregulares.
6. **Cidade detalhada e úmida.** Asfalto molhado com reflexos, calhas, escadas de incêndio, letreiros, vapor de bueiro.
7. **Clima sempre presente.** Chuva, neblina e fumaça dão profundidade e movimento a cenas paradas.
8. **Rostos expressivos.** Silhueta legível de longe; expressão forte nos retratos de diálogo.
9. **Animação fluida.** Poucos frames bem desenhados valem mais que muitos frames rígidos.

## Paleta (valores de cinza)

| Nome | Hex | Uso |
| --- | --- | --- |
| black | `#000000` | sombras chapadas, letterbox |
| ink | `#0b0b0b` | contornos, interiores escuros, fundo de UI |
| shadow | `#1a1a1a` | silhuetas de personagens |
| asphalt | `#2b2b2b` | chão e paredes na sombra |
| concrete | `#4a4a4a` | superfícies a meia-luz |
| fog | `#9a9a9a` | neblina, texto secundário |
| paper | `#d8d8d8` | luz principal, texto |
| white | `#ffffff` | brilhos, janelas acesas, relâmpago |

As mesmas cores estão em `src/config.js` (`COLORS`). Regra dos valores: em qualquer tela, ~60% escuro, ~30% meio-tom, ~10% claro.

## Leitura (legibilidade) antes do clima

- Personagem jogável sempre com contorno claro de recorte (rim light) para não sumir no escuro.
- Objetos interativos se destacam por valor (mais claros) e por um brilho pulsante suave.
- UI fica fora dos filtros de câmera: a `UIScene` tem câmera própria, sem vinheta nem granulação. Texto de UI com sombra ou fundo escuro.
- Teste de legibilidade: tire um print e veja-o pequeno (do tamanho de um polegar). O personagem e a saída precisam ser óbvios.

## Especificação de arte (para quando a arte real chegar)

| Asset | Tamanho sugerido (resolução do jogo 1280x720, zoom 1.5) | Formato |
| --- | --- | --- |
| Personagem jogável | frames de 48x72 a 64x96, 8 direções ideal (mínimo: lado + frente + costas) | spritesheet ou atlas PNG/WebP |
| Animações | parado 2-4 frames, andar 6-8, correr 6-8, interagir 4-6 | idem |
| Retrato de diálogo | 256x256 por expressão (neutro, desconfiado, irritado, assustado, sorriso) | PNG |
| Tiles de chão/parede | 64x64 ou 128x128, emendáveis | PNG/WebP |
| Cenário grande | camadas separadas (fundo, meio, frente) para parallax; até 2048 px por imagem | WebP |
| Normal map (opcional) | mesmo tamanho e layout do sprite | PNG |

- Atlas de textura: agrupe sprites de um mesmo cenário em um atlas (menos trocas de textura, mais desempenho).
- Mantenha a **mesma chave de textura** dos placeholders (`player`, `npc`, `facade`, `pavement`...) e os mesmos nomes de frame (`walk-0`...), ou ajuste `createAnimations`. O resto do código não muda.
- Ferramentas no celular: Ibis Paint X, Infinite Painter, Krita (tablet Android), ou imagens geradas/desenhadas e enviadas pelo Google Drive.

## Referências visuais enviadas pelo usuário

- Servem para extrair **clima, composição, contraste e iluminação**. Descreva o que aprendeu ("luz lateral dura, 70% da tela em sombra, chuva em diagonal") e aplique em arte nova.
- **Nunca copie** personagens, histórias, mapas, logotipos, interfaces, nomes ou elementos marcantes de outros jogos, filmes ou quadrinhos. Nada de recriar cenas reconhecíveis.
- Se uma referência for de um jogo existente, trate-a só como "mood board".

## Efeitos no código (já no projeto-base)

| Efeito | Onde | Técnica |
| --- | --- | --- |
| Preto e branco + contraste | `fx/NoirLook.js` | filtro ColorMatrix na câmera (`grayscale(1)`, `contrast(0.35, true)`) |
| Vinheta | `fx/NoirLook.js` | `cam.filters.external.addVignette(...)` |
| Granulação de filme | `fx/NoirLook.js` | TileSprite de ruído com blend SCREEN, deslocado a cada quadro |
| Luz de poste piscando | `fx/NoirLook.js` | `this.lights.addLight` + tween de `intensity` |
| Chuva e respingos | `fx/Weather.js` | dois emissores de partículas presos à tela |
| Neblina | `fx/Weather.js` | TileSprite com parallax em relação à câmera |
| Relâmpago | `fx/Weather.js` | `cam.flash()` duplo em intervalo aleatório |

Ideias para depois: lanterna do detetive com `addConeLight`, sombras de persiana com Graphics + blend MULTIPLY, letreiro piscando, vapor de bueiro (partículas lentas), reflexo na poça (imagem espelhada com alpha baixo), barras de cinema (letterbox) em cutscenes.
