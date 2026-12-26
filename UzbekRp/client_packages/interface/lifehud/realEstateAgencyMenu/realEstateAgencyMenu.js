function showRealEstateAgencyWrapper(show) {
    const wrap = document.getElementById('realEstateAgencyMenuWrapper');
    if (!wrap) return;
    wrap.style.display = show ? 'flex' : 'none';
    wrap.style.pointerEvents = show ? 'auto' : 'none';
    wrap.style.visibility = show ? 'visible' : 'hidden';
    wrap.style.opacity = show ? '1' : '0';
    wrap.classList.toggle('active', !!show);
    if (show) {
        document.body.classList.add('lifehud-embedded-menu-front');
    } else {
        document.body.classList.remove('lifehud-embedded-menu-front');
    }
}

function normalizeAgencyHouses(raw) {
    const out = { N: [], D: [], C: [], B: [] };
    if (!raw || typeof raw !== 'object') return out;
    ['N', 'D', 'C', 'B'].forEach((key) => {
        const items = raw[key] || raw[key.toLowerCase()];
        out[key] = Array.isArray(items) ? items : [];
    });
    return out;
}

function normalizeAgencyCounts(raw) {
    const out = { N: 0, D: 0, C: 0, B: 0 };
    if (!raw || typeof raw !== 'object') return out;
    ['N', 'D', 'C', 'B'].forEach((key) => {
        const val = raw[key] != null ? raw[key] : raw[key.toLowerCase()];
        out[key] = Number(val) || 0;
    });
    return out;
}

function normalizeAgencyListResponse(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.items)) return raw.items;
    if (raw && Array.isArray(raw.data)) return raw.data;
    if (typeof raw === 'string') {
        try {
            return normalizeAgencyListResponse(JSON.parse(raw));
        } catch (e) {
            return [];
        }
    }
    if (raw && raw.houses && typeof raw.houses === 'object') {
        const keys = Object.keys(raw.houses);
        if (keys.length === 1 && Array.isArray(raw.houses[keys[0]])) return raw.houses[keys[0]];
    }
    return [];
}

function normalizeAgencyPageResponse(raw) {
    if (typeof raw === 'string') {
        try {
            return normalizeAgencyPageResponse(JSON.parse(raw));
        } catch (e) {
            return { items: [], total: 0, offset: 0, hasMore: false };
        }
    }
    if (raw && Array.isArray(raw.items)) {
        return {
            items: raw.items,
            total: Number(raw.total) || raw.items.length,
            offset: Number(raw.offset) || 0,
            hasMore: !!raw.hasMore,
        };
    }
    const items = normalizeAgencyListResponse(raw);
    return {
        items,
        total: items.length,
        offset: 0,
        hasMore: false,
    };
}

function installRealEstateAgencyServerApi() {
    if (!window.serverAPI) window.serverAPI = {};
    if (window.serverAPI.__realEstateAgencyBridgeInstalled) return;
    window.serverAPI.__realEstateAgencyBridgeInstalled = true;

    const native = window.serverAPI.getAsync;
    window.serverAPI.getAsync = function (event, args) {
        const name = String(event || '');
        if (name.indexOf('server_realEstateAgency') === 0) {
            const callAgency = () => {
                if (window.rpc && typeof window.rpc.callClient === 'function') {
                    return window.rpc.callClient('lifehud.realEstateAgency.server', [event, args]);
                }
                if (typeof window.__lifeHudBridgeCall === 'function') {
                    return window.__lifeHudBridgeCall(event, args);
                }
                return Promise.reject('Клиент не готов');
            };
            return callAgency().then((result) => {
                if (name === 'server_realEstateAgency_getList') {
                    return normalizeAgencyPageResponse(result);
                }
                return result;
            });
        }
        return native ? native.call(this, event, args) : Promise.reject('Клиент не готов');
    };
}

window.__lifeHudInstallRealEstateAgencyServerApi = installRealEstateAgencyServerApi;

function buildRealEstateAgencyMenuConfig() {
    return {
        data: {
            currentTime: 0,
            counts: {},
            houses: {},
            houseList: [],
            houseListLoading: false,
            selectedClass: '',
            openedHouse: null,
            menuTab: 0,
            lastBuyTime: -1,
        },
        methods: {
            requestWithTimeout(promise, timeoutMs) {
                let timer = null;
                const timeout = new Promise((_, reject) => {
                    timer = setTimeout(() => reject('Таймаут запроса'), timeoutMs || 6000);
                });
                return Promise.race([promise, timeout]).finally(() => {
                    if (timer) clearTimeout(timer);
                });
            },
            applyHouseList(classKey, items) {
                const safeItems = normalizeAgencyListResponse(items);
                if (!this.houses) this.houses = {};
                this.$set(this.houses, classKey, safeItems);
                if (this.selectedClass === classKey) {
                    this.houseList = safeItems;
                    if (!this._listFetchViaClient) this.houseListLoading = false;
                }
            },
            appendHouseList(classKey, items) {
                const incoming = normalizeAgencyListResponse(items);
                if (!incoming.length) return;
                if (!this.houses) this.houses = {};
                if (!Array.isArray(this.houses[classKey])) this.houses[classKey] = [];
                const existingIds = {};
                this.houses[classKey].forEach((h) => { existingIds[h.id] = true; });
                incoming.forEach((h) => {
                    if (!existingIds[h.id]) this.houses[classKey].push(h);
                });
                if (this.selectedClass === classKey) {
                    this.houseList = this.houses[classKey];
                }
            },
            fetchHouseList(classKey) {
                this.houseListLoading = true;
                this._listFetchViaClient = false;
                if (!this.houses) this.houses = {};
                this.$set(this.houses, classKey, []);
                if (this.selectedClass === classKey) this.houseList = [];

                if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                    this._listFetchViaClient = true;
                    mp.trigger('client.lifehud.realEstateAgency.fetchList', classKey);
                    return;
                }

                const pageSize = 50;
                const loadPage = (offset) => this.requestWithTimeout(
                    serverAPI.getAsync('server_realEstateAgency_getList', [classKey, offset, pageSize]),
                    20000
                ).then((page) => {
                    const data = normalizeAgencyPageResponse(page);
                    const items = data.items || [];
                    if (offset === 0) this.applyHouseList(classKey, items);
                    else this.appendHouseList(classKey, items);
                    if (data.hasMore && items.length) {
                        return loadPage(offset + items.length);
                    }
                });

                return loadPage(0).catch((e) => {
                    const message = String(e || '');
                    if (message !== 'Таймаут запроса') serverAPI.notifyError(message || 'Не удалось загрузить дома');
                }).finally(() => {
                    if (this.selectedClass === classKey) this.houseListLoading = false;
                });
            },
            selectHouseClass(a) {
                this.menuTab = 1;
                const classKey = String(a || '').toUpperCase();
                this.selectedClass = classKey;
                const cached = this.houses && Array.isArray(this.houses[classKey]) ? this.houses[classKey] : [];
                this.houseList = cached;
                if (cached.length) {
                    this.houseListLoading = false;
                }
                this.fetchHouseList(classKey);
            },
            applyHouseInfo(houseId, info) {
                const id = parseInt(houseId, 10) || 0;
                const data = Array.isArray(info) ? info : (info && info.data ? info.data : info);
                if (!Array.isArray(data) || data.length < 2) return null;

                const patch = (house) => {
                    if (!house || parseInt(house.id, 10) !== id) return null;
                    house.price = data[0];
                    house.vehCount = data[1];
                    house.contractCount = data[2];
                    if (data[3]) house.streetName = data[3];
                    if (data[4] != null) house.payment = data[4];
                    return house;
                };

                let target = null;
                if (Array.isArray(this.houseList)) {
                    this.houseList.forEach((house) => {
                        const patched = patch(house);
                        if (patched) target = patched;
                    });
                }
                if (this.houses && typeof this.houses === 'object') {
                    Object.keys(this.houses).forEach((key) => {
                        if (!Array.isArray(this.houses[key])) return;
                        this.houses[key].forEach((house) => {
                            patch(house);
                        });
                    });
                }
                return target;
            },
            buyInfo(h) {
                if (!h) return;
                if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                    mp.trigger('client.lifehud.realEstateAgency.buyInfo', h.id);
                    return;
                }
                this.buyInfoAsync(h);
            },
            async buyInfoAsync(a) {
                try {
                    const b = await serverAPI.getAsync('server_realEstateAgency_getInfo', a.id);
                    const info = Array.isArray(b) ? b : (b && b.data ? b.data : b);
                    const target = this.applyHouseInfo(a.id, info);
                    if (!target) throw 'Неверный ответ сервера';
                    this.openHouse(target);
                } catch (e) {
                    serverAPI.notifyError(e);
                }
            },
            buyContract(a) {
                const b = new Date().getTime();
                if (this.lastBuyTime + 1500 > b) return serverAPI.notifyError('Не флуди');
                if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                    this.lastBuyTime = b;
                    mp.trigger('client.lifehud.realEstateAgency.buyContract', a.id);
                    return;
                }
                this.buyContractAsync(a);
            },
            async buyContractAsync(a) {
                const b = new Date().getTime();
                if (this.lastBuyTime + 1500 > b) return serverAPI.notifyError('Не флуди');
                try {
                    await serverAPI.getAsync('server_realEstateAgency_buyContract', a.id);
                } catch (e) {
                    return void serverAPI.notifyError(e);
                }
                this.lastBuyTime = b;
                a.buyContract = true;
            },
            openHouse(a) {
                this.openedHouse = a;
                this.menuTab = 2;
            },
            setPoint(a) {
                mp.trigger('clientFunc_setWaypoint', a.position.x, a.position.y);
            },
            async sendSMS(a) {
                try {
                    await serverAPI.getAsync('server_realEstateAgency_sendSMSInfo', a.id);
                    serverAPI.notifySuccess('Данные отправлены по СМС');
                } catch (e) {
                    serverAPI.notifyError(e);
                }
            },
            formatMoney(a) {
                return serverAPI.currencyFormatSpace(a);
            },
            formatUnixToDate(a) {
                const b = (x) => (10 > x ? '0' + x : x);
                const c = new Date(1e3 * a);
                return `${b(c.getDate())}.${b(c.getMonth() + 1)}.${c.getFullYear()} ${b(c.getHours())}:${b(c.getMinutes())}`;
            },
            addHousesBatch(batch) {
                if (!batch || typeof batch !== 'object') return;
                Object.keys(batch).forEach((rawClassKey) => {
                    const classKey = String(rawClassKey || '').toUpperCase();
                    const incoming = batch[rawClassKey];
                    if (!Array.isArray(incoming) || !incoming.length) return;
                    if (!this.houses[classKey]) this.houses[classKey] = [];
                    const existingIds = {};
                    this.houses[classKey].forEach((h) => { existingIds[h.id] = true; });
                    incoming.forEach((h) => {
                        if (!existingIds[h.id]) this.houses[classKey].push(h);
                    });
                    if (this.selectedClass === classKey) {
                        this.houseList = this.houses[classKey];
                        this.houseListLoading = false;
                    }
                });
            },
        },
        load(a) {
            installRealEstateAgencyServerApi();
            const data = typeof a === 'string' ? JSON.parse(a) : (a || {});
            this.currentTime = data.currentTime;
            this.counts = normalizeAgencyCounts(data.counts);
            this.houses = normalizeAgencyHouses(data.houses);
            this.menuTab = 0;
            this.houseList = [];
            this.houseListLoading = false;
            this.selectedClass = '';
            this.openedHouse = null;
            showRealEstateAgencyWrapper(true);
        },
        close() {
            showRealEstateAgencyWrapper(false);
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('client_menuManager_taskClose', 'realEstateAgencyMenu');
            }
        },
        mounted() {
            this._escHandler = (e) => {
                if (e.keyCode !== 27) return;
                const wrap = document.getElementById('realEstateAgencyMenuWrapper');
                if (!wrap || !wrap.classList.contains('active')) return;
                e.stopPropagation();
                e.preventDefault();
                if (this.menuTab === 2) {
                    this.menuTab = 1;
                } else if (this.menuTab === 1) {
                    this.menuTab = 0;
                } else {
                    this.close();
                }
            };
            document.addEventListener('keydown', this._escHandler);
        },
    };
}

function ensureRealEstateAgencyVue() {
    if (typeof Vue === 'undefined' && typeof window.Vue === 'undefined') {
        return false;
    }
    if (!document.getElementById('realEstateAgencyMenu')) {
        return false;
    }
    if (window.realEstateAgencyMenu && window.realEstateAgencyMenu.vue) {
        return true;
    }
    try {
        window.realEstateAgencyMenu = new MenuManager('realEstateAgencyMenu', buildRealEstateAgencyMenuConfig());
        return !!(window.realEstateAgencyMenu && window.realEstateAgencyMenu.vue);
    } catch (e) {
        console.error('[LifeHud] ensureRealEstateAgencyVue failed', e);
        return false;
    }
}

window.ensureRealEstateAgencyVue = ensureRealEstateAgencyVue;
window.lifeHud_realEstateAgencyAddHouses = function (batch) {
    if (typeof ensureRealEstateAgencyVue === 'function') ensureRealEstateAgencyVue();
    if (typeof realEstateAgencyMenu !== 'undefined' && realEstateAgencyMenu.vue) {
        realEstateAgencyMenu.vue.addHousesBatch(batch);
    }
};

window.lifeHud_realEstateAgencyApplyPage = function (payload) {
    if (typeof ensureRealEstateAgencyVue === 'function') ensureRealEstateAgencyVue();
    if (typeof realEstateAgencyMenu === 'undefined' || !realEstateAgencyMenu.vue) return;
    const data = payload || {};
    const classKey = String(data.classKey || '').toUpperCase();
    const items = Array.isArray(data.items) ? data.items : [];
    if (data.append) realEstateAgencyMenu.vue.appendHouseList(classKey, items);
    else realEstateAgencyMenu.vue.applyHouseList(classKey, items);
};

window.lifeHud_realEstateAgencyListDone = function (classKey) {
    if (typeof realEstateAgencyMenu === 'undefined' || !realEstateAgencyMenu.vue) return;
    const key = String(classKey || '').toUpperCase();
    realEstateAgencyMenu.vue._listFetchViaClient = false;
    if (realEstateAgencyMenu.vue.selectedClass === key) {
        realEstateAgencyMenu.vue.houseListLoading = false;
    }
};

window.lifeHud_realEstateAgencyListError = function (message) {
    if (typeof realEstateAgencyMenu === 'undefined' || !realEstateAgencyMenu.vue) return;
    realEstateAgencyMenu.vue._listFetchViaClient = false;
    realEstateAgencyMenu.vue.houseListLoading = false;
    if (typeof serverAPI !== 'undefined' && typeof serverAPI.notifyError === 'function') {
        serverAPI.notifyError(String(message || 'Не удалось загрузить дома'));
    }
};

window.lifeHud_realEstateAgencyApplyInfo = function (payload) {
    if (typeof ensureRealEstateAgencyVue === 'function') ensureRealEstateAgencyVue();
    if (typeof realEstateAgencyMenu === 'undefined' || !realEstateAgencyMenu.vue) return;
    const data = payload || {};
    const target = realEstateAgencyMenu.vue.applyHouseInfo(data.houseId, data.info);
    if (target) realEstateAgencyMenu.vue.openHouse(target);
};

window.lifeHud_realEstateAgencyApplyContract = function (payload) {
    if (typeof ensureRealEstateAgencyVue === 'function') ensureRealEstateAgencyVue();
    if (typeof realEstateAgencyMenu === 'undefined' || !realEstateAgencyMenu.vue) return;
    const id = parseInt((payload && payload.houseId) || 0, 10);
    if (!id) return;

    const markContract = (house) => {
        if (!house || parseInt(house.id, 10) !== id) return;
        house.buyContract = true;
    };

    if (Array.isArray(realEstateAgencyMenu.vue.houseList)) {
        realEstateAgencyMenu.vue.houseList.forEach(markContract);
    }
    if (realEstateAgencyMenu.vue.openedHouse && parseInt(realEstateAgencyMenu.vue.openedHouse.id, 10) === id) {
        realEstateAgencyMenu.vue.openedHouse.buyContract = true;
    }
    if (typeof serverAPI !== 'undefined' && typeof serverAPI.notifySuccess === 'function') {
        serverAPI.notifySuccess('Контракт куплен');
    }
};

if (document.getElementById('realEstateAgencyMenu')) {
    ensureRealEstateAgencyVue();
}
