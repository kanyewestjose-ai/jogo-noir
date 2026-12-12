// Mini framework de testes que roda no navegador (tests/index.html) e no Node (tests/run-node.mjs).
const suites = [];
let current = null;

export function describe (name, fn) {
    current = { name, tests: [] };
    suites.push(current);
    fn();
    current = null;
}

export function it (name, fn) { current.tests.push({ name, fn }); }

export function expect (actual) {
    const fail = (msg) => { throw new Error(msg); };
    const show = (v) => JSON.stringify(v);
    return {
        toBe: (exp) => { if (actual !== exp) { fail(`esperado ${show(exp)}, recebido ${show(actual)}`); } },
        toEqual: (exp) => { if (show(actual) !== show(exp)) { fail(`esperado ${show(exp)}, recebido ${show(actual)}`); } },
        toBeTruthy: () => { if (!actual) { fail(`esperado verdadeiro, recebido ${show(actual)}`); } },
        toBeFalsy: () => { if (actual) { fail(`esperado falso, recebido ${show(actual)}`); } },
        toBeNull: () => { if (actual !== null) { fail(`esperado null, recebido ${show(actual)}`); } },
        toThrow: () => {
            let threw = false;
            try { actual(); } catch { threw = true; }
            if (!threw) { fail('esperado lançar erro'); }
        }
    };
}

export async function runAll () {
    const results = [];
    for (const s of suites) {
        for (const t of s.tests) {
            try {
                await t.fn();
                results.push({ suite: s.name, name: t.name, ok: true });
            } catch (e) {
                results.push({ suite: s.name, name: t.name, ok: false, error: e.message });
            }
        }
    }
    return results;
}
