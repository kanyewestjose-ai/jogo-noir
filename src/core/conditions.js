// Condições compartilhadas por diálogos, missões e portas.
// Formatos aceitos:
//   { flag: 'nome' }        a flag está ligada
//   { flag: 'nome', min: n } a flag (número) vale pelo menos n
//   { notFlag: 'nome' }     a flag está desligada ou ausente
//   { item: 'id' }          o item está no inventário
//   { all: [ cond, ... ] }  todas verdadeiras
//   { any: [ cond, ... ] }  pelo menos uma verdadeira
//   undefined / null        sempre verdadeira
export function checkCondition (cond, state) {
    if (!cond) { return true; }
    if (cond.all) { return cond.all.every(c => checkCondition(c, state)); }
    if (cond.any) { return cond.any.some(c => checkCondition(c, state)); }
    if (cond.flag) { return cond.min !== undefined ? (Number(state.flags[cond.flag]) || 0) >= cond.min : Boolean(state.flags[cond.flag]); }
    if (cond.notFlag) { return !state.flags[cond.notFlag]; }
    if (cond.item) { return state.inventory.some(e => e.id === cond.item && e.qty > 0); }
    throw new Error('Condição desconhecida: ' + JSON.stringify(cond));
}
