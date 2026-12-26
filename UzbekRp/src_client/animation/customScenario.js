
const customScenarioMap = new Map();
class CustomScenario {
    constructor(data) {
        this.name = data;
        customScenarioMap.set(data, this);
    }
    isActive(player) {
        return player.cSen === this.name;
    }
    onStart(player) {}
    onStartForNew(player) {}
    onEnd(player) {}
}

/** downtown GTA5RP: prop + anim while shared cSen is set */
class CustomScenarioAnimWithItem extends CustomScenario {
    constructor(name, item, dict, aName, flag) {
        super(name);
        this.item = item;
        this.dict = dict;
        this.aName = aName;
        this.flag = flag;
    }
    onStart(player) {
        const apply = () => {
            if (!mp.players.exists(player) || !player.handle) return;
            const items = Array.isArray(this.item) ? this.item : [this.item];
            items.forEach((it) => {
                try { mp.attachments.addFor(player, mp.game.joaat(it)); } catch (e) {}
            });
            player.clearTasksImmediately();
            if (this.dict && this.aName) {
                player.taskPlayAnim(this.dict, this.aName, 1, 0, -1, this.flag, 1, false, false, false);
            }
        };
        if (!this.dict) return apply();
        if (typeof global.requestAnimDict === 'function') {
            global.requestAnimDict(this.dict).then(apply).catch(apply);
        } else {
            mp.game.streaming.requestAnimDict(this.dict);
            apply();
        }
    }
    onStartForNew(player) { this.onStart(player); }
    onEnd(player) {
        if (!mp.players.exists(player) || !player.handle) return;
        const items = Array.isArray(this.item) ? this.item : [this.item];
        items.forEach((it) => {
            try { mp.attachments.removeFor(player, mp.game.joaat(it)); } catch (e) {}
        });
        player.clearTasksImmediately();
    }
}

global.CustomScenario = CustomScenario;
global.CustomScenarioAnimWithItem = CustomScenarioAnimWithItem;

gm.events.add("playerStreamIn", (entity) => {
    const data = entity.cSen;

    if (data) {
        const customScenario = customScenarioMap.get(data);
        if (customScenario)
            customScenario.onStartForNew(entity);
    }
});

mp.events.addDataHandler("cSen", function (entity, data) {
    if (entity) {
        if (entity.cSen) {
            if (entity.handle !== 0) {
                const customScenario = customScenarioMap.get(entity.cSen);
                if (customScenario)
                    customScenario.onEnd(entity);
            }
            delete entity.cSen;
        }

        if (null !== data) {
            if (entity.handle !== 0) {
                const customScenario = customScenarioMap.get(data);
                if (customScenario)
                    customScenario.onStart(entity);
            }

            entity.cSen = data;
        }
    }
});