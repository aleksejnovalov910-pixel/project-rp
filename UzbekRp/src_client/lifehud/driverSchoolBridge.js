let driverSchoolOpen = false;

function bootDriverSchoolMenu() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function openDriverSchoolMenu(menuName, payload) {
    try {
        driverSchoolOpen = true;
        bootDriverSchoolMenu();
        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu(menuName, payload || {});
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/driverSchoolBridge', 'openMenu', e.toString());
    }
}

function openDriverSchoolText() {
    openDriverSchoolMenu('driverSchool_text');
}

function openDriverSchoolTheoryConfirm() {
    openDriverSchoolMenu('driverSchool_theoryConfirm');
}

function openDriverSchoolPracticeConfirm() {
    openDriverSchoolMenu('driverSchool_practiceConfirm');
}

function openDriverSchoolTest(json) {
    openDriverSchoolMenu('driverSchool_test', json);
}

function closeDriverSchoolMenu() {
    driverSchoolOpen = false;
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('driverSchool_text');
        global.lifeHudCloseMenu('driverSchool_test');
        global.lifeHudCloseMenu('driverSchool_theoryConfirm');
        global.lifeHudCloseMenu('driverSchool_practiceConfirm');
    }
    global.menuClose();
}

global.closeDriverSchoolMenu = closeDriverSchoolMenu;

gm.events.add('client_driverSchool_openText', openDriverSchoolText);
gm.events.add('client_driverSchool_openTheoryConfirm', openDriverSchoolTheoryConfirm);
gm.events.add('client_driverSchool_openPracticeConfirm', openDriverSchoolPracticeConfirm);
gm.events.add('client_driverSchool_startTest', openDriverSchoolTest);
gm.events.add('client_driverSchool_closePracticeConfirm', closeDriverSchoolMenu);

gm.events.add('client.lifehud.driverSchool.confirmTheory', () => {
    try {
        mp.events.callRemote('server_driverSchool_confirmTheory');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/driverSchoolBridge', 'confirmTheory', e.toString());
    }
});

gm.events.add('client.lifehud.driverSchool.confirmPractice', () => {
    try {
        mp.events.callRemote('server_driverSchool_confirmPractice');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/driverSchoolBridge', 'confirmPractice', e.toString());
    }
});

gm.events.add('client.lifehud.driverSchool.cancelPractice', () => {
    try {
        mp.events.callRemote('server_driverSchool_cancelPractice');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/driverSchoolBridge', 'cancelPractice', e.toString());
    }
});

gm.events.add('client.lifehud.driverSchool.endTest', (json) => {
    try {
        mp.events.callRemote('server_driverSchool_endTest', json);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/driverSchoolBridge', 'endTest', e.toString());
    }
});
