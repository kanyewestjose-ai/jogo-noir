import { Emitter } from './Emitter.js';
import { createNewState } from './GameState.js';
import { Inventory } from './Inventory.js';
import { QuestSystem } from './QuestSystem.js';
import { DialogueRunner } from './DialogueRunner.js';
import { SaveSystem } from './SaveSystem.js';
import { checkCondition } from './conditions.js';

// Fachada da lógica do jogo: estado + inventário + missões + diálogos + save.
// Não importa o Phaser: as cenas falam com ela, e os testes também.
export class GameSession {
    constructor ({ items, quests, dialogues, saves = new SaveSystem(), slot = 'slot1' }) {
        this.data = { items, quests, dialogues };
        this.saves = saves;
        this.slot = slot;
        this.emitter = new Emitter();
        this.setState(createNewState());
    }

    setState (state) {
        this.state = state;
        this.inventory = new Inventory(state, this.data.items, this.emitter);
        this.quests = new QuestSystem(state, this.data.quests, this.emitter);
        this.emitter.emit('state:replaced');
    }

    newGame () {
        this.setState(createNewState());
        this.quests.start('cena1');
    }

    check (cond) { return checkCondition(cond, this.state); }

    setFlag (key, value = true) {
        this.state.flags[key] = value;
        this.emitter.emit('flag:changed', { key, value });
        this.quests.evaluate();
    }

    giveItem (id) {
        const added = this.inventory.add(id);
        if (added) {
            this.emitter.emit('item:received', { id, name: this.data.items[id].name });
            this.quests.evaluate();
        }
        return added;
    }

    markRemoved (level, objectId) {
        (this.state.removed[level] ||= []).push(objectId);
    }

    isRemoved (level, objectId) {
        return (this.state.removed[level] || []).includes(objectId);
    }

    createDialogue (id) {
        return new DialogueRunner(this.data.dialogues[id], this.state, {
            setFlag: (k, v) => this.setFlag(k, v),
            giveItem: (itemId) => this.giveItem(itemId),
            takeItem: (itemId, qty) => this.inventory.remove(itemId, qty),
            startQuest: (questId) => this.quests.start(questId)
        });
    }

    hasSave () { return this.saves.has(this.slot); }

    save () {
        const result = this.saves.save(this.slot, this.state);
        this.emitter.emit('game:saved', result);
        return result;
    }

    load () {
        const state = this.saves.load(this.slot);
        if (!state) { return false; }
        this.setState(state);
        return true;
    }
}
