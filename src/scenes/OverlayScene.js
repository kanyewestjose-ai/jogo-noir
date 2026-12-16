import Phaser from 'phaser';
import { COLORS, FONT } from '../config.js';

// Tela por cima do jogo (que fica pausado) para close-ups e desafios.
// Recebe { mode, texture?, title?, onDone }.
//   mode 'closeup'   imagem grande de um objeto; toque para fechar
//   mode 'pistas'    ligar cada pista ao lugar certo com um fio (3 pares)
//   mode 'fechadura' abrir a gaveta com o grampo: tocar quando o pino passa na marca (3 pinos)
//   mode 'carta'     arrastar 6 pedaços da carta rasgada até o lugar certo
//   mode 'cadeado'   girar 3 rodas de números até a combinação (data.code)
//   mode 'fatos'     marcar, entre as anotações (data.facts), só as verdadeiras
export class OverlayScene extends Phaser.Scene {
    constructor () { super('Overlay'); }

    init (data) {
        this.data_ = data;
        this.closed = false;
        this.solver = null;   // a cena é reaproveitada: limpa o desafio anterior
        this.debug = null;
    }

    create () {
        const { width, height } = this.scale;
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.black, 0.9).setInteractive();
        this.add.image(width / 2, height / 2, 'grain').setDisplaySize(width, height).setAlpha(0.05);
        const mode = this.data_.mode;
        if (mode === 'closeup') { this._closeup(); } else if (mode === 'pistas') { this._pistas(); } else if (mode === 'fechadura') { this._fechadura(); } else if (mode === 'carta') { this._carta(); } else if (mode === 'cadeado') { this._cadeado(); } else if (mode === 'fatos') { this._fatos(); } else { throw new Error('Overlay desconhecido: ' + mode); }
        this.cameras.main.fadeIn(250, 0, 0, 0);
    }

    // Fecha e devolve o controle ao jogo.
    finish () {
        if (this.closed) { return; }
        this.closed = true;
        this.time.delayedCall(0, () => this.data_.onDone?.());
    }

    // Desiste do desafio sem resolver: o jogo volta e nada muda.
    cancel () {
        if (this.closed) { return; }
        this.closed = true;
        this.time.delayedCall(0, () => this.data_.onDone?.(true));
    }

    _backButton () {
        const b = this.add.text(40, 40, '✕ Voltar', { fontFamily: FONT, fontSize: '28px', color: '#bdbdbd', backgroundColor: '#00000088', padding: { x: 14, y: 10 } }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
        b.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.cancel());
        return b;
    }

    // Só para testes automáticos (?debug=1): resolve o desafio aberto.
    solveForTest () { (this.solver ?? (() => this.finish()))(); }

    _title (text, y = 60) {
        return this.add.text(this.scale.width / 2, y, text, { fontFamily: FONT, fontSize: '36px', color: '#ffffff' }).setOrigin(0.5);
    }

    _hint (text) {
        return this.add.text(this.scale.width / 2, this.scale.height - 40, text, { fontFamily: FONT, fontSize: '22px', color: '#9a9a9a', fontStyle: 'italic' }).setOrigin(0.5);
    }

    // ---------------------------------------------------------------- close-up
    _closeup () {
        const { width, height } = this.scale;
        if (this.data_.title) { this._title(this.data_.title, 50); }
        const img = this.add.image(width / 2, height / 2 + 10, this.data_.texture);
        img.setScale(Math.min((width - 200) / img.width, (height - 180) / img.height));
        this.tweens.add({ targets: img, scale: img.scale * 1.03, duration: 4000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this._hint('Toque para fechar');
        this.time.delayedCall(350, () => {
            this.input.once(Phaser.Input.Events.POINTER_UP, () => this.finish());
            this.input.keyboard?.once('keydown', () => this.finish());
        });
    }

    // ---------------------------------------------------------------- ligar pistas
    _pistas () {
        const { width } = this.scale;
        this._title('Quadro de pistas');
        const hint = this._hint('Toque numa pista e depois no lugar a que ela leva.');
        // data.left / data.right: [{ id, text }]; cada pista da esquerda liga ao item da direita de mesmo id.
        const left = this.data_.left ?? [
            { id: 'carta', text: 'Carta lacrada\n(lacre com brasão)' },
            { id: 'recorte', text: 'Recorte de jornal\n(notícia antiga)' },
            { id: 'foto', text: 'Fotografia dos pais\n(o portão atrás deles)' }
        ];
        const right = this.data_.right ?? [
            { id: 'foto', text: 'Fábrica de Ancoats' },
            { id: 'carta', text: "Família D'Artois" },
            { id: 'recorte', text: 'Victoria Park, Manchester' }
        ];
        const many = left.length > 3;
        const cardH = many ? 84 : 110;
        const step = many ? 98 : 160;
        const top = many ? 150 : 200;
        const card = (x, y, text) => {
            const bg = this.add.rectangle(x, y, 380, cardH, 0xd8d8d8).setStrokeStyle(3, 0x222222).setInteractive({ useHandCursor: true });
            this.add.text(x, y, text, { fontFamily: FONT, fontSize: many ? '20px' : '24px', color: '#111111', align: 'center', wordWrap: { width: 350 } }).setOrigin(0.5);
            this.add.circle(x, y - cardH / 2 + 7, 7, 0x1a1a1a);  // tachinha
            return bg;
        };
        const thread = this.add.graphics().setDepth(5);
        const links = [];
        let picked = null;
        const lx = width / 2 - 300;
        const rx = width / 2 + 300;
        const lCards = left.map((c, i) => ({ ...c, x: lx, y: top + i * step, bg: card(lx, top + i * step, c.text) }));
        const rCards = right.map((c, i) => ({ ...c, x: rx, y: top + i * step, bg: card(rx, top + i * step, c.text) }));
        const draw = () => {
            thread.clear();
            thread.lineStyle(4, 0xffffff, 1);
            for (const [ a, b ] of links) { thread.lineBetween(a.x + 190, a.y, b.x - 190, b.y); }
        };
        const done = () => {
            hint.setText(this.data_.doneText ?? 'Tudo ligado: Ancoats primeiro, depois Victoria Park.');
            this.time.delayedCall(1300, () => this.finish());
        };
        for (const c of lCards) {
            c.bg.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
                if (links.some(([ a ]) => a === c)) { return; }
                for (const o of lCards) { o.bg.setStrokeStyle(3, 0x222222); }
                picked = c;
                c.bg.setStrokeStyle(6, 0xffffff);
            });
        }
        for (const c of rCards) {
            c.bg.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
                if (!picked || links.some(([ , b ]) => b === c)) { return; }
                if (picked.id === c.id) {
                    links.push([ picked, c ]);
                    picked.bg.setStrokeStyle(3, 0x222222);
                    picked = null;
                    draw();
                    if (links.length === left.length) { done(); }
                } else {
                    hint.setText('Não... isso não leva até lá. Tente outra ligação.');
                    this.cameras.main.shake(120, 0.004);
                }
            });
        }
        this.debug = { lCards, rCards };
        this.solver = () => { for (const c of lCards) { links.push([ c, rCards.find(r => r.id === c.id) ]); } draw(); this.finish(); };
    }

    // ---------------------------------------------------------------- fechadura (grampo)
    _fechadura () {
        const { width, height } = this.scale;
        this._title(this.data_.title ?? 'A gaveta trancada');
        const hint = this._hint('Toque (ou AGIR) quando o pino passar pela marca clara.');
        const pins = this.data_.pins ?? 3;
        let current = 0;
        const barW = 520;
        const x0 = width / 2 - barW / 2;
        // Fechadura desenhada: corpo de latão e três pinos
        this.add.rectangle(width / 2, height / 2 - 70, 600, 220, 0x2a2a2a).setStrokeStyle(4, 0x9a9a9a);
        const pinImgs = [];
        for (let i = 0; i < pins; i++) {
            const gap = Math.min(160, 480 / Math.max(1, pins - 1));
            pinImgs.push(this.add.rectangle(width / 2 - gap * (pins - 1) / 2 + i * gap, height / 2 - 70, 40, 120, 0x6a6a6a).setStrokeStyle(2, 0x111111));
        }
        const zoneW = 90;
        const zone = this.add.rectangle(0, height / 2 + 120, zoneW, 40, 0xe8e8e8, 0.85).setOrigin(0, 0.5);
        this.add.rectangle(width / 2, height / 2 + 120, barW, 40).setStrokeStyle(3, 0xd8d8d8);
        const marker = this.add.rectangle(x0, height / 2 + 120, 10, 64, 0xffffff);
        const placeZone = () => { zone.x = x0 + Phaser.Math.Between(40, barW - zoneW - 40); };
        placeZone();
        let dir = 1;
        let speed = 340;
        let locked = false;
        const tick = (t, dt) => {
            if (locked) { return; }
            marker.x += dir * speed * dt / 1000;
            if (marker.x > x0 + barW) { marker.x = x0 + barW; dir = -1; }
            if (marker.x < x0) { marker.x = x0; dir = 1; }
        };
        this.events.on(Phaser.Scenes.Events.UPDATE, tick);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, tick));
        const press = () => {
            if (locked || this.closed) { return; }
            if (marker.x >= zone.x && marker.x <= zone.x + zoneW) {
                pinImgs[current].setFillStyle(0xe0e0e0).y -= 30;
                current++;
                speed += 60;
                if (current >= pins) {
                    locked = true;
                    hint.setText(this.data_.openText ?? 'Clique. A gaveta abriu.');
                    this.time.delayedCall(1000, () => this.finish());
                    return;
                }
                hint.setText(`Pino ${current} de ${pins} no lugar.`);
                placeZone();
            } else {
                hint.setText('O grampo escorregou. Tente de novo.');
                this.cameras.main.shake(100, 0.003);
            }
        };
        this.time.delayedCall(300, () => {
            this.input.on(Phaser.Input.Events.POINTER_DOWN, press);
            this.input.keyboard?.on('keydown-SPACE', press);
            this.input.keyboard?.on('keydown-E', press);
            this.input.keyboard?.on('keydown-ENTER', press);
        });
        this.debug = { marker, zone, zoneW };
        this.solver = () => { locked = true; this.finish(); };
    }

    // ---------------------------------------------------------------- carta rasgada
    _carta () {
        const { width, height } = this.scale;
        this._title('A carta rasgada', 44);
        const hint = this._hint('Arraste cada pedaço até o lugar dele.');
        const key = 'closeup_carta_aberta';
        const tex = this.textures.get(key);
        const src = tex.getSourceImage();
        const cols = 2;
        const rows = 3;
        const pw = src.width / cols;
        const ph = src.height / rows;
        const scale = 0.85;
        const boardW = src.width * scale;
        const boardH = src.height * scale;
        const bx = width / 2 - boardW / 2 + 160;     // tabuleiro à direita; pedaços soltos à esquerda
        const by = height / 2 - boardH / 2 + 20;
        this.add.rectangle(bx + boardW / 2, by + boardH / 2, boardW, boardH, 0x111111).setStrokeStyle(2, 0x5a5a5a);
        let placed = 0;
        const pieces = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const name = `peca-${r}-${c}`;
                if (!tex.has(name)) { tex.add(name, 0, c * pw, r * ph, pw, ph); }
                const tx = bx + (c + 0.5) * pw * scale;
                const ty = by + (r + 0.5) * ph * scale;
                this.add.rectangle(tx, ty, pw * scale - 6, ph * scale - 6).setStrokeStyle(2, 0x3a3a3a);
                const i = r * cols + c;
                const sx = 90 + (i % 2) * 150 + Phaser.Math.Between(-10, 10);
                const sy = 150 + Math.floor(i / 2) * 170 + Phaser.Math.Between(-10, 10);
                const img = this.add.image(sx, sy, key, name).setScale(scale * 0.55).setAngle(Phaser.Math.Between(-14, 14)).setInteractive({ draggable: true, useHandCursor: true });
                img.setData({ tx, ty, done: false });
                pieces.push(img);
            }
        }
        const snap = (img) => {
            img.setData('done', true).disableInteractive();
            this.tweens.add({ targets: img, x: img.getData('tx'), y: img.getData('ty'), angle: 0, scale, duration: 160 });
            placed++;
            if (placed === pieces.length) {
                hint.setText('A carta está inteira de novo.');
                this.time.delayedCall(1100, () => this.finish());
            }
        };
        this.input.on(Phaser.Input.Events.DRAG_START, (p, img) => { this.children.bringToTop(img); img.setScale(scale).setAngle(0); });
        this.input.on(Phaser.Input.Events.DRAG, (p, img, x, y) => { img.setPosition(x, y); });
        this.input.on(Phaser.Input.Events.DRAG_END, (p, img) => {
            if (Phaser.Math.Distance.Between(img.x, img.y, img.getData('tx'), img.getData('ty')) < 60) { snap(img); } else { img.setScale(scale * 0.55); }
        });
        this.debug = { pieces };
        this.solver = () => { for (const img of pieces) { if (!img.getData('done')) { snap(img); } } };
    }

    // ---------------------------------------------------------------- cadeado de números
    _cadeado () {
        const { width, height } = this.scale;
        const code = this.data_.code ?? [ 0, 0, 0 ];
        this._title('O cadeado do porão');
        const hint = this._hint('Toque nas setas para girar cada roda. Depois, em Abrir.');
        const digits = code.map(() => 0);
        const cy = height / 2 - 20;
        this.add.rectangle(width / 2, cy, 520, 300, 0x2a2a2a).setStrokeStyle(4, 0x9a9a9a);
        this.add.arc(width / 2, cy - 190, 90, 180, 360, false).setStrokeStyle(14, 0x8a8a8a);  // alça
        const texts = [];
        const arrow = (x, y, label, fn) => {
            const b = this.add.rectangle(x, y, 120, 64, 0x4a4a4a).setStrokeStyle(2, 0xbdbdbd).setInteractive({ useHandCursor: true });
            this.add.text(x, y, label, { fontFamily: FONT, fontSize: '34px', color: '#ffffff' }).setOrigin(0.5);
            b.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, fn);
            return b;
        };
        code.forEach((_, i) => {
            const x = width / 2 + (i - (code.length - 1) / 2) * 150;
            this.add.rectangle(x, cy, 110, 110, 0xd8d8d8).setStrokeStyle(3, 0x111111);
            texts.push(this.add.text(x, cy, '0', { fontFamily: FONT, fontSize: '64px', color: '#111111' }).setOrigin(0.5));
            const turn = (d) => { if (this.closed) { return; } digits[i] = (digits[i] + d + 10) % 10; texts[i].setText(String(digits[i])); };
            arrow(x, cy - 100, '▲', () => turn(1));
            arrow(x, cy + 100, '▼', () => turn(-1));
        });
        let opened = false;
        const open = () => {
            if (opened || this.closed) { return; }
            if (digits.every((d, i) => d === code[i])) {
                opened = true;
                hint.setText('Clique. O cadeado cedeu.');
                this.time.delayedCall(900, () => this.finish());
            } else {
                hint.setText('Não abriu. Talvez eu tenha errado um número.');
                this.cameras.main.shake(100, 0.003);
            }
        };
        const btn = this.add.rectangle(width / 2, height - 110, 240, 70, 0xe8e8e8).setStrokeStyle(3, 0x111111).setInteractive({ useHandCursor: true });
        this.add.text(width / 2, height - 110, 'Abrir', { fontFamily: FONT, fontSize: '34px', color: '#111111' }).setOrigin(0.5);
        btn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, open);
        this._backButton();
        this.debug = { digits, texts };
        this.solver = () => { code.forEach((d, i) => { digits[i] = d; texts[i].setText(String(d)); }); open(); this.time.delayedCall(0, () => this.finish()); };
    }

    // ---------------------------------------------------------------- escolher os fatos do artigo
    _fatos () {
        const { width } = this.scale;
        const facts = this.data_.facts ?? [];
        const need = facts.filter(f => f.true).length;
        const D = this.data_;
        this._title(D.title ?? 'O que vai no artigo?', 50);
        const hint = this._hint(D.hint ?? `Marque só os ${need} fatos que eu posso provar.`);
        const picked = new Set();
        const cards = facts.map((f, i) => {
            const x = width / 2 + (i % 2 === 0 ? -300 : 300);
            const y = 160 + Math.floor(i / 2) * 140;
            const bg = this.add.rectangle(x, y, 560, 110, 0xd8d8d8).setStrokeStyle(3, 0x222222).setInteractive({ useHandCursor: true });
            this.add.text(x, y, f.text, { fontFamily: FONT, fontSize: '23px', color: '#111111', align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5);
            bg.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
                if (this.closed) { return; }
                if (picked.has(i)) { picked.delete(i); bg.setFillStyle(0xd8d8d8).setStrokeStyle(3, 0x222222); } else { picked.add(i); bg.setFillStyle(0xffffff).setStrokeStyle(6, 0x000000); }
            });
            return bg;
        });
        let ok = false;
        const check = () => {
            if (ok || this.closed) { return; }
            const right = picked.size === need && [ ...picked ].every(i => facts[i].true);
            if (right) {
                ok = true;
                hint.setText(D.okText ?? 'Só o que eu posso provar. Agora, a máquina.');
                this.time.delayedCall(1000, () => this.finish());
            } else if (picked.size !== need) {
                hint.setText(`Escolha exatamente ${need}.`);
            } else {
                hint.setText(D.wrongText ?? 'Um desses eu não posso provar. A edição de 1894 diz o quê, mesmo?');
                this.cameras.main.shake(100, 0.003);
            }
        };
        const btn = this.add.rectangle(width / 2, 590, 260, 64, 0xe8e8e8).setStrokeStyle(3, 0x111111).setInteractive({ useHandCursor: true });
        this.add.text(width / 2, 590, D.button ?? 'Escrever', { fontFamily: FONT, fontSize: '32px', color: '#111111' }).setOrigin(0.5);
        btn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, check);
        this._backButton();
        this.debug = { cards, picked };
        this.solver = () => { picked.clear(); facts.forEach((f, i) => { if (f.true) { picked.add(i); } }); check(); this.time.delayedCall(0, () => this.finish()); };
    }
}
