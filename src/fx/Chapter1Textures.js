// Arte PROVISÓRIA do restante do Capítulo 1 (cenas 2 a 6), gerada por código em tons de cinza.
// Mesmo esquema da TextureFactory: para trocar pela arte definitiva, carregue um arquivo com a
// MESMA chave na PreloadScene.
import { rng, canvas, grey, ellipse, limb, sheet, cycle } from './TextureFactory.js';

// ---------------------------------------------------------------- Personagens
// Quadros 96x192 virados para a direita: idle-0/1, talk-0/1, walk-0..7, run-0..7.
const PEOPLE = {
    aleksander: { kind: 'man', coat: '#3a3a3a', hair: '#161616', hat: 'cap', hatColor: '#262626' },
    edmund: { kind: 'man', coat: '#1c1c1c', hair: '#2e2e2e' },
    beatrice: { kind: 'woman', blouse: '#cfcfcf', skirt: '#262626', hair: '#3a3a3a', bun: true, hat: 'lady', hatColor: '#181818' },
    mordomo: { kind: 'man', coat: '#0e0e0e', hair: '#9a9a9a', mustache: true },
    ladrao: { kind: 'man', coat: '#4a4a4a', hair: '#1c1c1c', hat: 'cap', hatColor: '#333333' },
    jornaleiro: { kind: 'man', coat: '#555555', hair: '#202020', hat: 'cap', hatColor: '#2a2a2a' },
    passante: { kind: 'man', coat: '#181818', hair: '#2a2a2a', hat: 'bowler' },
    operario: { kind: 'man', coat: '#3c3c3c', hair: '#202020', hat: 'cap', hatColor: '#1c1c1c', mustache: true },
    vizinha: { kind: 'woman', blouse: '#5a5a5a', skirt: '#1e1e1e', hair: '#b0b0b0', bun: true, apron: true },
    vizinho: { kind: 'man', coat: '#4a4a4a', hair: '#c0c0c0', hat: 'cap', hatColor: '#2e2e2e' },
    florista: { kind: 'woman', blouse: '#7a7a7a', skirt: '#2a2a2a', hair: '#3a3a3a', bun: true, apron: true, hat: 'lady', hatColor: '#444444' },
    fiscal: { kind: 'man', coat: '#141414', hair: '#2a2a2a', hat: 'cap', hatColor: '#0c0c0c', mustache: true },
    informante: { kind: 'man', coat: '#2a2a2a', hair: '#8a8a8a', hat: 'bowler', mustache: true },
    tipografo: { kind: 'man', coat: '#6a6a6a', hair: '#bdbdbd', hat: 'cap', hatColor: '#3a3a3a', mustache: true },
    guarda: { kind: 'man', coat: '#101010', hair: '#3a3a3a', hat: 'bowler', hatColor: '#0a0a0a', mustache: true },
    cozinheira: { kind: 'woman', blouse: '#8a8a8a', skirt: '#2c2c2c', hair: '#6a6a6a', bun: true, apron: true },
    vigia: { kind: 'man', coat: '#202020', hair: '#5a5a5a', hat: 'bowler', mustache: true },
    vendedora: { kind: 'woman', blouse: '#9a9a9a', skirt: '#303030', hair: '#222222', bun: true, apron: true }
};

function characters (scene) {
    for (const [ key, spec ] of Object.entries(PEOPLE)) {
        sheet(scene, key, spec, [
            [ 'idle-0', { arm: 'still' } ], [ 'idle-1', { arm: 'still', bob: 1 } ],
            [ 'talk-0', { arm: 'raise' } ], [ 'talk-1', { arm: 'still' } ],
            ...cycle('walk', 8, (i) => ({ stride: 12, bob: (i % 4 === 0) ? 1 : -1 })),
            ...cycle('run', 8, (i) => ({ stride: 20, bob: (i % 4 === 0) ? 2 : -2 }))
        ]);
    }
}

export function createChapter1Animations (scene) {
    for (const key of Object.keys(PEOPLE)) {
        const make = (name, count, frameRate) => {
            const k = `${key}-${name}`;
            if (scene.anims.exists(k)) { return; }
            scene.anims.create({ key: k, frames: Array.from({ length: count }, (_, i) => ({ key, frame: `${name}-${i}` })), frameRate, repeat: -1 });
        };
        make('idle', 2, 2); make('talk', 2, 3); make('walk', 8, 10); make('run', 8, 15);
    }
}

// ---------------------------------------------------------------- Céus e fachadas
function backdrops (scene) {
    // Céu de Manchester: chaminés de fábrica e fumaça
    canvas(scene, 'cidade_fabricas', 512, 520, (ctx, w, h) => {
        const r = rng(77);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, grey(36)); g.addColorStop(1, grey(92));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 7; i++) { // fumaça
            ctx.fillStyle = grey(120, 0.08);
            ellipse(ctx, r() * w, 120 + r() * 160, 80 + r() * 60, 30 + r() * 20, grey(130, 0.1));
        }
        let x = 0;
        while (x < w) {
            const bw = 60 + Math.floor(r() * 70);
            const bh = 90 + Math.floor(r() * 140);
            ctx.fillStyle = grey(16 + Math.floor(r() * 12));
            ctx.fillRect(x, h - bh, bw, bh);
            if (r() < 0.6) { ctx.fillRect(x + bw * 0.3, h - bh - 140, 14, 140); } // chaminé alta
            for (let wy = h - bh + 16; wy < h - 10; wy += 26) {
                for (let wx = x + 8; wx < x + bw - 10; wx += 18) {
                    if (r() < 0.12) { ctx.fillStyle = grey(190 + Math.floor(r() * 40)); ctx.fillRect(wx, wy, 8, 10); }
                }
            }
            x += bw;
        }
    });

    // Fachadas para ruas laterais (640 de altura, como as paredes internas)
    const facade = (key, seed, { brick, win, shop, door }) => canvas(scene, key, 512, 640, (ctx, w, h) => {
        const r = rng(seed);
        ctx.fillStyle = grey(brick); ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 12) { // tijolos
            const off = (y / 12) % 2 ? 0 : 16;
            for (let x = -off; x < w; x += 32) {
                ctx.fillStyle = grey(brick - 6 + Math.floor(r() * 12)); ctx.fillRect(x + 1, y + 1, 30, 10);
            }
        }
        ctx.fillStyle = grey(brick - 22); ctx.fillRect(0, 250, w, 10); ctx.fillRect(0, 0, w, 16);
        for (const wx of [ 40, 190, 340 ]) { // janelas de cima
            const lit = r() < 0.45;
            ctx.fillStyle = grey(12); ctx.fillRect(wx, 60, 110, 150);
            ctx.fillStyle = lit ? grey(win) : grey(26); ctx.fillRect(wx + 8, 68, 94, 134);
            ctx.fillStyle = grey(12); ctx.fillRect(wx + 52, 68, 6, 134); ctx.fillRect(wx + 8, 130, 94, 5);
            ctx.fillStyle = grey(brick + 30); ctx.fillRect(wx - 6, 210, 122, 8);
        }
        if (shop) { // vitrine de loja no térreo
            ctx.fillStyle = grey(10); ctx.fillRect(30, 300, 300, 310);
            ctx.fillStyle = grey(70); ctx.fillRect(40, 340, 280, 200);
            ctx.fillStyle = grey(210, 0.18); ctx.fillRect(40, 340, 280, 200);
            ctx.fillStyle = grey(18); ctx.fillRect(30, 286, 310, 40);
            ctx.fillStyle = grey(200); ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center'; ctx.fillText(shop, 185, 314);
        }
        if (door) {
            ctx.fillStyle = grey(10); ctx.fillRect(380, 380, 100, 230);
            ctx.fillStyle = grey(30); ctx.fillRect(390, 392, 80, 210);
            ctx.fillStyle = grey(170); ctx.fillRect(455, 500, 7, 7);
        }
        ctx.fillStyle = grey(12); ctx.fillRect(0, h - 20, w, 20);
    });
    facade('fachada_londres', 31, { brick: 52, win: 205, shop: 'TIPOGRAFIA', door: true });
    facade('fachada_salford', 32, { brick: 46, win: 180, shop: null, door: true });
    facade('fachada_fabrica', 33, { brick: 40, win: 120, shop: null, door: false });
    facade('fachada_mansao', 34, { brick: 74, win: 215, shop: null, door: false });

    // Muro de beco, com canos e escada de incêndio
    canvas(scene, 'muro_beco', 512, 640, (ctx, w, h) => {
        const r = rng(35);
        ctx.fillStyle = grey(34); ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 12) {
            const off = (y / 12) % 2 ? 0 : 16;
            for (let x = -off; x < w; x += 32) { ctx.fillStyle = grey(28 + Math.floor(r() * 12)); ctx.fillRect(x + 1, y + 1, 30, 10); }
        }
        ctx.fillStyle = grey(16); ctx.fillRect(120, 0, 10, h); ctx.fillRect(120, 300, 200, 8);
        ctx.strokeStyle = grey(20); ctx.lineWidth = 4;
        for (let y = 80; y < 420; y += 28) { ctx.beginPath(); ctx.moveTo(330, y); ctx.lineTo(440, y); ctx.stroke(); }
        ctx.strokeRect(330, 60, 110, 380);
        ctx.fillStyle = grey(200, 0.5); ctx.fillRect(250, 120, 40, 50); // janelinha acesa
        ctx.fillStyle = grey(10); ctx.fillRect(0, h - 20, w, 20);
    });

    // Telhados ao longe: o alto da fachada fica aberto para o céu de fumaça
    canvas(scene, 'telhados_fundo', 512, 640, (ctx, w, h) => {
        const r = rng(53);
        let x = -20;
        while (x < w) {
            const bw = 90 + Math.floor(r() * 90); const top = 260 + Math.floor(r() * 120);
            ctx.fillStyle = grey(20 + Math.floor(r() * 12));
            ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, top + 40); ctx.lineTo(x + bw / 2, top); ctx.lineTo(x + bw, top + 40); ctx.lineTo(x + bw, h); ctx.fill();
            if (r() < 0.7) { ctx.fillRect(x + bw * 0.6, top - 50, 22, 70); ctx.fillStyle = grey(110, 0.12); ellipse(ctx, x + bw * 0.6 + 11, top - 80, 30, 18, grey(120, 0.12)); }
            if (r() < 0.4) { ctx.fillStyle = grey(200, 0.5); ctx.fillRect(x + 20, top + 70, 12, 16); }
            x += bw - 10;
        }
        ctx.fillStyle = grey(14); ctx.fillRect(0, h - 40, w, 40);
    });
    canvas(scene, 'telhas', 256, 80, (ctx, w, h) => {
        const r = rng(54);
        ctx.fillStyle = grey(30); ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 16) { for (let x = (y / 16) % 2 ? 0 : 16; x < w; x += 32) { ctx.fillStyle = grey(26 + Math.floor(r() * 20)); ctx.beginPath(); ctx.arc(x + 16, y + 16, 15, Math.PI, 0); ctx.fill(); } }
        ctx.fillStyle = grey(14); ctx.fillRect(0, 0, w, 4);
    });

    // Paredes internas
    canvas(scene, 'parede_vagao', 256, 640, (ctx, w, h) => {
        ctx.fillStyle = grey(40); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(28); for (let x = 0; x < w; x += 32) { ctx.fillRect(x, 0, 3, h); }   // tábuas
        ctx.fillStyle = grey(18); ctx.fillRect(0, 0, w, 60);                                    // teto curvo
        ctx.fillStyle = grey(70); ctx.fillRect(0, 200, w, 8);                                   // bagageiro
        ctx.fillStyle = grey(24); ctx.fillRect(0, 470, w, h - 470);
        ctx.fillStyle = grey(14); ctx.fillRect(0, h - 18, w, 18);
    });
    canvas(scene, 'parede_estacao', 256, 640, (ctx, w, h) => {
        ctx.fillStyle = grey(48); ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = grey(20); ctx.lineWidth = 10; // arco de ferro
        ctx.beginPath(); ctx.arc(w / 2, 330, 120, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = grey(20); ctx.fillRect(4, 0, 12, 470); ctx.fillRect(w - 16, 0, 12, 470);
        ctx.fillStyle = grey(150, 0.25); ctx.fillRect(20, 60, w - 40, 260); // vidraça clara do teto
        ctx.fillStyle = grey(30); for (let x = 20; x < w - 20; x += 36) { ctx.fillRect(x, 60, 4, 260); }
        ctx.fillStyle = grey(34); ctx.fillRect(0, 470, w, h - 470);
        ctx.fillStyle = grey(16); ctx.fillRect(0, h - 18, w, 18);
    });
    canvas(scene, 'parede_casa', 256, 640, (ctx, w, h) => {
        const r = rng(36);
        ctx.fillStyle = grey(70); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) { ctx.fillStyle = grey(90, 0.35); ctx.fillRect(r() * w, r() * 460, 10 + r() * 20, 2); } // papel gasto
        for (let i = 0; i < 6; i++) { ctx.fillStyle = grey(40, 0.4); ellipse(ctx, r() * w, r() * 300, 20 + r() * 30, 10 + r() * 30, grey(40, 0.25)); } // manchas de umidade
        ctx.fillStyle = grey(30); ctx.fillRect(0, 470, w, h - 470);
        ctx.fillStyle = grey(16); ctx.fillRect(0, h - 18, w, 18);
    });
    canvas(scene, 'parede_mansao', 256, 640, (ctx, w, h) => {
        ctx.fillStyle = grey(58); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(66); // damasco
        for (let y = 20; y < 440; y += 60) {
            for (let x = (y / 60) % 2 ? 0 : 32; x < w; x += 64) {
                ctx.beginPath(); ctx.ellipse(x, y, 10, 18, 0, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.fillStyle = grey(26); ctx.fillRect(0, 440, w, 14);
        ctx.fillStyle = grey(40); ctx.fillRect(0, 454, w, h - 454);
        for (let x = 10; x < w; x += 84) { ctx.strokeStyle = grey(70, 0.7); ctx.lineWidth = 2; ctx.strokeRect(x, 480, 70, 130); }
        ctx.fillStyle = grey(16); ctx.fillRect(0, h - 18, w, 18);
    });

    canvas(scene, 'calcada', 256, 80, (ctx, w, h) => {
        const r = rng(37);
        ctx.fillStyle = grey(40); ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 14) {
            for (let x = (y / 14) % 2 ? 0 : 12; x < w; x += 24) {
                ctx.fillStyle = grey(34 + Math.floor(r() * 24)); ctx.fillRect(x + 1, y + 1, 22, 12);
            }
        }
        ctx.fillStyle = grey(220, 0.12); ctx.fillRect(0, 0, w, 3); // brilho de chão molhado
    });
}

// ---------------------------------------------------------------- Objetos de cenário
function props (scene) {
    // Envelope caído no chão (carta lacrada)
    canvas(scene, 'envelope', 34, 22, (ctx, w, h) => {
        ctx.fillStyle = grey(225); ctx.fillRect(1, 1, w - 2, h - 2);
        ctx.strokeStyle = grey(90); ctx.lineWidth = 1.5; ctx.strokeRect(1, 1, w - 2, h - 2);
        ctx.beginPath(); ctx.moveTo(1, 1); ctx.lineTo(w / 2, h / 2); ctx.lineTo(w - 1, 1); ctx.stroke();
        ellipse(ctx, w / 2, h / 2, 4, 4, grey(20));
    });
    canvas(scene, 'lampiao', 60, 440, (ctx, w, h) => {
        ctx.fillStyle = grey(14); ctx.fillRect(26, 50, 8, h - 50); ctx.fillRect(16, h - 20, 28, 20);
        ctx.fillStyle = grey(18); ctx.fillRect(14, 10, 32, 8); ctx.fillRect(18, 48, 24, 6);
        ctx.fillStyle = grey(250); ctx.fillRect(18, 18, 24, 30);
        ctx.fillStyle = grey(255, 0.18); ctx.beginPath(); ctx.arc(30, 32, 28, 0, Math.PI * 2); ctx.fill();
    });
    canvas(scene, 'placa_rua', 200, 300, (ctx) => {
        ctx.fillStyle = grey(14); ctx.fillRect(96, 40, 8, 260);
        ctx.fillStyle = grey(20); ctx.fillRect(0, 0, 200, 46);
        ctx.fillStyle = grey(210); ctx.fillRect(6, 6, 188, 34);
        ctx.fillStyle = grey(20); ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center'; ctx.fillText('FLEET STREET', 100, 30);
    });
    canvas(scene, 'porta_jornal', 140, 300, (ctx, w, h) => {
        ctx.fillStyle = grey(20); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(12); ctx.fillRect(12, 40, w - 24, h - 40);
        ctx.fillStyle = grey(190); ctx.fillRect(26, 56, w - 52, 70);
        ctx.fillStyle = grey(200); ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center'; ctx.fillText('JORNAL', w / 2, 28);
    });
    canvas(scene, 'porta_pub', 160, 320, (ctx, w, h) => {
        ctx.fillStyle = grey(18); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(34); ctx.fillRect(14, 70, w - 28, h - 70);
        ctx.fillStyle = grey(150, 0.7); ctx.fillRect(30, 90, w - 60, 80);   // vidro iluminado
        ctx.fillStyle = grey(60); ctx.fillRect(w / 2 - 2, 90, 4, 80);
        ctx.fillStyle = grey(210); ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillText('THE IRON LAMB', w / 2, 40);
        ctx.fillStyle = grey(200); ctx.beginPath(); ctx.arc(w - 34, h - 110, 5, 0, Math.PI * 2); ctx.fill();
    });
    canvas(scene, 'vao_porta', 150, 320, (ctx, w, h) => {
        ctx.fillStyle = grey(26); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(6); ctx.fillRect(18, 30, w - 36, h - 30);   // vão escuro para se esconder
        ctx.fillStyle = grey(40); ctx.fillRect(0, h - 14, w, 14);       // degrau
    });
    canvas(scene, 'bau', 200, 130, (ctx, w, h) => {
        ctx.fillStyle = grey(34); ctx.fillRect(0, 30, w, h - 30);
        ctx.fillStyle = grey(46); ctx.beginPath(); ctx.moveTo(0, 34); ctx.quadraticCurveTo(w / 2, -6, w, 34); ctx.fill();
        ctx.fillStyle = grey(18); ctx.fillRect(0, 50, w, 8); ctx.fillRect(30, 30, 10, h - 30); ctx.fillRect(w - 40, 30, 10, h - 30);
        ctx.fillStyle = grey(150); ctx.fillRect(w / 2 - 12, 56, 24, 30); ctx.fillStyle = grey(20); ctx.fillRect(w / 2 - 3, 66, 6, 12);
    });
    canvas(scene, 'violetas', 40, 30, (ctx) => {
        ctx.fillStyle = grey(60); ctx.fillRect(17, 14, 6, 16);
        for (const [ x, y ] of [ [ 12, 10 ], [ 20, 6 ], [ 28, 10 ], [ 16, 16 ], [ 25, 15 ] ]) { ellipse(ctx, x, y, 6, 6, grey(110)); ellipse(ctx, x, y, 2, 2, grey(220)); }
    });
    canvas(scene, 'banco_vagao', 300, 170, (ctx, w, h) => {
        ctx.fillStyle = grey(30); ctx.fillRect(0, 0, w, 110);          // encosto alto de madeira
        ctx.fillStyle = grey(20); for (let x = 10; x < w; x += 40) { ctx.fillRect(x, 6, 4, 100); }
        ctx.fillStyle = grey(44); ctx.fillRect(0, 100, w, 22);
        ctx.fillStyle = grey(16); ctx.fillRect(12, 122, 12, h - 122); ctx.fillRect(w - 24, 122, 12, h - 122);
        ellipse(ctx, 80, -6, 22, 26, grey(24)); ellipse(ctx, 210, -2, 20, 24, grey(30)); // cabeças dormindo
    });
    canvas(scene, 'balcao', 520, 200, (ctx, w, h) => {
        ctx.fillStyle = grey(22); ctx.fillRect(0, 30, w, h - 30);
        ctx.fillStyle = grey(52); ctx.fillRect(0, 20, w, 18);
        ctx.fillStyle = grey(14); for (let x = 30; x < w; x += 90) { ctx.fillRect(x, 50, 8, h - 60); }
        ctx.fillStyle = grey(170, 0.8); ctx.fillRect(80, 0, 16, 22); ctx.fillRect(300, 4, 14, 18); // copos
    });
    canvas(scene, 'carruagem', 320, 270, (ctx) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(10, 262, 300, 8);
        ctx.fillStyle = grey(12); ctx.fillRect(70, 50, 190, 150); ctx.fillRect(60, 40, 210, 14);
        ctx.fillStyle = grey(40); ctx.fillRect(90, 70, 60, 60);
        ctx.fillStyle = grey(180, 0.35); ctx.fillRect(94, 74, 52, 52);
        ctx.strokeStyle = grey(200, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(205, 140, 18, 0, Math.PI * 2); ctx.stroke(); // brasão
        for (const x of [ 100, 240 ]) {
            ctx.strokeStyle = grey(20); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, 225, 40, 0, Math.PI * 2); ctx.stroke();
            ctx.lineWidth = 2; for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(x, 225); ctx.lineTo(x + Math.cos(a) * 40, 225 + Math.sin(a) * 40); ctx.stroke(); }
        }
        limb(ctx, 260, 180, 318, 200, 4, grey(20));
    });
    canvas(scene, 'bilheteria', 220, 320, (ctx, w, h) => {
        ctx.fillStyle = grey(22); ctx.fillRect(0, 60, w, h - 60);
        ctx.fillStyle = grey(14); ctx.fillRect(0, 40, w, 24);
        ctx.fillStyle = grey(190, 0.6); ctx.fillRect(40, 110, w - 80, 90);
        ctx.fillStyle = grey(12); ctx.fillRect(w / 2 - 3, 110, 6, 90);
        ctx.fillStyle = grey(210); ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center'; ctx.fillText('BILHETES', w / 2, 58);
    });
    canvas(scene, 'banco_estacao', 240, 110, (ctx, w, h) => {
        ctx.fillStyle = grey(30); ctx.fillRect(0, 40, w, 12); ctx.fillRect(0, 10, w, 10);
        ctx.fillStyle = grey(14); ctx.fillRect(14, 52, 10, h - 52); ctx.fillRect(w - 24, 52, 10, h - 52); ctx.fillRect(14, 0, 8, 52); ctx.fillRect(w - 22, 0, 8, 52);
    });
    canvas(scene, 'vagao', 700, 340, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.6); ctx.fillRect(0, h - 8, w, 8);
        ctx.fillStyle = grey(20); ctx.fillRect(0, 40, w, 240);
        ctx.fillStyle = grey(30); ctx.beginPath(); ctx.moveTo(0, 40); ctx.quadraticCurveTo(w / 2, -10, w, 40); ctx.fill();
        for (let x = 40; x < w - 60; x += 110) { ctx.fillStyle = grey(200, 0.55); ctx.fillRect(x, 80, 70, 70); }
        ctx.fillStyle = grey(8); ctx.fillRect(w / 2 - 40, 100, 80, 180); // porta aberta
        ctx.fillStyle = grey(10); for (const x of [ 80, 200, w - 200, w - 80 ]) { ellipse(ctx, x, h - 40, 34, 34, grey(10)); }
    });
    canvas(scene, 'banca_pao', 240, 240, (ctx, w, h) => {
        ctx.fillStyle = grey(26); ctx.fillRect(10, 120, w - 20, h - 120);
        ctx.fillStyle = grey(60); ctx.fillRect(0, 108, w, 16);
        for (let i = 0; i < 7; i++) { ellipse(ctx, 30 + i * 30, 100, 14, 9, grey(150 + (i % 3) * 15)); }
        ctx.fillStyle = grey(36); ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(w, 30); ctx.lineTo(w - 20, 0); ctx.lineTo(20, 0); ctx.fill(); // toldo
        ctx.fillStyle = grey(14); ctx.fillRect(8, 30, 8, 90); ctx.fillRect(w - 16, 30, 8, 90);
    });
    // Varal entre dois postes; no beco fica na altura da cabeça (agache para passar)
    // Telhados: chaminé de tijolo e claraboia (se pulam na perseguição)
    canvas(scene, 'chamine', 150, 170, (ctx, w, h) => {
        const r = rng(52);
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(0, h - 8, w, 8);
        ctx.fillStyle = grey(44); ctx.fillRect(20, 30, 110, h - 36);
        for (let y = 34; y < h - 8; y += 12) { for (let x = 20 + ((y / 12) % 2 ? 0 : 10); x < 128; x += 22) { ctx.fillStyle = grey(36 + Math.floor(r() * 14)); ctx.fillRect(x, y, 20, 10); } }
        ctx.fillStyle = grey(26); ctx.fillRect(12, 20, 126, 16);
        ctx.fillStyle = grey(18); ctx.fillRect(40, 0, 26, 22); ctx.fillRect(84, 4, 26, 18);
    });
    canvas(scene, 'claraboia', 190, 120, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(0, h - 8, w, 8);
        ctx.fillStyle = grey(22); ctx.beginPath(); ctx.moveTo(10, h - 8); ctx.lineTo(40, 20); ctx.lineTo(w - 40, 20); ctx.lineTo(w - 10, h - 8); ctx.fill();
        ctx.fillStyle = grey(190, 0.35); ctx.beginPath(); ctx.moveTo(26, h - 14); ctx.lineTo(48, 28); ctx.lineTo(w - 48, 28); ctx.lineTo(w - 26, h - 14); ctx.fill();
        ctx.strokeStyle = grey(16); ctx.lineWidth = 4; for (let x = 60; x < w - 40; x += 34) { ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, h - 12); ctx.stroke(); }
    });
    // Sebe aparada do jardim (esconde quem passa agachada)
    canvas(scene, 'sebe', 230, 150, (ctx, w, h) => {
        const r = rng(55);
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(0, h - 8, w, 8);
        ctx.fillStyle = grey(22); ctx.fillRect(6, 24, w - 12, h - 30);
        for (let i = 0; i < 160; i++) { ctx.fillStyle = grey(28 + Math.floor(r() * 30)); ellipse(ctx, 10 + r() * (w - 20), 24 + r() * (h - 40), 6 + r() * 6, 4 + r() * 4, grey(30 + Math.floor(r() * 30))); }
        ctx.fillStyle = grey(190, 0.25); ctx.fillRect(10, 22, w - 20, 4); // luz da lua no topo
    });
    canvas(scene, 'touca', 60, 40, (ctx, w, h) => {
        ellipse(ctx, w / 2, h / 2 + 4, 26, 14, grey(225));
        ctx.strokeStyle = grey(150); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(w / 2, h / 2 + 4, 20, Math.PI, 0); ctx.stroke();
    });
    canvas(scene, 'varal', 300, 420, (ctx, w) => {
        ctx.fillStyle = grey(14); ctx.fillRect(10, 0, 8, 420); ctx.fillRect(w - 18, 0, 8, 420);
        ctx.strokeStyle = grey(30); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, 150); ctx.quadraticCurveTo(w / 2, 175, w - 14, 150); ctx.stroke();
        const cloth = [ [ 50, 130 ], [ 110, 110 ], [ 170, 150 ], [ 230, 120 ] ];
        for (const [ x, c ] of cloth) { ctx.fillStyle = grey(c); ctx.fillRect(x - 20, 158, 40, 80); }
    });
    canvas(scene, 'caixotes', 170, 140, (ctx) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(0, 132, 170, 8);
        for (const [ x, y, s ] of [ [ 0, 60, 80 ], [ 80, 60, 80 ], [ 40, 0, 70 ] ]) {
            ctx.fillStyle = grey(44); ctx.fillRect(x, y, s, s);
            ctx.strokeStyle = grey(20); ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
            ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + s - 4, y + s - 4); ctx.stroke();
        }
    });
    canvas(scene, 'barris', 170, 130, (ctx) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(0, 122, 170, 8);
        for (const x of [ 0, 86 ]) {
            ctx.fillStyle = grey(36); ctx.fillRect(x, 10, 80, 116);
            ctx.fillStyle = grey(18); ctx.fillRect(x, 30, 80, 6); ctx.fillRect(x, 96, 80, 6);
            ctx.fillStyle = grey(200, 0.3); ctx.fillRect(x + 60, 14, 4, 108);
        }
    });
    canvas(scene, 'carroca', 280, 190, (ctx) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(0, 182, 280, 8);
        ctx.fillStyle = grey(34); ctx.fillRect(10, 60, 220, 70);
        ctx.fillStyle = grey(20); for (let x = 20; x < 230; x += 40) { ctx.fillRect(x, 60, 4, 70); }
        ctx.strokeStyle = grey(16); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(70, 150, 34, 0, Math.PI * 2); ctx.stroke();
        limb(ctx, 230, 100, 280, 120, 5, grey(20));
        for (let i = 0; i < 5; i++) { ellipse(ctx, 40 + i * 40, 56, 20, 12, grey(60)); } // sacos
    });
    canvas(scene, 'portao', 380, 430, (ctx, w, h) => {
        ctx.fillStyle = grey(30); ctx.fillRect(0, 60, 50, h - 60); ctx.fillRect(w - 50, 60, 50, h - 60);
        ctx.fillStyle = grey(40); ctx.fillRect(-4, 40, 58, 24); ctx.fillRect(w - 54, 40, 58, 24);
        ctx.strokeStyle = grey(12); ctx.lineWidth = 5;
        for (let x = 64; x < w - 60; x += 22) { ctx.beginPath(); ctx.moveTo(x, 110); ctx.lineTo(x, h - 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, 114); ctx.lineTo(x, 96); ctx.lineTo(x + 6, 114); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(50, 160); ctx.lineTo(w - 50, 160); ctx.moveTo(50, h - 60); ctx.lineTo(w - 50, h - 60); ctx.stroke();
        ctx.strokeStyle = grey(190, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(w / 2, 220, 26, 0, Math.PI * 2); ctx.stroke(); // brasão
    });
    canvas(scene, 'fabrica_portao', 300, 400, (ctx, w, h) => {
        ctx.fillStyle = grey(14); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(24); ctx.fillRect(20, 40, w - 40, h - 40);
        ctx.strokeStyle = grey(10); ctx.lineWidth = 3; for (let x = 30; x < w - 30; x += 24) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, h); ctx.stroke(); }
        ctx.fillStyle = grey(180); ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center'; ctx.fillText('FÁBRICA', w / 2, 28);
    });
    canvas(scene, 'poltrona', 160, 170, (ctx) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(4, 162, 152, 8);
        ctx.fillStyle = grey(40); ctx.fillRect(20, 10, 120, 100); ctx.fillRect(4, 80, 152, 60);
        ctx.fillStyle = grey(30); ctx.fillRect(4, 70, 26, 70); ctx.fillRect(130, 70, 26, 70);
        ctx.fillStyle = grey(14); ctx.fillRect(14, 140, 8, 24); ctx.fillRect(138, 140, 8, 24);
        ctx.fillStyle = grey(70); ctx.fillRect(50, 30, 40, 30); // remendo
    });
    canvas(scene, 'mesa_cha', 150, 120, (ctx) => {
        ctx.fillStyle = grey(30); ctx.fillRect(0, 50, 150, 10);
        ctx.fillStyle = grey(16); ctx.fillRect(10, 60, 8, 60); ctx.fillRect(132, 60, 8, 60);
        ctx.fillStyle = grey(200); ctx.fillRect(50, 30, 30, 20); ctx.fillRect(84, 38, 14, 12); // bule e xícara
        ctx.fillStyle = grey(240, 0.5); ctx.fillRect(56, 18, 2, 10); // vapor
    });
    canvas(scene, 'foto_parede', 90, 110, (ctx) => {
        ctx.fillStyle = grey(20); ctx.fillRect(0, 0, 90, 110);
        ctx.fillStyle = grey(140); ctx.fillRect(10, 10, 70, 90);
        ellipse(ctx, 32, 44, 10, 12, grey(60)); ellipse(ctx, 58, 46, 10, 12, grey(70));
        ctx.fillStyle = grey(50); ctx.fillRect(20, 58, 24, 40); ctx.fillRect(46, 60, 24, 38);
    });
    canvas(scene, 'calendario', 90, 120, (ctx, w, h) => {
        ctx.fillStyle = grey(215); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(30); ctx.fillRect(0, 0, w, 24);
        ctx.fillStyle = grey(225); ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center'; ctx.fillText('OUT 1905', w / 2, 17);
        ctx.fillStyle = grey(90);
        for (let r = 0; r < 5; r++) { for (let c = 0; c < 6; c++) { ctx.fillRect(8 + c * 13, 34 + r * 16, 7, 7); } }
        ctx.strokeStyle = grey(20); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(8 + 0 * 13 + 3, 34 + 1 * 16 + 3, 8, 0, Math.PI * 2); ctx.stroke();
    });
    canvas(scene, 'quadro_pistas', 230, 170, (ctx, w, h) => {
        ctx.fillStyle = grey(16); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(90); ctx.fillRect(8, 8, w - 16, h - 16);
        const cards = [ [ 30, 30 ], [ 130, 26 ], [ 60, 100 ], [ 160, 96 ] ];
        for (const [ x, y ] of cards) { ctx.fillStyle = grey(215); ctx.fillRect(x, y, 46, 36); ctx.fillStyle = grey(30); ellipse(ctx, x + 23, y + 3, 3, 3, grey(20)); }
    });
    canvas(scene, 'estante', 250, 400, (ctx, w, h) => {
        const r = rng(38);
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(4, h - 6, w - 8, 6);
        ctx.fillStyle = grey(22); ctx.fillRect(0, 0, w, h - 4);
        for (let y = 20; y < h - 40; y += 74) {
            ctx.fillStyle = grey(30); ctx.fillRect(8, y + 60, w - 16, 8);
            let x = 12;
            while (x < w - 20) {
                const bw = 8 + Math.floor(r() * 12); const bh = 40 + Math.floor(r() * 18);
                ctx.fillStyle = grey(40 + Math.floor(r() * 80)); ctx.fillRect(x, y + 60 - bh, bw, bh);
                x += bw + 1;
            }
        }
    });
    canvas(scene, 'escrivaninha', 250, 170, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(4, h - 6, w - 8, 6);
        ctx.fillStyle = grey(32); ctx.fillRect(0, 40, w, 14);
        ctx.fillStyle = grey(22); ctx.fillRect(10, 54, w - 20, 70);
        ctx.fillStyle = grey(40); ctx.fillRect(80, 66, 90, 40); // gaveta
        ctx.fillStyle = grey(190); ctx.fillRect(118, 80, 14, 10); // fechadura
        ctx.fillStyle = grey(16); ctx.fillRect(16, 124, 10, h - 128); ctx.fillRect(w - 26, 124, 10, h - 128);
        ctx.fillStyle = grey(210); ctx.fillRect(150, 26, 50, 14); // papéis
        ctx.fillStyle = grey(14); ctx.fillRect(40, 4, 6, 36); ctx.beginPath(); ctx.moveTo(26, 12); ctx.lineTo(60, 12); ctx.lineTo(52, 0); ctx.lineTo(34, 0); ctx.fill();
    });
    canvas(scene, 'cesto', 80, 80, (ctx) => {
        ctx.fillStyle = grey(30); ctx.beginPath(); ctx.moveTo(6, 10); ctx.lineTo(74, 10); ctx.lineTo(64, 80); ctx.lineTo(16, 80); ctx.fill();
        ctx.fillStyle = grey(220); ctx.fillRect(20, 0, 16, 14); ctx.fillRect(40, 4, 14, 12); // papéis rasgados
    });
    canvas(scene, 'quadro_familia', 320, 380, (ctx, w, h) => {
        ctx.fillStyle = grey(30); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(200, 0.5); ctx.fillRect(4, 4, w - 8, 6);
        ctx.fillStyle = grey(70); ctx.fillRect(18, 18, w - 36, h - 36);
        // família em silhueta (a pintura definitiva virá da arte)
        const fig = (x, y, s, c) => { ellipse(ctx, x, y, 14 * s, 17 * s, grey(c)); ctx.fillStyle = grey(c); ctx.fillRect(x - 22 * s, y + 16 * s, 44 * s, 140 * s); };
        fig(100, 120, 1.1, 30); fig(170, 110, 1.15, 24); fig(235, 150, 0.8, 36);
        ctx.fillStyle = grey(220, 0.12); ctx.fillRect(18, 18, w - 36, 60);
        ctx.fillStyle = grey(180); ctx.fillRect(w / 2 - 50, h - 30, 100, 14); // plaquinha
    });
    canvas(scene, 'lareira', 260, 260, (ctx, w, h) => {
        ctx.fillStyle = grey(52); ctx.fillRect(0, 20, w, h - 20); ctx.fillRect(-4, 0, w + 8, 24);
        ctx.fillStyle = grey(8); ctx.fillRect(50, 80, w - 100, h - 80);
        ctx.fillStyle = grey(230, 0.7); ellipse(ctx, w / 2, h - 30, 40, 16, grey(220, 0.5));
    });
}

// Neblina que se repete (camada da Weather)
function fog (scene) {
    canvas(scene, 'fog', 512, 512, (ctx, w, h) => {
        const r = rng(41);
        for (let i = 0; i < 26; i++) {
            const x = r() * w; const y = r() * h; const rad = 60 + r() * 120;
            const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
            g.addColorStop(0, grey(200, 0.22)); g.addColorStop(1, grey(200, 0));
            ctx.fillStyle = g;
            for (const dx of [ -w, 0, w ]) { for (const dy of [ -h, 0, h ]) { ctx.fillRect(x - rad + dx, y - rad + dy, rad * 2, rad * 2); } } // repete sem emenda
        }
    });
}

// ---------------------------------------------------------------- Close-ups em tela cheia (provisórios)
function closeups (scene) {
    const paper = (key, draw) => canvas(scene, key, 700, 460, (ctx, w, h) => {
        ctx.fillStyle = grey(205); ctx.fillRect(0, 0, w, h);
        const r = rng(key.length * 7);
        for (let i = 0; i < 1600; i++) { ctx.fillStyle = grey(150, 0.08); ctx.fillRect(r() * w, r() * h, 2, 2); }
        draw(ctx, w, h);
        ctx.strokeStyle = grey(60, 0.4); ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
    });
    paper('closeup_fotografia', (ctx, w, h) => {
        ctx.fillStyle = grey(120); ctx.fillRect(60, 40, w - 120, h - 80);
        ellipse(ctx, 270, 160, 40, 50, grey(50)); ellipse(ctx, 430, 170, 38, 48, grey(60));
        ctx.fillStyle = grey(45); ctx.fillRect(210, 210, 120, 200); ctx.fillStyle = grey(55); ctx.fillRect(375, 215, 112, 195);
        ctx.fillStyle = grey(30); ctx.font = 'italic 20px Georgia'; ctx.textAlign = 'center'; ctx.fillText('Pai e mãe, diante da fábrica', w / 2, h - 18);
    });
    paper('closeup_carta_lacrada', (ctx, w, h) => {
        ctx.fillStyle = grey(225); ctx.fillRect(120, 90, w - 240, h - 180);
        ctx.strokeStyle = grey(140); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(120, 90); ctx.lineTo(w / 2, h / 2); ctx.lineTo(w - 120, 90); ctx.stroke();
        ellipse(ctx, w / 2, h / 2, 34, 34, grey(30)); ctx.strokeStyle = grey(160); ctx.beginPath(); ctx.arc(w / 2, h / 2, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = grey(30); ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center'; ctx.fillText("D'Artois", w / 2, h / 2 + 70);
    });
    paper('closeup_documento', (ctx, w, h) => {
        ctx.fillStyle = grey(30); ctx.font = 'bold 26px Georgia'; ctx.textAlign = 'center'; ctx.fillText("D'ARTOIS", w / 2, 70);
        ctx.fillStyle = grey(80); for (let y = 110; y < h - 70; y += 22) { ctx.fillRect(80, y, w - 160 - (y % 3) * 30, 3); }
        ctx.fillStyle = grey(20); ctx.fillRect(200, 220, 260, 20); // trecho rasurado
        ellipse(ctx, w - 120, h - 70, 32, 32, grey(40));
    });
    paper('closeup_carta_aberta', (ctx, w, h) => {
        ctx.strokeStyle = grey(90); ctx.lineWidth = 2;
        for (const [ x1, y1, x2, y2 ] of [ [ 230, 0, 260, h ], [ 470, 0, 440, h ], [ 0, 230, w, 220 ] ]) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); } // marcas dos rasgos
        ctx.fillStyle = grey(60); for (let y = 70; y < h - 60; y += 24) { ctx.fillRect(70, y, w - 140 - (y % 4) * 20, 2); }
        ctx.fillStyle = grey(30); ctx.font = 'italic 22px Georgia'; ctx.textAlign = 'right'; ctx.fillText('— salão, diante do quadro', w - 70, h - 30);
    });
    paper('closeup_edicao', (ctx, w, h) => {
        ctx.fillStyle = grey(25); ctx.textAlign = 'center';
        ctx.font = 'bold 30px Georgia'; ctx.fillText('THE EVENING COURIER', w / 2, 56);
        ctx.font = '16px Georgia'; ctx.fillText('Londres, terça-feira, 13 de março de 1894', w / 2, 82);
        ctx.fillRect(60, 94, w - 120, 3);
        ctx.font = 'bold 24px Georgia'; ctx.fillText('MAIS DOIS MORTOS NA FÁBRICA DE ALÚMEN', w / 2, 132);
        ctx.font = 'italic 19px Georgia'; ctx.fillText("Os vapores de Ancoats, já denunciados, voltam a matar", w / 2, 162);
        ctx.font = '17px Georgia'; ctx.textAlign = 'left';
        const lines = [
            "Dois operários da fábrica de alúmen da família D'Artois,",
            'em Ancoats, morreram esta semana com os pulmões',
            'queimados. Vizinhos dizem que os vapores foram',
            'denunciados no ano passado. Os donos não responderam.'
        ];
        lines.forEach((l, i) => ctx.fillText(l, 90, 210 + i * 28));
        ctx.fillStyle = grey(80); for (let y = 340; y < h - 30; y += 18) { ctx.fillRect(90, y, w - 180 - (y % 3) * 40, 3); }
    });
    paper('closeup_cartas_pais', (ctx, w, h) => {
        ctx.save(); ctx.translate(200, 230); ctx.rotate(-0.08);
        ctx.fillStyle = grey(225); ctx.fillRect(-170, -170, 340, 330);
        ctx.fillStyle = grey(30); ctx.font = 'italic 17px Georgia'; ctx.textAlign = 'left';
        [ 'Salford, 2 de outubro de 1893', '', "Aos senhores D'Artois,", 'Os vapores da sala de alúmen', 'queimam o peito dos homens.', 'Pedimos ventilação, por Deus.', '', '        Henri Rousseau' ].forEach((l, i) => ctx.fillText(l, -150, -130 + i * 30));
        ctx.restore();
        ctx.save(); ctx.translate(520, 200); ctx.rotate(0.1);
        ctx.fillStyle = grey(200); ctx.fillRect(-120, -110, 240, 150);
        ctx.fillStyle = grey(40); ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillText('DEVOLVIDA AO REMETENTE', 0, -70);
        ctx.font = '14px Georgia'; ctx.fillText('(não aberta)', 0, -46);
        ctx.fillStyle = grey(70); ctx.fillRect(-90, -20, 180, 3); ctx.fillRect(-90, 0, 140, 3);
        ctx.restore();
        ctx.fillStyle = grey(60); ctx.font = 'italic 16px Georgia'; ctx.textAlign = 'center'; ctx.fillText('Bilhete do médico: "pulmões queimados por vapores"', 520, 360);
    });
    paper('closeup_registro', (ctx, w, h) => {
        ctx.fillStyle = grey(25); ctx.textAlign = 'center'; ctx.font = 'bold 24px Georgia'; ctx.fillText('LIVRO DE REGISTROS · SALA DE ALÚMEN', w / 2, 52);
        ctx.fillRect(50, 66, w - 100, 2); ctx.fillRect(170, 66, 2, h - 100);
        ctx.font = '17px Georgia'; ctx.textAlign = 'left';
        const rows = [
            [ 'Out. 1893', 'Carta de H. Rousseau (vapores). Devolver sem abrir.' ],
            [ 'Nov. 1893', 'Turnos dobrados. Ventilação adiada.' ],
            [ 'Jan. 1894', 'H. Rousseau dispensado: doença do peito.' ],
            [ 'Mar. 1894', 'Dois operários mortos. Sem inquérito.' ],
            [ 'Jun. 1894', 'M. Rousseau: falecida.' ]
        ];
        rows.forEach(([ d, t ], i) => { ctx.fillText(d, 60, 110 + i * 52); ctx.fillText(t, 186, 110 + i * 52); });
        ctx.font = 'italic 22px Georgia'; ctx.textAlign = 'right'; ctx.fillText("— D'A.", w - 60, h - 40);
    });
    paper('closeup_artigo', (ctx, w, h) => {
        ctx.fillStyle = grey(25); ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center'; ctx.fillText('(artigo sem assinatura)', w / 2, 60);
        ctx.fillStyle = grey(70); for (let y = 100; y < h - 40; y += 20) { ctx.fillRect(70, y, w - 140, 3); }
    });
    canvas(scene, 'closeup_quadro', 700, 460, (ctx, w, h) => {
        ctx.fillStyle = grey(24); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(80); ctx.fillRect(40, 30, w - 80, h - 60);
        const fig = (x, y, s, c) => { ellipse(ctx, x, y, 26 * s, 32 * s, grey(c)); ctx.fillStyle = grey(c); ctx.fillRect(x - 42 * s, y + 30 * s, 84 * s, 300 * s); };
        fig(240, 130, 1.1, 30); fig(370, 115, 1.15, 22); fig(480, 180, 0.8, 38);
        ctx.fillStyle = grey(230, 0.12); ctx.fillRect(40, 30, w - 80, 120);
        ctx.fillStyle = grey(200); ctx.font = 'italic 18px Georgia'; ctx.textAlign = 'center'; ctx.fillText('(pintura provisória: a arte definitiva virá do Henri)', w / 2, h - 10);
    });
}

export function createChapter1Textures (scene) {
    characters(scene);
    fog(scene);
    backdrops(scene);
    props(scene);
    closeups(scene);
}
