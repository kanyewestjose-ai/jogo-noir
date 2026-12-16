// Seguir a carruagem sem ser vista. Regras sem Phaser (testáveis no Node).
// O cocheiro dirige olhando para a frente; de tempos em tempos avisa (vira a cabeça) e olha para trás.
// Fases: 'drive' -> 'warn' -> 'look' -> 'drive' ...  Durações de 'drive' seguem cfg.pattern, em ciclo.

export function startCoachman (cfg) {
    return { phase: 'drive', t: cfg.pattern[0], i: 0 };
}

export function stepCoachman (st, dtMs, cfg) {
    let { phase, t, i } = st;
    t -= dtMs;
    while (t <= 0) {
        if (phase === 'drive') { phase = 'warn'; t += cfg.warnMs; } else if (phase === 'warn') { phase = 'look'; t += cfg.lookMs; } else { phase = 'drive'; i += 1; t += cfg.pattern[i % cfg.pattern.length]; }
    }
    return { phase, t, i };
}

// O cocheiro vê a jogadora agora? Atrás da carruagem, olhando para trás, dentro do alcance e sem esconderijo.
// Quem chega colado na carruagem é visto mesmo sem ele olhar (o cavalo se assusta, ele se vira).
export function coachmanSees ({ carX, playerX, phase, hidden, vision, tooClose = 70 }) {
    const gap = carX - playerX;
    if (gap < tooClose) { return true; }
    if (phase !== 'look' || hidden) { return false; }
    return gap <= vision;
}
