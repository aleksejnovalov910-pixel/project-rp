// ELEVATOR //
var liftcBack = "";

function openFbiLiftListMenu() {
    if (typeof global.isListMenuOpen === 'function' && global.isListMenuOpen()) return;

    const teleportFloor = (floor) => {
        mp.events.callRemote("fbilift", floor);
    };

    mp.events.call('hud.cEnter');

    global.createMenuList({
        toPlayer: "auto",
        items: [
            [translateText("Гараж"), () => teleportFloor(0)],
            [translateText("Холл"), () => teleportFloor(1)],
            [translateText("Офис"), () => teleportFloor(4)],
            [translateText("Верхний этаж"), () => teleportFloor(5)],
            [translateText("Отмена"), () => {}],
        ],
    });
}

function openLift(type, cBack) {
    if (global.menuCheck()) return;

    if (type === 0 && cBack === "fbilift") {
        openFbiLiftListMenu();
        return;
    }

    let floors = [
        [translateText("Гараж"), translateText("1 этаж"), translateText("49 этаж"), translateText("Крыша")],
        [translateText("Гараж"), translateText("Бункер"), translateText("Крыша"), translateText("Склад")]
    ];
    mp.gui.emmit(`window.router.setView("PlayerLift", ${JSON.stringify (floors[type])})`);
    global.menuOpen();
    liftcBack = cBack;
}

function closeLift() {
    global.menuClose();
    mp.gui.emmit(`window.router.setHud();`);
    liftcBack = "";
}

gm.events.add('openlift', (type, cBack) => {
    openLift(type, cBack);
});

gm.events.add('lift', (act, data) => {
    switch (act) {
        case "stop":
            closeLift();
            break;
        case "start":
            mp.events.callRemote(liftcBack, data);
            closeLift();
            break;
    }
});