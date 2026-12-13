import { INTERACT_RADIUS } from '../config.js';

// Escolhe o objeto interativo mais próximo do jogador e mostra um ícone sobre ele.
// Cada alvo: { x, y, label (texto ou função), radius?, onInteract(), enabled?() }
export class InteractionSystem {
    constructor (scene, player) {
        this.scene = scene;
        this.player = player;
        this.targets = [];
        this.current = null;
        this.icon = scene.add.image(0, 0, 'prompt').setVisible(false).setDepth(100000);
        // Nome da ação (Falar, Examinar, Esconder-se...) acima do ícone: o jogador sabe o que o AGIR vai fazer.
        this.label = scene.add.text(0, 0, '', {
            fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '22px', color: '#ffffff',
            backgroundColor: '#000000aa', padding: { x: 8, y: 3 }
        }).setOrigin(0.5, 1).setVisible(false).setDepth(100000);
        scene.tweens.add({ targets: this.icon, scale: { from: 0.9, to: 1.1 }, duration: 500, yoyo: true, repeat: -1 });
    }

    add (target) { this.targets.push(target); return target; }

    remove (target) { this.targets = this.targets.filter(t => t !== target); }

    update () {
        let best = null;
        let bestDist = Infinity;
        for (const t of this.targets) {
            if (t.enabled && !t.enabled()) { continue; }
            const d = Math.hypot(t.x - this.player.x, t.y - this.player.y);
            if (d < (t.radius ?? INTERACT_RADIUS) && d < bestDist) { best = t; bestDist = d; }
        }
        this.current = best;
        this.icon.setVisible(Boolean(best));
        const text = best ? (typeof best.label === 'function' ? best.label() : best.label) : '';
        this.label.setVisible(Boolean(text));
        if (best) {
            const y = best.y - (best.iconOffset ?? 90);
            this.icon.setPosition(best.x, y);
            if (text) { this.label.setText(text).setPosition(best.x, y - 22); } // acima do ícone, sem cobrir rostos
        }
    }

    interact () {
        if (this.current) { this.current.onInteract(); return true; }
        return false;
    }
}
