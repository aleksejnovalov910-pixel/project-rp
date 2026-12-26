function houseServerCall(event, ...args) {
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('__call_remote_event', event, ...args);
        return Promise.resolve('ok');
    }
    if (typeof serverAPI !== 'undefined' && typeof serverAPI.getAsync === 'function') {
        return serverAPI.getAsync(event, args.length <= 1 ? args[0] : args);
    }
    return Promise.reject('Нет связи с клиентом');
}

const houseMenu = new MenuManager('houseMenu', {
    data: {
        data: null,
        tab: 0,
        hideMenu: false,
    },
    methods: {
        formatMoney(value) {
            const num = parseInt(value, 10) || 0;
            return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        },
        async toggleDoor() {
            if (!this.data) return;
            try {
                await houseServerCall('server_house_toggleDoor');
                this.data.open = !this.data.open;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async toggleWarehouse() {
            if (!this.data) return;
            try {
                const next = !this.data.warehouseOpen;
                await houseServerCall('server_house_toggleWarehouse', next);
                this.data.warehouseOpen = next;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        startFurnitureMenu() {
            this.currentMenu.close();
            houseServerCall('server_house_startFurnitureMenu').catch((e) => serverAPI.notifyError(e));
        },
        buyInterior(item) {
            if (!item || item.current) return;
            houseServerCall('server_house_buyInterior', item.id).catch((e) => serverAPI.notifyError(e));
        },
        previewInterior(item) {
            if (!item) return;
            houseServerCall('server_house_tryCheckInterior', item.id).catch((e) => serverAPI.notifyError(e));
        },
        sellHouse() {
            this.currentMenu.close();
            houseServerCall('server_house_sell').catch((e) => serverAPI.notifyError(e));
        },
        async removeGuest(guest, index) {
            try {
                const guestId = Array.isArray(guest) ? guest[1] : guest;
                await houseServerCall('server_house_removeGuest', guestId);
                if (this.data && Array.isArray(this.data.guestList)) {
                    this.data.guestList.splice(index, 1);
                }
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
    },
    load(a) {
        let payload = a;
        if (typeof a === 'string') {
            try {
                payload = JSON.parse(a);
            } catch (e) {
                payload = {};
            }
        }
        this.hideMenu = false;
        this.tab = 0;
        this.data = payload && typeof payload === 'object' ? payload : {};
    },
    close() {
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'houseMenu');
        }
    },
    mounted() {},
});

window.houseMenu = houseMenu;
