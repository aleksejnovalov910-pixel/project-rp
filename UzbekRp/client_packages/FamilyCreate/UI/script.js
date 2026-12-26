const menuManagerMap = new Map();

class MenuManager {
    constructor(name, config) {
        this.name = name;
        if (!config.data) return alert(`[MENU ERROR] ${name}: data ???`);
        if (!config.methods) return alert(`[MENU ERROR] ${name}: methods ???`);
        if (!config.load) return alert(`[MENU ERROR] ${name}: load method ???`);
        if (!config.close) return alert(`[MENU ERROR] ${name}: close method ???`);

        const menu = this;
        this.vue = new Vue({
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
        });
        menuManagerMap.set(name, this);
    }

    load(data) {
        this.vue.load(data);
    }

    isOpen() {
        return this.vue.loaded;
    }

    close() {
        mp.trigger("client_familyCreate_taskClose", this.name);
    }
}

rpc.on("menuManager_menu_open", function(payload) {
    const menu = menuManagerMap.get(payload.menu);
    if (!menu) return;
    let data = payload.data;
    if (typeof data === "string") {
        try {
            data = JSON.parse(data);
        } catch (e) {
            data = {};
        }
    }
    menu.load(data);
});

rpc.on("menuManager_menu_close", function(name) {
    const menu = menuManagerMap.get(name);
    if (menu) menu.vue.close();
});
