import Phaser from 'phaser';

// O "visual noir" da câmera: preto e branco, contraste alto, vinheta e granulação de filme.
// Filtros e luzes só existem em WebGL: sempre verifique o renderer antes (no Canvas, o jogo
// continua funcionando, só fica sem esses efeitos).
export function applyNoirCamera (scene, { lowQuality = false, contrast = 0.35, vignette = 0.55 } = {}) {
    const cam = scene.cameras.main;
    const result = { webgl: scene.renderer.type === Phaser.WEBGL, colorMatrix: null, vignette: null, grain: null };

    if (result.webgl && !lowQuality) {
        const cm = cam.filters.internal.addColorMatrix();
        cm.colorMatrix.grayscale(1);
        cm.colorMatrix.contrast(contrast, true);
        result.colorMatrix = cm;
        if (vignette > 0) { result.vignette = cam.filters.external.addVignette(0.5, 0.5, 0.8, vignette); }
    }

    // Granulação: funciona em WebGL e Canvas.
    const { width, height } = scene.scale;
    result.grain = scene.add.tileSprite(width / 2, height / 2, width, height, 'grain')
        .setScrollFactor(0).setAlpha(lowQuality ? 0.04 : 0.07).setDepth(300000)
        .setBlendMode(Phaser.BlendModes.SCREEN);
    return result;
}

export function updateGrain (look) {
    if (!look?.grain) { return; }
    look.grain.tilePositionX = Math.random() * 256;
    look.grain.tilePositionY = Math.random() * 256;
}

// Luzes dinâmicas (só WebGL): luminárias e janelas do cenário (level.lights).
// Retorna a lista de luzes criadas; quem chama pode acrescentar outras (ex.: o lampião do chefe).
export function setupLights (scene, level, litObjects, { lowQuality = false } = {}) {
    if (scene.renderer.type !== Phaser.WEBGL || lowQuality) { return null; }
    scene.lights.enable().setAmbientColor(level.ambient ?? 0x303030);
    for (const obj of litObjects) { obj.setLighting(true); }
    const lights = [];
    for (const l of level.lights || []) {
        const light = scene.lights.addLight(l.x, l.y, l.radius ?? 300, 0xffffff, l.intensity ?? 1.5);
        lights.push(light);
        if (l.flicker === false) { continue; }
        // Tremulação irregular de lâmpada velha.
        scene.time.addEvent({
            delay: Phaser.Math.Between(2200, 5200),
            loop: true,
            callback: () => {
                if (Math.random() < 0.6) { return; }
                scene.tweens.add({ targets: light, intensity: l.intensity * 0.35, duration: 60, yoyo: true, repeat: Phaser.Math.Between(1, 2) });
            }
        });
    }
    return lights;
}
