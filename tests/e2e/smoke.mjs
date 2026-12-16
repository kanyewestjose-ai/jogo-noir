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

// Espera a cena lateral do cenário pedido estar pronta (e fecha o monólogo de entrada, se houver).
async function waitLevel (page, id) {
    await waitFor(page, (id) => { const s = window.__game.scene.getScene('Exploration'); return window.__game.scene.isActive('Exploration') && s.levelId === id && s.player && !s.leaving; }, id, 20000);
    await sleep(1100);
    await finishDialogue(page);
}
const flag = (page, f) => page.evaluate((f) => Boolean(window.__game.registry.get('session').state.flags[f]), f);
const has = (page, i) => page.evaluate((i) => window.__game.registry.get('session').inventory.has(i), i);
const overlayOpen = (page) => page.evaluate(() => window.__game.scene.isActive('Overlay'));
async function waitOverlay (page, mode) {
    await waitFor(page, (m) => window.__game.scene.isActive('Overlay') && window.__game.scene.getScene('Overlay').data_.mode === m, mode, 8000);
    await sleep(400);
}
async function closeOverlay (page) {
    await page.evaluate(() => window.__game.scene.getScene('Overlay').solveForTest());
    await waitFor(page, () => !window.__game.scene.isActive('Overlay') && !window.__game.scene.isPaused('Exploration'), null, 8000);
    await sleep(200);
}
async function holdKey (page, key, ms) { await page.keyboard.down(key); await sleep(ms); await page.keyboard.up(key); await sleep(100); }
const px = (page) => page.evaluate(() => window.__game.scene.getScene('Exploration').player.x);
// Coordenadas do jogo (1280x720) -> pixels da página
const toPage = (page, gx, gy) => page.evaluate((gx, gy) => {
    const r = window.__game.canvas.getBoundingClientRect();
    return { x: r.left + gx * r.width / 1280, y: r.top + gy * r.height / 720 };
}, gx, gy);

// ---------------- Capítulo 1: cenas 2 a 6 ----------------
async function playChapter (page) {
    // Cena 2: Fleet Street
    await waitLevel(page, 'fleet_street');
    check('Cena 2: objetivo fala do jornaleiro', (await ex(page, () => window.__game.scene.getScene('UI').objective.text)).toLowerCase().includes('jornaleiro'));
    await teleport(page, 2450); await interact(page);
    check('Cena 2: pub fechado antes do jornaleiro', (await toast(page)).includes('jornaleiro'), await toast(page));
    await teleport(page, 1060); await interact(page);
    await finishDialogue(page);
    check('Cena 2: jornaleiro dá o recorte', await has(page, 'recorte'));
    await teleport(page, 3120); await interact(page);
    check('Cena 2: sem o informante não segue a carruagem', (await toast(page)).includes('carruagem'), await toast(page));

    // Pub: uma pergunta errada fecha a conversa; as certas dão a pista
    await teleport(page, 2450); await interact(page);
    await waitLevel(page, 'pub');
    await shot(page, '11a-pub');
    await teleport(page, 1350); await interact(page);
    await finishDialogue(page, [ 1 ]);
    check('Cena 2: pergunta errada fecha a conversa', !(await flag(page, 'informante_ok')));
    await interact(page);
    await finishDialogue(page, [ 0, 1, 1 ]);
    check('Cena 2: informante conta do secretário dos D\'Artois', await flag(page, 'informante_ok'));
    await teleport(page, 130); await interact(page);
    await waitLevel(page, 'fleet_street');
    const outPub = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Cena 2: sai do pub pela porta do pub', Math.abs(outPub - 2450) < 5, 'x=' + outPub.toFixed(0));
    check('Cena 2: a carruagem parada já saiu', !(await ex(page, () => Boolean(window.__game.scene.getScene('Exploration').propImages.carruagem))));
    await teleport(page, 3120); await interact(page);

    // Holborn: seguir a carruagem
    await waitLevel(page, 'holborn');
    await teleport(page, 420); await sleep(400);
    check('Holborn: a carruagem começa a andar', await ex(page, () => window.__game.scene.getScene('Exploration').follow.running));
    await shot(page, '11b-seguindo');
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.follow.coach = { phase: 'look', t: 5000, i: 0 }; s.player.body.reset(s.follow.car.x - 300, 660); });
    await waitFor(page, () => window.__game.scene.getScene('UI').toast.text.includes('me viu'), null, 8000);
    check('Holborn: à vista quando o cocheiro olha, ela é vista', true);
    await waitFor(page, () => !window.__game.scene.getScene('Exploration').busy, null, 8000);
    check('Holborn: volta ao começo', await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return Math.abs(s.player.x - 220) < 5 && !s.follow.running; }));
    await teleport(page, 420);
    await waitFor(page, () => window.__game.scene.getScene('Exploration').follow.running, null, 8000).catch(() => {});
    const st2 = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { run: s.follow.running, lock: s.inputState.locked, busy: s.busy, x: s.player.x }; });
    check('Holborn: recomeça a seguir', st2.run, JSON.stringify(st2));
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.player.body.reset(1000, 660); s.follow.car.x = 1500; });
    await sleep(150);
    await page.keyboard.press('KeyC'); await sleep(300);
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.follow.coach = { phase: 'look', t: 1500, i: 0 }; });
    await sleep(1000);
    const cov = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { h: s.hidden, susp: s.suspicion, busy: s.busy }; });
    check('Holborn: agachada atrás dos barris, o cocheiro não vê', cov.h && cov.susp === 0 && !cov.busy, JSON.stringify(cov));
    await page.keyboard.press('KeyC'); await sleep(200);
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.follow.coach = { phase: 'drive', t: 60000, i: 0 }; s.follow.car.x = 3890; s.player.body.reset(3500, 660); });
    await waitFor(page, () => window.__game.registry.get('session').state.flags.seguiu_carruagem === true, null, 8000);
    await sleep(900); await finishDialogue(page);
    check('Holborn: a carruagem chega e para', true);
    await teleport(page, 3700); await interact(page);
    await waitOverlay(page, 'closeup');
    await shot(page, '11-closeup-carta');
    check('Cena 2: pegar a carta mostra o close-up', await has(page, 'carta_lacrada'));
    await closeOverlay(page);
    await teleport(page, 4180); await interact(page);

    // Cena 3: estação e viagem
    await waitLevel(page, 'estacao');
    await shot(page, '12-estacao');
    await teleport(page, 1900); await interact(page);
    check('Cena 3: sem bilhete não embarca', (await toast(page)).includes('bilhete'), await toast(page));
    await teleport(page, 620); await interact(page); await sleep(300);
    check('Cena 3: sem dinheiro, a bilheteria não vende', (await toast(page)).includes('pence'), await toast(page));
    await teleport(page, 900); await interact(page);
    await finishDialogue(page);
    check('Cena 3: a florista pede as violetas', await flag(page, 'pediu_flores'));
    for (const x of [ 300, 1560, 2250 ]) { await teleport(page, x); await interact(page); await sleep(900); }
    check('Cena 3: três maços de violeta', await ex(page, () => window.__game.registry.get('session').state.inventory.find(e => e.id === 'violetas')?.qty === 3));
    await teleport(page, 900); await interact(page);
    await finishDialogue(page);
    check('Cena 3: a florista paga dois xelins', (await has(page, 'xelins')) && !(await has(page, 'violetas')));
    await teleport(page, 620); await interact(page); await sleep(900);
    check('Cena 3: bilheteria vende o bilhete', (await has(page, 'bilhete_trem')) && !(await has(page, 'xelins')));
    await teleport(page, 1900); await interact(page);

    // Vagão: passar pelo fiscal e falar com o Doyle
    await waitLevel(page, 'vagao');
    await shot(page, '12b-vagao');
    check('Vagão: o fiscal faz a ronda', await ex(page, () => window.__game.scene.getScene('Exploration').boss.key === 'fiscal'));
    await teleport(page, 2450); await interact(page);
    check('Vagão: sem falar com o Doyle não dorme', (await toast(page)).includes('senhor do fundo'), await toast(page));
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 1200; s.boss.mode = 'walk'; s.boss.target = 1; s.boss.facing = -1; s.suspicion = 0; });
    await teleport(page, 2200); await interact(page);
    const mid = await ex(page, () => window.__game.scene.getScene('Exploration').boss.x);
    await sleep(1500);
    check('Vagão: durante a conversa o fiscal espera', Math.abs((await ex(page, () => window.__game.scene.getScene('Exploration').boss.x)) - mid) < 1);
    await finishDialogue(page);
    check('Vagão: Doyle conta dos carroções da fábrica', await flag(page, 'falou_doyle'));
    await teleport(page, 2450); await interact(page);
    await waitFor(page, () => window.__game.scene.isActive('Travel'), null, 8000);
    await sleep(2500);
    await shot(page, '13-viagem');
    check('Cena 3: viagem de trem pelo mapa', await flag(page, 'embarcou'));

    // Cena 4: Salford
    await waitLevel(page, 'salford_rua');
    await shot(page, '14-salford');
    await teleport(page, 1650); await interact(page);
    await finishDialogue(page);
    check('Cena 4: a senhora Kelly fala do baú', await flag(page, 'falou_kelly'));
    await teleport(page, 2150); await interact(page);
    await finishDialogue(page);
    check('Cena 4: o senhor Booth conversa', await ex(page, () => !window.__game.scene.getScene('UI').dialogue));
    await teleport(page, 2420); await interact(page);
    await waitLevel(page, 'salford_casa');
    await teleport(page, 1520); await interact(page);
    check('Cena 4: quadro de pistas pede a fotografia e o baú', (await toast(page)).includes('fotografia'), await toast(page));
    await teleport(page, 300); await interact(page);
    await waitOverlay(page, 'fechadura');
    await shot(page, '14b-bau');
    check('Cena 4: o baú tem quatro pinos', await ex(page, () => window.__game.scene.getScene('Overlay').debug.pins?.length === 4 || window.__game.scene.getScene('Overlay').data_.pins === 4));
    await pickLock(page);
    await waitOverlay(page, 'closeup');
    check('Cena 4: o baú abre e mostra as cartas', await has(page, 'cartas_pais'));
    await closeOverlay(page);
    await finishDialogue(page);
    await teleport(page, 860); await interact(page);
    await shot(page, '15-aleksander');
    await finishDialogue(page);
    check('Cena 4: conversa com o Aleksander', await flag(page, 'falou_aleksander'));
    await teleport(page, 1240); await interact(page);
    await waitOverlay(page, 'closeup');
    await closeOverlay(page);
    check('Cena 4: fotografia dos pais', await has(page, 'fotografia_pais'));
    await teleport(page, 1520); await interact(page);
    await waitOverlay(page, 'pistas');
    await shot(page, '16-pistas');
    // Liga as pistas com cliques de verdade (um errado primeiro)
    const cards = await ex(page, () => { const d = window.__game.scene.getScene('Overlay').debug; return { l: d.lCards.map(c => ({ id: c.id, x: c.x, y: c.y })), r: d.rCards.map(c => ({ id: c.id, x: c.x, y: c.y })) }; });
    const click = async (c) => { const p = await toPage(page, c.x, c.y); await page.mouse.click(p.x, p.y); await sleep(150); };
    await click(cards.l[0]); await click(cards.r.find(r => r.id !== cards.l[0].id));
    check('Pistas: ligação errada é recusada', (await ex(page, () => window.__game.scene.getScene('Overlay').children.list.filter(o => o.type === 'Text').some(t => t.text.startsWith('Não...')))));
    for (const l of cards.l) { await click(l); await click(cards.r.find(r => r.id === l.id)); }
    await sleep(300);
    await shot(page, '17-pistas-ligadas');
    await waitFor(page, () => !window.__game.scene.isActive('Overlay'), null, 8000);
    check('Pistas: as seis ligações resolvem o quadro', await flag(page, 'pistas_ligadas'));
    await finishDialogue(page);
    await teleport(page, 130); await interact(page);

    // Cena 5: Ancoats, roubo e perseguição
    await waitLevel(page, 'ancoats_rua');
    await shot(page, '18-ancoats');
    await teleport(page, 1100); await interact(page); await sleep(900);
    check('Cena 5: vê a fábrica', await flag(page, 'viu_fabrica'));
    await teleport(page, 1300); await interact(page);
    check('Cena 5: sem falar com o operário, não entra', (await toast(page)).includes('perguntar'), await toast(page));
    await teleport(page, 760); await interact(page);
    await finishDialogue(page);
    check('Cena 5: o operário conta do livro e do vigia', await flag(page, 'falou_operario'));
    await teleport(page, 1300); await interact(page);
    // Pátio: o vigia com o lampião
    await waitLevel(page, 'fabrica_patio');
    await shot(page, '18b-patio');
    check('Pátio: o vigia faz a ronda', await ex(page, () => window.__game.scene.getScene('Exploration').boss.key === 'vigia'));
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 1450; s.boss.mode = 'walk'; s.boss.target = 1; s.boss.facing = -1; s.suspicion = 0; });
    await teleport(page, 1150); await sleep(100);
    await page.keyboard.press('KeyC'); await sleep(900);
    const cov5 = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { h: s.hidden, busy: s.busy }; });
    check('Pátio: agachada atrás do carroção, o vigia não vê', cov5.h && !cov5.busy, JSON.stringify(cov5));
    await page.keyboard.press('KeyC'); await sleep(200);
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 400; s.boss.mode = 'walk'; s.boss.target = 1; s.boss.facing = -1; s.suspicion = 0; });
    await teleport(page, 2600); await interact(page);
    // Escritório: comparar o livro de registros
    await waitLevel(page, 'fabrica_escritorio');
    await teleport(page, 1050); await interact(page);
    await waitOverlay(page, 'fatos');
    await shot(page, '18c-registro');
    check('Escritório: o livro pede 3 linhas', await ex(page, () => window.__game.scene.getScene('Overlay').data_.facts.filter(f => f.true).length === 3));
    await ex(page, () => window.__game.scene.getScene('Overlay').solveForTest());
    await waitOverlay(page, 'closeup');
    await closeOverlay(page);
    await finishDialogue(page);
    check('Escritório: copiou o registro', (await flag(page, 'leu_registro')) && (await flag(page, 'copiou_registro')));
    await teleport(page, 120); await interact(page);
    await waitLevel(page, 'fabrica_patio');
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 2600; s.boss.mode = 'walk'; s.boss.target = 0; s.boss.facing = 1; s.suspicion = 0; });
    await teleport(page, 120); await interact(page);
    await waitLevel(page, 'ancoats_rua');
    await teleport(page, 1550);
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').dialogue), null, 8000);
    check('Cena 5: o ladrãozinho rouba o caderno', !(await has(page, 'caderno')));
    await finishDialogue(page);
    await waitLevel(page, 'ancoats_becos');
    await holdKey(page, 'ArrowRight', 600);
    check('Perseguição: o ladrão começa a correr', await ex(page, () => window.__game.scene.getScene('Exploration').chase.running));
    check('Perseguição: barra de distância aparece', await ex(page, () => window.__game.scene.getScene('UI').chaseBar.visible));
    await page.keyboard.down('ArrowRight'); await sleep(300);
    const runVx = await ex(page, () => window.__game.scene.getScene('Exploration').player.body.velocity.x);
    await page.keyboard.up('ArrowRight');
    check('Perseguição: ela corre sem segurar CORRER', runVx === 300, 'vx=' + runVx);
    // Caixotes bloqueiam; AGIR pula
    const place = (playerX, thiefX) => page.evaluate((a, b) => { const s = window.__game.scene.getScene('Exploration'); s.player.body.reset(a, 660); s.chase.thief.x = b; }, playerX, thiefX);
    await place(760, 1050);
    await holdKey(page, 'ArrowRight', 700);
    const blocked = await px(page);
    check('Perseguição: caixotes bloqueiam o caminho', blocked < 900 - 40, 'x=' + blocked.toFixed(0));
    await place(blocked, 1150);
    await interact(page);
    await sleep(250);
    await shot(page, '19-pulo');
    await sleep(500);
    const jumped = await px(page);
    check('Perseguição: AGIR pula os caixotes', jumped > 900 + 60, 'x=' + jumped.toFixed(0) + ' ' + JSON.stringify(await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { st: s.player.state, busy: s.busy, cur: s.interactions.current?.label, thief: s.chase.thief.x | 0, crouch: s.player.crouching, toast: window.__game.scene.getScene('UI').toast.text }; })));
    // Varal: em pé, tropeça; agachada, passa
    await place(1450, 1800);
    await holdKey(page, 'ArrowRight', 700);
    check('Perseguição: varal derruba quem passa em pé', (await toast(page)).includes('lençol'), await toast(page));
    await place(1450, 1650); // segura o ladrão perto enquanto ela se levanta
    await sleep(900);
    await waitFor(page, () => { const s = window.__game.scene.getScene('Exploration'); return !s.busy && s.player.state === 'normal'; }, null, 10000);
    await place(1500, 1800);
    await ex(page, () => window.__game.scene.getScene('UI').toast.setText(''));
    await page.keyboard.press('KeyC');
    await page.keyboard.down('ArrowRight');
    // (o Chrome headless roda o jogo mais devagar que o relógio: espera pela posição, não por tempo)
    await waitFor(page, () => { const s = window.__game.scene.getScene('Exploration'); s.chase.thief.x = Math.max(s.chase.thief.x, s.player.x + 250); s.chase.thief.x = Math.min(s.chase.thief.x, s.player.x + 350); return s.player.x > 1600; }, null, 20000).catch(() => {});
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('KeyC');
    const ducked = await px(page);
    check('Perseguição: agachada passa pelo varal sem tropeçar', ducked > 1600 && !(await toast(page)).includes('lençol'), 'x=' + ducked.toFixed(0) + ' ' + await toast(page));
    // Ficar longe demais: ele escapa e a perseguição recomeça
    await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); s.chase.thief.x = s.player.x + 800; });
    await waitFor(page, () => window.__game.scene.getScene('UI').toast.text.includes('sumiu'), null, 5000);
    await waitFor(page, () => !window.__game.scene.getScene('Exploration').busy, null, 8000);
    check('Perseguição: se ele escapa, recomeça do início', (await px(page)) < 300);
    // Fim do beco: perto dele, ele sobe a escada e a perseguição segue nos telhados
    await holdKey(page, 'ArrowRight', 300);
    await place(3950, 4125);
    await waitLevel(page, 'ancoats_telhados');
    check('Perseguição: segue pelos telhados', await flag(page, 'subiu_telhado'));
    await shot(page, '19b-telhados');
    await holdKey(page, 'ArrowRight', 300);
    check('Telhados: o ladrão corre de novo', await ex(page, () => window.__game.scene.getScene('Exploration').chase.running));
    // Alcançar
    await place(3200, 3260);
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').dialogue), null, 8000);
    await shot(page, '20-pego');
    await finishDialogue(page);
    check('Perseguição: pega o ladrão, recupera o caderno e acha o lenço', (await has(page, 'caderno')) && (await has(page, 'lenco_brasao')) && (await flag(page, 'recuperou_caderno')));
    await teleport(page, 3650); await interact(page);

    // Cena 6: Victoria Park
    await waitLevel(page, 'victoria_portao');
    await shot(page, '21-victoria');
    await teleport(page, 2080); await interact(page);
    check('Cena 6: antes, tenta a porta da frente', (await toast(page)).includes('porta da frente'), await toast(page));
    await teleport(page, 1420); await interact(page);
    await finishDialogue(page, [ 0 ]);
    check('Cena 6: o mordomo não deixa entrar nem com o lenço', (await flag(page, 'mordomo_recusou')) && !(await flag(page, 'entrou_mansao')) && (await has(page, 'lenco_brasao')));
    await teleport(page, 2080); await interact(page);
    // Jardim: o guarda do parque
    await waitLevel(page, 'mansao_jardim');
    await shot(page, '21b-jardim');
    check('Jardim: o guarda faz a ronda', await ex(page, () => window.__game.scene.getScene('Exploration').boss.key === 'guarda'));
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 1700; s.boss.mode = 'walk'; s.boss.target = 1; s.boss.facing = -1; s.suspicion = 0; });
    await teleport(page, 1250); await sleep(100);
    await page.keyboard.press('KeyC'); await sleep(900);
    const cov6 = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { h: s.hidden, busy: s.busy }; });
    check('Jardim: agachada atrás da sebe, o guarda não vê', cov6.h && !cov6.busy, JSON.stringify(cov6));
    await page.keyboard.press('KeyC'); await sleep(200);
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 400; s.boss.mode = 'walk'; s.boss.target = 1; s.boss.facing = -1; s.suspicion = 0; });
    await teleport(page, 2480); await interact(page);
    // Cozinha: a cozinheira acha que ela é a criada nova
    await waitLevel(page, 'mansao_cozinha');
    await shot(page, '21c-cozinha');
    await teleport(page, 1760); await interact(page);
    check('Cozinha: sem a bandeja não sobe', (await toast(page)).includes('governanta'), await toast(page));
    await teleport(page, 1150); await interact(page);
    await finishDialogue(page, [ 0 ]);
    check('Cozinha: a Sra. Pike pede a touca', await flag(page, 'falou_pike'));
    await teleport(page, 1400); await interact(page);
    check('Cozinha: a bandeja só com ordem', (await toast(page)).includes('bandeja'), await toast(page));
    await teleport(page, 480); await interact(page); await sleep(900);
    check('Cozinha: pegou a touca', await has(page, 'touca'));
    await teleport(page, 1150); await interact(page);
    await finishDialogue(page);
    await teleport(page, 1400); await interact(page); await sleep(900);
    check('Cozinha: pegou a bandeja de chá', await has(page, 'bandeja_cha'));
    await teleport(page, 1760); await interact(page);
    await waitLevel(page, 'mansao_biblioteca');
    check('Biblioteca: deixou a bandeja e entrou na casa', (await flag(page, 'entrou_mansao')) && !(await has(page, 'bandeja_cha')));
    await shot(page, '22-biblioteca');
    await teleport(page, 2060); await interact(page);
    check('Biblioteca: salão fechado antes das pistas', (await toast(page)).includes('segredos'), await toast(page));
    // Gaveta: fechadura com o grampo, pressionando Espaço quando o pino passa na marca
    await teleport(page, 1500); await interact(page);
    await waitOverlay(page, 'fechadura');
    check('Gaveta: ganha o grampo antes', await has(page, 'grampo'));
    await shot(page, '23-fechadura');
    await pickLock(page);
    await waitOverlay(page, 'closeup');
    check('Gaveta: três pinos abrem e mostram o documento', (await has(page, 'documento_dartois')) && (await has(page, 'chave_latao')));
    await closeOverlay(page);
    await finishDialogue(page);
    // Carta rasgada: arrastar os seis pedaços com o mouse
    await teleport(page, 1700); await interact(page);
    await waitOverlay(page, 'carta');
    await shot(page, '24-carta-rasgada');
    const pieces = await ex(page, () => window.__game.scene.getScene('Overlay').debug.pieces.map(p => ({ x: p.x, y: p.y, tx: p.getData('tx'), ty: p.getData('ty') })));
    for (const pc of pieces) {
        const a = await toPage(page, pc.x, pc.y); const b = await toPage(page, pc.tx, pc.ty);
        await page.mouse.move(a.x, a.y); await page.mouse.down();
        await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await page.mouse.move(b.x, b.y, { steps: 4 });
        await page.mouse.up(); await sleep(250);
    }
    await sleep(300);
    await shot(page, '25-carta-montada');
    await waitOverlay(page, 'closeup');
    check('Carta: arrastar os seis pedaços monta a carta', await flag(page, 'carta_montada'));
    await closeOverlay(page);
    await finishDialogue(page);
    await teleport(page, 2060); await interact(page);
    await waitLevel(page, 'mansao_salao');
    check('Salão: Edmund só aparece depois do quadro', !(await ex(page, () => window.__game.scene.getScene('Exploration').npcs.find(n => n.def.id === 'edmund').visible)));
    await teleport(page, 1200); await interact(page);
    await waitOverlay(page, 'closeup');
    await shot(page, '26-quadro');
    await closeOverlay(page);
    await finishDialogue(page);
    check('Salão: viu o quadro', await flag(page, 'viu_quadro'));
    await teleport(page, 2280); await interact(page);
    check('Salão: não sai antes das conversas', (await toast(page)).includes('Ainda não'), await toast(page));
    await teleport(page, 1520); await interact(page);
    await shot(page, '27-edmund');
    await finishDialogue(page, [ 1, 1, 0 ]);
    check('Salão: conhece o Edmund com 3 pontos de confiança', (await flag(page, 'conheceu_edmund')) && (await ex(page, () => window.__game.registry.get('session').state.flags.confianca_edmund === 3)));
    await teleport(page, 1900); await interact(page);
    check('Salão: com confiança, o Edmund a defende', await ex(page, () => window.__game.scene.getScene('UI').dialogue?.view?.()?.id === 'b_defende' || window.__game.scene.getScene('UI').dialogue?.nodeId === 'b_defende'));
    await finishDialogue(page);
    check('Salão: a Beatrice desconfia', await flag(page, 'falou_beatrice'));
    await teleport(page, 2280); await interact(page);
    // Hall: sair sem o mordomo ver
    await waitLevel(page, 'mansao_hall');
    await shot(page, '27b-hall');
    check('Hall: o mordomo faz a ronda', await ex(page, () => window.__game.scene.getScene('Exploration').boss.key === 'mordomo'));
    await page.evaluate(() => { const s = window.__game.scene.getScene('Exploration'); s.boss.x = 400; s.boss.mode = 'walk'; s.boss.target = 1; s.boss.facing = -1; s.suspicion = 0; });
    await teleport(page, 2220); await interact(page);
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').dialogue), null, 8000);
    await finishDialogue(page);
    await waitFor(page, () => Boolean(window.__game.scene.getScene('UI').ending), null, 10000);
    await sleep(300);
    await shot(page, '28-fim-capitulo');
    check('Sair pela porta da frente encerra o Capítulo 1', (await ex(page, () => window.__game.registry.get('session').state.flags.cap1_completo === true)) && (await ex(page, () => window.__game.scene.getScene('UI').ending.list[1].text)) === 'Fim do Capítulo 1');
}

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

    // Mesa sem a edição antiga pede o porão
    await bossAway(page);
    await teleport(page, 1380); await interact(page);
    check('Mesa pede provas do porão', (await toast(page)).includes('porão'), await toast(page));

    // Cadeado do porão: sem os números não abre
    await teleport(page, 1580); await interact(page);
    check('Cadeado pede os três números', (await toast(page)).includes('três números'), await toast(page));
    await teleport(page, 2700); await interact(page);
    await finishDialogue(page);
    check('Tipógrafo dá o primeiro número', await flag(page, 'num1'));
    await teleport(page, 1130); await interact(page); await sleep(900);
    check('Calendário dá o segundo número', await flag(page, 'num2'));
    await teleport(page, 2230); await interact(page); await sleep(900);
    check('Relógio dá o terceiro número', await flag(page, 'num3'));
    await teleport(page, 1580); await interact(page);
    await waitOverlay(page, 'cadeado');
    check('Cadeado abre o desafio de números', true);
    await page.evaluate(() => window.__game.scene.getScene('Overlay').cancel());
    await waitFor(page, () => !window.__game.scene.isActive('Overlay'), null, 8000); await sleep(200);
    check('Voltar fecha o cadeado sem abrir', !(await flag(page, 'cadeado_aberto')));
    await interact(page);
    await waitOverlay(page, 'cadeado');
    await shot(page, '07b-cadeado');
    await page.evaluate(() => window.__game.scene.getScene('Overlay').solveForTest());
    await waitLevel(page, 'porao');
    check('Cadeado certo leva ao porão', await flag(page, 'cadeado_aberto'));
    await teleport(page, 1320); await interact(page); await sleep(900);
    await waitOverlay(page, 'closeup');
    await shot(page, '07c-edicao-1894');
    await closeOverlay(page);
    await finishDialogue(page);
    check('Porão: acha a edição de 1894', await has(page, 'edicao_antiga'));
    await teleport(page, 130); await interact(page);
    await waitLevel(page, 'redacao');
    const up = await ex(page, () => window.__game.scene.getScene('Exploration').player.x);
    check('Volta do porão pela porta certa', Math.abs(up - 1580) < 5, 'x=' + up.toFixed(0));
    const r2 = await ex(page, () => { const s = window.__game.scene.getScene('Exploration'); return { on: s.bossRound2, speed: s.boss.speed, wait: s.boss.waitMs, seen: window.__game.registry.get('session').state.flags.viu_ronda2 }; });
    check('Segunda ronda: o chefe fica mais rápido depois do porão', r2.on && r2.speed > 70 && r2.wait < 2200 && r2.seen === true, JSON.stringify(r2));

    // Anne distrai o chefe
    await teleport(page, 1250);
    await interact(page);
    await finishDialogue(page, [ 0 ]);
    check('Anne distrai o chefe', await ex(page, () => window.__game.scene.getScene('Exploration').boss.distracted));

    // Escrever o artigo: antes, escolher os 3 fatos verdadeiros
    await teleport(page, 1380);
    await interact(page);
    await waitOverlay(page, 'fatos');
    await shot(page, '07d-fatos');
    await closeOverlay(page); await sleep(300);
    check('Fatos escolhidos', await flag(page, 'fatos_escolhidos'));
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

    // Sair: a porta da escada leva a Fleet Street (cena 2)
    await teleport(page, 170);
    await interact(page);
    await waitLevel(page, 'fleet_street');
    check('Porta da escada termina a cena 1 e leva a Fleet Street', await ex(page, () => window.__game.registry.get('session').quests.status('cena1') === 'done'));
    await sleep(300);
    await shot(page, '09-fleet-street');

    // Recarregar e continuar
    await page.reload();
    await waitFor(page, () => window.__game && window.__game.scene.isActive('Menu'));
    check('Save persiste após recarregar', await ex(page, () => window.__game.registry.get('session').hasSave()));
    await page.evaluate(() => window.__game.scene.getScene('Menu').startGame(true));
    await waitFor(page, () => window.__game.scene.isActive('Exploration'));
    check('Continuar carrega a cena e o artigo', await ex(page, () => window.__game.registry.get('session').inventory.has('artigo')));
    check('Continuar volta para Fleet Street', await ex(page, () => window.__game.scene.getScene('Exploration').levelId === 'fleet_street'));

    await playChapter(page);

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
    await ex(page, () => { const s = window.__game.registry.get('session'); s.newGame(); s.state.flags.viu_intro = true; s.state.flags.cap1_fim = true; s.state.level = 'mansao_salao'; s.save(); });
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

// Fechadura: aperta Espaço quando o pino passa na marca, até abrir (um toque fora só faz o grampo escorregar)
async function pickLock(page) {
    for (let i = 0; i < 16 && !(await ex(page, () => window.__game.scene.getScene('Overlay').children.list.some(t => t.type === 'Text' && t.text.startsWith('Clique')))); i++) {
        const ready = await page.waitForFunction(() => {
            const o = window.__game.scene.getScene('Overlay');
            if (o.data_.mode !== 'fechadura' || o.children.list.some(t => t.type === 'Text' && t.text.startsWith('Clique'))) { return 'pronto'; }
            const d = o.debug; const c = d.zone.x + d.zoneW / 2; return Math.abs(d.marker.x - c) < 14 ? 'marca' : false;
        }, { polling: 'raf', timeout: 12000 }).then(h => h.jsonValue());
        if (ready === 'pronto') { break; }
        await page.keyboard.press('Space');
        await sleep(150);
    }
}
