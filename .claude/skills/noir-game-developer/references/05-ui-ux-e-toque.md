# 05. UI/UX e controles de toque

## Princípios

- **Tela deitada (paisagem)** é o padrão. Resolução lógica 1280x720 com `Scale.FIT` e `CENTER_BOTH`: aparece inteira em qualquer celular, com faixas pretas se a proporção for diferente (combina com o estilo cinema).
- **Alvos de toque grandes:** no mínimo ~48 dp. Na resolução 1280x720 escalada para um celular, isso dá raio de 45 a 65 px nos botões principais. Use `setPadding` em textos clicáveis para aumentar a área.
- **Polegar esquerdo move, polegar direito age.** Joystick flutuante: o centro nasce onde o dedo toca, em qualquer ponto da metade esquerda.
- **Uma ação principal contextual** ("AGIR"): o ícone "!" sobre o alvo diz o que vai acontecer. Evita uma fileira de botões.
- **Ações em `POINTER_UP`**, não em `DOWN`, para menus (o navegador só considera "gesto do usuário" o fim do toque: necessário para áudio e tela cheia).
- **Nada de texto minúsculo:** corpo de texto 24-26 px na resolução lógica; títulos 34+.
- **Feedback em tudo:** botão muda de cor ao tocar, aviso (toast) ao pegar pista, nome do cenário ao entrar.

## Arquitetura da UI (projeto-base)

- `UIScene` roda em paralelo à exploração, com câmera própria (sem zoom e sem filtros noir: a UI fica sempre nítida).
- É a **única dona dos botões de ação**: E/Espaço/Enter/AGIR passam por `onAction()`, que decide: avançar diálogo, fechar inventário, ou pedir interação no mundo. Isso evita um toque ser lido duas vezes.
- Quando diálogo, inventário ou pausa estão abertos, `inputState.locked = true` para o personagem.
- Botões de UI chamam `event.stopPropagation()` no `GAMEOBJECT_POINTER_DOWN` para o toque não virar joystick.
- Multitoque: `input: { activePointers: 3 }` no config (joystick + correr + agir ao mesmo tempo).

## Componentes

| Componente | Comportamento |
| --- | --- |
| Joystick | flutuante, raio 70, volta para o canto ao soltar; zona morta 0.15 |
| AGIR | toque único: interagir / avançar diálogo |
| CORRER | segurar |
| Inventário (▤) e Pausa (❚❚) | canto superior direito, longe dos polegares durante o jogo |
| Caixa de diálogo | base da tela, nome em negrito, máquina de escrever; toque na caixa avança; escolhas como botões grandes à direita |
| Objetivo | canto superior esquerdo, uma linha |
| Avisos (toast) | centro superior, somem em ~3 s |

## Celular: detalhes do navegador

- CSS do projeto: `touch-action: none; overscroll-behavior: none; user-select: none;` (sem zoom por toque duplo, sem "puxar para atualizar", sem seleção de texto).
- `viewport-fit=cover` e `theme-color` preto para a barra do navegador combinar.
- Tela cheia: só por gesto do usuário. Botão "Tela cheia" com `this.scale.startFullscreen()` dentro de `POINTER_UP`. No Android, adicionar à tela inicial (menu do Chrome → "Adicionar à tela inicial") dá uma experiência quase de app.
- Orientação: se `this.scale.isPortrait`, mostre um aviso "Gire o celular" (evento `Phaser.Scale.Events.ORIENTATION_CHANGE`).
- Teclado e controle (gamepad) continuam funcionando no computador para testes.

## Acessibilidade

- Contraste alto já faz parte do estilo, mas texto sempre sobre fundo escuro.
- Opção futura: tamanho do texto (multiplicador em `config.js`), velocidade do texto, desligar granulação e relâmpagos (sensibilidade a flashes).
- Nunca dependa só de som para informação importante: toda pista sonora tem equivalente visual.
