const FURNITURE_SHOP_POS = new mp.Vector3(2744.0, 3480.0, 55.66);
const FURNITURE_SHOP_CATALOG = require('../../settings/furnitureShopCatalog.json');
const SHOP_ZONES = [
    { pos: new mp.Vector3(2729.67, 3480.02, 54.66), label: 'Кресла', categoryId: 'ARMCHAIR' },
    { pos: new mp.Vector3(2732.00, 3449.05, 54.66), label: 'Кровати и диваны', categoryId: 'BEDSANDSOFAS' },
    { pos: new mp.Vector3(2731.77, 3465.18, 54.66), label: 'Столы', categoryId: 'TABLES' },
    { pos: new mp.Vector3(2722.30, 3467.18, 54.66), label: 'Стулья', categoryId: 'CHAIRS' },
    { pos: new mp.Vector3(2714.44, 3449.69, 54.66), label: 'Шкафы и тумбы', categoryId: 'CABINETSANDNIGHTSTANDS' },
    { pos: new mp.Vector3(2747.47, 3482.38, 54.71), label: 'Растения', categoryId: 'PLANTS' },
    { pos: new mp.Vector3(2736.67, 3495.91, 54.71), label: 'Лампы', categoryId: 'LAMPS' },
    { pos: new mp.Vector3(2724.81, 3448.74, 54.66), label: 'Телевизоры', categoryId: 'TVS' },
    { pos: new mp.Vector3(2736.91, 3492.81, 54.66), label: 'Техника', categoryId: 'DEVICES' },
    { pos: new mp.Vector3(2756.86, 3502.41, 54.66), label: 'Кухня', categoryId: 'Kitchen' },
    { pos: new mp.Vector3(2748.29, 3509.95, 54.66), label: 'Ванны', categoryId: 'BATHS' },
    { pos: new mp.Vector3(2753.24, 3508.62, 54.66), label: 'Туалет', categoryId: 'TOILET' },
    { pos: new mp.Vector3(2755.72, 3499.49, 54.66), label: 'Стиральные машины', categoryId: 'WASHER' },
    { pos: new mp.Vector3(2732.66, 3498.04, 54.67), label: 'Картины', categoryId: 'PAINTINGS' },
    { pos: new mp.Vector3(2738.35, 3500.10, 54.66), label: 'Декор', categoryId: 'DECOR' },
];

const FURNITURE_MARKER_COLOR = [245, 200, 25, 160];
const FURNITURE_MARKER_SCALE = 1.05;
const FURNITURE_MARKER_Z_OFFSET = 0.08;
const FURNITURE_LABEL_Z_OFFSET = 0.95;

const furnitureShopMarkers = [];
const furnitureShopLabels = [];
let furnitureShopOpen = false;

function destroyFurnitureShopMarkers() {
    furnitureShopMarkers.forEach((marker) => {
        if (marker && mp.markers.exists(marker)) marker.destroy();
    });
    furnitureShopLabels.forEach((label) => {
        if (label && mp.labels.exists(label)) label.destroy();
    });
    furnitureShopMarkers.length = 0;
    furnitureShopLabels.length = 0;
}

function createFurnitureShopMarkers() {
    destroyFurnitureShopMarkers();

    SHOP_ZONES.forEach((zone) => {
        if (!zone || !zone.pos) return;

        furnitureShopMarkers.push(mp.markers.new(
            1,
            new mp.Vector3(
                zone.pos.x,
                zone.pos.y,
                zone.pos.z + FURNITURE_MARKER_Z_OFFSET,
            ),
            FURNITURE_MARKER_SCALE,
            {
                color: FURNITURE_MARKER_COLOR,
                dimension: 0,
                visible: true,
            },
        ));

        furnitureShopLabels.push(mp.labels.new(
            zone.label || 'Мебель',
            new mp.Vector3(
                zone.pos.x,
                zone.pos.y,
                zone.pos.z + FURNITURE_LABEL_Z_OFFSET,
            ),
            {
                color: [255, 255, 255, 255],
                dimension: 0,
                drawDistance: 10,
                font: 4,
                los: false,
            },
        ));
    });
}

function parseJsonArg(value) {
    if (value == null) return null;
    if (typeof value === 'object') return value;
    if (typeof value !== 'string') return null;

    try {
        let parsed = JSON.parse(value);
        if (typeof parsed === 'string') {
            try {
                parsed = JSON.parse(parsed);
            } catch (e) {}
        }
        return parsed;
    } catch (e) {
        return null;
    }
}

function resolveFurnitureCategoryId(payload) {
    if (!payload || typeof payload !== 'object') return '';

    if (payload.categoryId) return String(payload.categoryId);

    const byTitle = SHOP_ZONES.find((zone) => zone.label === payload.currentList);
    if (byTitle && byTitle.categoryId) return byTitle.categoryId;

    const categories = FURNITURE_SHOP_CATALOG && Array.isArray(FURNITURE_SHOP_CATALOG.categories)
        ? FURNITURE_SHOP_CATALOG.categories
        : [];
    const byCategoryTitle = categories.find((category) => category.title === payload.currentList);
    if (byCategoryTitle && byCategoryTitle.id) return byCategoryTitle.id;

    return payload.currentList || '';
}

function getLocalFurnitureShopList(payload) {
    const categoryId = resolveFurnitureCategoryId(payload);
    if (!categoryId) return [];

    const categories = FURNITURE_SHOP_CATALOG && Array.isArray(FURNITURE_SHOP_CATALOG.categories)
        ? FURNITURE_SHOP_CATALOG.categories
        : [];
    const category = categories.find((entry) => (
        entry.id === categoryId
        || entry.title === payload.currentList
        || entry.id === payload.currentList
    ));

    return category && Array.isArray(category.items) ? category.items : [];
}

function parseFurnitureShopPayload(title, data) {
    let payload = parseJsonArg(data);

    if (!payload && title != null && data == null) {
        payload = parseJsonArg(title);
    }

    if (!payload || typeof payload !== 'object') {
        payload = {};
    }

    if (title && !payload.currentList && typeof title === 'string' && !title.startsWith('{')) {
        payload.currentList = title;
    }

    if (!payload.categoryId) {
        payload.categoryId = resolveFurnitureCategoryId(payload);
    }

    if (!Array.isArray(payload.list)) {
        payload.list = [];
    }

    if (!payload.list.length) {
        payload.list = getLocalFurnitureShopList(payload);
    }

    return payload;
}

function ensureFurnitureShopBoot() {
    if (typeof global.lifeHudForceBoot === 'function') {
        global.lifeHudForceBoot(0);
    }
    mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
}

function showFurnitureShopWrapperInCef() {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('furnitureShopWrapper');
        if(!wrap) return;
        wrap.style.display='flex';
        wrap.style.pointerEvents='auto';
        wrap.style.visibility='visible';
        wrap.style.opacity='1';
        document.body.classList.add('lifehud-embedded-menu-front');
        if(window.router&&window.router.setHud) window.router.setHud();
    })()`);
}

function hideFurnitureShopWrapperInCef() {
    mp.gui.emmit(`(function(){
        var wrap=document.getElementById('furnitureShopWrapper');
        if(!wrap) return;
        wrap.style.display='none';
        wrap.style.pointerEvents='none';
        wrap.style.visibility='hidden';
        wrap.style.opacity='0';
        if(window.furnitureShopMenu&&window.furnitureShopMenu.vue){
            window.furnitureShopMenu.vue.loaded=false;
        }
    })()`);
}

function openFurnitureShopMenu(title, data) {
    try {
        if (global.menuCheck && global.menuCheck()) return;

        const payload = parseFurnitureShopPayload(title, data);
        const payloadJson = JSON.stringify(payload);

        ensureFurnitureShopBoot();

        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }

        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('furniture_shop', payload);
        }

        showFurnitureShopWrapperInCef();

        mp.gui.emmit(`(function(){
            var data=${payloadJson};
            function tryOpen(){
                if(window.furnitureShopMenu && typeof window.furnitureShopMenu.load==='function'){
                    window.furnitureShopMenu.load(data);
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

        furnitureShopOpen = true;
        global.menuOpen(true);

        if (typeof global.ensureCefMouseInput === 'function') {
            global.ensureCefMouseInput();
        }

        if (typeof gm.discord === 'function') {
            gm.discord('Покупает мебель');
        }
    } catch (e) {
        furnitureShopOpen = false;
        mp.events.callRemote('client_trycatch', 'house/furnitureShop', 'openFurnitureShopMenu', e.toString());
    }
}

function closeFurnitureShopMenu() {
    if (!furnitureShopOpen) return;

    furnitureShopOpen = false;

    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('furniture_shop');
    }

    hideFurnitureShopWrapperInCef();
    global.menuClose();
}

function handleFurnitureShopBuy(name, buyType, estateType, hashName, price) {
    try {
        const payType = parseInt(buyType, 10) || 0;
        mp.events.callRemote(
            'server.furniture.buy',
            String(name || ''),
            payType,
            parseInt(estateType, 10) || 0,
            String(hashName || ''),
            parseInt(price, 10) || 0,
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'house/furnitureShop', 'handleFurnitureShopBuy', e.toString());
    }
}

function registerFurnitureShopEvent(name, handler) {
    gm.events.add(name, handler);
    mp.events.add(name, handler);
}

registerFurnitureShopEvent('client.furniture.shop.open', (title, data) => {
    if (data === undefined && title != null) {
        openFurnitureShopMenu(null, title);
        return;
    }

    openFurnitureShopMenu(title, data);
});

registerFurnitureShopEvent('client.furniture.shop.close', () => {
    closeFurnitureShopMenu();
});

registerFurnitureShopEvent('client.furniture.shop.buy', (name, buyType, estateType, hashName, price) => {
    handleFurnitureShopBuy(name, buyType, estateType, hashName, price);
});

gm.events.add('playerReady', () => {
    createFurnitureShopMarkers();
});

createFurnitureShopMarkers();

global.closeFurnitureShopMenu = closeFurnitureShopMenu;
global.isFurnitureShopOpen = () => furnitureShopOpen;
global.createFurnitureShopMarkers = createFurnitureShopMarkers;
global.destroyFurnitureShopMarkers = destroyFurnitureShopMarkers;
