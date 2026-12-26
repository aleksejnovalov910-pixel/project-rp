const factionPoliceDispatcherMenu = new MenuManager("faction_police_dispatcher", {
    data: {
        tab: 0,
        callList: [],
        gpsTrackerStatus: false,
        gpsTrackerList: [],
        openCodeModal: -1,
        searchText: "",
        searchType: 0,
        characterData: null,
        vehicleData: null
    },
    methods: {
        convertCallServerData: function (a) {
            return {
                id: a[0],
                time: a[1],
                type: a[2],
                sender: a[3],
                policemans: a[4],
                dist: a[5],
                desc: a[6]
            };
        },
        startSearch: async function (searchType, searchText) {
            if (window.mp && window.mp.localTestBrowser) {
                var result = mockPoliceTabletSearch(searchType, searchText);
                if (result == null) {
                    serverAPI.notifyError("Ничего не найдено");
                    return;
                }
                if (searchType === 2) {
                    this.vehicleData = result;
                } else {
                    this.characterData = result;
                }
                return;
            }
            try {
                var c = await serverAPI.getAsync("server_faction_police_searchData", [searchType, searchText]);
                if (c.houseId != null) {
                    var hp = c.housePos;
                    c.houseInfo = "#" + c.houseId;
                }
                if (c.guestHouseId != null) {
                    c.guestHouseInfo = "#" + c.guestHouseId;
                }
                if (c.apartmentId != null) {
                    c.aptInfo = String(c.apartmentId);
                }
                if (searchType === 2) {
                    c.forEach(function (v) {
                        v.rgbColor1 = "rgb(" + v.color[0][0] + ", " + v.color[0][1] + ", " + v.color[0][2] + ")";
                        v.rgbColor2 = "rgb(" + v.color[1][0] + ", " + v.color[1][1] + ", " + v.color[1][2] + ")";
                    });
                    this.vehicleData = c;
                } else {
                    this.characterData = c;
                }
            } catch (err) {
                serverAPI.notifyError(err);
            }
        },
        openTab: async function (tabIndex) {
            if (this.tab === tabIndex) {
                return;
            }
            if (tabIndex === 1) {
                if (window.mp && window.mp.localTestBrowser) {
                    this.gpsTrackerList = getPoliceTabletMockGpsList();
                    this.gpsTrackerStatus = false;
                } else {
                    try {
                        var list = await serverAPI.getAsync("server_police_gpsTracker_list");
                        this.gpsTrackerStatus = await rpc.callClient("__client_police_gpsTracker_status");
                        this.gpsTrackerList = list.map(function (a) {
                            return {
                                id: a[0],
                                owner: a[1].replace("_", " "),
                                model: a[2],
                                dist: (a[3] / 1000).toFixed(2)
                            };
                        });
                    } catch (err) {
                        serverAPI.notifyError(String(err));
                    }
                }
            }
            this.tab = tabIndex;
        },
        deleteGPSTracker: async function (item) {
            if (window.mp && window.mp.localTestBrowser) {
                this.gpsTrackerList = this.gpsTrackerList.filter(function (t) {
                    return t !== item;
                });
                return;
            }
            try {
                await serverAPI.getAsync("server_police_gpsTracker_delete", item.id);
                this.gpsTrackerList = this.gpsTrackerList.filter(function (b) {
                    return b !== item;
                });
            } catch (err) {
                serverAPI.notifyError(String(err));
            }
        },
        activeTracker: async function (id) {
            if (window.mp && window.mp.localTestBrowser) {
                this.gpsTrackerStatus = true;
                if (typeof UI_notify_send === "function") {
                    UI_notify_send("info", "Слежение за юнитом #" + id);
                }
                return;
            }
            mp.trigger("__client_police_gpsTracker_active", id);
            this.gpsTrackerStatus = true;
        },
        disableTracker: async function () {
            if (window.mp && window.mp.localTestBrowser) {
                this.gpsTrackerStatus = false;
                return;
            }
            mp.trigger("__client_police_gpsTracker_disable");
            this.gpsTrackerStatus = false;
        },
        selectCall: function (id) {
            if (window.mp && window.mp.localTestBrowser) {
                if (typeof UI_notify_send === "function") {
                    UI_notify_send("success", "Вызов #" + id + " принят");
                }
                return;
            }
            rpc.triggerServer("server_faction_police_dispatcher_selectCall", id);
        },
        sendPoliceCode: function (code) {
            if (window.mp && window.mp.localTestBrowser) {
                if (typeof UI_notify_send === "function") {
                    UI_notify_send(code === 0 ? "error" : "info", "Код " + code + " отправлен");
                }
                this.openCodeModal = -1;
                return;
            }
            rpc.triggerServer("server_policeCall_sendCode", code);
            this.openCodeModal = -1;
        },
        cancelPoliceCall: function () {
            if (window.mp && window.mp.localTestBrowser) {
                if (typeof UI_notify_send === "function") {
                    UI_notify_send("success", "Вызов завершён");
                }
                this.openCodeModal = -1;
                return;
            }
            rpc.triggerServer("server_policeCall_cancel");
            this.openCodeModal = -1;
        },
        tabletClose: function () {
            if (window.parent !== window && typeof window.parent.lifeHudClosePoliceTablet === "function") {
                window.parent.lifeHudClosePoliceTablet();
                return;
            }
            if (typeof lifeHudCloseEmbeddedMenus === "function") {
                lifeHudCloseEmbeddedMenus();
            } else {
                this.currentMenu.close();
            }
        },
        onKeyUp: function (e) {
            if (e.which === 27) {
                if (this.openCodeModal >= 0) {
                    this.openCodeModal = -1;
                } else {
                    this.tabletClose();
                }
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
        this.searchText = "";
        this.searchType = 0;
        this.openCodeModal = -1;
        var list = payload || getPoliceTabletMockLoadData();
        var self = this;
        list.forEach(function (row) {
            self.callList.push(self.convertCallServerData(row));
        });
        if (!this._tabletKeyBound) {
            document.addEventListener("keyup", this.onKeyUp);
            this._tabletKeyBound = true;
        }
    },
    close: function () {
        this.characterData = null;
        this.vehicleData = null;
        this.openCodeModal = -1;
        if (this._tabletKeyBound) {
            document.removeEventListener("keyup", this.onKeyUp);
            this._tabletKeyBound = false;
        }
    }
});
