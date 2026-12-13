// Arte PROVISÓRIA gerada por código, em tons de cinza, para câmera lateral.
// Serve só para testar estrutura e jogabilidade. Para trocar por arte definitiva, carregue no
// PreloadScene um arquivo com a MESMA chave (ex.: 'gen', 'parede'): o resto do código não muda.
// Personagens: quadros de 96x192, virados para a DIREITA (o jogo espelha para a esquerda).

export const FRAME_W = 96;
export const FRAME_H = 192;

export function rng (seed) {
    // Gerador pseudoaleatório determinístico: a arte sai igual em toda execução.
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

export function canvas (scene, key, w, h, draw) {
    if (scene.textures.exists(key)) { return scene.textures.get(key); }
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    draw(ctx, w, h);
    tex.refresh();
    return tex;
}

export function grey (v, a = 1) { return `rgba(${v},${v},${v},${a})`; }

export function ellipse (ctx, x, y, rx, ry, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
}

export function limb (ctx, x1, y1, x2, y2, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
}

// ---------------------------------------------------------------- Personagens
// spec: { kind: 'woman' | 'man', blouse, skirt, coat, hair, apron, bun, shortHair, belly, mustache, glasses, lantern }
// pose: { phase (0..2π), stride, bob, crouch, arm: 'swing' | 'type' | 'raise' | 'lantern' | 'still', armPhase }
function drawPerson (ctx, ox, spec, pose) {
    const cx = ox + 48;
    const foot = 186;
    const crouch = Boolean(pose.crouch);
    const drop = crouch ? 70 : 0;            // quanto o corpo desce ao agachar
    const bob = (pose.bob || 0) + drop;
    const s = Math.sin(pose.phase || 0);
    const stride = pose.stride || 0;
    const rim = grey(225, 0.85);              // luz de recorte (lado direito), típica do noir

    ellipse(ctx, cx, foot + 2, crouch ? 30 : 24, 4, grey(0, 0.55)); // sombra no chão

    const waistY = 92 + bob;
    const shoulderY = 52 + bob;
    const headY = 32 + bob;

    if (spec.kind === 'woman') {
        const fx1 = cx + s * stride;
        const fx2 = cx - s * stride;
        ellipse(ctx, fx2 + 4, foot - 2, 8, 4, grey(6));
        ellipse(ctx, fx1 + 4, foot - 2, 8, 4, grey(10));
        // saia longa (agachada, vira um monte de tecido)
        const hemY = crouch ? foot - 4 : foot - 8;
        const sway = s * stride * 0.35;
        const hemHalf = crouch ? 34 : 26;
        ctx.fillStyle = spec.skirt;
        ctx.beginPath();
        ctx.moveTo(cx - 13, waistY);
        ctx.lineTo(cx + 13, waistY);
        ctx.quadraticCurveTo(cx + 18 + sway, (waistY + hemY) / 2, cx + hemHalf + sway, hemY);
        ctx.lineTo(cx - hemHalf + sway, hemY);
        ctx.quadraticCurveTo(cx - 18 + sway, (waistY + hemY) / 2, cx - 13, waistY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = grey(0, 0.35);
        ctx.lineWidth = 2;
        for (const k of [ -0.4, 0.1, 0.55 ]) {
            ctx.beginPath();
            ctx.moveTo(cx + k * 20, waistY + 8);
            ctx.lineTo(cx + k * hemHalf * 1.6 + sway, hemY - 2);
            ctx.stroke();
        }
        if (spec.apron) { // avental de faxineira
            ctx.fillStyle = grey(150);
            ctx.beginPath();
            ctx.moveTo(cx - 4, waistY + 2);
            ctx.lineTo(cx + 15, waistY + 2);
            ctx.lineTo(cx + 18 + sway, hemY - 18);
            ctx.lineTo(cx + 2 + sway, hemY - 14);
            ctx.closePath();
            ctx.fill();
        }
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + 13, waistY);
        ctx.quadraticCurveTo(cx + 18 + sway, (waistY + hemY) / 2, cx + hemHalf + sway, hemY);
        ctx.stroke();
        ctx.fillStyle = spec.blouse;
        ctx.beginPath();
        ctx.moveTo(cx - 12, shoulderY);
        ctx.lineTo(cx + 11, shoulderY);
        ctx.lineTo(cx + 9, waistY);
        ctx.lineTo(cx - 11, waistY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = grey(10);
        ctx.fillRect(cx - 12, waistY - 4, 23, 5); // cinto
    } else {
        const legTop = waistY + 6;
        const k1x = cx + s * stride * 0.6; const k2x = cx - s * stride * 0.6;
        const f1x = cx + s * stride; const f2x = cx - s * stride;
        const kneeY = crouch ? foot - 30 : (legTop + foot) / 2;
        limb(ctx, cx - 3, legTop, k2x - 2, kneeY, 13, grey(14));
        limb(ctx, k2x - 2, kneeY, f2x - 2, foot - 6, 11, grey(14));
        limb(ctx, cx + 3, legTop, k1x + 2, kneeY, 13, grey(22));
        limb(ctx, k1x + 2, kneeY, f1x + 2, foot - 6, 11, grey(22));
        ellipse(ctx, f2x + 4, foot - 3, 10, 5, grey(4));
        ellipse(ctx, f1x + 6, foot - 3, 10, 5, grey(6));
        const belly = spec.belly || 0;
        ctx.fillStyle = spec.coat;
        ctx.beginPath();
        ctx.moveTo(cx - 15, shoulderY);
        ctx.lineTo(cx + 13, shoulderY);
        ctx.quadraticCurveTo(cx + 18 + belly, waistY - 10, cx + 14 + belly * 0.6, waistY + 14);
        ctx.lineTo(cx - 15, waistY + 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = grey(95); // colete
        ctx.beginPath();
        ctx.moveTo(cx + 6, shoulderY + 4);
        ctx.lineTo(cx + 13, shoulderY + 4);
        ctx.quadraticCurveTo(cx + 17 + belly, waistY - 10, cx + 12 + belly * 0.6, waistY + 8);
        ctx.lineTo(cx + 6, waistY + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = grey(225);
        ctx.fillRect(cx + 7, shoulderY - 2, 6, 10); // colarinho
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + 13, shoulderY);
        ctx.quadraticCurveTo(cx + 18 + belly, waistY - 10, cx + 14 + belly * 0.6, waistY + 14);
        ctx.stroke();
    }

    // braço da frente
    const arm = pose.arm || 'swing';
    const shX = cx + 2; const shY = shoulderY + 6;
    let hx; let hy;
    if (arm === 'type') {
        hx = cx + 30; hy = shoulderY + 34 + Math.sin(pose.armPhase || 0) * 3;
    } else if (arm === 'raise') {
        hx = cx + 26; hy = shoulderY - 6;
    } else if (arm === 'lantern') {
        hx = cx + 24; hy = shoulderY + 30;
    } else if (arm === 'still') {
        hx = cx + 4; hy = shoulderY + 44;
    } else {
        hx = cx - s * stride * 0.9; hy = shoulderY + 44;
    }
    const sleeve = spec.kind === 'woman' ? spec.blouse : spec.coat;
    limb(ctx, shX, shY, (shX + hx) / 2, (shY + hy) / 2 + 4, 10, sleeve);
    limb(ctx, (shX + hx) / 2, (shY + hy) / 2 + 4, hx, hy, 8, sleeve);
    ellipse(ctx, hx, hy, 4.5, 4.5, grey(200));
    if (arm === 'lantern' && spec.lantern) { // lampião da ronda
        limb(ctx, hx, hy + 2, hx, hy + 10, 2, grey(30));
        ctx.fillStyle = grey(25);
        ctx.fillRect(hx - 8, hy + 10, 16, 4);
        ctx.fillRect(hx - 8, hy + 32, 16, 4);
        ctx.fillStyle = grey(250);
        ctx.fillRect(hx - 6, hy + 14, 12, 18);
        ctx.fillStyle = grey(255, 0.25);
        ctx.beginPath(); ctx.arc(hx, hy + 23, 16, 0, Math.PI * 2); ctx.fill();
    }

    // cabeça de perfil
    ctx.fillStyle = grey(190);
    ctx.fillRect(cx - 3, headY + 12, 7, 10);
    ellipse(ctx, cx + 1, headY, 13, 15, grey(205));
    ctx.fillStyle = grey(205);
    ctx.beginPath(); ctx.moveTo(cx + 12, headY - 3); ctx.lineTo(cx + 17, headY + 4); ctx.lineTo(cx + 12, headY + 5); ctx.fill();
    ctx.fillStyle = grey(25);
    ctx.fillRect(cx + 6, headY - 3, 3, 3);
    ctx.fillStyle = grey(0, 0.35); // metade do rosto na sombra
    ctx.beginPath(); ctx.ellipse(cx - 4, headY + 1, 9, 14, 0, 0, Math.PI * 2); ctx.fill();

    if (spec.kind === 'woman') {
        ctx.fillStyle = spec.hair;
        ctx.beginPath();
        ctx.ellipse(cx - 1, headY - 7, 14, 10, -0.2, Math.PI * 0.95, Math.PI * 2.1);
        ctx.fill();
        if (spec.bun) { ellipse(ctx, cx - 13, headY - 6, 8, 8, spec.hair); }
        if (spec.shortHair) { ctx.fillRect(cx - 13, headY - 6, 8, 18); }
    } else {
        ctx.fillStyle = spec.hair;
        ctx.fillRect(cx - 12, headY - 4, 8, 12);
        if (spec.mustache) { ctx.fillStyle = grey(30); ctx.fillRect(cx + 7, headY + 6, 10, 4); }
        if (spec.glasses) {
            ctx.strokeStyle = grey(240); ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(cx + 9, headY - 2, 4, 0, Math.PI * 2); ctx.stroke();
        }
    }
    // Chapéus (capítulo 1): boné de operário, chapéu-coco, cartola, chapéu de senhora
    const hatC = spec.hatColor || grey(14);
    if (spec.hat === 'cap') {
        ctx.fillStyle = hatC;
        ctx.beginPath(); ctx.ellipse(cx, headY - 10, 15, 8, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(cx + 6, headY - 11, 16, 4);
    } else if (spec.hat === 'bowler') {
        ctx.fillStyle = hatC;
        ctx.beginPath(); ctx.ellipse(cx, headY - 11, 12, 11, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(cx - 18, headY - 12, 36, 4);
    } else if (spec.hat === 'top') {
        ctx.fillStyle = hatC;
        ctx.fillRect(cx - 11, headY - 38, 22, 28);
        ctx.fillRect(cx - 18, headY - 12, 36, 4);
        ctx.fillStyle = grey(200, 0.25); ctx.fillRect(cx + 8, headY - 36, 2, 24);
    } else if (spec.hat === 'lady') {
        ctx.fillStyle = hatC;
        ctx.beginPath(); ctx.ellipse(cx - 1, headY - 13, 22, 5, -0.08, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx - 2, headY - 18, 11, 8, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = grey(220); ctx.fillRect(cx - 12, headY - 18, 6, 3);
    }
}

export function sheet (scene, key, spec, frames) {
    const tex = canvas(scene, key, FRAME_W * frames.length, FRAME_H, (ctx) => {
        frames.forEach(([ , pose ], i) => drawPerson(ctx, i * FRAME_W, spec, pose));
    });
    frames.forEach(([ name ], i) => {
        if (!tex.has(name)) { tex.add(name, 0, i * FRAME_W, 0, FRAME_W, FRAME_H); }
    });
}

export const cycle = (prefix, n, extra) => Array.from({ length: n }, (_, i) => [ `${prefix}-${i}`, { phase: (i / n) * Math.PI * 2, ...extra(i) } ]);

function characterSheets (scene) {
    const ANNE = { kind: 'woman', blouse: '#bdbdbd', skirt: '#3a3a3a', hair: '#5a5a5a', shortHair: true };
    const CHEFE = { kind: 'man', coat: '#161616', hair: '#3c3c3c', belly: 9, mustache: true, glasses: true, lantern: true };

    // A Geneviève usa a arte desenhada (assets/images/genevieve, carregada na PreloadScene).
    sheet(scene, 'anne', ANNE, [
        [ 'idle-0', { arm: 'still' } ], [ 'idle-1', { arm: 'still', bob: 1 } ],
        [ 'talk-0', { arm: 'raise' } ], [ 'talk-1', { arm: 'still' } ]
    ]);
    sheet(scene, 'chefe', CHEFE, [
        [ 'idle-0', { arm: 'lantern' } ], [ 'idle-1', { arm: 'lantern', bob: 1 } ],
        ...cycle('walk', 8, (i) => ({ stride: 11, bob: (i % 4 === 0) ? 1 : -1, arm: 'lantern' }))
    ]);
}

// ---------------------------------------------------------------- Cenário
function sceneryTextures (scene) {
    // Cidade distante vista pelas janelas (camada de fundo, com parallax)
    canvas(scene, 'cidade', 512, 520, (ctx, w, h) => {
        const r = rng(21);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, grey(40)); g.addColorStop(1, grey(85));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(30); // cúpula distante, para dar escala de Londres
        ctx.beginPath(); ctx.arc(330, h - 300, 46, Math.PI, 0); ctx.fill();
        ctx.fillRect(284, h - 300, 92, 300);
        let x = 0;
        while (x < w) {
            const bw = 40 + Math.floor(r() * 60);
            const bh = 120 + Math.floor(r() * 200);
            ctx.fillStyle = grey(14 + Math.floor(r() * 16));
            ctx.fillRect(x, h - bh, Math.min(bw, w - x), bh);
            if (r() < 0.5) { ctx.fillRect(x + bw * 0.6, h - bh - 30, 8, 30); } // chaminé
            for (let wy = h - bh + 14; wy < h - 10; wy += 22) {
                for (let wx = x + 6; wx < x + bw - 8; wx += 14) {
                    if (r() < 0.16) { ctx.fillStyle = grey(200 + Math.floor(r() * 40)); ctx.fillRect(wx, wy, 6, 9); }
                }
            }
            ctx.fillStyle = grey(14);
            x += bw;
        }
    });
    // Riscos de chuva que se repetem (rolados para baixo no update)
    canvas(scene, 'chuva', 256, 256, (ctx, w, h) => {
        const r = rng(9);
        ctx.strokeStyle = grey(255, 0.32);
        ctx.lineWidth = 1;
        for (let i = 0; i < 140; i++) {
            const x = r() * w; const y = r() * h; const len = 10 + r() * 18;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + len); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - 3, y - h + len); ctx.stroke();
        }
    });
    // Parede da redação: papel listrado em cima, lambri de madeira embaixo
    canvas(scene, 'parede', 256, 640, (ctx, w, h) => {
        const r = rng(4);
        ctx.fillStyle = grey(62); ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 32) { ctx.fillStyle = grey(54); ctx.fillRect(x, 0, 14, 470); }
        for (let i = 0; i < 500; i++) { ctx.fillStyle = grey(30, 0.12); ctx.fillRect(r() * w, r() * 470, 2, 2); }
        ctx.fillStyle = grey(30); ctx.fillRect(0, 462, w, 10);
        ctx.fillStyle = grey(38); ctx.fillRect(0, 472, w, h - 472);
        for (let x = 6; x < w; x += 64) {
            ctx.strokeStyle = grey(24); ctx.lineWidth = 3; ctx.strokeRect(x, 490, 52, 120);
            ctx.strokeStyle = grey(70, 0.6); ctx.lineWidth = 1; ctx.strokeRect(x + 3, 493, 46, 114);
        }
        ctx.fillStyle = grey(16); ctx.fillRect(0, h - 18, w, 18);
    });
    // Moldura de janela (vidro transparente; a cidade aparece por trás)
    canvas(scene, 'janela', 240, 340, (ctx, w, h) => {
        ctx.fillStyle = grey(20);
        ctx.fillRect(0, 0, w, 14); ctx.fillRect(0, h - 22, w, 22); ctx.fillRect(0, 0, 12, h); ctx.fillRect(w - 12, 0, 12, h);
        ctx.fillRect(w / 2 - 5, 0, 10, h); ctx.fillRect(0, h * 0.45, w, 9);
        ctx.fillStyle = grey(120); ctx.fillRect(0, h - 22, w, 4);
        ctx.strokeStyle = grey(230, 0.1); ctx.lineWidth = 18;
        ctx.beginPath(); ctx.moveTo(30, h * 0.4); ctx.lineTo(90, 20); ctx.stroke();
    });
    // Assoalho visto de lado
    canvas(scene, 'piso', 256, 80, (ctx, w, h) => {
        const r = rng(13);
        for (let y = 0; y < h; y += 10) {
            ctx.fillStyle = grey(44 + Math.floor(r() * 12) + y / 4); ctx.fillRect(0, y, w, 10);
            ctx.fillStyle = grey(22); ctx.fillRect(0, y + 9, w, 1);
            ctx.fillRect(Math.floor(r() * w), y, 1, 10);
        }
        ctx.fillStyle = grey(230, 0.06); ctx.fillRect(0, 0, w, 3);
    });
    // Silhuetas do primeiro plano (passam na frente da câmera mais rápido: profundidade)
    canvas(scene, 'primeiro_plano', 900, 260, (ctx) => {
        ctx.fillStyle = grey(0);
        ctx.fillRect(60, 120, 18, 140); ctx.fillRect(40, 120, 70, 14); // encosto de cadeira
        ctx.beginPath(); ctx.arc(520, 260, 120, Math.PI, 0); ctx.fill();
        ctx.fillRect(700, 40, 26, 220); ctx.fillRect(660, 40, 110, 18); // cabide
    });
}

// ---------------------------------------------------------------- Objetos
function propTextures (scene) {
    canvas(scene, 'porta', 130, 280, (ctx, w, h) => {
        ctx.fillStyle = grey(24); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(10); ctx.fillRect(12, 18, w - 24, h - 18);
        ctx.strokeStyle = grey(40); ctx.lineWidth = 3; ctx.strokeRect(24, 34, w - 48, 90); ctx.strokeRect(24, 144, w - 48, 120);
        ctx.fillStyle = grey(170); ctx.fillRect(w - 34, 150, 8, 6);
        ctx.fillStyle = grey(200); ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center'; ctx.fillText('ESCADA', w / 2, 14);
    });
    canvas(scene, 'porta_chefe', 140, 290, (ctx, w, h) => {
        ctx.fillStyle = grey(24); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = grey(14); ctx.fillRect(12, 14, w - 24, h - 14);
        ctx.fillStyle = grey(185); ctx.fillRect(26, 30, w - 52, 110); // vidro fosco aceso
        ctx.fillStyle = grey(40); ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
        ctx.fillText('CHEFE DE', w / 2, 74); ctx.fillText('REDAÇÃO', w / 2, 92);
        ctx.fillStyle = grey(170); ctx.fillRect(w - 34, 160, 8, 6);
    });
    canvas(scene, 'carrinho', 160, 170, (ctx) => {
        ctx.fillStyle = grey(28); ctx.fillRect(10, 60, 130, 80);
        ctx.fillStyle = grey(18); ctx.fillRect(10, 136, 130, 8);
        ellipse(ctx, 30, 158, 11, 11, grey(8)); ellipse(ctx, 120, 158, 11, 11, grey(8));
        ctx.fillStyle = grey(60); ctx.fillRect(22, 30, 48, 34); // balde
        ctx.fillStyle = grey(150); ctx.fillRect(22, 30, 48, 4);
        limb(ctx, 110, 0, 104, 120, 5, grey(70)); // esfregão
    });
    canvas(scene, 'caderno_obj', 26, 18, (ctx) => {
        ctx.fillStyle = grey(210); ctx.fillRect(0, 0, 26, 18);
        ctx.fillStyle = grey(30); ctx.fillRect(0, 0, 4, 18); ctx.fillRect(8, 6, 14, 1); ctx.fillRect(8, 10, 12, 1);
    });
    canvas(scene, 'cortina', 90, 420, (ctx, w, h) => {
        ctx.fillStyle = grey(16); ctx.fillRect(0, 0, w, 12);
        for (let x = 6; x < w; x += 16) {
            const g = ctx.createLinearGradient(x, 0, x + 16, 0);
            g.addColorStop(0, grey(18)); g.addColorStop(0.5, grey(46)); g.addColorStop(1, grey(18));
            ctx.fillStyle = g; ctx.fillRect(x, 12, 16, h - 12);
        }
    });
    // Mesa vista de frente, com painel: cobre quem estiver agachado atrás
    canvas(scene, 'mesa_frente', 240, 150, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(10, h - 6, w - 20, 6);
        ctx.fillStyle = grey(34); ctx.fillRect(0, 22, w, 14);
        ctx.fillStyle = grey(22); ctx.fillRect(8, 36, w - 16, h - 40);
        ctx.strokeStyle = grey(44); ctx.lineWidth = 2; ctx.strokeRect(20, 48, w - 40, h - 64);
        ctx.fillStyle = grey(200); ctx.fillRect(40, 10, 50, 12);
        ctx.fillStyle = grey(12); ctx.fillRect(150, 2, 46, 20);
        ctx.fillStyle = grey(220, 0.7); ctx.fillRect(160, 0, 26, 4);
    });
    // Mesa da Anne (encostada na parede, com luminária e máquina de escrever)
    canvas(scene, 'mesa_anne', 260, 260, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(10, h - 6, w - 20, 6);
        ctx.fillStyle = grey(36); ctx.fillRect(0, 120, w, 14);
        ctx.fillStyle = grey(24); ctx.fillRect(8, 134, 60, h - 140); ctx.fillRect(w - 68, 134, 60, h - 140);
        ctx.fillStyle = grey(42); for (let y = 146; y < h - 20; y += 34) { ctx.fillRect(16, y, 44, 24); ctx.fillRect(w - 60, y, 44, 24); }
        ctx.fillStyle = grey(10); ctx.fillRect(100, 84, 80, 36); ctx.fillRect(92, 76, 96, 10);
        ctx.fillStyle = grey(230); ctx.fillRect(118, 52, 44, 30);
        ctx.fillStyle = grey(70); for (let i = 0; i < 6; i++) { ctx.fillRect(122, 58 + i * 4, 30 - (i % 2) * 8, 1); }
        ctx.fillStyle = grey(14); ctx.fillRect(214, 40, 6, 80); ctx.fillRect(204, 116, 26, 6);
        ctx.beginPath(); ctx.moveTo(196, 50); ctx.lineTo(236, 50); ctx.lineTo(226, 26); ctx.lineTo(206, 26); ctx.fill();
        ctx.fillStyle = grey(255); ctx.fillRect(200, 50, 32, 3);
        ctx.fillStyle = grey(170); ctx.fillRect(20, 96, 56, 24);
        ctx.fillStyle = grey(110); for (let y = 100; y < 120; y += 4) { ctx.fillRect(20, y, 56, 1); }
    });
    canvas(scene, 'arquivo', 120, 230, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.5); ctx.fillRect(4, h - 6, w - 8, 6);
        ctx.fillStyle = grey(30); ctx.fillRect(0, 0, w, h - 4);
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = grey(40); ctx.fillRect(8, 10 + i * 54, w - 16, 46);
            ctx.fillStyle = grey(170); ctx.fillRect(w / 2 - 12, 28 + i * 54, 24, 5);
            ctx.fillStyle = grey(210); ctx.fillRect(w / 2 - 14, 16 + i * 54, 28, 8);
        }
        ctx.strokeStyle = grey(225, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w - 1, 0); ctx.lineTo(w - 1, h - 4); ctx.stroke();
    });
    canvas(scene, 'relogio', 90, 300, (ctx, w, h) => {
        ctx.fillStyle = grey(20); ctx.fillRect(14, 0, w - 28, h);
        ellipse(ctx, w / 2, 50, 30, 30, grey(200));
        ctx.strokeStyle = grey(20); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(w / 2, 50); ctx.lineTo(w / 2 - 2, 28); ctx.moveTo(w / 2, 50); ctx.lineTo(w / 2 + 3, 26); ctx.stroke();
        ctx.fillStyle = grey(8); ctx.fillRect(26, 100, w - 52, 170);
    });
    canvas(scene, 'pendulo', 24, 130, (ctx) => {
        limb(ctx, 12, 0, 12, 112, 2, grey(150)); ellipse(ctx, 12, 118, 10, 10, grey(170));
    });
    canvas(scene, 'prensa', 320, 380, (ctx, w, h) => {
        ctx.fillStyle = grey(0, 0.6); ctx.fillRect(0, h - 8, w, 8);
        ctx.fillStyle = grey(18); ctx.fillRect(10, 120, w - 20, h - 128);
        ctx.fillStyle = grey(26); ctx.fillRect(40, 40, w - 80, 90);
        for (const [ x, y, r ] of [ [ 90, 210, 60 ], [ 230, 210, 60 ], [ 160, 300, 40 ] ]) {
            ctx.strokeStyle = grey(50); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = grey(190, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 5, -1.2, -0.3); ctx.stroke();
        }
        ctx.fillStyle = grey(210); ctx.fillRect(60, 132, 200, 6);
    });
}

// ---------------------------------------------------------------- Interface e efeitos
function uiTextures (scene) {
    canvas(scene, 'prompt', 32, 32, (ctx) => {
        ctx.fillStyle = grey(245); ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = grey(10); ctx.fillRect(14, 7, 4, 12); ctx.fillRect(14, 22, 4, 4);
    });
    canvas(scene, 'olho', 56, 32, (ctx) => {
        ctx.fillStyle = grey(240);
        ctx.beginPath(); ctx.moveTo(2, 16); ctx.quadraticCurveTo(28, -6, 54, 16); ctx.quadraticCurveTo(28, 38, 2, 16); ctx.fill();
        ellipse(ctx, 28, 16, 9, 9, grey(10)); ellipse(ctx, 31, 13, 3, 3, grey(240));
    });
    canvas(scene, 'grain', 256, 256, (ctx, w, h) => {
        const r = rng(3);
        const img = ctx.createImageData(w, h);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = r() * 255;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    });
    canvas(scene, 'raindrop', 2, 18, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 18);
        g.addColorStop(0, grey(255, 0)); g.addColorStop(1, grey(255, 0.9));
        ctx.fillStyle = g; ctx.fillRect(0, 0, 2, 18);
    });
    canvas(scene, 'splash', 6, 3, (ctx) => { ctx.fillStyle = grey(230, 0.8); ctx.fillRect(0, 1, 6, 1); ctx.fillRect(2, 0, 2, 1); });
    // Facho do lampião do chefe (cone que some na ponta)
    canvas(scene, 'facho', 420, 220, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, grey(255, 0.30)); g.addColorStop(1, grey(255, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, h / 2 - 8); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(0, h / 2 + 8); ctx.closePath(); ctx.fill();
    });
}

export function createPlaceholderTextures (scene) {
    characterSheets(scene);
    sceneryTextures(scene);
    propTextures(scene);
    uiTextures(scene);
}

export function createAnimations (scene) {
    const make = (key, name, count, frameRate, repeat = -1) => {
        const animKey = `${key}-${name}`;
        if (scene.anims.exists(animKey)) { return; }
        scene.anims.create({
            key: animKey,
            frames: Array.from({ length: count }, (_, i) => ({ key, frame: `${name}-${i}` })),
            frameRate,
            repeat
        });
    };
    make('anne', 'idle', 2, 2);
    make('anne', 'talk', 2, 3);
    make('chefe', 'idle', 2, 2);
    make('chefe', 'walk', 8, 8);
}
