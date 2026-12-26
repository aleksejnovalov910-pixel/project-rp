const menuManagerMap = new Map();

class MenuManager {
    constructor(name, config) {
        this.name = name;
        if (!config.data) return alert(`[MENU ERROR] ${name}: data ???`);
        if (!config.methods) return alert(`[MENU ERROR] ${name}: methods ???`);
        if (!config.load) return alert(`[MENU ERROR] ${name}: load method ???`);
        if (!config.close) return alert(`[MENU ERROR] ${name}: close method ???`);

        const menu = this;
        const vueConfig = {
            el: "#" + name,
            data: { currentMenu: menu, ...config.data, loaded: false },
            methods: {
                __load: config.load,
                async load(data) {
                    await this.__load(data);
                    this.loaded = true;
                },
                __close: config.close,
                close() {
                    this.__close();
                    this.loaded = false;
                },
                ...config.methods
            },
            computed: config.computed || {},
            mounted: config.mounted || function() {}
        };
        if (config.components) vueConfig.components = config.components;
        this.vue = new Vue(vueConfig);
        menuManagerMap.set(name, this);
    }

    load(data) {
        this.vue.load(data);
    }

    isOpen() {
        return this.vue.loaded;
    }

    close() {
        if (typeof mp !== "undefined" && mp.trigger) {
            mp.trigger("client_lscMenu_taskClose", this.name);
        } else {
            this.vue.close();
        }
    }
}

rpc.on("menuManager_menu_open", function(payload) {
    const menu = menuManagerMap.get(payload.menu);
    if (menu) menu.load(payload.data);
});

rpc.on("menuManager_menu_close", function(name) {
    const menu = menuManagerMap.get(name);
    if (menu) menu.vue.close();
});

function openMenu(menu, data) {
    menu.load(data);
}

function closeMenu(menu) {
    menu.close();
}
