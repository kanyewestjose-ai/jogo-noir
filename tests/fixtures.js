// Carrega os JSON de dados do jogo tanto no navegador quanto no Node.
export async function loadGameData () {
    const names = [ 'items', 'quests', 'dialogues' ];
    const out = {};
    for (const n of names) {
        const url = new URL(`../src/data/${n}.json`, import.meta.url);
        if (typeof window === 'undefined') {
            const { readFile } = await import('node:fs/promises');
            out[n] = JSON.parse(await readFile(url, 'utf8'));
        } else {
            out[n] = await (await fetch(url)).json();
        }
    }
    return out;
}
