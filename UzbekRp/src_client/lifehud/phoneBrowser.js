// Smartphone2 — отдельный CEF поверх main HUD (main остаётся активным для отрисовки HUD)

const PHONE_BROWSER_URL = 'package://interface/lifehud/gta5rpPhone/phone/index.html';

let phoneBrowser = null;
let phoneBrowserOpen = false;
let phoneBrowserReady = false;
let phoneCloseTimer = null;

function ensurePhoneBrowserInput(browser) {
    if (!browser || !mp.browsers.exists(browser)) return;
    try {
        browser.markAsChat = false;
        browser.active = true;
        const open = phoneBrowserOpen || phoneBrowserReady || global.isPhoneOpen;
        // Mouse → CEF (клики по иконкам). Клавиатура → игре, иначе нельзя ходить/бегать.
        // Клаву CEF отдаём только в текстовом поле (isFocusInput).
        if (typeof browser.mouseInputEnabled !== 'undefined') browser.mouseInputEnabled = !!open;
        if (typeof browser.inputEnabled !== 'undefined') {
            browser.inputEnabled = !!(open && global.isFocusInput);
        }
    } catch (e) {}
}

global.syncPhoneBrowserKeyboard = function () {
    ensurePhoneBrowserInput(phoneBrowser);
};

function setMainHudInputForPhone(active) {
    try {
        const main = global.mainBrowser;
        if (!main || !mp.browsers.exists(main)) return;
        main.active = true;
        if (typeof main.mouseInputEnabled !== 'undefined') {
            main.mouseInputEnabled = !active;
        }
    } catch (e) {}
}

function destroyPhoneBrowser() {
    if (phoneBrowser && mp.browsers.exists(phoneBrowser)) {
        try {
            phoneBrowser.active = false;
            phoneBrowser.destroy();
        } catch (e) {}
    }
    phoneBrowser = null;
    phoneBrowserReady = false;
    global.phoneBrowser = null;
    global.smartphoneBrowser = null;
}

function ensurePhoneBrowser(recreate) {
    if (!recreate && phoneBrowser && mp.browsers.exists(phoneBrowser)) {
        ensurePhoneBrowserInput(phoneBrowser);
        return phoneBrowser;
    }

    destroyPhoneBrowser();
    phoneBrowser = mp.browsers.new(`${PHONE_BROWSER_URL}?v=${Date.now()}`);
    global.phoneBrowser = phoneBrowser;
    global.smartphoneBrowser = phoneBrowser;
    ensurePhoneBrowserInput(phoneBrowser);
    return phoneBrowser;
}

function schedulePhoneBrowserWake() {
    [0, 150, 500].forEach((ms) => {
        setTimeout(() => {
            if (!phoneBrowserOpen && !global.isPhoneOpen) return;
            if (!phoneBrowser || !mp.browsers.exists(phoneBrowser)) return;
            if (phoneBrowserReady) return;
            ensurePhoneBrowserInput(phoneBrowser);
            setMainHudInputForPhone(true);
            openSmartphoneUi();
        }, ms);
    });
}

function getServerClock() {
    const now = new Date();
    return { hour: now.getHours(), min: now.getMinutes() };
}

function execPhoneBrowser(code) {
    if (!code) return false;
    if (!phoneBrowser || !mp.browsers.exists(phoneBrowser)) return false;
    try {
        phoneBrowser.active = true;
        phoneBrowser.execute(code);
        return true;
    } catch (e) {
        return false;
    }
}

function pushCharacterIdToBrowser() {
    try {
        const characterId = global.localplayer
            ? parseInt(global.localplayer.getVariable('characterId'), 10) || 0
            : 0;
        if (characterId <= 0) return;
        execPhoneBrowser(`
            (function () {
                try {
                    myCharacterId = ${characterId};
                    if (typeof smartphone_setHttpServerData === 'function') {
                        smartphone_setHttpServerData('life5rp://smartphone', ${characterId}, 'local');
                    }
                    if (typeof window.smartphoneInstallHttpBridge === 'function') {
                        window.smartphoneInstallHttpBridge();
                    }
                } catch (e) {}
            })();
        `);
    } catch (e) {}
}

function openSmartphoneUi() {
    if (global.isGameBrowserOpen) return;
    if (global.__rpBrowserPhoneSuspended) return;
    const clock = getServerClock();
    const hh = String(clock.hour).padStart(2, '0');
    const mm = String(clock.min).padStart(2, '0');
    if (typeof global.gta5rpPhoneOpenUi === 'function') {
        global.gta5rpPhoneOpenUi({ time: `${hh}:${mm}`, battery: 100 });
        phoneBrowserReady = phoneBrowserReady || false;
        if (!phoneBrowserReady) schedulePhoneBrowserWake();
        return;
    }
    const opened = execPhoneBrowser(`
        (function () {
            try {
                if (window.phoneUI && typeof window.phoneUI.open === 'function') {
                    window.phoneUI.open({ time: '${hh}:${mm}', battery: 100 });
                    return true;
                }
            } catch (e) {}
            return false;
        })();
    `);

    if (!opened || !phoneBrowserReady) {
        schedulePhoneBrowserWake();
    }
}

function closeSmartphoneUi() {
    if (typeof global.gta5rpPhoneHideUi === 'function') {
        global.gta5rpPhoneHideUi();
        return;
    }
    execPhoneBrowser(`
        (function () {
            try {
                if (window.phoneUI && typeof window.phoneUI.hideSilent === 'function') window.phoneUI.hideSilent();
                else if (document.querySelector('#phone')) document.querySelector('#phone').hidden = true;
            } catch (e) {}
        })();
    `);
}

function syncSmartphoneHudState(isOpen) {
    global.isSmartphoneOpen = !!isOpen;
}

global.lifeHudPhonePushProfileToBrowser = function (data) {
    pushCharacterIdToBrowser();
    if (!data || typeof data !== 'object') return;
    try {
        const json = JSON.stringify(data)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        execPhoneBrowser(
            `(function(){try{if(typeof lifeHudPhoneSetProfile==='function')lifeHudPhoneSetProfile(JSON.parse('${json}'));}catch(e){}})();`
        );
    } catch (e) {}
};
global.lifeHudPhonePushLotteryToBrowser = function (payload) {
    if (!payload || typeof payload !== 'object') return;
    try {
        const json = JSON.stringify(payload)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'");
        execPhoneBrowser(
            `(function(){try{if(typeof lifeHudPhoneSetLottery==='function')lifeHudPhoneSetLottery(JSON.parse('${json}'));}catch(e){}})();`
        );
    } catch (e) {}
};
global.lifeHudPhonePushBankBalanceToBrowser = function (balance) {
    try {
        const bal = Number(balance) || 0;
        execPhoneBrowser(
            `(function(){try{if(typeof lifeHudPhoneSetBankBalance==='function')lifeHudPhoneSetBankBalance(${bal});}catch(e){}})();`
        );
    } catch (e) {}
};
global.syncSmartphoneHudState = syncSmartphoneHudState;
global.smartphoneBrowserExecute = execPhoneBrowser;

global.prewarmPhoneBrowser = function () {
    if (!global.loggedin) return;
    ensurePhoneBrowser(false);
    if (phoneBrowser) phoneBrowser.active = false;
};

/** Destroy phone CEF while RP browser is open (dual CEF crashes RAGE). */
global.destroyPhoneBrowserForRp = function () {
    try {
        phoneBrowserOpen = false;
        syncSmartphoneHudState(false);
        setMainHudInputForPhone(false);
        if (phoneCloseTimer) {
            clearTimeout(phoneCloseTimer);
            phoneCloseTimer = null;
        }
        destroyPhoneBrowser();
    } catch (e) {}
};

function openPhoneBrowser() {
    try {
        if (!global.loggedin) return false;

        /* Stuck RP flag — clear only if RP CEF is gone */
        if (global.isGameBrowserOpen) {
            const rpAlive =
                global.rpBrowserBrowser &&
                mp.browsers.exists(global.rpBrowserBrowser);
            if (rpAlive) return false;
            global.isGameBrowserOpen = false;
            global.__rpBrowserPhoneSuspended = false;
            global.__rpBrowserPhoneWasOpen = false;
        }

        if (phoneCloseTimer) {
            clearTimeout(phoneCloseTimer);
            phoneCloseTimer = null;
        }

        global.__rpBrowserPhoneSuspended = false;

        if (phoneBrowserOpen) {
            ensurePhoneBrowserInput(phoneBrowser);
            setMainHudInputForPhone(true);
            openSmartphoneUi();
            return true;
        }

        phoneBrowserOpen = true;
        syncSmartphoneHudState(true);
        global.menuOpen(true);

        const browser = ensurePhoneBrowser(false);
        browser.active = true;
        ensurePhoneBrowserInput(browser);
        setMainHudInputForPhone(true);
        openSmartphoneUi();
        schedulePhoneBrowserWake();

        mp.gui.cursor.show(true, true);
        mp.gui.cursor.visible = true;

        return true;
    } catch (e) {
        phoneBrowserOpen = false;
        syncSmartphoneHudState(false);
        setMainHudInputForPhone(false);
        try {
            global.menuClose();
        } catch (err) {}
        mp.events.callRemote('client_trycatch', 'lifehud/phoneBrowser', 'open', e.toString());
        return false;
    }
}

function closePhoneBrowser() {
    if (!phoneBrowserOpen && !phoneBrowser) return;

    phoneBrowserOpen = false;
    syncSmartphoneHudState(false);
    global.__rpBrowserPhoneSuspended = false;
    closeSmartphoneUi();
    setMainHudInputForPhone(false);

    if (phoneCloseTimer) clearTimeout(phoneCloseTimer);
    phoneCloseTimer = null;

    /* ponytail: deactivate only — destroy() on every close crashes RAGE CEF */
    if (phoneBrowser && mp.browsers.exists(phoneBrowser)) {
        try {
            phoneBrowser.active = false;
            if (typeof phoneBrowser.mouseInputEnabled !== 'undefined') phoneBrowser.mouseInputEnabled = false;
        } catch (e) {}
    }

    try {
        mp.gui.cursor.show(false, false);
        mp.gui.cursor.visible = false;
    } catch (e) {}

    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
}

function closePhoneBrowserForLegacy() {
    closePhoneBrowser();
}

function reopenPhoneBrowserAfterLegacy() {
    if (!global.isPhoneOpen) return;
    openPhoneBrowser();
}

global.openPhoneBrowser = openPhoneBrowser;
global.closePhoneBrowser = closePhoneBrowser;
global.closePhoneBrowserForLegacy = closePhoneBrowserForLegacy;
// While RP browser is open from phone, report closed so CEF keyboard goes to RPBrowser
global.isPhoneBrowserOpen = () => phoneBrowserOpen && !global.__rpBrowserPhoneSuspended && !global.isGameBrowserOpen;

mp.events.add('phone:ready', () => {
    phoneBrowserReady = true;
    if (!phoneBrowserOpen && !global.isPhoneOpen) return;
    if (phoneBrowser && mp.browsers.exists(phoneBrowser)) {
        ensurePhoneBrowserInput(phoneBrowser);
        setMainHudInputForPhone(true);
        openSmartphoneUi();
    }
});

mp.events.add('client.lifehud.phone.browser.ready', () => {
    phoneBrowserReady = true;
    if (phoneBrowser && mp.browsers.exists(phoneBrowser)) {
        try {
            phoneBrowser.mouseInputEnabled = true;
            phoneBrowser.inputEnabled = true;
        } catch (e) {}
    }
    if (!phoneBrowserOpen && !global.isPhoneOpen) return;
    if (phoneBrowser && mp.browsers.exists(phoneBrowser)) {
        ensurePhoneBrowserInput(phoneBrowser);
        setMainHudInputForPhone(true);
        openSmartphoneUi();
    }
});

gm.events.add('client.phone.browser.reopen', reopenPhoneBrowserAfterLegacy);

gm.events.add('client.phone.browser.closeInline', () => {
    execPhoneBrowser(
        'typeof smartphoneAppVue !== "undefined" && smartphoneAppVue.openMainScreen && smartphoneAppVue.openMainScreen()'
    );
});

mp.events.add('client.spawnMenu.afterReady', () => {
    setTimeout(() => {
        if (typeof global.prewarmPhoneBrowser === 'function') {
            global.prewarmPhoneBrowser();
        }
    }, 2000);
});
