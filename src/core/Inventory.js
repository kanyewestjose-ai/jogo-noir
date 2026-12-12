// Inventário: lista de { id, qty } dentro do estado. As definições vêm de data/items.json.
export class Inventory {
    constructor (state, itemDefs, emitter) {
        this.state = state;
        this.defs = itemDefs;
        this.emitter = emitter;
    }

    has (id, qty = 1) {
        const e = this.state.inventory.find(i => i.id === id);
        return Boolean(e && e.qty >= qty);
    }

    add (id, qty = 1) {
        const def = this.defs[id];
        if (!def) { throw new Error('Item desconhecido: ' + id); }
        const entry = this.state.inventory.find(i => i.id === id);
        if (entry) {
            if (!def.stackable) { return false; } // pistas são únicas
            entry.qty += qty;
        } else {
            this.state.inventory.push({ id, qty: def.stackable ? qty : 1 });
        }
        this.emitter?.emit('inventory:changed', { id, action: 'add' });
        return true;
    }

    remove (id, qty = 1) {
        const entry = this.state.inventory.find(i => i.id === id);
        if (!entry || entry.qty < qty) { return false; }
        entry.qty -= qty;
        if (entry.qty <= 0) { this.state.inventory.splice(this.state.inventory.indexOf(entry), 1); }
        this.emitter?.emit('inventory:changed', { id, action: 'remove' });
        return true;
    }

    list () {
        return this.state.inventory.map(e => ({ id: e.id, qty: e.qty, ...this.defs[e.id] }));
    }
}
