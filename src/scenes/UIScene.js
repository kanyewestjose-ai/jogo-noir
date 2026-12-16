import Phaser from 'phaser';
import { COLORS, FONT, FORCE_TOUCH, DEBUG } from '../config.js';
import { TouchControls } from '../input/TouchControls.js';

// Interface por cima do jogo: objetivo, avisos, diálogo, inventário, botões e controles de toque.
// É a única dona das teclas de ação, para que um toque nunca seja lido duas vezes.
export class UIScene extends Phaser.Scene {
    constructor () { super('UI'); }

    create () {
        const { width, height } = this.scale;
        this.session = this.registry.get('session');
        this.inputState = this.registry.get('input');
        this.dialogue = null;
        this.inventoryOpen = false;
        this.ending = null;

        // HUD
        this.objective = this.add.text(24, 20, '', { fontFamily: FONT, fontSize: '22px', color: '#e0e0e0', wordWrap: { width: 380 } })
            .setShadow(2, 2, '#000', 2, true, true);
        this.levelName = this.add.text(width / 2, 130, '', { fontFamily: FONT, fontSize: '34px', color: '#ffffff', fontStyle: 'italic' })
            .setOrigin(0.5).setAlpha(0);
        this.toast = this.add.text(width / 2, 190, '', {
            fontFamily: FONT, fontSize: '24px', color: '#ffffff', backgroundColor: '#000000cc', padding: { x: 16, y: 10 },
            align: 'center', wordWrap: { width: 900 }
        }).setOrigin(0.5).setAlpha(0);

        this._buildStealthHud();

        this._iconButton(width - 60, 50, '❚❚', () => this.openPause());
        this._iconButton(width - 140, 50, '▤', () => this.toggleInventory());

        if (DEBUG) { this.fps = this.add.text(24, height - 30, '', { fontFamily: 'monospace', fontSize: '16px', color: '#0f0' }); }

        // Teclado: movimento é lido pelo InputState; ações passam por aqui.
        const kb = this.input.keyboard;
        if (kb) {
            this.inputState.keys = {
                ...kb.createCursorKeys(),
                ...kb.addKeys({ w: 'W', a: 'A', s: 'S', d: 'D' })
            };
            kb.on('keydown-E', this.onAction, this);
            kb.on('keydown-SPACE', this.onAction, this);
            kb.on('keydown-ENTER', this.onAction, this);
            kb.on('keydown-I', this.toggleInventory, this);
            kb.on('keydown-C', () => { this.inputState.crouchToggle = !this.inputState.crouchToggle; });
            kb.on('keydown-ESC', this.openPause, this);
            kb.on('keydown-ONE', () => this.choose(0));
            kb.on('keydown-TWO', () => this.choose(1));
            kb.on('keydown-THREE', () => this.choose(2));
        }

        // Toque
        if (FORCE_TOUCH || this.sys.game.device.input.touch) {
            this.touch = new TouchControls(this, this.inputState, { onInteract: () => this.onAction() });
        }

        this._buildDialogueBox();
        this._buildInventoryPanel();

        // Eventos da lógica do jogo
        const em = this.session.emitter;
        const handlers = {
            'ui:dialogue': (runner) => this.openDialogue(runner),
            'ui:message': (text) => this.showToast(text),
            'item:received': ({ name }) => this.showToast('Novo no caderno: ' + name),
            'quest:objective': () => this.refreshObjective(),
            'quest:started': ({ title }) => { this.showToast(title); this.refreshObjective(); },
            'quest:completed': () => this.refreshObjective(),
            'level:entered': ({ name }) => {
                this.showLevelName(name);
                this.updateStealth({ suspicion: 0, hidden: false, sees: false });
                this.updateWriting(null);
                this.updateChase(null);
                this.refreshObjective();
            },
            'chase:update': (c) => this.updateChase(c),
            'state:replaced': () => this.refreshObjective(),
            'stealth:update': (s) => this.updateStealth(s),
            'write:progress': (p) => this.updateWriting(p),
            'player:hidden': (h) => { if (h) { this.showToast('Escondida. Toque em AGIR para sair.'); } },
            'scene:end': (info) => this.showEnding(info)
        };
        for (const [ ev, fn ] of Object.entries(handlers)) { em.on(ev, fn, this); }
        // O emissor da sessão vive mais que a cena: remova os ouvintes ao desligar.
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            for (const [ ev, fn ] of Object.entries(handlers)) { em.off(ev, fn, this); }
            this.touch?.destroy();
            this.inputState.keys = null;
            this.inputState.locked = false;
        });

        // Celular: ao sair do app ou apagar a tela, salva e abre a pausa (o Chrome pode fechar a aba em segundo plano).
        const onHidden = () => {
            const ex = this.scene.get('Exploration');
            if (!this.scene.isActive('Exploration') || ex.busy || ex.ended) { return; }
            ex.storePlayerPosition();
            this.session.save();
            if (this.dialogue || this.inventoryOpen) { return; }
            this.openPause();
        };
        this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden));

        this.refreshObjective();
    }

    // ---------- Furtividade: olho de alerta, medidor de suspeita, barra do artigo ----------
    _buildStealthHud () {
        const { width } = this.scale;
        this.eye = this.add.image(width / 2 - 140, 48, 'olho').setAlpha(0);
        this.suspBg = this.add.rectangle(width / 2 + 30, 48, 260, 16, COLORS.black, 0.7).setStrokeStyle(2, COLORS.paper, 0.8).setAlpha(0);
        this.suspBar = this.add.rectangle(width / 2 - 100, 48, 0, 12, COLORS.white).setOrigin(0, 0.5).setAlpha(0);
        this.hiddenLabel = this.add.text(width / 2, 84, 'ESCONDIDA', { fontFamily: FONT, fontSize: '22px', color: '#bdbdbd', fontStyle: 'italic' }).setOrigin(0.5).setAlpha(0);
        this.writeLabel = this.add.text(width / 2, 250, '', { fontFamily: FONT, fontSize: '26px', color: '#ffffff', backgroundColor: '#000000cc', padding: { x: 14, y: 8 } }).setOrigin(0.5).setVisible(false);
        this.writeBg = this.add.rectangle(width / 2, 296, 420, 18, COLORS.black, 0.8).setStrokeStyle(2, COLORS.paper).setVisible(false);
        this.writeBar = this.add.rectangle(width / 2 - 206, 296, 0, 12, COLORS.paper).setOrigin(0, 0.5).setVisible(false);
        // Perseguição: distância até o ladrãozinho (cheia = longe demais, ele escapa)
        this.chaseLabel = this.add.text(width / 2, 30, 'O ladrãozinho', { fontFamily: FONT, fontSize: '22px', color: '#e0e0e0', fontStyle: 'italic' }).setOrigin(0.5).setVisible(false);
        this.chaseBg = this.add.rectangle(width / 2, 62, 420, 18, COLORS.black, 0.8).setStrokeStyle(2, COLORS.paper).setVisible(false);
        this.chaseBar = this.add.rectangle(width / 2 - 206, 62, 0, 12, COLORS.white).setOrigin(0, 0.5).setVisible(false);
    }

    updateChase (c) {
        const on = Boolean(c);
        for (const o of [ this.chaseLabel, this.chaseBg, this.chaseBar ]) { o.setVisible(on); }
        if (!on) { return; }
        const p = Phaser.Math.Clamp(c.gap / c.max, 0, 1);
        this.chaseBar.width = 412 * p;
        this.chaseLabel.setText(p > 0.75 ? (c.farText ?? 'Ele está escapando!') : (c.label ?? 'O ladrãozinho'));
    }

    updateStealth ({ suspicion, hidden, sees }) {
        const show = suspicion > 0.01;
        for (const o of [ this.eye, this.suspBg, this.suspBar ]) { o.setAlpha(show ? 1 : 0); }
        this.suspBar.width = 252 * suspicion;
        this.eye.setScale(sees ? 1.1 + Math.sin(this.time.now / 60) * 0.08 : 1);
        this.hiddenLabel.setAlpha(hidden ? 1 : 0);
        this.suspicion = suspicion;
    }

    updateWriting (p) {
        const on = p !== null && p !== undefined;
        for (const o of [ this.writeLabel, this.writeBg, this.writeBar ]) { o.setVisible(on); }
        if (on) {
            this.writeLabel.setText(`Escrevendo o artigo... ${Math.floor(p * 100)}%   (AGIR ou andar para parar)`);
            this.writeBar.width = 412 * p;
        }
    }

    // ---------- Fim da cena ----------
    showEnding (info = {}) {
        if (this.ending) { return; }
        const { width, height } = this.scale;
        this.touch?.setVisible(false);
        const c = this.add.container(0, 0).setDepth(50);
        const bg = this.add.rectangle(width / 2, height / 2, width, height, COLORS.black, 1).setInteractive();
        const t1 = this.add.text(width / 2, 200, info.title ?? 'Fim', { fontFamily: FONT, fontSize: '52px', color: '#ffffff' }).setOrigin(0.5);
        const t2 = this.add.text(width / 2, 320, info.text ?? '', {
            fontFamily: FONT, fontSize: '26px', color: '#bdbdbd', align: 'center', fontStyle: 'italic', wordWrap: { width: 1000 }, lineSpacing: 10
        }).setOrigin(0.5);
        const btn = this.add.text(width / 2, 500, 'Voltar ao menu', { fontFamily: FONT, fontSize: '38px', color: '#e8e8e8' })
            .setOrigin(0.5).setPadding(18, 10, 18, 10).setInteractive({ useHandCursor: true }).setName('btn-menu-fim');
        btn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
            this.scene.stop('Exploration');
            this.scene.start('Menu');
        });
        c.add([ bg, t1, t2, btn ]);
        this.ending = c;
    }

    _iconButton (x, y, label, fn) {
        const c = this.add.circle(x, y, 30, COLORS.black, 0.5).setStrokeStyle(2, COLORS.paper, 0.7).setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { fontFamily: FONT, fontSize: '24px', color: '#ffffff' }).setOrigin(0.5);
        c.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (p, lx, ly, event) => { event.stopPropagation(); });
        c.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, fn);
        return c;
    }

    // ---------- Ação (E / Espaço / botão AGIR) ----------
    onAction () {
        if (this.scene.isPaused('Exploration') || this.scene.isActive('Pause')) { return; }
        if (this.dialogue) { this.advanceDialogue(); return; }
        if (this.inventoryOpen) { this.toggleInventory(); return; }
        if (this.ending) { return; }
        this.inputState.queueInteract();
    }

    // ---------- Diálogo ----------
    _buildDialogueBox () {
        const { width, height } = this.scale;
        this.dlg = this.add.container(0, 0).setVisible(false).setDepth(10);
        const bg = this.add.rectangle(width / 2, height - 130, width - 80, 220, COLORS.ink, 0.92).setStrokeStyle(2, COLORS.paper, 0.8);
        bg.setInteractive(); // toque na caixa avança
        bg.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.advanceDialogue());
        this.dlgSpeaker = this.add.text(70, height - 225, '', { fontFamily: FONT, fontSize: '24px', color: '#ffffff', fontStyle: 'bold' });
        this.dlgText = this.add.text(70, height - 188, '', { fontFamily: FONT, fontSize: '26px', color: '#d8d8d8', wordWrap: { width: width - 160 }, lineSpacing: 6 });
        this.dlgChoices = [];
        for (let i = 0; i < 3; i++) {
            const t = this.add.text(width - 80, height - 520 + i * 72, '', {
                fontFamily: FONT, fontSize: '26px', color: '#ffffff', backgroundColor: '#111111ee', padding: { x: 18, y: 12 }
            }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setVisible(false);
            t.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.choose(i));
            this.dlgChoices.push(t);
        }
        this.dlg.add([ bg, this.dlgSpeaker, this.dlgText, ...this.dlgChoices ]);
    }

    openDialogue (runner) {
        this.dialogue = runner;
        this.dialogueOpenedAt = this.time.now;
        this.inputState.locked = true;
        this.touch?.setVisible(false);
        this.dlg.setVisible(true);
        this.renderDialogue(runner.start());
    }

    renderDialogue (view) {
        if (!view) { this.closeDialogue(); return; }
        this.dlgSpeaker.setText(view.speaker);
        this.dlgText.setText('');
        // Efeito máquina de escrever
        this.typing?.remove();
        let i = 0;
        this.fullText = view.text;
        this.typing = this.time.addEvent({
            delay: 22, repeat: view.text.length - 1,
            callback: () => { i++; this.dlgText.setText(view.text.slice(0, i)); }
        });
        this.dlgChoices.forEach((t, idx) => {
            const label = view.choices[idx];
            t.setVisible(Boolean(label)).setText(label ? `${idx + 1}. ${label}` : '');
        });
    }

    advanceDialogue () {
        if (!this.dialogue) { return; }
        if (this.time.now - this.dialogueOpenedAt < 200) { return; } // evita pular a fala com o mesmo toque
        if (this.typing && this.typing.getOverallProgress() < 1) { // primeiro toque completa o texto
            this.typing.remove();
            this.typing = null;
            this.dlgText.setText(this.fullText);
            return;
        }
        if (this.dialogue.choices().length > 0) { return; } // precisa escolher
        this.renderDialogue(this.dialogue.next());
    }

    choose (index) {
        if (!this.dialogue || this.dialogue.choices().length === 0) { return; }
        this.renderDialogue(this.dialogue.choose(index));
    }

    closeDialogue () {
        this.dialogue = null;
        this.typing?.remove();
        this.dlg.setVisible(false);
        this.inputState.locked = false;
        this.touch?.setVisible(true);
        this.session.emitter.emit('dialogue:closed');
    }

    // ---------- Inventário ----------
    _buildInventoryPanel () {
        const { width, height } = this.scale;
        this.inv = this.add.container(0, 0).setVisible(false).setDepth(20);
        const bg = this.add.rectangle(width / 2, height / 2, width - 200, height - 160, COLORS.ink, 0.95).setStrokeStyle(2, COLORS.paper);
        bg.setInteractive();
        const title = this.add.text(140, 110, 'Caderno de Geneviève', { fontFamily: FONT, fontSize: '36px', color: '#ffffff' });
        this.invList = this.add.text(140, 180, '', { fontFamily: FONT, fontSize: '24px', color: '#d8d8d8', wordWrap: { width: width - 300 }, lineSpacing: 10 });
        const close = this.add.text(width - 140, 110, 'Fechar ✕', { fontFamily: FONT, fontSize: '26px', color: '#ffffff' })
            .setOrigin(1, 0).setPadding(10).setInteractive({ useHandCursor: true });
        close.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.toggleInventory());
        this.inv.add([ bg, title, this.invList, close ]);
    }

    toggleInventory () {
        if (this.dialogue || this.scene.isActive('Pause')) { return; }
        this.inventoryOpen = !this.inventoryOpen;
        if (this.inventoryOpen) {
            const items = this.session.inventory.list();
            this.invList.setText(items.length
                ? items.map(i => `• ${i.name}${i.qty > 1 ? ' x' + i.qty : ''}\n   ${i.description}`).join('\n\n')
                : 'Nada anotado ainda.');
        }
        this.inv.setVisible(this.inventoryOpen);
        this.inputState.locked = this.inventoryOpen;
        this.touch?.setVisible(!this.inventoryOpen);
    }

    // ---------- Pausa ----------
    openPause () {
        if (this.dialogue || this.scene.isActive('Pause') || !this.scene.isActive('Exploration')) { return; }
        if (this.inventoryOpen) { this.toggleInventory(); }
        this.inputState.locked = true;
        this.scene.pause('Exploration');
        this.scene.launch('Pause');
        this.scene.bringToTop('Pause');
    }

    // ---------- Avisos ----------
    showToast (text) {
        this.toast.setText(text).setAlpha(1);
        this.tweens.killTweensOf(this.toast);
        this.tweens.add({ targets: this.toast, alpha: 0, delay: 2600, duration: 500 });
    }

    showLevelName (name) {
        this.levelName.setText(name).setAlpha(0);
        this.tweens.killTweensOf(this.levelName);
        this.tweens.chain({ targets: this.levelName, tweens: [ { alpha: 1, duration: 600 }, { alpha: 0, delay: 1800, duration: 800 } ] });
    }

    refreshObjective () {
        const t = this.session.quests.currentObjectiveText();
        this.objective.setText(t ? 'Objetivo: ' + t : '');
    }

    update () {
        if (this.fps) { this.fps.setText(`FPS ${Math.round(this.game.loop.actualFps)}`); }
    }
}
