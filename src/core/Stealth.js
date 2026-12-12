// Regras de furtividade, sem Phaser (testáveis no Node).
// O chefe só enxerga para o lado em que está virado, até "vision" pixels.

// O chefe vê a jogadora agora?
export function bossSees ({ bossX, facing, playerX, hidden, distracted, vision }) {
    if (hidden || distracted) { return false; }
    const dx = playerX - bossX;
    if (Math.abs(dx) > vision) { return false; }
    // facing: 1 = direita, -1 = esquerda. Bem colado nas costas ele também percebe.
    return Math.sign(dx) === facing || Math.abs(dx) < 40;
}

// Suspeita de 0 a 1. Sobe rápido quando visto (mais rápido de perto) e desce devagar.
export function stepSuspicion (value, { sees, distance, vision, dtMs }) {
    const dt = dtMs / 1000;
    if (sees) {
        const closeness = 1 - Math.min(distance, vision) / vision; // 0 longe, 1 colado
        return Math.min(1, value + dt * (0.55 + closeness * 0.9));
    }
    return Math.max(0, value - dt * 0.25);
}

// Escondida = dentro de um esconderijo, ou agachada atrás de uma mesa da frente.
export function isHidden ({ inHideSpot, crouching, playerX, covers }) {
    if (inHideSpot) { return true; }
    if (!crouching) { return false; }
    return covers.some(c => Math.abs(playerX - c.x) <= c.half);
}
