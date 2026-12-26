// LifeHud port of Damp "faction_gang_workshop" (СКЛАД ОРУЖИЯ).
// Wired to Fractions.Crafting tables via client.fractions.crafting.do.

function gangWorkshopEmit(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return true;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
        return true;
    }
    return false;
}

function parseWorkshopPayload(raw) {
    if (raw == null) return null;
    if (typeof raw === 'string') {
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }
    return raw;
}

function workshopWeaponIcon(hash) {
    const unsigned = (Number(hash) >>> 0);
    const overrides = {
        3520460075: 'service-carbine.png',
        94989220: 'w487013001.png',
    };
    const fileName = overrides[unsigned] || ('w' + unsigned + '.png');
    return 'package://interface/lifehud/Inventory/UI/Items/' + fileName;
}

const gangWorkShopMenu = new MenuManager('faction_gang_workshop', {
    data: {
        data: [],
        armorIndex: -1,
        armorCost: 250,
        selectedIndex: -1,
        selectedElement: null,
        type: -1,
    },
    methods: {
        select(item, index, type) {
            this.selectedElement = item;
            this.selectedIndex = index;
            this.type = type;
        },
        selectArmor(source) {
            if (this.armorIndex == null || this.armorIndex < 0) return;
            if (source === 0) {
                gangWorkshopEmit('client.fractions.crafting.do', this.armorIndex);
                return;
            }
            gangWorkshopEmit('client.gangWorkshop.createArmor', source);
        },
        create(index, type, source) {
            const item = this.data[index];
            if (!item) return;
            this.selectedElement = null;

            let craftIndex = type === 1 ? item.ammoIndex : item.weaponIndex;
            if (craftIndex == null || craftIndex < 0) {
                craftIndex = index;
                gangWorkshopEmit('client.gangWorkshop.create', craftIndex, type, source);
                return;
            }

            if (source === 0) {
                gangWorkshopEmit('client.fractions.crafting.do', craftIndex);
                return;
            }
            gangWorkshopEmit('client.gangWorkshop.create', craftIndex, type, source);
        },
        keyHandler(e) {
            if (e.which === 27) {
                if (this.selectedElement) {
                    this.selectedElement = null;
                    return;
                }
                this.currentMenu.close();
            }
        },
        weaponIcon(hash) {
            return workshopWeaponIcon(hash);
        },
    },
    load(data) {
        const payload = parseWorkshopPayload(data) || {};
        if (Array.isArray(payload)) {
            this.data = payload;
            this.armorIndex = -1;
            this.armorCost = 250;
        } else {
            this.data = Array.isArray(payload.weapons) ? payload.weapons : [];
            this.armorIndex = payload.armorIndex != null ? payload.armorIndex : -1;
            this.armorCost = payload.armorCost != null ? payload.armorCost : 250;
        }
        this.selectedIndex = -1;
        this.selectedElement = null;
        this.type = -1;
        if (!this.loaded) {
            document.addEventListener('keyup', this.keyHandler);
        }
    },
    close() {
        document.removeEventListener('keyup', this.keyHandler);
    },
});

window.gangWorkShopMenu = gangWorkShopMenu;
