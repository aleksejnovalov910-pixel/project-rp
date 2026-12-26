(function () {
    /* Game bridge for 5VITO / DarkVito CEF */
    const pending = {};
    let reqSeq = 1;
    let mode = '5vito';
    let sellables = [];
    let catalog = [];
    let me = { name: '', uuid: 0, sim: '' };

    window.__vitoResolve = function (payload) {
        if (!payload || payload.reqId == null) return;
        const p = pending[payload.reqId];
        if (!p) return;
        delete pending[payload.reqId];
        if (payload.error) p.reject(payload.error);
        else p.resolve(payload.data);
    };

    function call(event, args) {
        return new Promise(function (resolve, reject) {
            if (typeof mp === 'undefined' || typeof mp.trigger !== 'function') {
                reject('mp недоступен');
                return;
            }
            const reqId = Date.now() + (reqSeq++);
            pending[reqId] = { resolve: resolve, reject: reject };
            try {
                mp.trigger('client.vitoMarket.cefRequest', reqId, event, JSON.stringify(args == null ? [] : args));
            } catch (e) {
                delete pending[reqId];
                reject(String(e));
                return;
            }
            setTimeout(function () {
                if (!pending[reqId]) return;
                delete pending[reqId];
                reject('Таймаут');
            }, 20000);
        });
    }

    /* Game notify instead of CEF toast */
    function toast(msg, typ) {
        const text = String(msg || '');
        if (!text) return;
        call('__client_vito_notify', [typ == null ? 2 : typ, text]).catch(function () {});
    }

    function mapList(rows) {
        return Array.isArray(rows) ? rows : [];
    }

    async function refreshMe() {
        try {
            const data = await call('server_vito_me', []);
            if (data && typeof data === 'object') {
                me = {
                    name: data.name || '',
                    uuid: Number(data.uuid) || 0,
                    sim: data.sim != null ? String(data.sim) : '',
                };
                if (typeof window.__vitoSetMe === 'function') window.__vitoSetMe(me);
            }
        } catch (e) {}
    }

    async function refreshCatalog() {
        try {
            const rows = mode === 'darkvito'
                ? await call('server_darkvito_list', [])
                : await call('server_vito_list', ['5vito']);
            catalog = mapList(rows);
            if (typeof window.__vitoSetCatalog === 'function') window.__vitoSetCatalog(catalog);
        } catch (e) {
            toast(String(e), 4);
            catalog = [];
            if (typeof window.__vitoSetCatalog === 'function') window.__vitoSetCatalog([]);
        }
    }

    async function refreshMyAds() {
        try {
            const rows = mode === 'darkvito'
                ? await call('server_darkvito_my', [])
                : await call('server_vito_my', ['5vito']);
            const list = mapList(rows);
            if (typeof window.__vitoSetMyAds === 'function') window.__vitoSetMyAds(list, me);
            return list;
        } catch (e) {
            toast(String(e), 4);
            return [];
        }
    }

    async function refreshSellables() {
        try {
            const data = mode === 'darkvito'
                ? await call('server_darkvito_sellables', [])
                : await call('server_vito_sellables', []);
            sellables = (data && data.items) || [];
            if (data && data.nearMail === false && mode === '5vito') {
                toast('Предметы выставляйте на почте. Авто — из любого места.', 2);
            }
            if (typeof window.__vitoSetSellables === 'function') window.__vitoSetSellables(sellables);
        } catch (e) {
            toast(String(e), 4);
            sellables = [];
            if (typeof window.__vitoSetSellables === 'function') window.__vitoSetSellables([]);
        }
    }

    window.__vitoBoot = function (m) {
        mode = m === 'darkvito' ? 'darkvito' : '5vito';
        refreshMe().then(function () {
            return refreshCatalog();
        });
    };

    window.__vitoApi = {
        call: call,
        refreshCatalog: refreshCatalog,
        refreshMyAds: refreshMyAds,
        refreshSellables: refreshSellables,
        refreshMe: refreshMe,
        getSellables: function () { return sellables; },
        getCatalog: function () { return catalog; },
        getMe: function () { return me; },
        notify: toast,
        close: function () { return call('__client_vito_close', []); },
        buy: async function (id) {
            try {
                if (mode === 'darkvito') {
                    const r = await call('server_darkvito_buy', [Number(id)]);
                    toast('Куплено. Маршрут проложен — E у точки раскопок.', 2);
                    if (r && r.x != null) await call('__client_vito_waypoint', [r.x, r.y]);
                } else {
                    await call('server_vito_buy', [Number(id)]);
                    toast('Куплено. Предмет на складе почты.', 2);
                }
                await refreshCatalog();
                return true;
            } catch (e) {
                toast(String(e), 4);
                return false;
            }
        },
        publish: async function (key, price, desc, category) {
            try {
                if (mode === 'darkvito') {
                    await call('server_darkvito_create', [key, Number(price) || 0, desc || '', category || 'weapons']);
                    toast('Закладка закопана (−5000$ фикс.)', 2);
                } else {
                    await call('server_vito_create', [key, Number(price) || 0, desc || '', category || 'items']);
                    toast('Объявление опубликовано', 2);
                }
                await refreshCatalog();
                return true;
            } catch (e) {
                toast(String(e), 4);
                return false;
            }
        },
        route: async function (id) {
            try {
                const r = await call('server_darkvito_route', [Number(id)]);
                if (r && r.x != null) await call('__client_vito_waypoint', [r.x, r.y]);
                toast('Маршрут проложен', 2);
            } catch (e) {
                toast(String(e), 4);
            }
        },
        mode: function () { return mode; },
    };

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            try { window.__vitoApi.close(); } catch (err) {}
        }
    });

    function bindCloseButton() {
        var btn = document.getElementById('btnCloseApp');
        if (!btn || btn.dataset.vitoCloseBound === 'true') return;

        btn.dataset.vitoCloseBound = 'true';
        btn.addEventListener('click', function () {
            window.__vitoApi.close().catch(function () {});
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindCloseButton);
    } else {
        bindCloseButton();
    }
})();
