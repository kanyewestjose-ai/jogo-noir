import Phaser from 'phaser';

// Toca sons de forma segura: se o arquivo ainda não existe no projeto, não quebra o jogo.
// Enquanto não houver áudio gravado, gera uma chuva sintética com Web Audio (ruído filtrado).
export class AudioManager {
    constructor (scene) {
        this.scene = scene;
        this.sound = scene.sound;
        this.rainNode = null;
    }

    sfx (key, config = {}) {
        if (!this.scene.cache.audio.exists(key)) { return false; }
        return this.sound.play(key, config);
    }

    music (key, { volume = 0.5 } = {}) {
        if (!this.scene.cache.audio.exists(key)) { return null; }
        const existing = this.sound.get(key);
        if (existing?.isPlaying) { return existing; }
        const m = this.sound.add(key, { loop: true, volume });
        if (this.sound.locked) {
            this.sound.once(Phaser.Sound.Events.UNLOCKED, () => m.play());
        } else {
            m.play();
        }
        return m;
    }

    // Chuva sintética. Só em Web Audio. Retorna false se não for possível.
    startSyntheticRain (volume = 0.06) {
        const ctx = this.sound.context;
        if (!ctx || this.rainNode) { return false; }
        const seconds = 2;
        const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
        const ch = buffer.getChannelData(0);
        for (let i = 0; i < ch.length; i++) { ch[i] = Math.random() * 2 - 1; }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        const gain = ctx.createGain();
        gain.gain.value = volume;
        // Conecta ao destino mestre do Phaser: respeita o mudo e o volume global.
        src.connect(filter).connect(gain).connect(this.sound.destination);
        src.start();
        this.rainNode = { src, gain };
        return true;
    }

    stopSyntheticRain () {
        if (!this.rainNode) { return; }
        try { this.rainNode.src.stop(); } catch { /* já parado */ }
        this.rainNode.src.disconnect();
        this.rainNode = null;
    }
}
