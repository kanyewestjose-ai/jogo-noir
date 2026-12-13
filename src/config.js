// Constantes globais. Parâmetros de URL úteis para testar no celular:
//   ?debug=1     mostra corpos de física, FPS e expõe window.__game
//   ?touch=1     força os controles de toque mesmo no computador
//   ?quality=low desliga luzes e filtros (aparelhos fracos)
//   ?canvas=1    desenha sem WebGL (para aparelhos onde a tela fica preta)
const params = new URLSearchParams(globalThis.location?.search ?? '');

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const DEBUG = params.has('debug');
export const FORCE_TOUCH = params.has('touch');
const savedQuality = (() => { try { return globalThis.localStorage?.getItem('noir-quality'); } catch { return null; } })();
// ?quality=low, ou a opção "Gráficos: leve" do menu (guardada no aparelho).
export const LOW_QUALITY = params.get('quality') === 'low' || (params.get('quality') !== 'high' && savedQuality === 'low');
export const FORCE_CANVAS = params.has('canvas'); // ?canvas=1 usa o desenho sem WebGL (sem luzes e filtros)

// Câmera lateral: todo mundo pisa na mesma linha do chão.
export const FLOOR_Y = 660;
export const CHAR_SCALE = 1.15; // escala dos personagens provisórios (quadros de 96x192)
export const GEN_SCALE = 0.75;  // Geneviève desenhada: 300 px de altura no quadro de 260x330 -> 225 px na tela

export const PLAYER_WALK_SPEED = 170;
export const PLAYER_RUN_SPEED = 300;
export const PLAYER_CROUCH_SPEED = 80;
export const INTERACT_RADIUS = 110;

// Chefe e furtividade
export const BOSS_SPEED = 70;
export const BOSS_VISION = 420;        // alcance do olhar (px), só para o lado em que ele olha
export const WRITE_SECONDS = 9;        // tempo total de escrita do artigo

// Paleta noir: só tons de cinza. Use estes nomes em vez de números soltos.
export const COLORS = {
    black: 0x000000,
    ink: 0x0b0b0b,
    shadow: 0x1a1a1a,
    asphalt: 0x2b2b2b,
    concrete: 0x4a4a4a,
    fog: 0x9a9a9a,
    paper: 0xd8d8d8,
    white: 0xffffff
};

export const FONT = 'Georgia, "Times New Roman", serif';
