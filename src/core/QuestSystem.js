import { checkCondition } from './conditions.js';

// Missões com objetivos. Cada objetivo tem uma condição "done" (veja conditions.js).
// evaluate() deve ser chamado depois de qualquer mudança de flag ou inventário.
export class QuestSystem {
    constructor (state, questDefs, emitter) {
        this.state = state;
        this.defs = questDefs;
        this.emitter = emitter;
    }

    start (id) {
        if (!this.defs[id]) { throw new Error('Missão desconhecida: ' + id); }
        if (this.state.quests[id]) { return false; }
        this.state.quests[id] = { status: 'active', completed: [] };
        this.emitter?.emit('quest:started', { id, title: this.defs[id].title });
        this.evaluate();
        return true;
    }

    evaluate () {
        for (const [ id, q ] of Object.entries(this.state.quests)) {
            if (q.status !== 'active') { continue; }
            const def = this.defs[id];
            for (const obj of def.objectives) {
                if (!q.completed.includes(obj.id) && checkCondition(obj.done, this.state)) {
                    q.completed.push(obj.id);
                    this.emitter?.emit('quest:objective', { quest: id, objective: obj.id, text: obj.text });
                }
            }
            if (def.objectives.every(o => q.completed.includes(o.id))) {
                q.status = 'done';
                if (def.onComplete?.setFlag) { this.state.flags[def.onComplete.setFlag] = true; }
                this.emitter?.emit('quest:completed', { id, title: def.title });
            }
        }
    }

    // Texto do próximo objetivo da primeira missão ativa (para o HUD).
    currentObjectiveText () {
        for (const [ id, q ] of Object.entries(this.state.quests)) {
            if (q.status !== 'active') { continue; }
            const next = this.defs[id].objectives.find(o => !q.completed.includes(o.id));
            if (next) { return next.text; }
        }
        return '';
    }

    status (id) { return this.state.quests[id]?.status ?? 'inactive'; }
}
