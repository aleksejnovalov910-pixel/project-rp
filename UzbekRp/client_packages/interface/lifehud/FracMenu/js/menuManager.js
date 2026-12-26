const menuManagerMap = window.menuManagerMap || new Map();
window.menuManagerMap = menuManagerMap;

class MenuManager {
    constructor(name, config) {
        if (!config.data) {
            alert(`[MENU ERROR] ${name}: data ???`);
        }
        if (!config.methods) {
            alert(`[MENU ERROR] ${name}: methods ???`);
        }
        if (!config.load) {
            alert(`[MENU ERROR] ${name}: load method ???`);
        }
        if (!config.close) {
            alert(`[MENU ERROR] ${name}: close method ???`);
        }

        const menu = this;
        this.name = name;
        const mountEl = config.el != null ? config.el : ('#' + name);
        this.vue = new Vue({
            el: mountEl,
            components: config.components == null ? {} : config.components,
            data: {
                currentMenu: menu,
                ...config.data,
                loaded: false
            },
            methods: {
                __load: config.load,
                async load(data) {
                    try {
                        await this.__load(data);
                    } catch (e) {
                        console.error('[MenuManager] load failed:', menu.name, e);
                    }
                    this.loaded = true;
                },
                __close: config.close,
                close() {
                    this.__close();
                    this.loaded = false;
                },
                ...config.methods
            },
            computed: config.computed == null ? {} : config.computed,
            mounted: config.mounted == null ? function() {} : config.mounted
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
        if (window.mp && window.mp.localTestBrowser) {
            this.vue.close();
            return;
        }
        // hide shell first — setting loaded=false alone flashes empty panel
        try {
            if (typeof this.vue.__close === "function") this.vue.__close();
        } catch (e) {}
        this.vue.loaded = false;
        if (typeof mp !== "undefined") {
            mp.trigger("client_menuManager_taskClose", this.name);
        }
    }
}

if (typeof rpc !== "undefined") {
    rpc.on("menuManager_menu_open", function(payload) {
        const menu = menuManagerMap.get(payload.menu);
        if (menu) {
            menu.load(payload.data);
        }
    });
    rpc.on("menuManager_menu_close", function(name) {
        const menu = menuManagerMap.get(name);
        if (menu) {
            menu.vue.close();
        }
    });
}
