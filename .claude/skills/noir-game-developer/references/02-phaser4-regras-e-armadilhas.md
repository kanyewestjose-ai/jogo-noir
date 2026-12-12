# 02. Phaser 4: regras e armadilhas

Conferido no pacote oficial `phaser@4.3.0` (guia de migração `changelog/v4/4.0/MIGRATION-GUIDE.md` e as skills oficiais que vêm no pacote, em `skills/`).

## Fontes oficiais

- Download e versão estável: https://phaser.io/download/stable
- Código e changelogs: https://github.com/phaserjs/phaser (pasta `changelog/v4/`)
- Skills oficiais do Phaser para agentes (uma por assunto, conferidas na 4.3.0): https://github.com/phaserjs/skills — também dentro do pacote npm em `node_modules/phaser/skills/`. Numa sessão de Claude Code com Node, Claude pode ler essas skills para detalhes de API (`npm pack phaser@4.3.0` e extrair). Comece por `phaser4-core`.
- API: o JSDoc em `src/` e `types/phaser.d.ts` do pacote.

Muito tutorial na web ainda é de Phaser 3. Antes de copiar um exemplo, confira esta lista.

## O que NÃO existe mais na v4 (não escreva)

| Phaser 3 | Phaser 4 |
| --- | --- |
| `preFX`, `postFX`, `Phaser.FX` | Filtros: `obj.enableFilters()` e `obj.filters.internal` / `.external`; câmeras já têm `cam.filters` |
| `setPipeline('Light2D')` | `this.lights.enable()` + `obj.setLighting(true)` |
| `BitmapMask`, `setMask` (WebGL) | Filtro Mask: `obj.filters.internal.addMask(...)` |
| `setTintFill(cor)` | `setTint(cor).setTintMode(Phaser.TintModes.FILL)` |
| `Phaser.Geom.Point` | `Phaser.Math.Vector2` |
| `Phaser.Math.PI2` | `Phaser.Math.TAU` (agora vale 2π) |
| `Mesh`, `Plane` | Removidos |
| `colorMatrix.sepia()` direto no filtro | `cm.colorMatrix.sepia()` |
| `DynamicTexture.draw` imediato | Precisa chamar `render()` depois dos comandos |

## Regras de ouro

1. **Recursos só de WebGL têm guarda.** Filtros, luzes, PointLight, Gradient, Shader. Desde a 4.3, `Phaser.AUTO` cai para Canvas se o WebGL falhar, e aí `obj.filters` é `null`:
   ```js
   if (this.renderer.type === Phaser.WEBGL) {
       this.cameras.main.filters.internal.addColorMatrix().colorMatrix.grayscale(1);
   }
   ```
2. **Luz sem `this.lights.enable()` deixa o objeto preto.** Objetos com `setLighting(true)` precisam do gerenciador ligado na cena.
3. **`roundPixels` agora é `false` por padrão.** Para pixel art use `pixelArt: true` no config.
4. **Tamanho padrão do jogo é 1024x768.** Sempre defina `width`/`height` e posicione por `this.scale.width/height`.
5. **Prefira constantes de evento:** `Phaser.Input.Events.POINTER_UP` em vez de `'pointerup'` (um erro de digitação numa string nunca dispara e ninguém avisa).
6. **Limpe ouvintes no `SHUTDOWN`.** Listeners em `this.registry`, `this.scale`, `this.game.events`, `this.sound` ou em emissores próprios sobrevivem à cena e se acumulam a cada reinício.
   ```js
   this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => emitter.off('evento', fn, this));
   ```
7. **Objeto de jogo próprio se adiciona com `scene.add.existing(this)`** (e `scene.physics.add.existing(this)` para física).
8. **Filtros cortam nas bordas** (Glow, Blur, Shadow) até `controller.setPaddingOverride(null)`.
9. **Partículas:** `this.add.particles(x, y, textura, config)` devolve o emissor. Não existe mais `createEmitter`.
10. **Áudio:** `this.sound.play()` devolve booleano, não o som. Para controlar, use `this.sound.add()`. O navegador só libera áudio depois do primeiro toque: veja `06-audio.md`.
11. **`import Phaser from 'phaser'` funciona desde a 4.1** (o build ESM tem export default), resolvido pelo importmap.

## Física Arcade: armadilhas

- Corpo estático não acompanha o objeto: depois de mover/escalar, `refreshBody()`.
- Mover corpo dinâmico mudando `x`/`y` teletransporta (atravessa paredes). Use velocidade, ou `body.reset(x, y)` para teleporte intencional.
- Collider não some quando os objetos são destruídos: guarde e `collider.destroy()`.
- Corpo Arcade não gira com o sprite.
- Em visão 3/4 (vista de cima inclinada), o corpo deve ficar só nos pés: `body.setSize(26, 14).setOffset(11, 56)`.

## Cenas: armadilhas

- `this.scene.start('X')` para a cena atual; `launch` mantém as duas.
- Estado por partida vai em `init(data)`, não no construtor (roda uma vez só).
- `restart(data)` é a forma mais simples de trocar de cenário reutilizando a mesma classe de cena.
