const clientName = "client.battlepass.";

let isBattlePassOpen = false;

gm.events.add(clientName + "open", () => {});

gm.events.add(clientName + "show", () => {});

gm.events.add(clientName + "close", () => {
    if (!isBattlePassOpen)
        return;

    mp.gui.emmit(`window.router.setHud();`);
    global.menuClose();
    isBattlePassOpen = false;
});
