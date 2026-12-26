// LifeHud port of Damp "shop_weapon" (Амуниция / Ammu-Nation).
// Only weapons/categories present in the dump ShopWeaponImage set.

function shopWeaponEmit(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return true;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
        return true;
    }
    if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
        rpc.callClient('lifehud.cefTrigger', [event, args]).catch(function () {});
        return true;
    }
    return false;
}

const SHOP_WEAPON_IMAGE_BASE = 'package://interface/lifehud/Menu/UI/ShopWeaponImage/';

// Mirror of NeptuneEvo Core/Businesses.cs gunsCat (for realCat/realId -> ItemId).
const SHOP_WEAPON_GUNS_CAT = [
    ['Pistol', 'CombatPistol', 'HeavyPistol', 'APPistol', 'Pistol50'],
    ['BullpupShotgun', 'PumpShotgun', 'SawnOffShotgun', 'DoubleBarrelShotgun', 'PumpShotgunMk2'],
    ['CombatPDW', 'MachinePistol', 'SMGMk2', 'MiniSMG', 'MicroSMG', 'SMG'],
    ['AssaultRifle', 'CompactRifle', 'CarbineRifle', 'AdvancedRifle', 'BullpupRifle', 'SpecialCarbine'],
];

// Dump catalog: only these ItemIds are shown, with dump PNG icons.
const SHOP_WEAPON_DUMP_ITEMS = {
    PistolMk2: { categoryId: 'categoryPistol', image: 'pistol-mk2-txt.png' },
    CombatPistol: { categoryId: 'categoryPistol', image: 'pistol-com-txt.png' },
    HeavyPistol: { categoryId: 'categoryPistol', image: 'pistol-hev-txt.png' },
    BullpupShotgun: { categoryId: 'categoryShotgun', image: 'shotgun-bullp-txt.png' },
    CombatPDW: { categoryId: 'categoryRifle', image: 'SUBMACHINEGUNPDW-txt.png' },
    MachinePistol: { categoryId: 'categoryRifle', image: 'smg-mpistol-txt.png' },
    SMG: { categoryId: 'categoryRifle', image: 'SUBMACHINEGUNSMG-txt.png' },
    Binoculars: { categoryId: 'categoryOther', image: 'binoc-image.png' },
};

const SHOP_WEAPON_AMMO_NAME = [
    'Патроны (Пистолеты)',
    'Патроны (Дробовики)',
    'Патроны (ПП)',
    'Патроны (Винтовки)',
];
const SHOP_WEAPON_AMMO_MAX = [100, 50, 300, 250];

function shopWeaponParse(value) {
    if (value == null) return null;
    if (typeof value === 'string') {
        try { return JSON.parse(value); } catch (e) { return null; }
    }
    return value;
}

function shopWeaponGetItemId(realCat, realId) {
    const list = SHOP_WEAPON_GUNS_CAT[realCat];
    if (!list || realId == null || realId < 0 || realId >= list.length) return null;
    return list[realId];
}

function shopWeaponImageUrl(fileName) {
    return SHOP_WEAPON_IMAGE_BASE + fileName;
}

function shopWeaponParseDumpData(data) {
    const out = { desc: null, ammo: null, weight: null };
    if (!Array.isArray(data)) return out;
    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        if (!row || !row.type) continue;
        if (row.type === 'desc') out.desc = row.value;
        if (row.type === 'ammo') out.ammo = row.value;
        if (row.type === 'weight') out.weight = row.value;
    }
    return out;
}

function shopWeaponBuildProducts(weapons, ammo) {
    const products = [];

    if (Array.isArray(weapons)) {
        for (let cat = 0; cat < weapons.length; cat++) {
            const list = Array.isArray(weapons[cat]) ? weapons[cat] : [];
            for (let id = 0; id < list.length; id++) {
                const itemId = shopWeaponGetItemId(cat, id);
                const dumpMeta = itemId ? SHOP_WEAPON_DUMP_ITEMS[itemId] : null;
                if (!dumpMeta) continue;

                const w = list[id] || {};
                products.push({
                    categoryId: dumpMeta.categoryId,
                    kind: 'weapon',
                    realCat: cat,
                    realId: id,
                    itemId: itemId,
                    name: w.Name || itemId,
                    image: shopWeaponImageUrl(dumpMeta.image),
                    price: Number(w.Mats) || 0,
                    ammo: null,
                    weight: null,
                    desc: null,
                    buyCount: 1,
                    buyInfo: false,
                    openInfo: false,
                });
            }
        }
    }

    if (Array.isArray(ammo)) {
        for (let cat = 0; cat < Math.min(4, ammo.length); cat++) {
            const price = Number(ammo[cat]) || 0;
            if (price <= 0) continue;
            products.push({
                categoryId: 'categoryAmmo',
                kind: 'ammo',
                realCat: cat,
                realId: -1,
                name: SHOP_WEAPON_AMMO_NAME[cat] || ('Патроны ' + cat),
                image: shopWeaponImageUrl('pistol-com-txt.png'),
                price: price,
                ammo: SHOP_WEAPON_AMMO_MAX[cat] || null,
                weight: null,
                desc: 'Цена за 1 патрон: ' + price + '$',
                buyCount: 30,
                buyInfo: false,
                openInfo: false,
            });
        }
    }

    return products;
}

function shopWeaponNormalizeDumpProduct(p, index) {
    const meta = p.itemId ? SHOP_WEAPON_DUMP_ITEMS[p.itemId] : null;
    if (p.kind === 'weapon' && !meta) return null;

    const parsed = shopWeaponParseDumpData(p.data);
    const categoryId = p.categoryId || (meta && meta.categoryId);
    if (!categoryId) return null;

    return {
        categoryId: categoryId,
        kind: p.kind || 'weapon',
        realCat: p.realCat != null ? p.realCat : -1,
        realId: p.realId != null ? p.realId : index,
        itemId: p.itemId || null,
        catalogId: p.catalogId || null,
        shopId: p.shopId != null ? p.shopId : -1,
        name: p.name || '',
        image: p.image
            ? (String(p.image).indexOf('package://') === 0 ? p.image : shopWeaponImageUrl(p.image))
            : (meta ? shopWeaponImageUrl(meta.image) : null),
        price: Number(p.price) || 0,
        ammo: p.ammo != null ? p.ammo : parsed.ammo,
        weight: p.weight != null ? p.weight : parsed.weight,
        desc: p.desc != null ? p.desc : parsed.desc,
        buyCount: p.buyCount != null ? p.buyCount : (p.kind === 'ammo' ? 30 : 1),
        isLocked: !!p.isLocked,
        buyInfo: false,
        openInfo: false,
    };
}

const weaponShopMenu = new MenuManager('shop_weapon', {
    data: {
        imageBase: SHOP_WEAPON_IMAGE_BASE,
        selectedCategoryId: 'categoryPistol',
        products: [],
        productListCurrent: [],
        selectedProductIndex: -1,
        selectedProduct: null,
    },
    methods: {
        hasCategory(id) {
            return Array.isArray(this.products) && this.products.some((p) => p.categoryId === id);
        },
        selectCategory(id) {
            this.selectedCategoryId = id;
            this.productListCurrent = this.products.filter((p) => p.categoryId === id);
        },
        selectProduct(index) {
            this.selectedProductIndex = index;
            this.selectedProduct = this.products[index];
        },
        buy(p, payType) {
            if (!p) return;
            if (p.isLocked) return;
            if (p.kind === 'catalog') {
                let count = parseInt(p.buyCount, 10);
                if (!count || count < 1) count = 1;
                if (count > 100) count = 100;
                shopWeaponEmit('client.gunshop.buyCatalog', p.shopId, p.catalogId, count);
                return;
            }
            if (p.kind === 'ammo') {
                let count = parseInt(p.buyCount, 10);
                if (!count || count < 1) count = 1;
                const max = SHOP_WEAPON_AMMO_MAX[p.realCat] || count;
                if (count > max) count = max;
                shopWeaponEmit('client.weaponshop.buyAmmo', p.realCat, count);
            } else {
                shopWeaponEmit('client.weaponshop.buy', p.realCat, p.realId);
            }
        },
        keyHandler(e) {
            if (e.which === 27) this.currentMenu.close();
        },
    },
    load(data) {
        const payload = shopWeaponParse(data) || {};

        let products;
        if (Array.isArray(payload.products)) {
            products = [];
            for (let i = 0; i < payload.products.length; i++) {
                const normalized = shopWeaponNormalizeDumpProduct(payload.products[i], i);
                if (normalized) products.push(normalized);
            }
        } else {
            const weapons = shopWeaponParse(payload.weapons) || [];
            const ammo = shopWeaponParse(payload.ammo) || [];
            products = shopWeaponBuildProducts(weapons, ammo);
        }

        for (let i = 0; i < products.length; i++) {
            products[i].id = i;
        }

        this.products = products;
        this.selectedProductIndex = -1;
        this.selectedProduct = null;

        const firstCategory = ['categoryPistol', 'categoryShotgun', 'categoryRifle', 'categoryAmmo', 'categoryOther']
            .find((id) => products.some((p) => p.categoryId === id)) || 'categoryPistol';
        this.selectCategory(firstCategory);

        if (!this.loaded) {
            document.addEventListener('keyup', this.keyHandler);
        }
    },
    close() {
        document.removeEventListener('keyup', this.keyHandler);
    },
});

window.weaponShopMenu = weaponShopMenu;
