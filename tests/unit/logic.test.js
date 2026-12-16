import { describe, it, expect } from '../harness.js';
import { checkCondition } from '../../src/core/conditions.js';
import { createNewState } from '../../src/core/GameState.js';
import { Inventory } from '../../src/core/Inventory.js';
import { SaveSystem, MemoryStorage } from '../../src/core/SaveSystem.js';
import { GameSession } from '../../src/core/GameSession.js';
import { startCoachman, stepCoachman, coachmanSees } from '../../src/core/Follow.js';
import { bossSees, stepSuspicion, isHidden } from '../../src/core/Stealth.js';
import { LEVELS } from '../../src/data/levels.js';

export function registerLogicTests (data) {
    const newSession = () => new GameSession({ ...data, saves: new SaveSystem({ storage: new MemoryStorage() }) });

    describe('Condições', () => {
        it('flag, notFlag, item, all e any', () => {
            const s = createNewState();
            s.flags.a = true;
            s.inventory.push({ id: 'caderno', qty: 1 });
            expect(checkCondition({ flag: 'a' }, s)).toBe(true);
            expect(checkCondition({ notFlag: 'a' }, s)).toBe(false);
            expect(checkCondition({ item: 'caderno' }, s)).toBe(true);
            expect(checkCondition({ all: [ { flag: 'a' }, { item: 'x' } ] }, s)).toBe(false);
            expect(checkCondition({ any: [ { flag: 'z' }, { item: 'caderno' } ] }, s)).toBe(true);
            expect(checkCondition(undefined, s)).toBe(true);
        });
        it('flag com mínimo conta pontos (confiança)', () => {
            const s = createNewState();
            expect(checkCondition({ flag: 'confianca', min: 2 }, s)).toBe(false);
            s.flags.confianca = 2;
            expect(checkCondition({ flag: 'confianca', min: 2 }, s)).toBe(true);
            expect(checkCondition({ flag: 'confianca', min: 3 }, s)).toBe(false);
        });
        it('condição desconhecida lança erro', () => {
            expect(() => checkCondition({ banana: 1 }, createNewState())).toThrow();
        });
    });

    describe('Inventário', () => {
        it('pistas não empilham, moedas empilham', () => {
            const inv = new Inventory(createNewState(), data.items);
            expect(inv.add('caderno')).toBe(true);
            expect(inv.add('caderno')).toBe(false);
            inv.add('moeda', 3);
            inv.add('moeda', 2);
            expect(inv.has('moeda', 5)).toBe(true);
            expect(inv.remove('moeda', 5)).toBe(true);
            expect(inv.has('moeda')).toBe(false);
            expect(inv.list().map(i => i.id)).toEqual([ 'caderno' ]);
        });
        it('item desconhecido lança erro', () => {
            const inv = new Inventory(createNewState(), data.items);
            expect(() => inv.add('nao_existe')).toThrow();
        });
    });

    describe('Cena 1: missão da redação', () => {
        it('avança objetivo por objetivo e termina', () => {
            const g = newSession();
            g.newGame();
            expect(g.state.level).toBe('redacao');
            expect(g.quests.currentObjectiveText()).toBe('Fale com a Anne, que ainda está na redação');
            g.setFlag('falou_anne');
            expect(g.quests.currentObjectiveText()).toBe('Pegue seu caderno no carrinho de limpeza');
            g.giveItem('caderno');
            expect(g.quests.currentObjectiveText()).toBe('Descubra os três números do cadeado do porão');
            g.setFlag('cadeado_aberto');
            expect(g.quests.currentObjectiveText()).toBe('Ache no porão a edição antiga sobre a fábrica');
            g.giveItem('edicao_antiga');
            expect(g.quests.currentObjectiveText()).toBe('Escreva o artigo na máquina da Anne sem o chefe ver');
            g.giveItem('artigo');
            expect(g.quests.currentObjectiveText()).toBe('Saia da redação pela porta da escada');
            g.setFlag('cena1_concluida');
            expect(g.quests.status('cena1')).toBe('done');
            expect(g.state.flags.cena1_completa).toBe(true);
        });
    });

    describe('Diálogos', () => {
        it('intro de Geneviève termina e marca a flag', () => {
            const g = newSession();
            g.newGame();
            const d = g.createDialogue('intro');
            expect(d.start().speaker).toBe('Geneviève');
            d.next(); d.next();
            expect(d.next()).toBeNull();
            expect(g.state.flags.viu_intro).toBe(true);
        });
        it('Anne: primeira conversa, depois a escolha de distrair o chefe, depois sem ajuda', () => {
            const g = newSession();
            g.newGame();
            let d = g.createDialogue('anne');
            expect(d.start().speaker).toBe('Anne');
            for (let i = 0; i < 5; i++) { d.next(); }
            expect(g.state.flags.falou_anne).toBe(true);
            expect(d.next()).toBeNull();
            d = g.createDialogue('anne');
            expect(d.start().choices).toEqual([ 'Anne, distraia o chefe para mim.', 'Já vou.' ]);
            d.choose(0);
            expect(g.state.flags.anne_distrai).toBe(true);
            d = g.createDialogue('anne');
            expect(d.start().id).toBe('sem_ajuda');
        });
    });

    describe('Furtividade', () => {
        const base = { bossX: 1000, facing: -1, playerX: 800, hidden: false, distracted: false, vision: 420 };
        it('o chefe vê quem está à frente dele, dentro do alcance', () => {
            expect(bossSees(base)).toBe(true);
            expect(bossSees({ ...base, playerX: 500 })).toBe(false);   // longe demais
            expect(bossSees({ ...base, playerX: 1200 })).toBe(false);  // nas costas
            expect(bossSees({ ...base, playerX: 1020 })).toBe(true);   // colado nas costas
        });
        it('escondida ou chefe distraído: não vê', () => {
            expect(bossSees({ ...base, hidden: true })).toBe(false);
            expect(bossSees({ ...base, distracted: true })).toBe(false);
        });
        it('agachada só esconde atrás de uma mesa da frente', () => {
            const covers = [ { x: 980, half: 105 } ];
            expect(isHidden({ inHideSpot: false, crouching: true, playerX: 1000, covers })).toBe(true);
            expect(isHidden({ inHideSpot: false, crouching: false, playerX: 1000, covers })).toBe(false);
            expect(isHidden({ inHideSpot: false, crouching: true, playerX: 1300, covers })).toBe(false);
            expect(isHidden({ inHideSpot: true, crouching: false, playerX: 0, covers })).toBe(true);
        });
        it('a suspeita sobe quando visto, mais rápido de perto, e desce quando não', () => {
            const far = stepSuspicion(0, { sees: true, distance: 400, vision: 420, dtMs: 1000 });
            const near = stepSuspicion(0, { sees: true, distance: 50, vision: 420, dtMs: 1000 });
            expect(near > far).toBe(true);
            expect(stepSuspicion(0.5, { sees: false, distance: 0, vision: 420, dtMs: 1000 })).toBe(0.25);
            expect(stepSuspicion(0.9, { sees: true, distance: 0, vision: 420, dtMs: 5000 })).toBe(1);
        });
    });

    describe('Salvamento', () => {
        it('salva e carrega o mesmo estado', () => {
            const g = newSession();
            g.newGame();
            g.giveItem('caderno');
            g.state.player = { x: 10 };
            expect(g.save().ok).toBe(true);
            const before = JSON.stringify(g.state);
            g.newGame();
            expect(g.load()).toBe(true);
            expect(JSON.stringify(g.state)).toBe(before);
        });
        it('save corrompido retorna null sem quebrar', () => {
            const storage = new MemoryStorage();
            storage.setItem('noir-save:slot1', '{quebrado');
            expect(new SaveSystem({ storage }).load('slot1')).toBeNull();
        });
        it('migra de uma versão antiga', () => {
            const storage = new MemoryStorage();
            storage.setItem('noir-save:slot1', JSON.stringify({ version: 1, data: { flags: {} } }));
            const saves = new SaveSystem({ storage, version: 2, migrations: { 1: (d) => ({ ...d, novoCampo: 0 }) } });
            const data = saves.load('slot1');
            expect(data.novoCampo).toBe(0);
            expect(data.version).toBe(2);
        });
        it('erro de quota vira { ok: false }', () => {
            const storage = { setItem () { throw new Error('QuotaExceededError'); }, getItem: () => null, removeItem () {} };
            expect(new SaveSystem({ storage }).save('slot1', {}).ok).toBe(false);
        });
    });

    describe('Seguir a carruagem', () => {
        it('o cocheiro alterna dirigir, avisar e olhar, em ciclo', () => {
            const cfg = { pattern: [ 1000, 500 ], warnMs: 200, lookMs: 300 };
            let st = startCoachman(cfg);
            st = stepCoachman(st, 999, cfg); expect(st.phase).toBe('drive');
            st = stepCoachman(st, 2, cfg); expect(st.phase).toBe('warn');
            st = stepCoachman(st, 200, cfg); expect(st.phase).toBe('look');
            st = stepCoachman(st, 300, cfg); expect(st.phase).toBe('drive');
            st = stepCoachman(st, 501, cfg); expect(st.phase).toBe('warn');
        });
        it('só vê quem está atrás, à vista, quando ele olha; colado sempre vê', () => {
            const base = { carX: 1000, vision: 500 };
            expect(coachmanSees({ ...base, playerX: 700, phase: 'drive', hidden: false })).toBe(false);
            expect(coachmanSees({ ...base, playerX: 700, phase: 'look', hidden: false })).toBe(true);
            expect(coachmanSees({ ...base, playerX: 700, phase: 'look', hidden: true })).toBe(false);
            expect(coachmanSees({ ...base, playerX: 300, phase: 'look', hidden: false })).toBe(false);
            expect(coachmanSees({ ...base, playerX: 960, phase: 'drive', hidden: true })).toBe(true);
        });
    });

    describe('Capítulo 1 (dados)', () => {
        it('cenários apontam para diálogos, itens, missões e cenários que existem', () => {
            const missing = [];
            const dlg = (id, where) => { if (id && !data.dialogues[id]) { missing.push(`diálogo ${id} (${where})`); } };
            const item = (id, where) => { if (id && !data.items[id]) { missing.push(`item ${id} (${where})`); } };
            for (const [ lid, L ] of Object.entries(LEVELS)) {
                dlg(L.intro, lid);
                if (L.boss?.round2) { dlg(L.boss.round2.dialogue, lid); }
                if (L.quest && !data.quests[L.quest]) { missing.push(`missão ${L.quest} (${lid})`); }
                for (const n of L.npcs || []) { dlg(n.dialogue, lid); }
                for (const p of L.pickups || []) { item(p.item, lid); }
                for (const p of L.props || []) {
                    if (!p.use) { continue; }
                    for (const g of [].concat(p.use.give ?? [])) { item(g, lid); }
                    item(p.use.before, lid);
                    dlg(p.use.after, lid);
                }
                for (const ex of Object.values(L.exits || {})) { if (!LEVELS[ex.to]) { missing.push(`cenário ${ex.to} (${lid})`); } }
                if (L.chase) { dlg(L.chase.caughtDialogue, lid); }
            }
            expect(missing.join(', ')).toBe('');
        });

        it('o capítulo inteiro pode ser terminado (missões cena1 a cena6)', () => {
            const s = newSession();
            s.newGame();
            const talk = (id) => { const r = s.createDialogue(id); let v = r.start(); let guard = 0; while (v && guard++ < 50) { v = v.choices.length ? r.choose(0) : r.next(); } };
            talk('anne'); s.giveItem('caderno'); talk('tipografo'); s.setFlag('num2'); s.setFlag('num3');
            expect(checkCondition(LEVELS.redacao.props.find(p => p.id === 'porta_porao').use.requires, s.state)).toBe(true);
            s.setFlag('cadeado_aberto'); s.giveItem('edicao_antiga');
            expect(checkCondition(LEVELS.redacao.writeDesk.needs, s.state)).toBe(true);
            expect(LEVELS.redacao.writeDesk.facts.filter(f => f.true).length).toBe(3);
            s.giveItem('artigo'); s.setFlag('cena1_concluida');
            expect(s.quests.status('cena1')).toBe('done');
            s.quests.start('cena2'); talk('jornaleiro');
            // Informante: a resposta certa em cada rodada (1, 1, 1); uma errada fecha a conversa.
            const rr = s.createDialogue('informante'); let vv = rr.start(); const picks = [ 0, 1, 1 ]; let g2 = 0;
            while (vv && g2++ < 30) { vv = vv.choices.length ? rr.choose(picks.shift()) : rr.next(); }
            expect(s.state.flags.informante_ok).toBe(true);
            s.setFlag('seguiu_carruagem'); s.giveItem('carta_lacrada'); s.setFlag('chegou_estacao');
            expect(s.quests.status('cena2')).toBe('done');
            s.quests.start('cena3');
            talk('florista'); expect(s.state.flags.pediu_flores).toBe(true);
            for (const f of [ 'violeta1', 'violeta2', 'violeta3' ]) { s.giveItem('violetas'); s.setFlag(f); }
            talk('florista');
            expect(s.inventory.has('xelins')).toBe(true);
            expect(s.inventory.has('violetas')).toBe(false);
            expect(checkCondition(LEVELS.estacao.props.find(p => p.id === 'bilheteria').use.requires, s.state)).toBe(true);
            s.inventory.remove('xelins'); s.giveItem('bilhete_trem'); s.setFlag('embarcou');
            talk('doyle'); s.setFlag('dormiu_trem');
            expect(s.quests.status('cena3')).toBe('done');
            s.quests.start('cena4'); talk('kelly'); expect(s.state.flags.falou_kelly).toBe(true);
            s.setFlag('chegou_casa'); talk('aleksander'); s.giveItem('fotografia_pais');
            expect(checkCondition(LEVELS.salford_casa.props.find(p => p.id === 'bau').use.requires, s.state)).toBe(true);
            s.giveItem('cartas_pais'); s.setFlag('bau_aberto');
            expect(checkCondition(LEVELS.salford_casa.props.find(p => p.id === 'quadro_pistas').use.requires, s.state)).toBe(true);
            s.setFlag('pistas_ligadas'); s.setFlag('chegou_ancoats');
            expect(s.quests.status('cena4')).toBe('done');
            s.quests.start('cena5'); s.setFlag('viu_fabrica'); talk('operario');
            expect(checkCondition(LEVELS.ancoats_rua.exits.patio.requires, s.state)).toBe(true);
            s.setFlag('viu_escritorio');
            const reg = LEVELS.fabrica_escritorio.props.find(p => p.id === 'livro_registro').use;
            expect(reg.puzzleData.facts.filter(f => f.true).length).toBe(3);
            s.setFlag('leu_registro'); talk('registro_fim');
            expect(checkCondition(LEVELS.ancoats_rua.exits.patio.if, s.state)).toBe(false);
            s.inventory.remove('caderno'); s.setFlag('subiu_telhado'); talk('ladrao_pego'); s.giveItem('caderno'); s.setFlag('chegou_victoria');
            expect(s.inventory.has('lenco_brasao')).toBe(true);
            expect(s.quests.status('cena5')).toBe('done');
            s.quests.start('cena6');
            // Mordomo: "só entrego ao patrão" (escolha 1) -> recusa
            const rm = s.createDialogue('mordomo'); let vm = rm.start(); let gm = 0;
            while (vm && gm++ < 20) { vm = vm.choices.length ? rm.choose(1) : rm.next(); }
            expect(s.state.flags.mordomo_recusou).toBe(true);
            expect(checkCondition(LEVELS.victoria_portao.exits.jardim.requires, s.state)).toBe(true);
            s.setFlag('entrou_cozinha');
            talk('pike'); expect(s.state.flags.falou_pike).toBe(true);
            talk('pike'); expect(s.state.flags.pike_mandou).toBeFalsy();
            s.giveItem('touca'); talk('pike'); expect(s.state.flags.pike_mandou).toBe(true);
            s.giveItem('bandeja_cha'); s.setFlag('pegou_bandeja'); s.setFlag('entrou_mansao'); talk('biblioteca_intro');
            expect(s.inventory.has('bandeja_cha')).toBe(false);
            s.giveItem('documento_dartois'); s.setFlag('carta_montada'); s.setFlag('viu_quadro');
            // Edmund: as três respostas sinceras (1, 1, 0) valem 3 pontos de confiança
            const re = s.createDialogue('edmund'); let ve = re.start(); let ge = 0; const sinceras = [ 1, 1, 0 ];
            while (ve && ge++ < 30) { ve = ve.choices.length ? re.choose(sinceras.shift()) : re.next(); }
            expect(s.state.flags.confianca_edmund).toBe(3);
            const rb = s.createDialogue('beatrice'); expect(rb.start().id).toBe('b_defende');
            talk('beatrice'); expect(s.state.flags.falou_beatrice).toBe(true);
            expect(s.state.flags.cap1_fim).toBeFalsy();
            talk('saida_fim');
            expect(s.quests.status('cena6')).toBe('done');
            expect(s.state.flags.cap1_completo).toBe(true);
        });
    });
}
