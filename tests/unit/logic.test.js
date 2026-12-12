import { describe, it, expect } from '../harness.js';
import { checkCondition } from '../../src/core/conditions.js';
import { createNewState } from '../../src/core/GameState.js';
import { Inventory } from '../../src/core/Inventory.js';
import { SaveSystem, MemoryStorage } from '../../src/core/SaveSystem.js';
import { GameSession } from '../../src/core/GameSession.js';
import { bossSees, stepSuspicion, isHidden } from '../../src/core/Stealth.js';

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
}
