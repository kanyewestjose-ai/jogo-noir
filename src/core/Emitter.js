// Emissor de eventos mínimo, sem dependência do Phaser (testável no Node e no navegador).
export class Emitter {
    constructor () { this._handlers = new Map(); }

    on (event, fn, ctx) {
        if (!this._handlers.has(event)) { this._handlers.set(event, []); }
        this._handlers.get(event).push({ fn, ctx });
        return this;
    }

    off (event, fn, ctx) {
        const list = this._handlers.get(event);
        if (!list) { return this; }
        this._handlers.set(event, list.filter(h => h.fn !== fn || (ctx !== undefined && h.ctx !== ctx)));
        return this;
    }

    emit (event, ...args) {
        const list = this._handlers.get(event);
        if (!list) { return false; }
        // Copia a lista: um handler pode remover a si mesmo durante o emit.
        for (const h of [ ...list ]) { h.fn.apply(h.ctx, args); }
        return list.length > 0;
    }

    listenerCount (event) { return (this._handlers.get(event) || []).length; }
}
