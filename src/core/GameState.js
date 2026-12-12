// O estado salvável do jogo. Só dados simples (JSON): nada de objetos do Phaser aqui.
export const SAVE_VERSION = 1;

export function createNewState () {
    return {
        version: SAVE_VERSION,
        level: 'redacao',      // cenário atual
        spawn: 'inicio',       // ponto de entrada no cenário
        player: null,          // { x } quando salvo no meio do cenário
        flags: {},             // fatos da história: { falou_anne: true }
        inventory: [],         // [ { id, qty } ]
        quests: {},            // { cena1: { status: 'active' | 'done', completed: [ ids ] } }
        removed: {},           // objetos já coletados por cenário: { rua: [ 'bilhete' ] }
        playTimeMs: 0
    };
}
