import Phaser from 'phaser';
import { LEVELS } from '../data/levels.js';
import { LOW_QUALITY, FLOOR_Y, GAME_HEIGHT, BOSS_VISION, WRITE_SECONDS } from '../config.js';
import { Player } from '../entities/Player.js';
import { NPC } from '../entities/NPC.js';
import { Boss, LANTERN_Y } from '../entities/Boss.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { AudioManager } from '../systems/AudioManager.js';
import { Weather } from '../fx/Weather.js';
import { applyNoirCamera, setupLights, updateGrain } from '../fx/NoirLook.js';
import { bossSees, stepSuspicion, isHidden } from '../core/Stealth.js';

// Profundidades (quem fica na frente de quem) em câmera lateral.
const DEPTH = { city: -300, rain: -290, wall: -200, window: -190, floor: -150, back: -50, detail: -48, hidden: -60, front: 50, foreground: 80 };
const BACK_Y = FLOOR_Y - 10;   // pé dos móveis encostados na parede
const FRONT_Y = FLOOR_Y + 22;  // pé das mesas mais perto da câmera
const WIN_TOP = 120;           // abertura das janelas na parede
const WIN_BOTTOM = 440;

// Cena lateral genérica: monta um cenário de data/levels.js.
// Recebe { level, fromSave }.
export class ExplorationScene extends Phaser.Scene {
    constructor () { super('Exploration'); }

    init (data) {
        this.session = this.registry.get('session');
        this.inputState = this.registry.get('input');
        this.levelId = data.level ?? 'redacao';
        this.fromSave = Boolean(data.fromSave);
        this.level = LEVELS[this.levelId];
        if (!this.level) { throw new Error('Cenário inexistente: ' + this.levelId); }
        this.suspicion = 0;
        this.busy = false;     // pega pelo chefe ou fim da cena: ignora o controle
        this.ended = false;
    }

    create () {
        const L = this.level;
        const state = this.session.state;
        state.level = this.levelId;

        this.physics.world.setBounds(0, 0, L.width, GAME_HEIGHT);
        this.cameras.main.setBounds(0, 0, L.width, GAME_HEIGHT);
        this.lit = [];
        this.solids = [];
        this.covers = [];

        this._buildBackground();
        this._buildProps();

        const x = (this.fromSave && state.player) ? state.player.x : L.spawns.inicio.x;
        this.player = new Player(this, x);
        this.lit.push(this.player);
        this.interactions = new InteractionSystem(this, this.player);

        this._buildNpcs();
        this.boss = new Boss(this, L.boss);
        this.lit.push(this.boss);
        this._buildInteractions();
        this.physics.add.collider(this.player, this.solids);

        // Câmera lateral: segue só na horizontal, com um pouco de folga.
        const cam = this.cameras.main;
        cam.startFollow(this.player, true, 0.1, 0.1);
        cam.setFollowOffset(-100, 0); // olha um pouco à frente; muda de lado conforme ela vira (update)
        cam.setDeadzone(160, 720);
        cam.fadeIn(500, 0, 0, 0);

        // Clima, luz e visual noir
        this.weather = new Weather(this, L.weather, { lowQuality: LOW_QUALITY });
        this.lights2d = setupLights(this, L, this.lit, { lowQuality: LOW_QUALITY });
        if (this.lights2d) {
            this.lantern = this.lights.addLight(this.boss.lanternX, LANTERN_Y, 320, 0xffffff, 2.4);
            // Luz fraca que acompanha a Geneviève: ela não some no escuro (provisório, ajustar com a arte final).
            this.playerLight = this.lights.addLight(this.player.x, FLOOR_Y - 130, 260, 0xffffff, 1.3);
        }
        this.look = applyNoirCamera(this, { lowQuality: LOW_QUALITY, contrast: 0.3, vignette: 0.5 });

        // Áudio (chuva sintética lá fora, mais baixa)
        this.audio = new AudioManager(this);
        this.audio.startSyntheticRain(0.035);

        if (!this.scene.isActive('UI')) { this.scene.launch('UI'); }
        this.scene.bringToTop('UI');
        const em = this.session.emitter;
        em.emit('level:entered', { id: this.levelId, name: L.name });

        // A Anne distrai o chefe quando o jogador pede no diálogo.
        const onFlag = ({ key, value }) => {
            if (key === 'anne_distrai' && value) {
                this.boss.sendAway(this.time.now, 22000);
                this.suspicion = 0;
                em.emit('ui:message', 'A Anne levou o chefe para a sala dele. Rápido!');
            }
        };
        em.on('flag:changed', onFlag, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            em.off('flag:changed', onFlag, this);
            this.audio.stopSyntheticRain();
        });

        // Save que já terminou a cena: mostra o final de novo em vez de largar a jogadora na porta.
        if (state.flags.cena1_concluida) {
            this.ended = true;
            this.busy = true;
            this.inputState.locked = true;
            this.time.delayedCall(600, () => em.emit('scene:end'));
            return;
        }

        // Monólogo de abertura, só no começo de um jogo novo.
        if (!state.flags.viu_intro) {
            this.time.delayedCall(700, () => em.emit('ui:dialogue', this.session.createDialogue('intro')));
        }
    }

    // ---------------------------------------------------------------- montagem
    _buildBackground () {
        const L = this.level;
        const { width } = this.scale;
        // Cidade e chuva atrás das janelas: presas à tela e roladas no update (parallax).
        this.city = this.add.tileSprite(width / 2, 260, width, 520, 'cidade').setScrollFactor(0).setDepth(DEPTH.city);
        this.rain = this.add.tileSprite(width / 2, 260, width, 520, 'chuva').setScrollFactor(0).setDepth(DEPTH.rain);

        // Parede com aberturas nas janelas.
        const wins = [ ...(L.windows || []) ].sort((a, b) => a.x - b.x);
        const wall = (x, y, w, h) => {
            if (w <= 0 || h <= 0) { return; }
            const ts = this.add.tileSprite(x + w / 2, y + h / 2, w, h, 'parede').setDepth(DEPTH.wall);
            ts.tilePositionX = x;
            ts.tilePositionY = y;
            this.lit.push(ts);
        };
        let cursor = 0;
        for (const win of wins) {
            const left = win.x - win.w / 2;
            wall(cursor, 0, left - cursor, 640);
            wall(left, 0, win.w, WIN_TOP);
            wall(left, WIN_BOTTOM, win.w, 640 - WIN_BOTTOM);
            this.lit.push(this.add.image(win.x, WIN_TOP - 10, 'janela').setOrigin(0.5, 0).setDepth(DEPTH.window));
            cursor = left + win.w;
        }
        wall(cursor, 0, L.width - cursor, 640);
        // Sombra do teto
        this.add.rectangle(L.width / 2, 40, L.width, 80, 0x000000, 0.45).setDepth(DEPTH.window + 1);

        this.lit.push(this.add.tileSprite(L.width / 2, 680, L.width, 80, 'piso').setDepth(DEPTH.floor));

        for (const w of L.walls || []) {
            const r = this.add.rectangle(w.x + w.w / 2, 360, w.w, 720, 0x080808).setDepth(DEPTH.front);
            this.physics.add.existing(r, true);
            this.solids.push(r);
        }

        // Silhuetas pretas em primeiro plano, mais rápidas que o cenário (profundidade).
        if (!LOW_QUALITY) {
            for (let x = 700; x < L.width * 1.3; x += 1500) {
                this.add.image(x, GAME_HEIGHT + 30, 'primeiro_plano').setOrigin(0.5, 1).setScrollFactor(1.3, 1).setDepth(DEPTH.foreground).setAlpha(0.92);
            }
        }
    }

    _buildProps () {
        this.propImages = {};
        for (const p of this.level.props || []) {
            if (!p.texture) { continue; }
            const front = p.layer === 'front';
            const img = this.add.image(p.x, front ? FRONT_Y : BACK_Y, p.texture).setOrigin(0.5, 1).setDepth(front ? DEPTH.front : DEPTH.back);
            this.lit.push(img);
            this.propImages[p.id] = img;
            if (p.cover) { this.covers.push({ x: p.x, half: p.cover / 2 + 30 }); }
            if (p.solid) {
                const z = this.add.zone(p.x, 360, p.solid, 720);
                this.physics.add.existing(z, true);
                this.solids.push(z);
            }
            if (p.id === 'relogio') { // pêndulo balançando
                const pend = this.add.image(p.x, BACK_Y - 300 + 104, 'pendulo').setOrigin(0.5, 0).setDepth(DEPTH.detail);
                this.lit.push(pend);
                this.tweens.add({ targets: pend, angle: { from: -9, to: 9 }, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            }
        }
    }

    _buildNpcs () {
        this.npcs = [];
        for (const def of this.level.npcs || []) {
            const npc = new NPC(this, def);
            this.lit.push(npc);
            this.npcs.push(npc);
            this.interactions.add({
                x: def.x, y: FLOOR_Y, label: 'Falar', iconOffset: 220,
                onInteract: () => {
                    npc.facePlayer(this.player);
                    npc.talk(true);
                    this.time.delayedCall(2500, () => npc.talk(false));
                    this.session.emitter.emit('ui:dialogue', this.session.createDialogue(def.dialogue));
                }
            });
        }
    }

    _buildInteractions () {
        const L = this.level;
        const em = this.session.emitter;
        const say = (t) => em.emit('ui:message', t);

        for (const p of L.props || []) {
            if (!p.inspect) { continue; }
            this.interactions.add({ x: p.x, y: FLOOR_Y, label: 'Examinar', radius: p.radius ?? 110, iconOffset: 260, onInteract: () => { say(p.inspect); this.player.act('gen-think', 900); } });
        }

        for (const c of L.pickups || []) {
            if (this.session.inventory.has(c.item)) { continue; }
            const img = this.add.image(c.x + 20, BACK_Y - 104, 'caderno_obj').setDepth(DEPTH.detail);
            this.lit.push(img);
            this.tweens.add({ targets: img, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 }); // brilho sutil
            const target = this.interactions.add({
                x: c.x, y: FLOOR_Y, label: c.label, iconOffset: 200,
                onInteract: () => {
                    this.interactions.remove(target);
                    this.player.act('gen-pickup', 520, () => {
                        img.destroy();
                        this.session.giveItem(c.item);
                        this.storePlayerPosition();
                        this.session.save();
                    });
                }
            });
        }

        for (const h of L.hideSpots || []) {
            this.interactions.add({
                x: h.x, y: FLOOR_Y, radius: 90, iconOffset: 250,
                label: () => (this.player.state === 'hidden' ? 'Sair do esconderijo' : 'Esconder-se'),
                onInteract: () => {
                    if (this.player.state === 'hidden') { this.player.leaveHiding(); em.emit('player:hidden', false); return; }
                    if (this.player.state !== 'normal') { return; }
                    this.player.hideIn(h.x);
                    em.emit('player:hidden', true);
                }
            });
        }

        const desk = L.writeDesk;
        if (desk) {
            this.interactions.add({
                x: desk.x, y: FLOOR_Y, radius: 100, iconOffset: 270,
                label: () => (this.player.state === 'writing' ? 'Parar de escrever' : 'Escrever o artigo'),
                enabled: () => !this.session.inventory.has('artigo'),
                onInteract: () => {
                    if (this.player.state === 'writing') { this._stopWriting(); return; }
                    if (!this.session.check({ flag: 'falou_anne' })) { say('A mesa é da Anne. Melhor falar com ela antes.'); return; }
                    if (!this.session.inventory.has('caderno')) { say('Sem minhas anotações não sai nada. Deixei o caderno no carrinho de limpeza.'); return; }
                    // A arte de escrever já traz cadeira, mesa e máquina: esconde a mesa provisória da Anne.
                    this.player.startWriting(desk.x - 25);
                    this.propImages.mesa_anne?.setVisible(false);
                    em.emit('write:progress', this.session.state.flags.progresso_artigo ?? 0);
                }
            });
        }

        for (const ex of Object.values(L.exits || {})) {
            this.interactions.add({
                x: ex.x, y: FLOOR_Y, radius: 100, iconOffset: 300, label: 'Sair',
                onInteract: () => {
                    if (ex.requires && !this.session.check(ex.requires)) { say(ex.lockedText); return; }
                    this._endScene();
                }
            });
        }
    }

    // ---------------------------------------------------------------- ações
    _stopWriting () {
        this.player.stopWriting();
        this.propImages.mesa_anne?.setVisible(true);
        this.session.emitter.emit('write:progress', null);
    }

    _caught () {
        const em = this.session.emitter;
        const flags = this.session.state.flags;
        this.busy = true;
        this.inputState.locked = true;
        if (this.player.state === 'writing') { this._stopWriting(); }
        if (this.player.state === 'hidden') { this.player.leaveHiding(); em.emit('player:hidden', false); }
        this.player.stop();
        flags.vezes_pega = (flags.vezes_pega ?? 0) + 1;
        this.cameras.main.shake(220, 0.006);
        em.emit('ui:message', 'Chefe: "Quem está aí? Você de novo, menina? Volte para o seu balde!"');
        this.time.delayedCall(1400, () => {
            this.cameras.main.fadeOut(400, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.player.body.reset(this.level.checkpoint.x, FLOOR_Y);
                this.boss.resetToOffice(this.time.now);
                this.suspicion = 0;
                this.cameras.main.fadeIn(400, 0, 0, 0);
                this.inputState.locked = false;
                this.busy = false;
            });
        });
    }

    _endScene () {
        if (this.ended) { return; }
        this.ended = true;
        this.busy = true;
        this.inputState.locked = true;
        this.player.stop();
        this.session.setFlag('cena1_concluida');
        this.storePlayerPosition();
        this.session.save();
        this.cameras.main.fadeOut(900, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.session.emitter.emit('scene:end'));
    }

    storePlayerPosition () {
        if (this.player) { this.session.state.player = { x: Math.round(this.player.x) }; }
    }

    // ---------------------------------------------------------------- laço
    update (time, delta) {
        const cam = this.cameras.main;
        this.city.tilePositionX = cam.scrollX * 0.25;
        this.rain.tilePositionX = cam.scrollX * 0.3 + time * 0.03;
        this.rain.tilePositionY = -time * 0.9;
        this.weather.update(time, delta);
        updateGrain(this.look);
        this.boss.update(time, delta);
        if (this.lantern) {
            this.lantern.x = this.boss.lanternX;
            this.lantern.intensity = this.boss.visible ? 2.4 : 0;
        }
        if (this.playerLight) {
            this.playerLight.x = this.player.x;
            this.playerLight.intensity = this.player.state === 'hidden' ? 0.3 : 1.3;
        }
        // Câmera olha para o lado em que a Geneviève está virada, com transição suave.
        const lookAhead = this.player.flipX ? 100 : -100;
        cam.followOffset.x += (lookAhead - cam.followOffset.x) * Math.min(1, delta / 400);
        this.session.state.playTimeMs += delta;
        if (this.busy) { return; }

        const move = this.inputState.getMove();
        if (this.player.state === 'writing' && move.x !== 0) { this._stopWriting(); }
        this.player.move(move);
        this.interactions.update();
        if (this.inputState.consumeInteract()) {
            if (this.player.state === 'writing') { this._stopWriting(); } else { this.interactions.interact(); }
        }

        // Escrita do artigo
        const flags = this.session.state.flags;
        if (this.player.state === 'writing') {
            flags.progresso_artigo = Math.min(1, (flags.progresso_artigo ?? 0) + delta / 1000 / WRITE_SECONDS);
            this.session.emitter.emit('write:progress', flags.progresso_artigo);
            if (flags.progresso_artigo >= 1) {
                this._stopWriting();
                this.session.giveItem('artigo');
                this.storePlayerPosition();
                this.session.save();
            }
        }

        // Furtividade
        const hidden = isHidden({ inHideSpot: this.player.state === 'hidden', crouching: this.player.crouching, playerX: this.player.x, covers: this.covers });
        const sees = bossSees({ bossX: this.boss.x, facing: this.boss.facing, playerX: this.player.x, hidden, distracted: this.boss.distracted, vision: BOSS_VISION });
        this.suspicion = stepSuspicion(this.suspicion, { sees, distance: Math.abs(this.player.x - this.boss.x), vision: BOSS_VISION, dtMs: delta });
        this.hidden = hidden;
        this.session.emitter.emit('stealth:update', { suspicion: this.suspicion, hidden, sees });
        if (this.suspicion >= 1) { this._caught(); }
    }
}
