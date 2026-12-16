import { checkCondition } from './conditions.js';

// Executa um diálogo em grafo (data/dialogues.json).
// Formato:
//   { "entries": [ { "if": cond, "node": "id" } ], "start": "id",
//     "nodes": { "id": { "speaker", "text", "next"?, "choices"?: [ { "text", "next", "if"? } ],
//                        "set"?: { flag: valor }, "add"?: { flag: n }, "give"?: "item", "take"?: { item: qtd }, "startQuest"?: "id" } } }
// "next": null ou ausente encerra o diálogo.
export class DialogueRunner {
    constructor (def, state, effects = {}) {
        if (!def) { throw new Error('Diálogo inexistente'); }
        this.def = def;
        this.state = state;
        this.effects = effects; // { setFlag(k, v), giveItem(id), startQuest(id) }
        this.nodeId = null;
        this.finished = false;
    }

    start () {
        const entry = (this.def.entries || []).find(e => checkCondition(e.if, this.state));
        return this._enter(entry ? entry.node : this.def.start);
    }

    // Avança um nó sem escolhas.
    next () {
        const node = this._node();
        if (!node || this.finished) { return null; }
        if (this.choices().length > 0) { return this.view(); } // precisa escolher
        return this._enter(node.next ?? null);
    }

    choose (index) {
        const choice = this.choices()[index];
        if (!choice) { return this.view(); }
        return this._enter(choice.next ?? null);
    }

    choices () {
        const node = this._node();
        return (node?.choices || []).filter(c => checkCondition(c.if, this.state));
    }

    view () {
        const node = this._node();
        if (!node || this.finished) { return null; }
        return { id: this.nodeId, speaker: node.speaker || '', text: node.text, choices: this.choices().map(c => c.text) };
    }

    _node () { return this.nodeId ? this.def.nodes[this.nodeId] : null; }

    _enter (id) {
        if (id === null || id === undefined) {
            this.finished = true;
            this.nodeId = null;
            return null;
        }
        const node = this.def.nodes[id];
        if (!node) { throw new Error('Nó de diálogo inexistente: ' + id); }
        this.nodeId = id;
        if (node.set) { for (const [ k, v ] of Object.entries(node.set)) { this.effects.setFlag?.(k, v); } }
        if (node.add) { for (const [ k, n ] of Object.entries(node.add)) { this.effects.setFlag?.(k, (Number(this.state.flags[k]) || 0) + n); } } // pontos (ex.: confiança)
        if (node.take) { for (const [ k, n ] of Object.entries(node.take)) { this.effects.takeItem?.(k, n); } }
        if (node.give) { this.effects.giveItem?.(node.give); }
        if (node.startQuest) { this.effects.startQuest?.(node.startQuest); }
        return this.view();
    }
}
