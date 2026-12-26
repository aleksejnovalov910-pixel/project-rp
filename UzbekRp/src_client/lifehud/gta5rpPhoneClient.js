let phoneSession = 0;
let phoneReady = false;
let phonePendingOpen = null;
let phoneClosing = false;
let phoneUiOpen = false;
let phoneRadio = { playing: false, volume: 80, artist: 'GTA5RP', title: 'Прямой эфир' };

function parseJson(value) {
    if (value == null) return null;
    if (typeof value === 'object') return value;
    try { return JSON.parse(String(value)); } catch (e) { return null; }
}

function execPhone(code) {
    if (typeof global.smartphoneBrowserExecute === 'function') {
        return global.smartphoneBrowserExecute(code);
    }
    return false;
}

function pushToPhone(name, value) {
    try {
        execPhone(`${name}(${JSON.stringify(value)});`);
    } catch (e) {}
}

function clockState() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return { time: `${hh}:${mm}`, battery: 100 };
}

function applyOpen() {
    if (!phoneReady || !phonePendingOpen) return;
    const state = phonePendingOpen;
    phonePendingOpen = null;
    pushToPhone('window.phoneUI && window.phoneUI.open', state);
    try {
        mp.events.callRemote('phone.serverLoad', JSON.stringify({ session: phoneSession, app: 'profile' }));
    } catch (e) {}
}

global.gta5rpPhoneOpenUi = function (state) {
    if (!phoneUiOpen) {
        phoneSession += 1;
        phoneUiOpen = true;
    }
    phonePendingOpen = Object.assign(clockState(), state || {});
    applyOpen();
};

global.gta5rpPhoneHideUi = function () {
    phoneUiOpen = false;
    execPhone(`
        (function () {
            try {
                if (window.phoneUI && typeof window.phoneUI.hideSilent === 'function') window.phoneUI.hideSilent();
                else if (document.querySelector('#phone')) document.querySelector('#phone').hidden = true;
                if (window.phoneMarket && window.phoneMarket.hide) window.phoneMarket.hide();
            } catch (e) {}
        })();
    `);
};

mp.events.add('phone:ready', () => {
    phoneReady = true;
    applyOpen();
});

mp.events.add('phone:game', (app) => {
    const id = String(app || '');
    if (id === 'compass') {
        try {
            global.HudCompass = !global.HudCompass;
            mp.gui.emmit(`window.hudStore.isCompass (${global.HudCompass})`);
            mp.events.call('notify', 2, 0, global.HudCompass ? 'Компас включён' : 'Компас выключен', 2000);
        } catch (e) {}
        return;
    }
    if (id === 'camera') {
        try { mp.events.call('client.phone.close'); } catch (e) {}
        setTimeout(() => {
            try { mp.events.call('__client_smartphone_camera'); } catch (e) {
                try { mp.events.call('camera.open'); } catch (e2) {}
            }
        }, 180);
        return;
    }
    if (id === 'browser') {
        openWorldBrowser('lifeinvader.com');
        return;
    }
    if (id === 'casino') {
        try { mp.events.call('client.phone.close'); } catch (e) {}
        setTimeout(() => {
            try {
                if (typeof global.openCasinoMenu === 'function') global.openCasinoMenu('diamond-casino.com');
                else mp.events.call('client.lifehud.phone.casino');
            } catch (e) {}
        }, 180);
        return;
    }
    if (id === 'arena') {
        try { mp.events.call('client.phone.close'); } catch (e) {}
        setTimeout(() => {
            try {
                mp.events.callRemote('server.mazeBankArena.openMenu');
            } catch (e) {}
        }, 180);
        return;
    }
    if (id === 'vito' || id === 'darkvito') {
        try { mp.events.call('client.phone.close'); } catch (e) {}
        setTimeout(() => {
            try {
                if (typeof global.openVitoMarket === 'function') {
                    global.openVitoMarket(id === 'darkvito' ? 'darkvito' : '5vito');
                }
            } catch (e) {}
        }, 180);
    }
});

mp.events.add('phone:load', (app) => {
    if (!global.isPhoneOpen || typeof app !== 'string') return;
    try {
        mp.events.callRemote('phone.serverLoad', JSON.stringify({
            session: phoneSession,
            app
        }));
    } catch (e) {}
});

mp.events.add('phone:request', (raw) => {
    if (!global.isPhoneOpen || typeof raw !== 'string' || raw.length > 32768) return;
    const req = parseJson(raw);
    if (!req || typeof req.id !== 'string' || typeof req.action !== 'string') return;

    if (req.action === 'camera.open' || req.action === 'camera.action' || req.action === 'camera.close') {
        handleCamera(req);
        return;
    }
    if (req.action === 'radio.play' || req.action === 'radio.volume') {
        handleRadio(req);
        return;
    }
    if (req.action === 'casino.open') {
        respond(req.id, true, 'Казино', null);
        try { mp.events.call('client.phone.close'); } catch (e) {}
        setTimeout(() => {
            try {
                if (typeof global.openCasinoMenu === 'function') global.openCasinoMenu('diamond-casino.com');
                else mp.events.call('client.lifehud.phone.casino');
            } catch (e) {}
        }, 200);
        return;
    }
    if (req.action === 'browser.navigate') {
        const address = String((req.payload && req.payload.address) || '').trim().toLowerCase();
        const inPhone = ['forbes', 'forbes.news', 'database.gov', 'dash', 'laws', 'laws.gov'].includes(address);
        if (!inPhone && address) {
            respond(req.id, true, 'Браузер', null);
            openWorldBrowser(address);
            return;
        }
    }
    if (req.action === 'compass.set') {
        try {
            global.HudCompass = !!(req.payload && req.payload.enabled);
            mp.gui.emmit(`window.hudStore.isCompass (${global.HudCompass})`);
        } catch (e) {}
    }

    try {
        mp.events.callRemote('phone.serverRequest', JSON.stringify(Object.assign({}, req, { session: phoneSession })));
    } catch (e) {}
});

mp.events.add('phone:close', () => {
    if (phoneClosing || !global.isPhoneOpen) return;
    phoneClosing = true;
    try { mp.events.call('client.phone.close'); } catch (e) {}
    phoneClosing = false;
});

mp.events.add('phone:appOpen', () => {});

mp.events.add('phone:data', (raw) => {
    const msg = parseJson(raw);
    if (!msg || msg.session !== phoneSession) return;
    if (msg.data) pushToPhone('window.PhoneRuntime && window.PhoneRuntime.setData', msg.data);
    if (msg.market) pushToPhone('window.phoneMarket && window.phoneMarket.setData', msg.market);
});

mp.events.add('phone:response', (raw) => {
    const msg = parseJson(raw);
    if (!msg || msg.session !== phoneSession) return;
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.respond', msg);
    if (msg.ok && msg.data && msg.data.cyberlizard) {
        execPhone(`
            (function () {
                try {
                    var on = !!(window.PhoneRuntime && window.PhoneRuntime.read('cyberlizard', {}).enabled);
                    var btn = document.querySelector('[data-app="5vito"]');
                    if (!btn) return;
                    btn.classList.toggle('darkvito', on);
                    var label = btn.querySelector('.app-label');
                    if (label) label.textContent = on ? 'DARKVITO' : '5VITO';
                } catch (e) {}
            })();
        `);
    }
});

mp.events.add('phone:clientAction', (kind, extra) => {
    if (kind === 'compass') {
        try {
            global.HudCompass = String(extra) === '1';
            mp.gui.emmit(`window.hudStore.isCompass (${global.HudCompass})`);
        } catch (e) {}
        return;
    }
    if (kind === 'browser') {
        openWorldBrowser(extra);
        return;
    }
    if (kind === 'settings') {
        const data = parseJson(extra) || {};
        execPhone(`
            (function () {
                try {
                    var screen = document.querySelector('#screen');
                    if (!screen) return;
                    var id = ${Number(data.wallpaper) || 0};
                    screen.classList.remove('wall-0','wall-1','wall-2','wall-3');
                    screen.classList.add('wall-' + id);
                    if (${Number(data.brightness) || 100} > 0) {
                        screen.style.filter = 'brightness(${(Number(data.brightness) || 100) / 100})';
                    }
                } catch (e) {}
            })();
        `);
    }
});

mp.events.add('market:requestData', (raw) => {
    if (!global.isPhoneOpen) return;
    try {
        mp.events.callRemote('phone.serverLoad', JSON.stringify({
            session: phoneSession,
            app: '5vito',
            query: parseJson(raw) || {}
        }));
    } catch (e) {}
});

function respond(id, ok, message, data) {
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.respond', {
        session: phoneSession,
        id,
        ok,
        message: message || '',
        data
    });
}

function handleRadio(req) {
    if (req.action === 'radio.volume') {
        phoneRadio.volume = Math.max(0, Math.min(100, Number(req.payload && req.payload.volume) || 80));
    } else {
        phoneRadio.playing = !!(req.payload && req.payload.playing);
    }
    try {
        mp.game.audio.setMobileRadioEnabledDuringGameplay(phoneRadio.playing);
        mp.game.invoke('0xF7F26C6E9CC9EBB8', phoneRadio.playing);
        if (phoneRadio.playing) {
            mp.game.audio.setRadioToStationIndex(1);
        }
    } catch (e) {}
    respond(req.id, true, phoneRadio.playing ? 'Радио включено' : 'Радио выключено', {
        radio: phoneRadio
    });
}

function handleCamera(req) {
    respond(req.id, true, 'Камера', null);
    if (req.action === 'camera.close') return;
    if (req.action === 'camera.open' || (req.action === 'camera.action' && req.payload && req.payload.operation === 'capture')) {
        try { mp.events.call('client.phone.close'); } catch (e) {}
        setTimeout(() => {
            try { mp.events.call('__client_smartphone_camera'); } catch (e) {
                try { mp.events.call('camera.open'); } catch (e2) {}
            }
        }, 200);
    }
}

function openWorldBrowser(address) {
    try {
        global.__rpBrowserPhoneWasOpen = false;
        global.__rpBrowserPhoneSuspended = false;
        mp.events.call('client.phone.close');
    } catch (e) {}
    setTimeout(() => {
        try {
            const site = String(address || 'lifeinvader.com').trim() || 'lifeinvader.com';
            mp.events.call('__client_menu_browserOpenSite', site);
        } catch (e) {
            try { if (typeof global.openRpBrowser === 'function') global.openRpBrowser(); } catch (e2) {}
        }
    }, 200);
}

mp.events.add('client.phone.callStart', (number) => {
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.setData', {
        calls: { ringing: true, talking: false, number: String(number || '') }
    });
});

mp.events.add('client.phone.callAccept', () => {
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.setData', { calls: { ringing: false, talking: true } });
});

mp.events.add('client.phone.callError', () => {
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.setData', { calls: { ringing: false, talking: false } });
});

mp.events.add('client.phone.put', () => {
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.setData', { calls: { ringing: false, talking: false } });
});

mp.events.add('client.phone.msgAdd', (number, text) => {
    if (!phoneUiOpen && !global.isPhoneOpen) return;
    try {
        mp.events.callRemote('phone.serverLoad', JSON.stringify({ session: phoneSession, app: 'messages' }));
    } catch (e) {}
    pushToPhone('window.PhoneRuntime && window.PhoneRuntime.setData', {
        messages: { incoming: { number: String(number || ''), text: String(text || '') } }
    });
});

mp.events.add('phone:acceptCall', () => {
    try { mp.events.callRemote('server.phone.take'); } catch (e) {
        try { mp.events.callRemote('server_smartphone_acceptCall'); } catch (e2) {}
    }
});

mp.events.add('phone:incoming', (number) => {
    const safe = String(number || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    execPhone(`
        (function () {
            try {
                if (window.phoneUI) window.phoneUI.launch('calls');
                var old = document.getElementById('incoming-call');
                if (old) old.remove();
                var box = document.createElement('div');
                box.id = 'incoming-call';
                box.style.cssText = 'position:absolute;left:18px;right:18px;top:80px;z-index:30;background:#1118;color:#fff;border-radius:16px;padding:14px;text-align:center';
                box.innerHTML = '<p>Входящий: ${safe}</p>';
                var ok = document.createElement('button');
                ok.textContent = 'Ответить';
                ok.onclick = function () { if (typeof mp !== 'undefined') mp.trigger('phone:acceptCall'); box.remove(); };
                var no = document.createElement('button');
                no.textContent = 'Отклонить';
                no.onclick = function () { window.PhoneRuntime && window.PhoneRuntime.request('calls.hangup', {}); box.remove(); };
                box.append(ok, no);
                document.querySelector('#screen') && document.querySelector('#screen').append(box);
            } catch (e) {}
        })();
    `);
});
