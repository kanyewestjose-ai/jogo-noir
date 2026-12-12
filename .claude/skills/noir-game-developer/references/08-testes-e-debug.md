# 08. Testes e depuração

Regra: **nunca dizer que algo funciona sem ter testado**, e sempre dizer o que foi testado, como, e o que não foi.

## Três níveis de teste

| Nível | O quê | Onde roda | Arquivo |
| --- | --- | --- | --- |
| 1. Lógica | inventário, missões, diálogos, condições, save | navegador do celular (`tests/index.html`) e Node (`node tests/run-node.mjs`) | `tests/unit/*.test.js` |
| 2. Ponta a ponta | o jogo de verdade num Chrome headless: menu, movimento, colisão, diálogo, pista, porta, pausa, save, toque emulado | sessão de Claude Code na nuvem ou computador (Node + Chrome + `puppeteer-core`) | `tests/e2e/smoke.mjs` |
| 3. Manual no aparelho | sensação, desempenho, toque real, som | Chrome do Android via GitHub Pages | checklist abaixo |

O nível 2 cobre o fluxo, mas usa GPU emulada por software: FPS e tempo medidos ali **não** representam o celular. O nível 3 é sempre necessário.

### Rodar o nível 2 numa sessão de nuvem

```bash
npm i --no-save puppeteer-core
python3 -m http.server 8080 &
CHROME_PATH="$(which google-chrome || which chromium)" BASE_URL=http://localhost:8080 SHOTS=/tmp/shots node tests/e2e/smoke.mjs
```

Se a rede da sessão bloquear o CDN do Phaser, baixe o mesmo arquivo pelo npm (`npm pack phaser@4.3.0`, extraia `package/dist/phaser.esm.min.js`) e passe `PHASER_LOCAL=/caminho/phaser.esm.min.js`: o teste serve esse arquivo no lugar do CDN. Veja as capturas em `SHOTS` antes de dar o visual por aprovado.

O teste usa `?debug=1`, que expõe `window.__game`, e chama métodos das cenas (`startGame`, `onAction`, `choose`) para não depender de coordenadas de pixel; os testes de toque convertem coordenadas do jogo para a tela.

## Escrever um teste de lógica

```js
// tests/unit/logic.test.js
describe('Portas', () => {
    it('a porta do escritório abre depois de saber o endereço', () => {
        const g = newSession();
        g.newGame();
        expect(g.check({ flag: 'sabe_escritorio' })).toBe(false);
        g.setFlag('sabe_escritorio');
        expect(g.check({ flag: 'sabe_escritorio' })).toBe(true);
    });
});
```

Toda regra nova em `src/core/` ganha um teste. Todo bug corrigido ganha um teste que falhava antes da correção.

## Checklist manual no celular (a cada funcionalidade)

1. Abrir o link do GitHub Pages no Chrome do Android, com o celular deitado. Puxar para atualizar a página se acabou de publicar (o Pages pode levar 1-2 min; o Chrome pode guardar a versão antiga em cache: use `?v=2` no fim do link para forçar).
2. Nenhum painel vermelho de erro apareceu.
3. Menu: os botões respondem ao primeiro toque.
4. Joystick: o personagem anda nas 8 direções, para ao soltar, corre segurando CORRER.
5. Não atravessa paredes, objetos e personagens.
6. AGIR perto de cada alvo faz a coisa certa; longe, não faz nada.
7. Diálogo: toque completa o texto, segundo toque avança; escolhas tocáveis.
8. Pegar pista: aviso aparece, item no caderno, objetivo avança.
9. Porta trancada avisa; destrancada leva ao outro cenário.
10. Pausa → Salvar → fechar a aba → abrir de novo → Continuar: volta ao mesmo lugar com o mesmo progresso.
11. Som: chuva toca depois do primeiro toque; mudo funciona.
12. Desempenho: com `?debug=1`, FPS estável (anote o número e o modelo do aparelho). Comparar com `?quality=low`.
13. Girar para retrato e voltar: o jogo se ajusta.
14. Sair do app e voltar: o jogo continua (áudio pausa e retoma).

Testes de lógica no celular: abra `.../tests/index.html` e confira "N/N testes passaram".

## Depuração

- **Painel vermelho na tela:** mensagem + arquivo:linha. Mande print para o Claude.
- `?debug=1`: caixas de física (verde = dinâmico, azul = estático) e FPS.
- Problemas comuns:
  | Sintoma | Causa provável |
  | --- | --- |
  | Tela preta, sem erro | caminho errado de módulo (letras maiúsculas importam no GitHub Pages), ou página aberta como `file://` |
  | Objeto todo preto | `setLighting(true)` sem `this.lights.enable()` |
  | Personagem atravessa parede | moveu por `x/y` em vez de velocidade; ou corpo estático não atualizado (`refreshBody`) |
  | Evento dispara 2x, 3x... | ouvinte não removido no `SHUTDOWN` e a cena reiniciou |
  | Sem som no celular | tentou tocar antes do primeiro toque; ou arquivo só em formato não suportado |
  | `Cannot read properties of null (reading 'internal')` | filtro usado em Canvas (falta guarda `renderer.type === Phaser.WEBGL`) |
  | Funciona no PC e não no celular | toque não implementado para aquela ação; texto/botão pequeno; desempenho |
- Método: reproduzir → isolar (desligar sistemas com flags) → hipótese → teste que falha → corrigir → teste passa → checklist manual.
