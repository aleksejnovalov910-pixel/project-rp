let smartphoneScenarioList = [];
class PhoneScenarioBase extends global.CustomScenario {
    constructor() {
        super("cphone_base");
    }
    async onStart(player) {
        global.requestAnimDict("cellphone@str").then(async () => {
            if (!mp.players.exists(player) || !player.handle) return;
            mp.attachments.addFor(player, mp.game.joaat("phonecall"));
            player.taskPlayAnim(
                "cellphone@str",
                "cellphone_text_press_a",
                8,
                0,
                -1,
                49,
                0,
                false,
                false,
                false
            );
        });
    }
    onStartForNew(player) {
        this.onStart(player);
    }
    onEnd(player) {
        if (mp.players.exists(player) && player.handle) {
            mp.attachments.removeFor(player, mp.game.joaat("phonecall"));
            player.stopAnimTask("cellphone@str", "cellphone_text_press_a", 3);
        }

        if (player === global.localplayer) {
            if (isPlayerHasAnyPhoneScenario(global.localplayer)) return;
            try {
                mp.game.invoke('0x3BC861DF703E5097');
            } catch (e) {}
        }
    }
}
smartphoneScenarioList.push(new PhoneScenarioBase());
class PhoneScenarioCall extends global.CustomScenario {
    constructor() {
        super("cphone_call");
    }
    async onStart(player) {
        if (player === global.localplayer) {
            player.taskUseMobilePhone(1);
            return;
        }
        global.requestAnimDict("anim@cellphone@in_car@ds").then(async () => {
            if (mp.players.exists(player) && 0 !== player.handle) {
                mp.attachments.addFor (player, mp.game.joaat("phonecall"));
                player.taskPlayAnim("anim@cellphone@in_car@ds", "cellphone_call_listen_base", 8, 0, -1, 49, 0, false, false, false)
            }
        });
    }
    onStartForNew(player) {
        this.onStart(player);
    }
    onEnd(player) {
        if (player === global.localplayer) {
            player.taskUseMobilePhone(0);
            return;
        }
        if (mp.players.exists(player) && 0 !== player.handle) {
            mp.attachments.removeFor(player, mp.game.joaat("phonecall"));
            player.stopAnimTask("anim@cellphone@in_car@ds", "cellphone_call_listen_base", 3)
            //player.vehicle ? player.stopAnimTask("cellphone@str", "cellphone_text_press_a", 3) : player.clearTasksImmediately()
        }
    }
}
smartphoneScenarioList.push(new PhoneScenarioCall());

function startLocalPhoneHoldAnim() {
    global.requestAnimDict('cellphone@str').then(() => {
        const lp = global.localplayer;
        if (!mp.players.exists(lp) || !lp.handle) return;
        mp.attachments.addFor(lp, mp.game.joaat('phonecall'));
        lp.taskPlayAnim('cellphone@str', 'cellphone_text_press_a', 8, 0, -1, 49, 0, false, false, false);
    });
}

function stopLocalPhoneHoldAnim() {
    const lp = global.localplayer;
    if (!mp.players.exists(lp) || !lp.handle) return;
    mp.attachments.removeFor(lp, mp.game.joaat('phonecall'));
    lp.stopAnimTask('cellphone@str', 'cellphone_text_press_a', 3);
    try {
        mp.game.invoke('0x3BC861DF703E5097');
    } catch (e) {}
}

global.startLocalPhoneHoldAnim = startLocalPhoneHoldAnim;
global.stopLocalPhoneHoldAnim = stopLocalPhoneHoldAnim;

gm.events.add('client.phone.onOpen', () => {
    startLocalPhoneHoldAnim();
});

gm.events.add('client.phone.close', () => {
    stopLocalPhoneHoldAnim();
});

const isPlayerHasAnyPhoneScenario = (player) => {
    const name = player.cSen;
    return "cphone_base" === name || "cphone_call" === name;
};

gm.events.add("client.phone.anim", async (playerId, type) => {
    const player = mp.players.atRemoteId(playerId);
    if (!mp.players.exists(player) || !player.handle) return;

    if (player === global.localplayer && type === 1) {
        global.requestAnimDict("cellphone@self").then(async () => {
            if (mp.players.exists(player) && player.handle) {
                player.taskPlayAnim("cellphone@self", "selfie", 4, 4, -1, 49, 0, false, false, false);
            }
        });
        return;
    }

    if (player === global.localplayer) return;

    if (0 === type) {
            for (const scenario of smartphoneScenarioList)
                if (scenario.isActive(player)) {
                    scenario.onStart(player);
                    break;
                }
        } else if (1 === type) {
            global.requestAnimDict("cellphone@self").then(async () => {
                if (mp.players.exists(player) && player.handle) {
                    player.taskPlayAnim("cellphone@self", "selfie", 4, 4, -1, 49, 0, false, false, false);
                }
            });
        }
});