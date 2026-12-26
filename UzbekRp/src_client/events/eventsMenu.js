// У NPC «Саня» (арена) — только через приложение «Арена» на телефоне рядом с ареной.
gm.events.add('eventsMenuShow', () => {
    try {
        if (typeof global.lifeHudPhoneHandleAction === 'function') {
            global.lifeHudPhoneHandleAction('arena');
            return;
        }
        mp.events.call('notify', 4, 9, 'Откройте приложение «Арена» на телефоне', 3000);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'events/eventsMenu', 'eventsMenuShow', e.toString());
    }
});

gm.events.add('eventsMenuHide', () => {
    try {
        if (typeof global.closeLifeHudActiveMenu === 'function' && global.closeLifeHudActiveMenu()) {
            return;
        }
        if (!global.eventsMenuActive) return;
        mp.gui.emmit(`window.router.setHud();`);
        global.menuClose();
        global.eventsMenuActive = false;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'events/eventsMenu', 'eventsMenuHide', e.toString());
    }
});

gm.events.add('selectEventClient', (index) => {
    mp.events.call('eventsMenuHide');
    mp.events.callRemote('selectEventServer', index);
});
