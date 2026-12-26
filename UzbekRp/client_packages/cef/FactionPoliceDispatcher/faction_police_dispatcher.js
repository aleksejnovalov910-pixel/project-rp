(function () {
    if (typeof window.mp === 'undefined') {
        window.mp = { trigger: function () {} };
    }
    if (typeof window.rpc === 'undefined') {
        window.rpc = {
            on: function () {},
            triggerServer: function () {},
            callClient: function () { return Promise.resolve(false); },
            callServer: function () { return Promise.resolve({ data: true }); }
        };
    }
    if (typeof window.serverAPI === 'undefined') window.serverAPI = {};
    window.serverAPI.notifyError = window.serverAPI.notifyError || function (t) {
        try { mp.trigger('clientFunc_notifyError', String(t || '')); } catch (e) {}
    };
    window.serverAPI.notifySuccess = window.serverAPI.notifySuccess || function () {};

    function triggerClient(name) {
        var args = Array.prototype.slice.call(arguments, 1);
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger.apply(mp, [name].concat(args));
            }
        } catch (e) {}
    }

    const factionPoliceDispatcherMenu = new MenuManager('faction_police_dispatcher', {
        data: {
            tab: 0,
            callList: [],
            gpsTrackerStatus: false,
            gpsTrackerList: [],
            openCodeModal: -1,
            searchText: '',
            searchType: 0,
            characterData: null,
            vehicleData: null,
            _searchPending: false
        },
        methods: {
            convertCallServerData: function (a) {
                return {
                    id: a[0],
                    time: a[1],
                    type: a[2],
                    sender: a[3],
                    policemans: a[4] || '',
                    dist: a[5],
                    desc: a[6] || ''
                };
            },
            startSearch: function (searchType, searchText) {
                var text = String(searchText || '').trim();
                if (!text) {
                    serverAPI.notifyError('Введите данные для поиска');
                    return;
                }
                this._searchPending = true;
                triggerClient('client_faction_police_dispatcher_search', Number(searchType) || 0, text);
            },
            openTab: function (tabIndex) {
                if (this.tab === tabIndex) return;
                this.tab = tabIndex;
                if (tabIndex === 1) {
                    triggerClient('client_faction_police_dispatcher_gpsList');
                }
            },
            deleteGPSTracker: function (item) {
                triggerClient('client_faction_police_dispatcher_gpsDelete', item && item.id);
                this.gpsTrackerList = this.gpsTrackerList.filter(function (t) { return t !== item; });
            },
            activeTracker: function (id) {
                triggerClient('client_faction_police_dispatcher_gpsActive', id);
                this.gpsTrackerStatus = true;
            },
            disableTracker: function () {
                triggerClient('client_faction_police_dispatcher_gpsDisable');
                this.gpsTrackerStatus = false;
            },
            selectCall: function (id) {
                triggerClient('client_faction_police_dispatcher_select', id);
            },
            sendPoliceCode: function (code) {
                triggerClient('client_faction_police_dispatcher_code', Number(code));
                this.openCodeModal = -1;
            },
            cancelPoliceCall: function () {
                triggerClient('client_faction_police_dispatcher_cancelCode');
                this.openCodeModal = -1;
            },
            tabletClose: function () {
                triggerClient('client_faction_police_dispatcher_close');
            },
            onKeyUp: function (e) {
                if (e.which === 27) {
                    if (this.openCodeModal >= 0) this.openCodeModal = -1;
                    else this.tabletClose();
                }
            }
        },
        load: function (payload) {
            this.tab = 0;
            this.callList = [];
            this.gpsTrackerStatus = false;
            this.gpsTrackerList = [];
            this.characterData = null;
            this.vehicleData = null;
            this.searchText = '';
            this.searchType = 0;
            this.openCodeModal = -1;
            this._searchPending = false;
            var self = this;
            var list = Array.isArray(payload) ? payload : [];
            list.forEach(function (row) {
                self.callList.push(self.convertCallServerData(row));
            });
            if (!this._tabletKeyBound) {
                document.addEventListener('keyup', this.onKeyUp);
                this._tabletKeyBound = true;
            }
        },
        close: function () {
            this.characterData = null;
            this.vehicleData = null;
            this.openCodeModal = -1;
            if (this._tabletKeyBound) {
                document.removeEventListener('keyup', this.onKeyUp);
                this._tabletKeyBound = false;
            }
            triggerClient('client_faction_police_dispatcher_close');
        },
        mounted: function () {}
    });

    // Override MenuManager.close so ESC doesn't go through LSC handler
    factionPoliceDispatcherMenu.close = function () {
        this.vue.close();
        triggerClient('client_faction_police_dispatcher_close');
    };

    window.factionPoliceDispatcherSetCalls = function (calls) {
        factionPoliceDispatcherMenu.load(Array.isArray(calls) ? calls : []);
    };

    window.factionPoliceDispatcherSetSearch = function (payload) {
        var vue = factionPoliceDispatcherMenu.vue;
        vue._searchPending = false;
        if (!payload) {
            serverAPI.notifyError('Ничего не найдено');
            return;
        }
        if (payload.error) {
            serverAPI.notifyError(String(payload.error));
            return;
        }
        if (Array.isArray(payload.vehicles)) {
            payload.vehicles.forEach(function (v) {
                if (v.color && v.color[0] && v.color[1]) {
                    v.rgbColor1 = 'rgb(' + v.color[0][0] + ', ' + v.color[0][1] + ', ' + v.color[0][2] + ')';
                    v.rgbColor2 = 'rgb(' + v.color[1][0] + ', ' + v.color[1][1] + ', ' + v.color[1][2] + ')';
                } else {
                    v.rgbColor1 = v.rgbColor1 || 'rgb(80,80,80)';
                    v.rgbColor2 = v.rgbColor2 || 'rgb(40,40,40)';
                }
            });
            vue.vehicleData = payload.vehicles;
            vue.characterData = null;
            return;
        }
        if (payload.character) {
            vue.characterData = payload.character;
            vue.vehicleData = null;
        }
    };

    window.factionPoliceDispatcherSetGps = function (list, status) {
        var vue = factionPoliceDispatcherMenu.vue;
        vue.gpsTrackerList = Array.isArray(list) ? list : [];
        vue.gpsTrackerStatus = !!status;
    };

    window.factionPoliceDispatcherClose = function () {
        try { factionPoliceDispatcherMenu.vue.close(); } catch (e) {}
    };

    triggerClient('client_faction_police_dispatcher_ready');
})();
