// Roda os testes de lógica no Node 18+: node tests/run-node.mjs
import { runAll } from './harness.js';
import { loadGameData } from './fixtures.js';
import { registerLogicTests } from './unit/logic.test.js';

registerLogicTests(await loadGameData());
const results = await runAll();
for (const r of results) {
    console.log(`${r.ok ? 'OK  ' : 'FALHOU'} ${r.suite} > ${r.name}${r.ok ? '' : ' :: ' + r.error}`);
}
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} testes passaram`);
process.exit(failed ? 1 : 0);
