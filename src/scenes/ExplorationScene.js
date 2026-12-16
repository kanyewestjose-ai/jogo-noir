import Phaser from 'phaser';
import { LEVELS } from '../data/levels.js';
import { LOW_QUALITY, FLOOR_Y, GAME_HEIGHT, BOSS_VISION, WRITE_SECONDS, CHAR_SCALE, FONT } from '../config.js';
import { Player } from '../entities/Player.js';
import { NPC } from '../entities/NPC.js';
import { Boss, LANTERN_Y } from '../entities/Boss.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { AudioManager } from '../systems/AudioManager.js';
import { Weather } from '../fx/Weather.js';
import { applyNoirCamera, setupLights, updateGrain } from '../fx/NoirLook.js';
import { bossSees, stepSuspicion, isHidden } from '../core/Stealth.js';
import { startCoachman, stepCoachman, coachmanSees } from '../core/Follow.js';

// Profundidades (quem fica na frente de quem) em câmera lateral.
const DEPTH = { city: -300, rain: -290, facade: -250, wall: -200, window: -190, floor: -150, back: -50, detail: -48, hidden: -60, front: 50, foreground: 80 };
const BACK_Y = FLOOR_Y - 10;   // pé dos móveis encostados na parede
const FRONT_Y = FLOOR_Y + 22;  // pé das mesas mais perto da câmera
const WIN_TOP = 120;           // abertura das janelas na parede
const WIN_BOTTOM = 440;
const FACADE_TOP = 100;        // rua: onde começam as fachadas
const FACADE_H = 540;

export const CHAPTER_END = {
    title: 'Fim do Capítulo 1',
    text: 'Geneviève viu o quadro, conheceu Edmund e cruzou com Beatrice.\nA família D\'Artois guarda um segredo que também é dela.\n\nO Capítulo 2 ainda não foi feito.'
};

// Cena lateral genérica: monta qualquer cenário de data/levels.js.
// Recebe { level, fromSave }.
export class ExplorationScene extends Phaser.Scene {
    constructor () { super('Exploration'); }

    init (data) {
        this.session = this.registry.get('session');
        this.inputState = this.registry.get('input');
        this.levelId = data.level ?? 'redacao';
        this.fromSave = Boolean(data.fromSave);
        this.spawnId = data.spawn ?? 'inicio';
        this.level = LEVELS[this.levelId];
        if (!this.level) { throw new Error('Cenário inexistente: ' + this.levelId); }
        this.suspicion = 0;
        this.busy = false;     // pega pelo chefe, perseguição perdida, troca de cenário: ignora o controle
        this.ended = false;
        this.leaving = false;
        this.pendingEnd = false;
        this.chase = null;
        this.boss = null;
        this.rain = null;
        this._afterDialogue = null;
    }

    create () {
        const L = this.level;
        const state = this.session.state;
        const em = this.session.emitter;
        state.level = this.levelId;
        this.inputState.locked = false;

        this.physics.world.setBounds(0, 0, L.width, GAME_HEIGHT);
        this.cameras.main.setBounds(0, 0, L.width, GAME_HEIGHT);
        this.lit = [];
        this.solids = [];
        this.covers = [];

        if (L.theme === 'street') { this._buildStreet(); } else { this._buildInterior(); }
        this._buildWalls();
        this._buildProps();

        const x = (this.fromSave && state.player) ? state.player.x : (L.spawns[this.spawnId] ?? L.spawns.inicio).x;
        this.player = new Player(this, x);
        this.lit.push(this.player);
        this.interactions = new InteractionSystem(this, this.player);

        this._buildNpcs();
        if (L.boss) {
            // Segunda ronda: depois de uma condição (ex.: voltar do porão), o chefe anda mais rápido e para menos.
            const r2 = L.boss.round2;
            this.bossRound2 = Boolean(r2 && this.session.check(r2.if));
            this.boss = new Boss(this, this.bossRound2 ? { ...L.boss, ...r2 } : L.boss);
            this.lit.push(this.boss);
        }
        this._buildInteractions();
        if (L.chase) { this._buildChase(); }
        if (L.follow) { this._buildFollow(); }
        this.physics.add.collider(this.player, this.solids);

        // Câmera lateral: segue só na horizontal, com um pouco de folga.
        const cam = this.cameras.main;
        cam.startFollow(this.player, true, 0.1, 0.1);
        cam.setFollowOffset(-100, 0); // olha um pouco à frente; muda de lado conforme ela vira (update)
        cam.setDeadzone(160, 720);
        cam.fadeIn(500, 0, 0, 0);

        // Clima, luz e visual noir
        this.weather = new Weather(this, L.weather || {}, { lowQuality: LOW_QUALITY });
        this.lights2d = setupLights(this, L, this.lit, { lowQuality: LOW_QUALITY });
        if (this.lights2d) {
            if (this.boss) { this.lantern = this.lights.addLight(this.boss.lanternX, LANTERN_Y, 320, 0xffffff, 2.4); }
            // Luz fraca que acompanha a Geneviève: ela não some no escuro (provisório, ajustar com a arte final).
            this.playerLight = this.lights.addLight(this.player.x, FLOOR_Y - 130, 260, 0xffffff, 1.3);
        }
        this.look = applyNoirCamera(this, { lowQuality: LOW_QUALITY, contrast: 0.3, vignette: 0.5 });

        // Áudio: chuva sintética (mais alta na rua com chuva)
        this.audio = new AudioManager(this);
        this.audio.startSyntheticRain(L.theme === 'street' && L.weather?.rain ? 0.06 : 0.035);

        if (!this.scene.isActive('UI')) { this.scene.launch('UI'); }
        this.scene.bringToTop('UI');
        em.emit('level:entered', { id: this.levelId, name: L.name });

        const onFlag = ({ key, value }) => {
            // A Anne distrai o chefe quando o jogador pede no diálogo.
            if (key === 'anne_distrai' && value && this.boss) {
                this.boss.sendAway(this.time.now, 22000);
                this.suspicion = 0;
                em.emit('ui:message', 'A Anne levou o chefe para a sala dele. Rápido!');
            }
            if (L.endFlag && key === L.endFlag && value) { this.pendingEnd = true; }
        };
        const onDialogueClosed = () => {
            const fn = this._afterDialogue;
            this._afterDialogue = null;
            fn?.();
            if (this.pendingEnd) { this._endChapter(); }
        };
        em.on('flag:changed', onFlag, this);
        em.on('dialogue:closed', onDialogueClosed, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            em.off('flag:changed', onFlag, this);
            em.off('dialogue:closed', onDialogueClosed, this);
            this.audio.stopSyntheticRain();
        });

        // Save de quem já terminou o capítulo: mostra o final de novo.
        if (state.flags.cap1_fim) {
            this.ended = true;
            this.busy = true;
            this.inputState.locked = true;
            this.time.delayedCall(600, () => em.emit('scene:end', CHAPTER_END));
            return;
        }

        // Missão, marca de chegada e monólogo de entrada do cenário.
        if (L.quest) { this.session.quests.start(L.quest); }
        if (L.enterFlag && !state.flags[L.enterFlag]) { this.session.setFlag(L.enterFlag); }
        if (L.intro && !state.flags[L.introFlag]) {
            this.time.delayedCall(700, () => {
                if (L.introFlag) { state.flags[L.introFlag] = true; this.session.save(); }
                this.runDialogue(L.intro);
            });
        } else if (this.bossRound2 && L.boss.round2.dialogue && !state.flags[L.boss.round2.flag]) {
            this.time.delayedCall(700, () => {
                state.flags[L.boss.round2.flag] = true; this.session.save();
                this.runDialogue(L.boss.round2.dialogue);
            });
        }
        this.session.save();
    }

    // ---------------------------------------------------------------- montagem
    _buildInterior () {
        const L = this.level;
        const { width } = this.scale;
        // Cidade e chuva atrás das janelas: presas à tela e roladas no update (parallax).
        this.city = this.add.tileSprite(width / 2, 260, width, 520, L.sky ?? 'cidade').setScrollFactor(0).setDepth(DEPTH.city);
        this.rain = this.add.tileSprite(width / 2, 260, width, 520, 'chuva').setScrollFactor(0).setDepth(DEPTH.rain);

        // Parede com aberturas nas janelas.
        const wallKey = L.wall ?? 'parede';
        const wins = [ ...(L.windows || []) ].sort((a, b) => a.x - b.x);
        const wall = (x, y, w, h) => {
            if (w <= 0 || h <= 0) { return; }
            const ts = this.add.tileSprite(x + w / 2, y + h / 2, w, h, wallKey).setDepth(DEPTH.wall);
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
        this.lit.push(this.add.tileSprite(L.width / 2, 680, L.width, 80, L.floor ?? 'piso').setDepth(DEPTH.floor));
        this._foreground();
    }

    _buildStreet () {
        const L = this.level;
        const { width } = this.scale;
        // Céu preso à tela (parallax lento) e fachadas na altura da rua.
        this.city = this.add.tileSprite(width / 2, 260, width, 520, L.sky ?? 'cidade').setScrollFactor(0).setDepth(DEPTH.city);
        const tex = this.textures.get(L.facade).getSourceImage();
        const k = FACADE_H / tex.height;
        const facade = this.add.tileSprite(L.width / 2, FACADE_TOP + FACADE_H / 2, L.width, FACADE_H, L.facade).setDepth(DEPTH.facade);
        facade.setTileScale(k, k);
        this.lit.push(facade);
        this.lit.push(this.add.tileSprite(L.width / 2, 680, L.width, 80, L.floor ?? 'calcada').setDepth(DEPTH.floor));
        this._foreground();
    }

    _foreground () {
        // Silhuetas pretas em primeiro plano, mais rápidas que o cenário (profundidade).
        if (LOW_QUALITY) { return; }
        for (let x = 700; x < this.level.width * 1.3; x += 1500) {
            this.add.image(x, GAME_HEIGHT + 30, 'primeiro_plano').setOrigin(0.5, 1).setScrollFactor(1.3, 1).setDepth(DEPTH.foreground).setAlpha(0.92);
        }
    }

    _buildWalls () {
        for (const w of this.level.walls || []) {
            const r = this.add.rectangle(w.x + w.w / 2, 360, w.w, 720, 0x080808).setDepth(DEPTH.front);
            this.physics.add.existing(r, true);
            this.solids.push(r);
        }
    }

    _buildProps () {
        this.propImages = {};
        for (const p of this.level.props || []) {
            if (!p.texture || !this.session.check(p.if)) { continue; }
            const front = p.layer === 'front';
            const y = p.y ?? (front ? FRONT_Y : BACK_Y);
            const img = this.add.image(p.x, y, p.texture).setOrigin(0.5, 1).setDepth(front ? DEPTH.front : DEPTH.back);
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
            if (def.scale) { npc.setScale(CHAR_SCALE * def.scale); }
            this.lit.push(npc);
            this.npcs.push(npc);
            npc.setVisible(this.session.check(def.if));
            this.interactions.add({
                x: def.x, y: FLOOR_Y, label: 'Falar', iconOffset: 220,
                enabled: () => npc.visible,
                onInteract: () => {
                    npc.facePlayer(this.player);
                    npc.talk(true);
                    this.time.delayedCall(2500, () => npc.talk(false));
                    this.runDialogue(def.dialogue);
                }
            });
        }
    }

    _buildInteractions () {
        const L = this.level;
        const em = this.session.emitter;
        const say = (t) => em.emit('ui:message', t);

        for (const p of (L.props || []).filter(q => this.session.check(q.if))) {
            if (p.inspect) {
                this.interactions.add({ x: p.x, y: FLOOR_Y, label: 'Examinar', radius: p.radius ?? 110, iconOffset: 260, onInteract: () => { say(p.inspect); this.player.act('gen-think', 900); } });
            }
            if (p.use) {
                this.interactions.add({
                    x: p.x, y: FLOOR_Y, label: p.use.label, radius: p.radius ?? 110, iconOffset: 280,
                    onInteract: () => this.useProp(p)
                });
            }
        }

        this.pickupImages = [];
        for (const c of L.pickups || []) {
            if (this.session.inventory.has(c.item) || this.session.isRemoved(this.levelId, c.id)) { continue; }
            const img = this.add.image(c.x + 20, c.y ?? BACK_Y - 104, c.texture ?? 'caderno_obj').setDepth(DEPTH.detail);
            this.lit.push(img);
            this.tweens.add({ targets: img, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 }); // brilho sutil
            const entry = { def: c, img };
            this.pickupImages.push(entry);
            img.setVisible(this.session.check(c.if));
            const target = this.interactions.add({
                x: c.x, y: FLOOR_Y, label: c.label, iconOffset: 200,
                enabled: () => img.visible,
                onInteract: () => {
                    this.interactions.remove(target);
                    this.player.act('gen-pickup', 520, () => {
                        img.destroy();
                        this.pickupImages = this.pickupImages.filter(e => e !== entry);
                        this.session.markRemoved(this.levelId, c.id);
                        this.session.giveItem(c.item);
                        if (c.setFlag) { this.session.setFlag(c.setFlag); }
                        this.storePlayerPosition();
                        this.session.save();
                        if (c.closeup) { this.openOverlay({ mode: 'closeup', texture: c.closeup, title: this.session.data.items[c.item].name }); }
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
                    if (desk.needs && !this.session.check(desk.needs)) { say(desk.needsText ?? 'Ainda não.'); return; }
                    const write = () => {
                        // A arte de escrever já traz cadeira, mesa e máquina: esconde a mesa provisória da Anne.
                        this.player.startWriting(desk.x - 25);
                        this.propImages.mesa_anne?.setVisible(false);
                        em.emit('write:progress', this.session.state.flags.progresso_artigo ?? 0);
                    };
                    // Antes da primeira linha: escolher os fatos verdadeiros.
                    if (desk.facts && !this.session.state.flags.fatos_escolhidos) {
                        this.openOverlay({ mode: 'fatos', facts: desk.facts }, () => { this.session.setFlag('fatos_escolhidos'); this.session.save(); write(); });
                        return;
                    }
                    write();
                }
            });
        }

        for (const ex of Object.values(L.exits || {})) {
            this.interactions.add({
                x: ex.x, y: FLOOR_Y, radius: 100, iconOffset: 300, label: ex.label ?? 'Sair',
                enabled: () => this.session.check(ex.if),
                onInteract: () => {
                    if (ex.requires && !this.session.check(ex.requires)) { say(ex.lockedText); return; }
                    this.goTo(ex);
                }
            });
        }
    }

    // ---------------------------------------------------------------- objetos com uso
    // Ordem: já feito? -> requisito -> item antes (grampo) -> quebra-cabeça -> itens -> fala -> flag -> close-up -> diálogo.
    useProp (p) {
        const u = p.use;
        const s = this.session;
        const say = (t) => s.emitter.emit('ui:message', t);
        if (u.once && s.state.flags[u.once]) {
            if (u.goto) { this.goTo({ to: u.goto }); return; }  // porta já destrancada: só passa
            say(u.doneText ?? 'Já fiz o que precisava aqui.'); return;
        }
        if (u.requires && !s.check(u.requires)) { say(u.lockedText ?? 'Ainda não.'); return; }
        if (u.before && !s.inventory.has(u.before)) { s.giveItem(u.before); }

        const finish = () => {
            for (const id of [].concat(u.take ?? [])) { s.inventory.remove(id); }
            for (const id of [].concat(u.give ?? [])) { s.giveItem(id); }
            if (u.say) { say(u.say); }
            if (u.once) { s.setFlag(u.once); }
            this.storePlayerPosition();
            s.save();
            const after = () => {
                if (u.after) { this.runDialogue(u.after); } else if (u.goto) { this.goTo({ to: u.goto }); }
            };
            if (u.closeup) {
                this.openOverlay({ mode: 'closeup', texture: u.closeup, title: u.closeupTitle ?? this._closeupTitle(u) }, after);
            } else { after(); }
        };
        if (u.puzzle) { this.openOverlay({ ...(u.puzzleData ?? {}), mode: u.puzzle }, finish); } else { this.player.act('gen-think', 700, finish); }
    }

    _closeupTitle (u) {
        const first = [].concat(u.give ?? [])[0];
        return first ? this.session.data.items[first].name : '';
    }

    // Abre close-up ou quebra-cabeça por cima; o jogo fica pausado até fechar.
    openOverlay (data, done) {
        this.player.stop();
        this.inputState.locked = true;
        this.scene.pause();
        if (this.scene.isActive('UI')) { this.scene.sleep('UI'); }
        this.scene.launch('Overlay', {
            ...data,
            onDone: (cancelled) => {
                this.scene.stop('Overlay');
                this.scene.wake('UI');
                this.scene.resume();
                this.inputState.locked = false;
                if (!cancelled) { done?.(); }
            }
        });
        this.scene.bringToTop('Overlay');
    }

    runDialogue (id, then) {
        this._afterDialogue = then ?? null;
        this.session.emitter.emit('ui:dialogue', this.session.createDialogue(id));
    }

    // ---------------------------------------------------------------- perseguição
    _buildChase () {
        const C = this.level.chase;
        const thief = this.add.sprite(C.thief.x, FLOOR_Y, C.thief.texture, 'idle-0').setOrigin(0.5, 1).setScale(CHAR_SCALE * (C.thief.scale ?? 1)).setDepth(6);
        thief.play(`${C.thief.texture}-idle`);
        thief.setFlipX(true); // olha para ela, provocando
        this.lit.push(thief);
        const obstacles = C.obstacles.map(o => {
            const duck = o.type === 'duck';
            // Varal na frente (o pano passa na altura da cabeça); caixotes e barris no chão, na frente dela.
            const img = this.add.image(o.x, duck ? FRONT_Y + 40 : FRONT_Y - 8, o.texture).setOrigin(0.5, 1).setDepth(duck ? DEPTH.front : 9);
            this.lit.push(img);
            const ob = { ...o, img, hitAt: 0 };
            if (!duck) {
                ob.block = this.add.zone(o.x, 360, 90, 720);
                this.physics.add.existing(ob.block, true);
                this.solids.push(ob.block);
                this.interactions.add({
                    x: o.x - 110, y: FLOOR_Y, radius: 150, iconOffset: 230, label: 'Pular',
                    enabled: () => this.player.x < o.x - 30,
                    onInteract: () => this.player.vault(o.x + 110)
                });
            }
            return ob;
        });
        // O ladrão corre com um corpo de física (sem colisão): num celular lento, ele e ela desaceleram juntos.
        const runner = this.add.zone(C.thief.x, FLOOR_Y - 10, 10, 10);
        this.physics.add.existing(runner);
        const flags = this.session.state.flags;
        this.chase = { C, thief, runner, obstacles, running: false, done: Boolean(flags.recuperou_caderno || (C.next && flags[C.next.flag])) };
        if (this.chase.done) { thief.setVisible(false); }
    }

    _updateChase (delta) {
        const ch = this.chase;
        const em = this.session.emitter;
        if (ch.done || this.busy) { return; }
        const C = ch.C;
        const t = ch.thief;
        if (!ch.running) {
            // Começa quando ela se mexe depois do monólogo.
            if (this.inputState.locked || this.player.x < this.level.spawns.inicio.x + 30) { return; }
            ch.running = true;
            ch.runner.body.reset(t.x, FLOOR_Y - 10);
            ch.runner.body.setVelocityX(C.thief.speed);
            t.setFlipX(false);
            t.play(`${C.thief.texture}-run`);
        }
        // O ladrão corre sempre; pula caixotes e se abaixa nos varais sozinho.
        if (ch.lastX !== undefined && t.x !== ch.lastX) { ch.runner.body.reset(t.x, FLOOR_Y - 10); ch.runner.body.setVelocityX(C.thief.speed); } // posição mudada por fora (testes)
        t.x = Math.min(C.thief.endX, ch.runner.body.center.x);
        ch.lastX = t.x;
        // Ele também perde tempo nos obstáculos (escala os caixotes, se abaixa no varal): é aí que ela alcança.
        const slow = ch.obstacles.some(o => Math.abs(t.x - o.x) < 55);
        ch.runner.body.setVelocityX(C.thief.speed * (slow ? 0.5 : 1));
        let lift = 0;
        for (const o of ch.obstacles) {
            const d = t.x - o.x;
            if (o.type !== 'duck' && Math.abs(d) < 110) { lift = Math.cos((d / 110) * Math.PI / 2) * 90; }
        }
        t.y = FLOOR_Y - lift;

        // Varal: quem passa em pé enrosca no pano.
        const now = this.time.now;
        for (const o of ch.obstacles) {
            if (o.type === 'duck' && Math.abs(this.player.x - o.x) < 40 && !this.player.crouching && this.player.state === 'normal' && now - o.hitAt > 1500) {
                o.hitAt = now;
                this.player.stumble(800);
                this.cameras.main.shake(150, 0.004);
                em.emit('ui:message', 'O lençol bateu no meu rosto! Nos varais, passe agachada.');
            }
        }

        const gap = t.x - this.player.x;
        em.emit('chase:update', { gap, max: C.maxGap });
        if (gap < 90) { this._catchThief(); return; }
        // Perseguição em duas partes: se ela está perto quando ele chega ao fim, segue para o próximo cenário.
        if (C.next && t.x >= C.thief.endX && gap <= C.maxGap) {
            ch.done = true;
            ch.runner.body.stop();
            t.setVisible(false);
            em.emit('ui:message', C.next.text ?? 'Ele subiu! Atrás dele!');
            this.goTo({ to: C.next.to, setFlag: C.next.flag });
            return;
        }
        if (gap > C.maxGap || t.x >= C.thief.endX) { this._loseThief(); }
    }

    _catchThief () {
        const ch = this.chase;
        ch.done = true;
        ch.runner.body.stop();
        this.player.stop();
        ch.thief.play(`${ch.C.thief.texture}-idle`).setFlipX(true);
        ch.thief.y = FLOOR_Y;
        this.session.emitter.emit('chase:update', null);
        this.cameras.main.shake(200, 0.005);
        this.runDialogue(ch.C.caughtDialogue, () => {
            this.session.giveItem('caderno');
            ch.thief.setFlipX(false).play(`${ch.C.thief.texture}-run`);
            this.tweens.add({ targets: ch.thief, x: ch.thief.x + 900, alpha: 0, duration: 2200 });
            this.storePlayerPosition();
            this.session.save();
        });
    }

    _loseThief () {
        const ch = this.chase;
        const em = this.session.emitter;
        this.busy = true;
        this.inputState.locked = true;
        this.player.stop();
        ch.runner.body.stop();
        em.emit('chase:update', null);
        em.emit('ui:message', 'Ele sumiu nos becos... Vou tentar de novo.');
        this.time.delayedCall(1200, () => {
            this.cameras.main.fadeOut(400, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.player.body.reset(this.level.spawns.inicio.x, FLOOR_Y);
                ch.thief.setPosition(ch.C.thief.x, FLOOR_Y).setFlipX(true).play(`${ch.C.thief.texture}-idle`);
                ch.running = false;
                ch.runner.body.stop();
                ch.lastX = undefined;
                this.cameras.main.fadeIn(400, 0, 0, 0);
                this.inputState.locked = false;
                this.busy = false;
            });
        });
    }

    // ---------------------------------------------------------------- seguir a carruagem
    _buildFollow () {
        const F = this.level.follow;
        const done = Boolean(this.session.state.flags[F.doneFlag]);
        const car = this.add.image(done ? F.endX : F.startX, BACK_Y, F.texture).setOrigin(0.5, 1).setDepth(DEPTH.back + 1);
        this.lit.push(car);
        const alert = this.add.text(car.x - 90, BACK_Y - 300, '!', { fontFamily: FONT, fontSize: '64px', color: '#ffffff', stroke: '#000000', strokeThickness: 8 }).setOrigin(0.5).setDepth(20).setVisible(false);
        this.follow = { F, car, alert, coach: startCoachman(F), running: false, done };
    }

    _updateFollow (delta) {
        const fo = this.follow;
        const F = fo.F;
        const em = this.session.emitter;
        if (fo.done || this.busy) { return; }
        if (!fo.running) {
            // Começa quando ela anda depois do monólogo de entrada.
            if (this.inputState.locked || this.player.x < this.level.spawns.inicio.x + 30) { return; }
            fo.running = true;
        }
        const before = fo.coach.phase;
        fo.coach = stepCoachman(fo.coach, delta, F);
        if (fo.coach.phase === 'warn' && before !== 'warn') { em.emit('ui:message', F.warnText); }
        const looking = fo.coach.phase === 'look';
        // A carruagem não para enquanto ele olha: só anda mais devagar.
        fo.car.x = Math.min(F.endX, fo.car.x + F.speed * (looking ? 0.5 : 1) * delta / 1000);
        fo.alert.setPosition(fo.car.x - 90, BACK_Y - 300).setVisible(fo.coach.phase !== 'drive');
        fo.alert.setText(looking ? 'O' : '!');

        const hidden = isHidden({ inHideSpot: this.player.state === 'hidden', crouching: this.player.crouching, playerX: this.player.x, covers: this.covers });
        this.hidden = hidden;
        const sees = coachmanSees({ carX: fo.car.x, playerX: this.player.x, phase: fo.coach.phase, hidden, vision: F.vision });
        this.suspicion = stepSuspicion(this.suspicion, { sees, distance: Math.max(0, fo.car.x - this.player.x), vision: F.vision, dtMs: delta * 1.6 });
        em.emit('stealth:update', { suspicion: this.suspicion, hidden, sees });
        const gap = fo.car.x - this.player.x;
        em.emit('chase:update', { gap, max: F.maxGap, label: 'A carruagem', farText: 'Ela está se afastando!' });
        if (this.suspicion >= 1) { this._followFail(F.seenText); return; }
        if (gap > F.maxGap) { this._followFail(F.lostText); return; }
        if (fo.car.x >= F.endX) {
            fo.done = true;
            fo.alert.setVisible(false);
            em.emit('chase:update', null);
            em.emit('stealth:update', { suspicion: 0, hidden: false, sees: false });
            this.suspicion = 0;
            this.session.setFlag(F.doneFlag);
            this.storePlayerPosition();
            this.session.save();
            if (F.doneDialogue) { this.runDialogue(F.doneDialogue); }
        }
    }

    _followFail (text) {
        const fo = this.follow;
        const em = this.session.emitter;
        this.busy = true;
        this.inputState.locked = true;
        if (this.player.state === 'hidden') { this.player.leaveHiding(); em.emit('player:hidden', false); }
        this.player.stop();
        em.emit('chase:update', null);
        em.emit('ui:message', text);
        this.cameras.main.shake(180, 0.005);
        this.time.delayedCall(1300, () => {
            this.cameras.main.fadeOut(400, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.player.body.reset(this.level.spawns.inicio.x, FLOOR_Y);
                fo.car.x = fo.F.startX;
                fo.coach = startCoachman(fo.F);
                fo.running = false;
                this.suspicion = 0;
                em.emit('stealth:update', { suspicion: 0, hidden: false, sees: false });
                this.cameras.main.fadeIn(400, 0, 0, 0);
                this.inputState.locked = false;
                this.busy = false;
            });
        });
    }

    // Ancoats: o ladrãozinho surge correndo, leva o caderno e foge para os becos.
    _roubo () {
        const em = this.session.emitter;
        this.busy = true;
        this.player.stop();
        const cam = this.cameras.main;
        const thief = this.add.sprite(cam.scrollX + this.scale.width + 60, FLOOR_Y, 'ladrao', 'run-0').setOrigin(0.5, 1).setScale(CHAR_SCALE * 0.85).setDepth(11).setFlipX(true);
        this.lit.push(thief);
        if (this.lights2d) { thief.setLighting(true); }
        thief.play('ladrao-run');
        this.tweens.add({
            targets: thief, x: this.player.x + 40, duration: 900,
            onComplete: () => {
                this.session.inventory.remove('caderno');
                this.cameras.main.shake(180, 0.006);
                em.emit('ui:message', 'Meu caderno!');
                thief.setFlipX(false);
                this.tweens.add({ targets: thief, x: this.player.x + 1100, duration: 1400 });
                this.time.delayedCall(900, () => {
                    this.busy = false;
                    this.runDialogue('roubo', () => this.goTo({ to: 'ancoats_becos' }));
                });
            }
        });
    }

    _updateTriggers () {
        const flags = this.session.state.flags;
        for (const t of this.level.triggers || []) {
            if (this.player.x < t.x || (t.once && flags[t.once]) || !this.session.check(t.if)) { continue; }
            if (t.once) { this.session.setFlag(t.once); }
            if (t.action === 'roubo') { this._roubo(); }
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
        em.emit('ui:message', this.level.boss.caughtText ?? 'Chefe: "Quem está aí? Você de novo, menina? Volte para o seu balde!"');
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

    // Troca de cenário: salva já no cenário novo e reinicia esta cena (ou passa pela viagem de trem).
    goTo (exit) {
        if (this.leaving) { return; }
        if (this.player.state === 'writing') { this._stopWriting(); }
        if (this.player.state === 'hidden') { this.player.leaveHiding(); }
        this.leaving = true;
        this.busy = true;
        this.inputState.locked = true;
        this.player.stop();
        const s = this.session;
        if (exit.setFlag) { s.setFlag(exit.setFlag); }
        s.state.level = exit.to;
        s.state.player = null;
        s.save();
        const em = s.emitter;
        em.emit('stealth:update', { suspicion: 0, hidden: false, sees: false });
        em.emit('write:progress', null);
        em.emit('chase:update', null);
        this.cameras.main.fadeOut(600, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            if (exit.travel) {
                this.scene.stop('UI');
                this.scene.start('Travel', { to: exit.to });
            } else {
                this.scene.restart({ level: exit.to, spawn: exit.spawn });
            }
        });
    }

    _endChapter () {
        if (this.ended) { return; }
        this.ended = true;
        this.busy = true;
        this.inputState.locked = true;
        this.player.stop();
        this.storePlayerPosition();
        this.session.save();
        this.cameras.main.fadeOut(1200, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.session.emitter.emit('scene:end', CHAPTER_END));
    }

    storePlayerPosition () {
        if (this.player && !this.leaving) { this.session.state.player = { x: Math.round(this.player.x) }; }
    }

    // ---------------------------------------------------------------- laço
    update (time, delta) {
        const cam = this.cameras.main;
        this.city.tilePositionX = cam.scrollX * 0.25;
        if (this.rain) {
            this.rain.tilePositionX = cam.scrollX * 0.3 + time * 0.03;
            this.rain.tilePositionY = -time * 0.9;
        }
        this.weather.update(time, delta);
        updateGrain(this.look);
        // Durante uma conversa, quem faz ronda espera: ninguém é pego no meio de um diálogo.
        const talking = Boolean(this.scene.get('UI')?.dialogue);
        if (this.boss && !talking) {
            this.boss.update(time, delta);
            if (this.lantern) {
                this.lantern.x = this.boss.lanternX;
                this.lantern.intensity = this.boss.visible ? 2.4 : 0;
            }
        }
        if (this.playerLight) {
            this.playerLight.x = this.player.x;
            this.playerLight.y = this.player.y - 130;
            this.playerLight.intensity = this.player.state === 'hidden' ? 0.3 : 1.3;
        }
        // Câmera olha para o lado em que a Geneviève está virada, com transição suave.
        const lookAhead = this.player.flipX ? 100 : -100;
        cam.followOffset.x += (lookAhead - cam.followOffset.x) * Math.min(1, delta / 400);
        this.session.state.playTimeMs += delta;

        // Personagens e objetos que só aparecem depois de algo acontecer.
        for (const npc of this.npcs) { if (npc.def.if) { npc.setVisible(this.session.check(npc.def.if)); } }
        for (const e of this.pickupImages) { if (e.def.if) { e.img.setVisible(this.session.check(e.def.if)); } }

        if (this.busy) { return; }

        const move = this.inputState.getMove();
        // Na perseguição ela corre sozinha: o polegar direito fica livre para PULAR e AGACHAR.
        if (this.chase && !this.chase.done && move.x !== 0) { move.run = !move.crouch; move.dash = true; }
        if (this.player.state === 'writing' && move.x !== 0) { this._stopWriting(); }
        this.player.move(move);
        this.interactions.update();
        if (this.inputState.consumeInteract()) {
            if (this.player.state === 'writing') { this._stopWriting(); } else { this.interactions.interact(); }
        }

        if (this.level.triggers) { this._updateTriggers(); }
        if (this.chase) { this._updateChase(delta); }
        if (this.follow && !talking) { this._updateFollow(delta); }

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

        // Furtividade (só onde há chefe fazendo ronda)
        if (!this.boss || talking) { return; }
        const hidden = isHidden({ inHideSpot: this.player.state === 'hidden', crouching: this.player.crouching, playerX: this.player.x, covers: this.covers });
        const sees = bossSees({ bossX: this.boss.x, facing: this.boss.facing, playerX: this.player.x, hidden, distracted: this.boss.distracted, vision: BOSS_VISION });
        this.suspicion = stepSuspicion(this.suspicion, { sees, distance: Math.abs(this.player.x - this.boss.x), vision: BOSS_VISION, dtMs: delta });
        this.hidden = hidden;
        this.session.emitter.emit('stealth:update', { suspicion: this.suspicion, hidden, sees });
        if (this.suspicion >= 1) { this._caught(); }
    }
}
