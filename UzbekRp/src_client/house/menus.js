const HOUSE_MENUS = ['houseMenu'];

let houseBootstrapInjected = false;

function parseMenuData(data) {
    if (data == null || data === '') return {};
    if (typeof data === 'object') return data;
    try {
        return JSON.parse(data);
    } catch (e) {
        return {};
    }
}

function ensureHouseMenusBoot() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function injectHouseMenusBootstrap() {
    if (houseBootstrapInjected) return;
    houseBootstrapInjected = true;
    try {
        mp.gui.emmit(`(function(){
            if (window.ensureLifeHudHouseMenu) return;
            var s = document.createElement('script');
            s.src = 'package://interface/lifehud/houseMenusBootstrap.js?r=' + Date.now();
            document.body.appendChild(s);
        })()`);
    } catch (e) {}
}

function closeHouseMenu(menuName) {
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu(menuName);
    }
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('houseMenuWrapper');
        if(wrap){
            wrap.style.display='none';
            wrap.style.pointerEvents='none';
        }
        document.body.classList.remove('lifehud-embedded-menu-front');
    })()`);
    global.menuClose();
}

function openHouseMenuDirect(data) {
    ensureHouseMenusBoot();
    injectHouseMenusBootstrap();

    if (typeof global.cefPrepareForMenu === 'function') {
        global.cefPrepareForMenu();
    }

    const payload = parseMenuData(data);
    const payloadJson = JSON.stringify(payload || {});

    mp.gui.emmit(`(async function(){
        try {
            if (typeof window.__lifeHudForceBoot === 'function') await window.__lifeHudForceBoot();
            if (typeof window.ensureLifeHudHouseMenu === 'function') {
                await window.ensureLifeHudHouseMenu();
            }
            var wrap=document.getElementById('houseMenuWrapper');
            if(wrap){
                wrap.style.display='flex';
                wrap.style.pointerEvents='auto';
                wrap.style.visibility='visible';
                wrap.style.opacity='1';
                document.body.classList.add('lifehud-embedded-menu-front');
            }
            var menuData=${payloadJson};
            if(window.houseMenu && typeof window.houseMenu.load==='function'){
                window.houseMenu.load(menuData);
                return;
            }
            var tries=0;
            var timer=setInterval(function(){
                tries++;
                if(window.houseMenu && typeof window.houseMenu.load==='function'){
                    window.houseMenu.load(menuData);
                    clearInterval(timer);
                } else if(tries>50){
                    clearInterval(timer);
                    console.error('[LifeHud] houseMenu.load unavailable');
                }
            },100);
        } catch (e) {
            console.error('[LifeHud] openHouseMenu failed', e);
        }
    })()`);

    if (typeof global.lifeHudSetActiveMenu === 'function') {
        global.lifeHudSetActiveMenu('houseMenu');
    }
    global.menuOpen(true);
    if (typeof global.ensureCefMouseInput === 'function') {
        global.ensureCefMouseInput();
    }
}

function registerHouseRpc(name, handler) {
    try {
        if (!global.rpc || typeof global.rpc.register !== 'function') return;
        global.rpc.register(name, async (...args) => {
            try {
                return await handler(...args);
            } catch (e) {
                return { error: true, errorText: String(e) };
            }
        });
    } catch (e) {}
}

gm.events.add('client.house.menu.open', (data) => {
    try {
        openHouseMenuDirect(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/menus', 'client.house.menu.open', e.toString());
    }
});

mp.events.add('client.house.menu.open', (data) => {
    try {
        openHouseMenuDirect(data);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/menus', 'client.house.menu.open', e.toString());
    }
});

registerHouseRpc('server_house_toggleDoor', async () => {
    mp.events.callRemote('server_house_toggleDoor');
    return { error: false, data: true };
});

registerHouseRpc('server_house_toggleWarehouse', async (next) => {
    mp.events.callRemote('server_house_toggleWarehouse', next);
    return { error: false, data: true };
});

registerHouseRpc('server_house_buyInterior', async (index) => {
    mp.events.callRemote('server_house_buyInterior', parseInt(index, 10) || 0);
    closeHouseMenu('houseMenu');
    return { error: false, data: true };
});

registerHouseRpc('server_house_tryCheckInterior', async () => {
    mp.events.callRemote('server_house_tryCheckInterior');
    return { error: false, data: true };
});

registerHouseRpc('server_house_startFurnitureMenu', async () => {
    mp.events.callRemote('server_house_startFurnitureMenu');
    closeHouseMenu('houseMenu');
    return { error: false, data: true };
});

registerHouseRpc('server_house_sell', async () => {
    mp.events.callRemote('server_house_sell');
    closeHouseMenu('houseMenu');
    return { error: false, data: true };
});

registerHouseRpc('server_house_removeGuest', async (guestId) => {
    mp.events.callRemote('server_house_removeGuest', guestId);
    return { error: false, data: true };
});

registerHouseRpc('server_house_openMenu', async () => {
    mp.events.callRemote('server_house_openMenu');
    return { error: false, data: true };
});

gm.events.add('client_menuManager_taskClose', (menuName) => {
    if (!HOUSE_MENUS.includes(menuName)) return;
    closeHouseMenu(menuName);
});

global.closeHouseMenu = () => closeHouseMenu('houseMenu');
global.openHouseMenuDirect = openHouseMenuDirect;
