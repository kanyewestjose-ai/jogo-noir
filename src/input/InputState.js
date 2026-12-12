// Junta teclado e toque num só lugar. A UIScene escreve aqui; a ExplorationScene só lê.
// Câmera lateral: só existe movimento horizontal, mais correr e agachar.
export class InputState {
    constructor () {
        this.touch = { x: 0, run: false, crouch: false }; // joystick virtual (-1..1) e botões
        this.keys = null;                                  // preenchido pela UIScene
        this.crouchToggle = false;                         // tecla C liga/desliga
        this.locked = false;                               // true durante diálogo, inventário e pausa
        this._interact = false;
    }

    getMove () {
        if (this.locked) { return { x: 0, run: false, crouch: false }; }
        let x = this.touch.x;
        let run = this.touch.run;
        let crouch = this.touch.crouch || this.crouchToggle;
        const k = this.keys;
        if (k) {
            const kx = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
            if (kx) { x = kx; }
            run = run || k.shift.isDown;
            crouch = crouch || k.down.isDown || k.s.isDown;
        }
        if (Math.abs(x) < 0.2) { x = 0; } // zona morta
        x = Math.max(-1, Math.min(1, x));
        if (crouch) { run = false; }
        return { x, run, crouch };
    }

    queueInteract () { this._interact = true; }

    consumeInteract () {
        const v = this._interact && !this.locked;
        this._interact = false;
        return v;
    }
}
