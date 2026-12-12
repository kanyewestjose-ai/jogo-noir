// Mostra erros de JavaScript na própria tela. Essencial no Android, onde não há console aberto.
export function installErrorOverlay () {
    const show = (msg) => {
        let el = document.getElementById('error-overlay');
        if (!el) {
            el = document.createElement('div');
            el.id = 'error-overlay';
            el.title = 'Toque para fechar';
            el.addEventListener('click', () => el.remove());
            document.body.appendChild(el);
        }
        el.textContent += msg + '\n\n';
    };
    window.addEventListener('error', (e) => {
        show(`ERRO: ${e.message}\n${e.filename || ''}:${e.lineno || ''}:${e.colno || ''}`);
    });
    window.addEventListener('unhandledrejection', (e) => {
        show(`PROMISE REJEITADA: ${e.reason && (e.reason.stack || e.reason.message) || e.reason}`);
    });
}
