let furniturePlacementOpen = false;

function parsePlacementPayload(propertyType, itemsJson) {
    let items = [];
    if (typeof itemsJson === 'string' && itemsJson.length) {
        try {
            items = JSON.parse(itemsJson);
        } catch (e) {
            items = [];
        }
    } else if (Array.isArray(itemsJson)) {
        items = itemsJson;
    }

    return {
        propertyType: parseInt(propertyType, 10) || 0,
        items: Array.isArray(items) ? items : [],
    };
}

function ensureFurniturePlacementBoot() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function showFurniturePlacementWrapper() {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('furniturePlacementWrapper');
        if(!wrap) return;
        wrap.style.display='flex';
        wrap.style.pointerEvents='auto';
        wrap.style.visibility='visible';
        wrap.style.opacity='1';
        document.body.classList.add('lifehud-embedded-menu-front');
    })()`);
}

function hideFurniturePlacementWrapper() {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('furniturePlacementWrapper');
        if(!wrap) return;
        wrap.style.display='none';
        wrap.style.pointerEvents='none';
        wrap.style.visibility='hidden';
        wrap.style.opacity='0';
        if(window.furniturePlacementMenu&&window.furniturePlacementMenu.vue){
            window.furniturePlacementMenu.vue.loaded=false;
        }
    })()`);
}

function openFurniturePlacementMenu(propertyType, itemsJson) {
    try {
        // ponytail: skip menuClose when already opening furniture — double-fire used to wipe the new UI
        if (furniturePlacementOpen) {
            const payload = parsePlacementPayload(propertyType, itemsJson);
            const payloadJson = JSON.stringify(payload);
            mp.gui.emmit(`(function(){
                var data=${payloadJson};
                if(window.furniturePlacementMenu && typeof window.furniturePlacementMenu.load==='function'){
                    window.furniturePlacementMenu.load(data);
                }
            })()`);
            return;
        }

        if (global.menuCheck && global.menuCheck()) {
            if (typeof global.menuClose === 'function') global.menuClose();
        }

        const payload = parsePlacementPayload(propertyType, itemsJson);
        ensureFurniturePlacementBoot();

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('furniture_placement', payload);
        }

        showFurniturePlacementWrapper();

        const payloadJson = JSON.stringify(payload);
        mp.gui.emmit(`(function(){
            var data=${payloadJson};
            function tryOpen(){
                if(window.furniturePlacementMenu && typeof window.furniturePlacementMenu.load==='function'){
                    window.furniturePlacementMenu.load(data);
                    return true;
                }
                return false;
            }
            if(tryOpen()) return;
            var tries=0;
            var timer=setInterval(function(){
                tries++;
                if(tryOpen()||tries>50) clearInterval(timer);
            },100);
        })()`);

        furniturePlacementOpen = true;
        global.menuOpen(true);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }
    } catch (e) {
        furniturePlacementOpen = false;
        mp.events.callRemote('client_trycatch', 'house/furniturePlacementBridge', 'openFurniturePlacementMenu', e.toString());
    }
}

function closeFurniturePlacementMenu() {
    if (!furniturePlacementOpen) {
        hideFurniturePlacementWrapper();
        return;
    }

    furniturePlacementOpen = false;

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('furniture_placement');
    }

    hideFurniturePlacementWrapper();
    global.menuClose();
}

gm.events.add('client.furniture.placement.open', (propertyType, itemsJson) => {
    openFurniturePlacementMenu(propertyType, itemsJson);
});

gm.events.add('client.furniture.placement.close', () => {
    closeFurniturePlacementMenu();
});

mp.events.add('client.furniture.placement.use', (propertyType, id, action) => {
    try {
        mp.events.callRemote('server_furniture.placement.use', parseInt(propertyType, 10) || 0, parseInt(id, 10) || 0, parseInt(action, 10) || 0);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/furniturePlacementBridge', 'placement.use', e.toString());
    }
});

mp.events.add('client.furniture.placement.clearAll', (propertyType) => {
    try {
        mp.events.callRemote('server_furniture.placement.clearAll', parseInt(propertyType, 10) || 0);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/furniturePlacementBridge', 'placement.clearAll', e.toString());
    }
});

gm.events.add('client_menuManager_taskClose', (menuName) => {
    if (menuName !== 'furniture_placement') return;
    closeFurniturePlacementMenu();
});

global.closeFurniturePlacementMenu = closeFurniturePlacementMenu;
global.isFurniturePlacementOpen = () => furniturePlacementOpen;
