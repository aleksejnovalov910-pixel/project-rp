const menuTaxiList = new MenuManager('taxiListMenu', {
    data: {
        list: [],
        my: -1,
    },
    methods: {
        async check(item, id) {
            try {
                await serverAPI.getAsync('server_taxiMenu_check', id);
                if (item && item.position) {
                    if (typeof mp !== 'undefined' && mp.trigger) {
                        mp.trigger('clientFunc_setWaypoint', item.position.x, item.position.y);
                    }
                }
                serverAPI.notifySuccess('Вызов принят, точка отмечена на карте.');
                this.currentMenu.close();
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async cancel(item, id) {
            try {
                await serverAPI.getAsync('server_taxiMenu_cancel', id);
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        keyHandler(e) {
            if (e.which === 27) this.currentMenu.close();
        },
    },
    load(data) {
        const payload = data || {};
        this.list = Array.isArray(payload.list) ? payload.list : [];
        this.my = payload.my == null ? -1 : payload.my;
        if (!this.loaded) {
            document.addEventListener('keyup', this.keyHandler);
        }
    },
    close() {
        document.removeEventListener('keyup', this.keyHandler);
    },
});

if (typeof rpc !== 'undefined' && typeof rpc.on === 'function') {
    rpc.on('__client_menu_taxiMenu_update', function (data) {
        menuTaxiList.load(data);
    });
}

window.menuTaxiList = menuTaxiList;
