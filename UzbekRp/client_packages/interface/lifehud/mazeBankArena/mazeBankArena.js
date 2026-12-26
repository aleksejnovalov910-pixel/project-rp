// LifeHud port of Damp "mazeBankArena" (МЕНЮ АРЕНЫ).
// Create/join go through client.lifehud.arena.request (mp.trigger) — same reliable path as ATM.

(function () {
    function mpTrigger() {
        if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
            window.mp.trigger.apply(window.mp, arguments);
            return true;
        }
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger.apply(mp, arguments);
            return true;
        }
        return false;
    }

    function arenaNotify(type, message) {
        var text = String(message == null ? '' : message).trim();
        if (!text) return;
        if (typeof window.UI_notify_send === 'function') {
            window.UI_notify_send(type, text);
            return;
        }
        if (typeof UI_notify_send === 'function') {
            UI_notify_send(type, text);
            return;
        }
        try {
            mpTrigger('clientFunc_notify' + (type === 'success' ? 'Success' : 'Error'), text);
        } catch (e) {}
    }

    var ARENA_REQUEST_TIMEOUT = 8000;
    window.__lifeHudArenaPending = window.__lifeHudArenaPending || {};
    window.__lifeHudArenaReqId = window.__lifeHudArenaReqId || 0;

    function arenaGetAsyncViaTrigger(event, args) {
        return new Promise(function (resolve, reject) {
            var reqId = ++window.__lifeHudArenaReqId;
            var timer = setTimeout(function () {
                if (!window.__lifeHudArenaPending[reqId]) return;
                delete window.__lifeHudArenaPending[reqId];
                reject('Таймаут запроса');
            }, ARENA_REQUEST_TIMEOUT);

            window.__lifeHudArenaPending[reqId] = {
                resolve: function (data) { clearTimeout(timer); resolve(data); },
                reject: function (err) { clearTimeout(timer); reject(err); },
            };

            var payload = JSON.stringify(args == null ? [] : args);
            var ok = mpTrigger(
                'client.lifehud.arena.request',
                reqId,
                String(event || ''),
                payload
            );
            if (!ok) {
                try {
                    var rpcApi = typeof rpc !== 'undefined' ? rpc : window.rpc;
                    if (rpcApi && typeof rpcApi.triggerClient === 'function') {
                        rpcApi.triggerClient('client.lifehud.arena.request', reqId, String(event || ''), payload);
                        ok = true;
                    }
                } catch (e) {}
            }
            if (!ok) {
                clearTimeout(timer);
                delete window.__lifeHudArenaPending[reqId];
                reject('Меню недоступно');
            }
        });
    }

    function arenaGetAsyncViaRpc(event, args) {
        var rpcApi = typeof rpc !== 'undefined' ? rpc : (typeof window !== 'undefined' ? window.rpc : null);
        if (!rpcApi || typeof rpcApi.callClient !== 'function') {
            return Promise.reject('RPC недоступен');
        }
        var payload = args == null ? [] : (Array.isArray(args) ? args : [args]);
        return Promise.race([
            rpcApi.callClient('lifehud.arena.server', [String(event || ''), payload]),
            new Promise(function (_, reject) {
                setTimeout(function () { reject(new Error('Таймаут запроса')); }, ARENA_REQUEST_TIMEOUT);
            }),
        ]);
    }

    // Trigger first (dual mp/gm bind). RPC only as fallback — RPC-first hung when register missed.
    function arenaGetAsync(event, args) {
        return arenaGetAsyncViaTrigger(event, args).catch(function (triggerErr) {
            return arenaGetAsyncViaRpc(event, args).catch(function (rpcErr) {
                throw triggerErr || rpcErr;
            });
        });
    }

    window.__lifeHudArenaGetAsync = arenaGetAsync;
    window.__lifeHudArenaUnwrap = function (a) {
        if (a && typeof a === 'object' && a.data != null && a.i == null && a.id == null) return a.data;
        return a;
    };

    window.lifeHud_arenaResponse = function (json) {
        var data;
        try {
            if (json == null || json === '') return;
            data = typeof json === 'string' ? JSON.parse(json) : json;
        } catch (e) { return; }
        if (!data) return;
        var pending = window.__lifeHudArenaPending[data.reqId];
        if (!pending && data.reqId != null) {
            pending = window.__lifeHudArenaPending[String(data.reqId)];
        }
        if (!pending && data.reqId != null) {
            pending = window.__lifeHudArenaPending[Number(data.reqId)];
        }
        if (!pending) return;
        var reqKey = data.reqId;
        delete window.__lifeHudArenaPending[reqKey];
        delete window.__lifeHudArenaPending[String(reqKey)];
        delete window.__lifeHudArenaPending[Number(reqKey)];
        if (data.error) {
            pending.reject(String(data.error));
        } else if (data.data == null || data.data === undefined) {
            pending.reject('Пустой ответ сервера');
        } else {
            pending.resolve(data.data);
        }
    };

    window.lifeHud_arenaSync = function (method, argsJson) {
        var entry = window.menuManagerMap && window.menuManagerMap.get('mazeBankArena');
        if (!entry || !entry.vue) return;
        var args = [];
        try { args = JSON.parse(argsJson || '[]'); } catch (e) { args = []; }
        if (!Array.isArray(args)) args = [args];
        if (typeof entry.vue[method] === 'function') {
            try { entry.vue[method].apply(entry.vue, args); } catch (e) {}
        }
    };

    function installArenaServerApi() {
        if (!window.serverAPI) window.serverAPI = {};
        window.serverAPI.__nativeGetAsync = arenaGetAsync;
        var prevGetAsync = window.serverAPI.getAsync;
        // Always put arena router on top (phone bridge may rewrap getAsync later).
        window.serverAPI.getAsync = function (event, args) {
            if (String(event || '').indexOf('server_mazeBankArena') === 0) {
                return arenaGetAsync(event, args);
            }
            if (typeof prevGetAsync === 'function' && prevGetAsync !== window.serverAPI.getAsync) {
                return prevGetAsync.call(window.serverAPI, event, args);
            }
            return Promise.reject('not_supported');
        };
        window.serverAPI.notifyError = function (m) { arenaNotify('error', m); };
        window.serverAPI.notifySuccess = function (m) { arenaNotify('success', m); };
    }

    installArenaServerApi();
    window.__lifeHudArenaInstallServerApi = installArenaServerApi;

    var nativeNeptunePatch = window.__lifeHudNeptunePatch;
    window.__lifeHudNeptunePatch = function () {
        if (typeof nativeNeptunePatch === 'function') nativeNeptunePatch();
        installArenaServerApi();
    };
})();

const mazeBankArena = new MenuManager('mazeBankArena', {
    data: {
        tab: 0,
        currentGame: null,
        currentType: null,
        gameList: [],
        typeList: [],
        newGameName: '',
        newGamePassword: '',
        newGamePaySum: 0,
        newGameTypeIndex: 0,
        newGameType: null,
        newGameSettings: [],
        sendRequestModal: true,
        sendRequestId: '',
        startJoinToGame: -1,
        startJoinToGamePass: '',
        blockRequest: false,
    },
    computed: {
        commandsData: function () {
            if (!this.currentGame || !this.currentGame.type || !this.currentGame.type.commands) return [];
            return this.currentGame.type.commands.map((a, b) => {
                const c = this.currentGame.members.filter((m) => m.command === b);
                return { name: a.name, members: c, hasFree: c.length < a.count };
            });
        },
    },
    methods: {
        arenaApi() {
            if (typeof window.__lifeHudArenaInstallServerApi === 'function') {
                window.__lifeHudArenaInstallServerApi();
            }
            return window.serverAPI || {};
        },
        arenaCall(event, args) {
            if (typeof window.__lifeHudArenaGetAsync === 'function') {
                return window.__lifeHudArenaGetAsync(event, args);
            }
            return this.arenaApi().getAsync(event, args);
        },
        arenaError(msg) {
            var api = this.arenaApi();
            if (typeof api.notifyError === 'function') api.notifyError(msg);
            else if (typeof window.UI_notify_send === 'function') window.UI_notify_send('error', String(msg || ''));
        },
        arenaOk(msg) {
            var api = this.arenaApi();
            if (typeof api.notifySuccess === 'function') api.notifySuccess(msg);
            else if (typeof window.UI_notify_send === 'function') window.UI_notify_send('success', String(msg || ''));
        },
        normalizeArenaType(t) {
            if (!t || typeof t !== 'object') return null;
            return {
                ...t,
                uId: String(t.uId || t.UId || '').trim(),
                commands: Array.isArray(t.commands) ? t.commands : [],
                settings: Array.isArray(t.settings) ? t.settings : [],
            };
        },
        findArenaType(uIdOrType) {
            if (uIdOrType == null || uIdOrType === '') return null;
            if (typeof uIdOrType === 'object') {
                const normalized = this.normalizeArenaType(uIdOrType);
                if (normalized && normalized.uId) return normalized;
                return null;
            }
            const key = String(uIdOrType).trim().toLowerCase();
            if (!key) return null;
            const fromList = (this.typeList || []).find((t) => {
                const id = String((t && (t.uId || t.UId)) || '').trim().toLowerCase();
                return id === key;
            });
            return fromList ? this.normalizeArenaType(fromList) : null;
        },
        normalizeGameListEntry(g) {
            if (!g || typeof g !== 'object') return g;
            const type = this.findArenaType(g.type) || this.findArenaType(g.typeUId);
            return {
                ...g,
                type: type || g.type,
                membersCount: g.membersCount != null ? g.membersCount : 0,
                paySum: g.paySum != null ? g.paySum : 0,
            };
        },
        startNewGame() {
            if (!this.typeList || !this.typeList.length) {
                return this.arenaError('Список режимов не загружен');
            }
            this.blockRequest = false;
            this.newGameName = '';
            this.newGamePassword = '';
            this.newGamePaySum = 0;
            this.selectNewGameType(this.typeList[0], 0);
            this.tab = 1;
        },
        selectNewGameType(a, b) {
            if (!a) return;
            this.newGameTypeIndex = b;
            this.newGameType = this.normalizeArenaType(a);
            this.newGameSettings = (this.newGameType.settings || []).map((s) => {
                let o = {};
                Object.assign(o, s);
                o.value = o.default;
                if (o.type === 'SELECT') o.open = false;
                return o;
            });
        },
        // Dump-aligned create: name/type/password/pay/settings → open lobby tab.
        async createNewGame() {
            this.arenaApi();
            if (this.blockRequest) {
                return this.arenaError('Подождите, предыдущий запрос ещё выполняется');
            }
            const name = String(this.newGameName || '').trim();
            if (name.length < 3 || name.length > 15) {
                return this.arenaError('Название должно быть от 3 до 15 символов');
            }
            if (!this.newGameType || !this.newGameType.uId) {
                return this.arenaError('Выберите режим игры');
            }
            this.blockRequest = true;
            try {
                const a = await this.arenaCall('server_mazeBankArena_create', [
                    name,
                    this.newGameType.uId,
                    String(this.newGamePassword || ''),
                    Number(this.newGamePaySum) || 0,
                    (this.newGameSettings || []).map((s) => (s && s.value != null ? s.value : 0)),
                ]);
                const raw = typeof window.__lifeHudArenaUnwrap === 'function' ? window.__lifeHudArenaUnwrap(a) : a;
                const game = this.convertGameData(raw);
                if (!game) throw 'Не удалось открыть лобби';
                if (!game.type) {
                    game.type = this.normalizeArenaType(this.newGameType)
                        || this.findArenaType(raw && (raw.t || raw.type))
                        || this.normalizeArenaType(raw && raw.type);
                }
                if (!game.type) throw 'Не удалось определить режим лобби';
                this.openGame(game);
            } catch (a) {
                this.arenaError(`${a && a.message ? a.message : a}`);
            }
            this.blockRequest = false;
        },
        async joinGame(a) {
            this.arenaApi();
            this.blockRequest = true;
            try {
                const b = await this.arenaCall('server_mazeBankArena_join', [a, this.startJoinToGamePass]);
                const raw = typeof window.__lifeHudArenaUnwrap === 'function' ? window.__lifeHudArenaUnwrap(b) : b;
                const game = this.convertGameData(raw);
                if (!game) throw 'Не удалось войти в лобби';
                if (!game.type) throw 'Не удалось определить режим лобби';
                this.openGame(game);
            } catch (err) {
                this.arenaError(`${err && err.message ? err.message : err}`);
            }
            this.blockRequest = false;
        },
        async leaveGame() {
            if (this.blockRequest) return;
            this.arenaApi();
            this.blockRequest = true;
            try {
                await this.arenaCall('server_mazeBankArena_leave');
                this.currentGame = null;
                this.sendRequestModal = false;
                this.sendRequestId = '';
                this.tab = 0;
            } catch (err) {
                this.arenaError(`${err}`);
            }
            this.blockRequest = false;
        },
        async setMyCommand(a) {
            if (this.blockRequest) return;
            this.arenaApi();
            this.blockRequest = true;
            try {
                await this.arenaCall('server_mazeBankArena_setCommand', [a]);
            } catch (err) {
                this.arenaError(`${err}`);
            }
            this.blockRequest = false;
        },
        async startGame() {
            if (this.blockRequest) return;
            this.arenaApi();
            this.blockRequest = true;
            try {
                await this.arenaCall('server_mazeBankArena_startGame');
            } catch (err) {
                this.arenaError(`${err}`);
            }
            this.blockRequest = false;
        },
        async sendRequest() {
            if (this.blockRequest) return;
            const id = String(this.sendRequestId || '').trim();
            if (id.length < 1 || id.length > 4) {
                return this.arenaError('Укажите ID');
            }
            this.arenaApi();
            this.blockRequest = true;
            try {
                await this.arenaCall('server_mazeBankArena_sendRequest', [id]);
                this.arenaOk('Приглашение отправлено');
                this.sendRequestModal = false;
                this.sendRequestId = '';
            } catch (err) {
                this.arenaError(`${err}`);
            }
            this.blockRequest = false;
        },
        openGame(a) {
            // Dump: just assign + tab=2. Keep type guard with recovery already done in create/join.
            if (!a) {
                return this.arenaError('Не удалось открыть лобби');
            }
            if (!a.type) {
                a.type = this.normalizeArenaType(this.newGameType) || this.findArenaType(a.typeUId || a.t);
            }
            if (!a.type) {
                return this.arenaError('Не удалось открыть лобби');
            }
            this.currentGame = a;
            this.sendRequestModal = false;
            this.sendRequestId = '';
            this.tab = 2;
        },
        openGameFromServer(a) {
            this.openGame(this.convertGameData(JSON.parse(unescape(a))));
        },
        sync_newGame(a, b, c, d, e) {
            const type = this.findArenaType(b);
            this.gameList.push(this.normalizeGameListEntry({
                id: a,
                name: unescape(c),
                type: type || { uId: String(b || ''), name: String(b || ''), commands: [], membersMax: 16, playersInfo: '?' },
                membersCount: 1,
                ownerName: unescape(d),
                hasPassword: e,
                paySum: 0,
            }));
        },
        sync_removeGame(a) {
            this.gameList = this.gameList.filter((b) => b.id != a);
            if (this.currentGame && this.currentGame.id == a) this.tab = 0;
        },
        sync_setPlayers(a, b) {
            const c = this.gameList.find((g) => g.id == a);
            if (c) c.membersCount = b;
        },
        sync_playerJoin(a, b, c, d, e) {
            const f = this.gameList.find((g) => g.id == a);
            if (f) f.membersCount = b;
            if (this.currentGame && this.currentGame.id == a && this.currentGame.members.filter((m) => m.id == c).length === 0) {
                this.currentGame.members.push({ id: c, name: unescape(d), command: e });
            }
        },
        sync_playerLeave(a, b, c) {
            const d = this.gameList.find((g) => g.id == a);
            if (d) d.membersCount = b;
            if (this.currentGame && this.currentGame.id == a) {
                this.currentGame.members = this.currentGame.members.filter((m) => m.id != c);
            }
        },
        sync_playerCommand(a, b, c) {
            if (this.currentGame && this.currentGame.id == a) {
                const m = this.currentGame.members.find((x) => x.id == b);
                if (m) m.command = c;
            }
        },
        convertGameData(a) {
            if (!a) return null;
            if (typeof a === 'string') {
                if (a === 'ok') return null;
                try { a = JSON.parse(a); } catch (e) { return null; }
            }
            // Dump compact shape: {i,n,t,m,o,on,s}
            if (a.i != null) {
                const type = this.normalizeArenaType(a.type)
                    || this.findArenaType(a.t)
                    || this.findArenaType(a.type);
                return {
                    id: a.i,
                    name: a.n,
                    type,
                    members: (a.m || []).map((m) => ({
                        id: m[0],
                        name: typeof m[1] === 'string' && m[1].indexOf('%') >= 0 ? unescape(m[1]) : m[1],
                        command: m[2],
                    })),
                    isOwner: !!a.o,
                    ownerName: a.on,
                    paySum: a.s != null ? a.s : 0,
                };
            }
            if (a.id == null) return null;
            const type = this.findArenaType(a.type) || this.findArenaType(a.typeUId);
            return {
                id: a.id,
                name: a.name,
                type,
                members: (a.members || []).map((m) => ({
                    id: m.id != null ? m.id : m[0],
                    name: m.name != null ? m.name : m[1],
                    command: m.command != null ? m.command : m[2],
                })),
                isOwner: a.isOwner,
                ownerName: a.ownerName,
                paySum: a.paySum,
            };
        },
    },
    load(a) {
        if (typeof window.__lifeHudArenaInstallServerApi === 'function') {
            window.__lifeHudArenaInstallServerApi();
        }
        const wrap = document.getElementById('mazeBankArenaWrapper');
        if (wrap) {
            wrap.style.pointerEvents = 'auto';
            wrap.style.display = 'flex';
        }
        const data = typeof a === 'string' ? JSON.parse(a) : (a || {});
        this.tab = 0;
        this.currentGame = null;
        this.currentType = null;
        this.blockRequest = false;
        this.typeList = (data.typeList || []).map((t) => this.normalizeArenaType(t)).filter(Boolean);
        this.gameList = (data.gameList || []).map((g) => this.normalizeGameListEntry(g));
    },
    close() {
        this.blockRequest = false;
    },
    mounted() {},
});

window.mazeBankArena = mazeBankArena;
