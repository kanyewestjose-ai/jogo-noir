import { SAVE_VERSION } from './GameState.js';

// Salvamento em localStorage, com versão e migrações.
// O storage é injetável para permitir testes sem navegador.
export class SaveSystem {
    constructor ({ storage = globalThis.localStorage, prefix = 'noir-save', version = SAVE_VERSION, migrations = {} } = {}) {
        this.storage = storage;
        this.prefix = prefix;
        this.version = version;
        this.migrations = migrations; // { 1: (data) => dataV2, ... } converte da versão N para N+1
    }

    _key (slot) { return `${this.prefix}:${slot}`; }

    save (slot, state) {
        try {
            const payload = { version: this.version, savedAt: new Date().toISOString(), data: state };
            this.storage.setItem(this._key(slot), JSON.stringify(payload));
            return { ok: true };
        } catch (error) {
            // QuotaExceededError ou navegação privada sem storage.
            return { ok: false, error: String(error && error.message || error) };
        }
    }

    has (slot) {
        try { return this.storage.getItem(this._key(slot)) !== null; } catch { return false; }
    }

    load (slot) {
        let raw;
        try { raw = this.storage.getItem(this._key(slot)); } catch { return null; }
        if (raw === null) { return null; }
        let payload;
        try { payload = JSON.parse(raw); } catch {
            console.warn('[SaveSystem] save corrompido em', slot);
            return null;
        }
        if (!payload || typeof payload.version !== 'number' || typeof payload.data !== 'object') { return null; }
        let { version, data } = payload;
        if (version > this.version) {
            console.warn('[SaveSystem] save de uma versão mais nova do jogo');
            return null;
        }
        while (version < this.version) {
            const migrate = this.migrations[version];
            if (!migrate) { console.warn('[SaveSystem] sem migração da versão', version); return null; }
            data = migrate(data);
            version += 1;
        }
        data.version = this.version;
        return data;
    }

    delete (slot) {
        try { this.storage.removeItem(this._key(slot)); } catch { /* ignora */ }
    }
}

// Storage em memória para testes.
export class MemoryStorage {
    constructor () { this.map = new Map(); }
    getItem (k) { return this.map.has(k) ? this.map.get(k) : null; }
    setItem (k, v) { this.map.set(k, String(v)); }
    removeItem (k) { this.map.delete(k); }
}
