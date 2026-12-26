(function () {
    if (typeof window.mp === 'undefined') {
        window.mp = { trigger: function () {} };
    }
    if (typeof window.rpc === 'undefined') {
        window.rpc = {
            on: function () {},
            callClient: function () { return Promise.resolve(true); },
            callServer: function () { return Promise.resolve({ data: true }); },
            triggerClient: function () {},
            triggerServer: function () {}
        };
    }
    if (typeof window.serverAPI === 'undefined') window.serverAPI = {};

    window.serverAPI.getAsync = function (event, arg) {
        try { mp.trigger('__call_remote_event', event, arg); } catch (e) {}
        return Promise.resolve(true);
    };
    window.serverAPI.notifyError = function (msg) {
        try { mp.trigger('client_training_club_notify', 'error', String(msg || '')); } catch (e) {}
    };
    window.serverAPI.notifySuccess = function (msg) {
        try { mp.trigger('client_training_club_notify', 'success', String(msg || '')); } catch (e) {}
    };

    function triggerClose() {
        try { mp.trigger('client_training_club_close'); } catch (e) {}
    }

    const menu = new MenuManager('traningClubMenu', {
        data: {
            list: [],
            weapons: [],
            stat: [1000, 0, 0],
            formType: 0,
            formWeapon: 0,
            formBet: 0,
            tab: 0
        },
        methods: {
            onKeyUp: function (e) {
                if (e.which === 27) this.docClose();
            },
            docClose: function () {
                triggerClose();
            },
            async send(id) {
                try {
                    await serverAPI.getAsync('server_traningClub_sendRequest', id);
                    serverAPI.notifySuccess('Предложение отправлено');
                    triggerClose();
                } catch (err) {
                    serverAPI.notifyError(err);
                }
            },
            async create() {
                try {
                    await serverAPI.getAsync(
                        'server_traningClub_createRequest',
                        JSON.stringify([this.formType, this.formWeapon, this.formBet])
                    );
                    serverAPI.notifySuccess('Заявка подана');
                    triggerClose();
                } catch (err) {
                    serverAPI.notifyError(err);
                }
            }
        },
        load: function (a) {
            a = a || {};
            this.tab = 0;
            this.list = Array.isArray(a.list) ? a.list : [];
            this.weapons = Array.isArray(a.weapons) ? a.weapons : [];
            this.stat = Array.isArray(a.stat) ? a.stat : [1000, 0, 0];
            this.formType = 0;
            this.formWeapon = 0;
            this.formBet = 0;
            if (!this._keyBound) {
                document.addEventListener('keyup', this.onKeyUp);
                this._keyBound = true;
            }
        },
        close: function () {
            if (this._keyBound) {
                document.removeEventListener('keyup', this.onKeyUp);
                this._keyBound = false;
            }
        },
        mounted: function () {}
    });

    menu.close = function () {
        try { this.vue.close(); } catch (e) {}
        triggerClose();
    };

    window.trainingClubShow = function (payload) {
        menu.load(payload || {});
    };

    window.trainingClubHide = function () {
        try { menu.vue.close(); } catch (e) {}
    };

    try { mp.trigger('client_training_club_ready'); } catch (e) {}
})();
