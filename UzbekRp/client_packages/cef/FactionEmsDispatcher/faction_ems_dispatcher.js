(function () {
    if (typeof window.mp === 'undefined') {
        window.mp = { trigger: function () {} };
    }
    if (typeof window.rpc === 'undefined') {
        window.rpc = {
            on: function () {},
            triggerBrowser: function () {},
            callServer: function () { return Promise.resolve({ data: true }); },
            callClient: function () { return Promise.resolve(true); },
            triggerServer: function () {},
            triggerClient: function () {}
        };
    }
    if (typeof window.serverAPI === 'undefined') window.serverAPI = {};
    window.serverAPI.notifyError = window.serverAPI.notifyError || function () {};
    window.serverAPI.notifySuccess = window.serverAPI.notifySuccess || function () {};

    function triggerClient(name) {
        var args = Array.prototype.slice.call(arguments, 1);
        try {
            if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger.apply(mp, [name].concat(args));
            }
        } catch (e) {}
    }

    var closing = false;

    const factionEMSDispatcherMenu = new MenuManager('faction_ems_dispatcher', {
        data: { data: [] },
        methods: {
            formatName: function (value) {
                return String(value == null ? '' : value).replace(/_/g, ' ').trim();
            },
            selectCall: function (call) {
                if (!call || call.id == null) return;
                triggerClient('client_faction_ems_dispatcher_select', call.id);
            },
            closeMenu: function () {
                if (closing) return;
                closing = true;
                triggerClient('client_faction_ems_dispatcher_close');
            },
            onKeyUp: function (event) {
                if (event.which === 27 || event.key === 'Escape') this.closeMenu();
            }
        },
        load: function (payload) {
            this.data = Array.isArray(payload) ? payload : [];
            closing = false;
            if (!this._keyBound) {
                this._boundKeyUp = this.onKeyUp.bind(this);
                document.addEventListener('keyup', this._boundKeyUp);
                this._keyBound = true;
            }
        },
        close: function () {
            if (this._keyBound && this._boundKeyUp) {
                document.removeEventListener('keyup', this._boundKeyUp);
                this._keyBound = false;
            }
        },
        mounted: function () {}
    });

    // MenuManager.close → client_lscMenu_taskClose; override like police dispatcher
    factionEMSDispatcherMenu.close = function () {
        try { this.vue.close(); } catch (e) {}
        if (!closing) {
            closing = true;
            triggerClient('client_faction_ems_dispatcher_close');
        }
    };

    window.factionEmsDispatcherSetCalls = function (calls) {
        factionEMSDispatcherMenu.load(Array.isArray(calls) ? calls : []);
    };

    window.factionEmsDispatcherClose = function () {
        closing = true;
        try { factionEMSDispatcherMenu.vue.close(); } catch (e) {}
    };

    triggerClient('client_faction_ems_dispatcher_ready');
}());
