// Teste de fumaça de ponta a ponta num Chrome real (headless).
// Precisa de Node 18+, do pacote puppeteer-core e de um Chrome instalado. NÃO roda no celular:
// use numa sessão de Claude Code na nuvem ou num computador. No celular, use o checklist manual
// (references/08-testes-e-debug.md).
//
// Uso:
//   npx http-server . -p 8080            (ou: python3 -m http.server 8080)
//   CHROME_PATH=/caminho/do/chrome BASE_URL=http://localhost:8080 node tests/e2e/smoke.mjs
// O Phaser 4.3.0 já vem em vendor/phaser (sem CDN). PHASER_LOCAL só é útil para testar outra versão.
// Opcional: SHOTS=pasta salva capturas de tela.
import puppeteer from 'puppeteer-core';
import { readFile, mkdir } from 'node:fs/promises';

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const SHOTS = process.env.SHOTS || '';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(`${ok ? 'OK    ' : 'FALHOU'} ${name}${extra ? ' :: ' + extra : ''}`); };

const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
    args: [ '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required' ]
});

async function openPage ({ mobile }) {
    const page = await browser.newPage();
    if (mobile) {
        // Celular Android comum, deitado.
        await page.emulate({
            viewport: { width: 915, height: 412, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, isLandscape: true },
            userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
        });
    } else {
        await page.setViewport({ width: 1280, height: 720 });
    }
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') { errors.push('console: ' + m.text()); } });
    if (process.env.PHASER_LOCAL) {
        const body = await readFile(process.env.PHASER_LOCAL);
        await page.setRequestInterception(true);
        page.on('request', req => {
            if (req.url().includes('cdn.jsdelivr.net/npm/phaser@') || req.url().includes('/vendor/phaser/phaser.esm.min.js')) {
                req.respond({ status: 200, contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body });
            } else { req.continue(); }
        });
    }
    return { page, errors };
}

const waitFor = async (page, fn, arg, timeout = 8000) => page.waitForFunction(fn, { timeout, polling: 50 }, arg);
const shot = async (page, name) => { if (SHOTS) { await mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}.png` }); } };

// Helpers que rodam dentro da página
const G = 'window.__game';
const scene = (k) => `${G}.scene.getScene('${k}')`;

async function teleport (page, x) {
    await page.evaluate((x) => { window.__game.scene.getScene('Exploration').player.body.reset(x, 660); }, x);
    await sleep(150);
}
async function interact (page) {
    await page.evaluate(() => window.__game.scene.getScene('UI').onAction());
    await sleep(150);
}
const ex = (page, fn) => page.evaluate(fn);
async function finishDialogue (page, choices = []) {
    // Avança o diálogo; quando houver escolhas, usa a próxima da lista.
    for (let guard = 0; guard < 40; guard++) {
        const st = await page.evaluate(() => {
            const ui = window.__game.scene.getScene('UI');
            return { open: Boolean(ui.dialogue), nChoices: ui.dialogue ? ui.dialogue.choices().length : 0 };
        });
        if (!st.open) { return true; }
        await sleep(300);
        if (st.nChoices > 0) {
            const typingDone = await page.evaluate(() => { const ui = window.__game.scene.getScene('UI'); return !ui.typing || ui.typing.getOverallProgress() >= 1; });
            if (!typingDone) { await page.evaluate(() => window.__game.scene.getScene('UI').onAction()); continue; }
            const c = choices.shift() ?? 0;
            await page.evaluate((c) => window.__game.scene.getScene('UI').choose(c), c);
        } else {
            await page.evaluate(() => window.__game.scene.getScene('UI').onAction());
        }
    }
    return false;
}
const toast = (page) => page.evaluate(() => window.__game.scene.getScene('UI').toast.text);
const bossAway = (page) => page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.sendAway(s.time.now, 10000000); s.suspicion = 0; });

// ---------------- Desktop: fluxo completo da cena 1 ----------------
{
    const { page, errors } = await openPage({ mobile: false });
    await page.goto(`${BASE}/?debug=1`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await waitFor(page, () => window.__game && window.__game.scene.isActive('Menu'));
    check('Menu abre', true);
    const renderer = await page.evaluate(() => window.__game.renderer.type);
    check('Renderer WebGL ativo', renderer === 2, 'type=' + renderer);
    await sleep(400);
    await shot(page, '01-menu');

    await page.evaluate(() => window.__game.scene.getScene('Menu').startGame(false));
    await waitFor(page, () => window.__game.scene.isActive('Exploration') && window.__game.scene.isActive('UI'));
    check('Cena da redação e UI ativas', await ex(page, () => window.__game.scene.getScene('Exploration').levelId === 'redacao'));
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').dialogue), null, 20000);
    check('Monólogo de abertura aparece', true);
    await sleep(500);
    await shot(page, '02-abertura');
    check('Monólogo termina', await finishDialogue(page));
    const obj0 = await ex(page, () => window.__game.scene.getScene('UI').objective.text);
    check('HUD mostra o primeiro objetivo', obj0.includes('Anne'), obj0);
    await bossAway(page); // chefe fora durante os testes de movimento

    // Movimento lateral pelo teclado
    const x0 = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    await page.keyboard.down('ArrowRight'); await sleep(800);
    const mv = await ex(page, () => { const p = window.__game.scene.getScene('Exploration').player; return { vx: p.body.velocity.x, vy: p.body.velocity.y, anim: p.anims.currentAnim.key, y: p.y }; });
    await page.keyboard.up('ArrowRight'); await sleep(250);
    const x1 = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Teclado move para a direita', mv.vx > 0 && x1 > x0 + 15, `${x0.toFixed(0)} -> ${x1.toFixed(0)}, vx=${mv.vx}`);
    check('Movimento só na horizontal (pé no chão)', mv.vy === 0 && Math.round(mv.y) === 660, `vy=${mv.vy} y=${mv.y}`);
    check('Animação de caminhada toca', mv.anim === 'gen-walk', mv.anim);
    check('Geneviève usa a arte desenhada', (await ex(page, () => window.__game.scene.getScene('Exploration').player.texture.key)).startsWith('gen-'));
    check('Animação volta para parada', (await ex(page, () => window.__game.scene.getScene('Exploration').player.anims.currentAnim.key)) === 'gen-idle');
    await page.keyboard.down('ArrowLeft'); await sleep(300); await page.keyboard.up('ArrowLeft');
    check('Personagem vira para a esquerda', await ex(page, () => window.__game.scene.getScene('Exploration').player.flipX));

    // Colisões nas pontas
    await teleport(page, 160);
    await page.keyboard.down('ArrowLeft'); await sleep(1200); await page.keyboard.up('ArrowLeft');
    const xl = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Colisão com a parede da esquerda', xl >= 85, 'x=' + xl.toFixed(0));
    await teleport(page, 2640);
    await page.keyboard.down('ArrowRight'); await sleep(1500); await page.keyboard.up('ArrowRight');
    const xr = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Colisão com a prensa', xr <= 2850 - 130 - 15, 'x=' + xr.toFixed(0));
    const scroll = await ex(page, () => window.__game.scene.getScene('Exploration').cameras.main.scrollX);
    check('Câmera acompanha a personagem', scroll > 1000, 'scrollX=' + scroll.toFixed(0));
    await shot(page, '03-prensa');

    // Mesa da Anne antes de falar com ela
    await teleport(page, 1380);
    await interact(page);
    check('Mesa pede para falar com a Anne antes', (await toast(page)).includes('Anne'), await toast(page));

    // Conversa com a Anne
    await teleport(page, 1250);
    await interact(page);
    check('Diálogo com a Anne abre', await ex(page, () => Boolean(window.__game.scene.getScene('UI').dialogue)));
    await sleep(500);
    await shot(page, '04-anne');
    await finishDialogue(page);
    check('Conversa com a Anne liga a flag', await ex(page, () => window.__game.registry.get('session').state.flags.falou_anne === true));

    // Mesa sem caderno
    await teleport(page, 1380);
    await interact(page);
    check('Mesa pede o caderno', (await toast(page)).includes('caderno'), await toast(page));

    // Pegar o caderno
    await teleport(page, 440);
    await interact(page);
    await sleep(100);
    check('Animação de pegar objeto toca', (await ex(page, () => window.__game.scene.getScene('Exploration').player.anims.currentAnim.key)) === 'gen-pickup');
    await waitFor(page, () => window.__game.registry.get('session').inventory.has('caderno'), null, 8000).catch(() => {});
    check('Caderno vai para o inventário', await ex(page, () => window.__game.registry.get('session').inventory.has('caderno')));
    await page.keyboard.press('KeyI'); await sleep(250);
    check('Inventário lista o caderno', (await ex(page, () => window.__game.scene.getScene('UI').invList.text)).includes('Caderno'));
    await shot(page, '05-inventario');
    await page.keyboard.press('KeyI'); await sleep(150);

    // Agachar atrás da mesa da frente
    await teleport(page, 985);
    await page.keyboard.press('KeyC'); await sleep(400);
    const cr = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { c: s.player.crouching, h: s.hidden, a: s.player.anims.currentAnim.key }; });
    check('Agachar atrás da mesa esconde', cr.c && cr.h && cr.a === 'gen-crouch', JSON.stringify(cr));
    await shot(page, '06-agachada');
    await teleport(page, 1250); await sleep(300);
    check('Agachada fora da mesa não esconde', !(await ex(page, () => window.__game.scene.getScene('Exploration').hidden)));
    await page.keyboard.press('KeyC'); await sleep(300);
    check('Levantar de novo', !(await ex(page, () => window.__game.scene.getScene('Exploration').player.crouching)));

    // Esconderijo (arquivo)
    await teleport(page, 1720);
    await interact(page); await sleep(300);
    const hid = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { st: s.player.state, h: s.hidden }; });
    check('Esconder-se atrás do arquivo', hid.st === 'hidden' && hid.h, JSON.stringify(hid));
    await page.keyboard.down('ArrowRight'); await sleep(400); await page.keyboard.up('ArrowRight');
    check('Escondida não anda', Math.round(await ex(page, () => window.__game.scene.getScene('Exploration').player.x)) === 1720);
    await interact(page); await sleep(200);
    check('Sair do esconderijo', (await ex(page, () => window.__game.scene.getScene('Exploration').player.state)) === 'normal');

    // O chefe vê e pega
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.resetToOffice(s.time.now); });
    await teleport(page, 2300);
    await waitFor(page, () => window.__game.scene.getScene('Exploration').suspicion > 0.05, null, 20000);
    check('Suspeita sobe quando o chefe vê', true);
    await shot(page, '07-visto');
    await waitFor(page, () => window.__game.scene.getScene('UI').toast.text.includes('Quem está aí'), null, 30000);
    check('Chefe pega a personagem', true);
    await waitFor(page, () => !window.__game.scene.getScene('Exploration').busy, null, 30000);
    const back = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Volta para o carrinho depois de pega', Math.abs(back - 440) < 5, 'x=' + back.toFixed(0));

    // Escondida atrás da mesa, o chefe passa e não vê
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.resetToOffice(s.time.now); s.boss.x = 2200; s.boss.mode = 'walk'; s.boss.target = 1; s.suspicion = 0; });
    await teleport(page, 2010);
    await page.keyboard.press('KeyC'); await sleep(1500);
    const safe = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { susp: s.suspicion, h: s.hidden }; });
    check('Agachada atrás da mesa, o chefe não vê', safe.h && safe.susp === 0, JSON.stringify(safe));
    await page.keyboard.press('KeyC'); await sleep(200);

    // Anne distrai o chefe
    await teleport(page, 1250);
    await interact(page);
    await finishDialogue(page, [ 0 ]);
    check('Anne distrai o chefe', await ex(page, () => window.__game.scene.getScene('Exploration').boss.distracted));

    // Escrever o artigo
    await teleport(page, 1380);
    await interact(page); await sleep(300);
    check('Começa a escrever na máquina', (await ex(page, () => window.__game.scene.getScene('Exploration').player.state)) === 'writing');
    check('Mesa provisória some enquanto ela escreve (a arte traz a própria mesa)', await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return s.player.anims.currentAnim.key === 'gen-write' && !s.propImages.mesa_anne.visible; }));
    await sleep(800);
    await shot(page, '08-escrevendo');
    await page.evaluate(() => { window.__game.registry.get('session').state.flags.progresso_artigo = 0.97; });
    await waitFor(page, () => window.__game.registry.get('session').inventory.has('artigo'), null, 20000);
    check('Artigo fica pronto', true);

    // Pausa e salvar
    await page.keyboard.press('Escape');
    await waitFor(page, () => window.__game.scene.isActive('Pause'));
    check('Pausa abre', await ex(page, () => window.__game.scene.isPaused('Exploration')));
    await page.evaluate(() => { window.__game.scene.getScene('Exploration').storePlayerPosition(); window.__game.registry.get('session').save(); });
    await page.keyboard.press('Escape'); await sleep(250);
    check('Pausa fecha e o jogo continua', await ex(page, () => !window.__game.scene.isPaused('Exploration')));

    // Sair: fim da cena
    await teleport(page, 170);
    await interact(page);
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').ending), null, 20000);
    check('Porta da escada encerra a cena 1', await ex(page, () => window.__game.registry.get('session').quests.status('cena1') === 'done'));
    await sleep(300);
    await shot(page, '09-fim');

    // Recarregar e continuar
    await page.reload();
    await waitFor(page, () => window.__game && window.__game.scene.isActive('Menu'));
    check('Save persiste após recarregar', await ex(page, () => window.__game.registry.get('session').hasSave()));
    await page.evaluate(() => window.__game.scene.getScene('Menu').startGame(true));
    await waitFor(page, () => window.__game.scene.isActive('Exploration'));
    check('Continuar carrega a cena e o artigo', await ex(page, () => window.__game.registry.get('session').inventory.has('artigo')));

    const fps = await ex(page, () => Math.round(window.__game.loop.actualFps));
    console.log('       (FPS no Chrome headless com GPU emulada: ' + fps + '; não representa o celular)');
    check('Sem erros no console (desktop)', errors.length === 0, errors.join(' | '));
    await page.close();
}

// ---------------- Celular emulado: toque ----------------
{
    const { page, errors } = await openPage({ mobile: true });
    await page.goto(`${BASE}/?debug=1`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await waitFor(page, () => window.__game && window.__game.scene.isActive('Menu'));
    const toScreen = async (gx, gy) => page.evaluate((gx, gy) => {
        const r = window.__game.canvas.getBoundingClientRect();
        return { x: r.left + gx * r.width / 1280, y: r.top + gy * r.height / 720 };
    }, gx, gy);

    const ng = await page.evaluate(() => { const t = window.__game.scene.getScene('Menu').children.getByName('menu-0'); return { x: t.x + t.width / 2, y: t.y + t.height / 2 }; });
    const p = await toScreen(ng.x, ng.y);
    await page.touchscreen.tap(p.x, p.y);
    await waitFor(page, () => window.__game.scene.isActive('Exploration'));
    check('Toque no menu inicia o jogo', true);
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').dialogue), null, 20000);
    // Toques na caixa de diálogo avançam a fala
    const box = await toScreen(640, 600);
    for (let i = 0; i < 12 && await ex(page, () => Boolean(window.__game.scene.getScene('UI').dialogue)); i++) { await page.touchscreen.tap(box.x, box.y); await sleep(400); }
    check('Toques na caixa avançam o diálogo', !(await ex(page, () => Boolean(window.__game.scene.getScene('UI').dialogue))));
    check('Controles de toque aparecem', await ex(page, () => Boolean(window.__game.scene.getScene('UI').touch)));
    await bossAway(page);
    await sleep(300);
    await shot(page, '10-celular');

    const x0 = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    const a = await toScreen(200, 560);
    const b = await toScreen(280, 560);
    await page.touchscreen.touchStart(a.x, a.y);
    await page.touchscreen.touchMove(b.x, b.y);
    await sleep(800);
    const vx = await ex(page, () => window.__game.scene.getScene('Exploration').player.body.velocity.x);
    await page.touchscreen.touchEnd();
    await sleep(200);
    const x1 = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Joystick de toque move a personagem', vx > 0 && x1 > x0 + 15, `${x0.toFixed(0)} -> ${x1.toFixed(0)}, vx=${vx.toFixed(0)}`);
    check('Soltar o joystick para a personagem', await ex(page, () => window.__game.scene.getScene('Exploration').player.body.velocity.x === 0));

    // Joystick digital: toque curto dentro da zona morta não anda; meio curso já anda na velocidade cheia.
    const dragVx = async (dist) => {
        const s0 = await toScreen(300, 560); const s1 = await toScreen(300 + dist, 560);
        await page.touchscreen.touchStart(s0.x, s0.y); await page.touchscreen.touchMove(s1.x, s1.y); await sleep(300);
        const v = await ex(page, () => window.__game.scene.getScene('Exploration').player.body.velocity.x);
        await page.touchscreen.touchEnd(); await sleep(150);
        return v;
    };
    const vSmall = await dragVx(12);
    const vHalf = await dragVx(-45);
    check('Joystick: zona morta não anda, meio curso anda inteiro', vSmall === 0 && vHalf === -170, `pequeno=${vSmall}, meio=${vHalf}`);

    const btn = (name) => page.evaluate((n) => { const c = window.__game.scene.getScene('UI').children.getByName(n); return { x: c.x, y: c.y }; }, name);
    const cbg = await btn('btn-agachar');
    const cb = await toScreen(cbg.x, cbg.y);
    await page.touchscreen.tap(cb.x, cb.y); await sleep(300);
    check('Botão AGACHAR agacha', await ex(page, () => window.__game.scene.getScene('Exploration').player.crouching));
    await page.touchscreen.tap(cb.x, cb.y); await sleep(300);
    check('Botão AGACHAR de novo levanta', !(await ex(page, () => window.__game.scene.getScene('Exploration').player.crouching)));

    // Nome da ação aparece acima do ícone
    await teleport(page, 440); await sleep(300);
    const lbl = await ex(page, () => { const l = window.__game.scene.getScene('Exploration').interactions.label; return l.visible ? l.text : ''; });
    check('Nome da ação aparece perto do objeto', lbl === 'Pegar caderno', lbl);

    // Sair do app (aba em segundo plano): salva e abre a pausa
    await ex(page, () => localStorage.clear());
    await ex(page, () => window.__game.events.emit('hidden'));
    await sleep(300);
    const bg = await ex(page, () => ({ pause: window.__game.scene.isActive('Pause'), save: Object.keys(localStorage).some(k => k.startsWith('noir-save')) }));
    check('Ao sair do app, salva e pausa', bg.pause && bg.save, JSON.stringify(bg));
    await ex(page, () => window.__game.scene.getScene('Pause').resumeGame());
    await sleep(200);

    await teleport(page, 1250);
    const actg = await btn('btn-agir');
    const act = await toScreen(actg.x, actg.y);
    await page.touchscreen.tap(act.x, act.y);
    await sleep(250);
    check('Botão AGIR abre o diálogo com a Anne', await ex(page, () => Boolean(window.__game.scene.getScene('UI').dialogue)));
    check('Sem erros no console (celular)', errors.length === 0, errors.join(' | '));
    await page.close();
}

// ---------------- Save de cena já terminada e celular em pé ----------------
{
    const { page, errors } = await openPage({ mobile: true });
    await page.goto(`${BASE}/?debug=1`);
    await waitFor(page, () => window.__game && window.__game.scene.isActive('Menu'));
    await ex(page, () => { const s = window.__game.registry.get('session'); s.newGame(); s.state.flags.viu_intro = true; s.state.flags.cena1_concluida = true; s.save(); });
    await ex(page, () => window.__game.scene.getScene('Menu').startGame(true));
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI')?.ending), null, 10000).catch(() => {});
    check('Continuar um save terminado mostra o final', await ex(page, () => Boolean(window.__game.scene.getScene('UI')?.ending)));
    await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, isLandscape: false });
    await sleep(300);
    check('Celular em pé mostra "Gire o celular"', await ex(page, () => getComputedStyle(document.getElementById('rotate')).display === 'flex'));
    await page.setViewport({ width: 915, height: 412, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, isLandscape: true });
    await sleep(300);
    check('Celular deitado esconde o aviso', await ex(page, () => getComputedStyle(document.getElementById('rotate')).display === 'none'));
    check('Sem erros no console (save terminado)', errors.length === 0, errors.join(' | '));
    await page.close();
}

// ---------------- Página de testes de lógica ----------------
{
    const { page } = await openPage({ mobile: false });
    await page.goto(`${BASE}/tests/index.html`);
    await waitFor(page, () => document.title === 'PASSOU' || document.title === 'FALHOU' || document.title === 'ERRO');
    const title = await page.title();
    check('tests/index.html passa no navegador', title === 'PASSOU', title);
    await page.close();
}

await browser.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} verificações passaram`);
process.exit(failed ? 1 : 0);
