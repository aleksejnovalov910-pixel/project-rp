(function () {
    if (typeof window.mp === 'undefined') {
        window.mp = { trigger: function () {} };
    }

    function triggerClose() {
        try { mp.trigger('client_faction_gov_docs_close'); } catch (e) {}
    }

    const policeDoc = new MenuManager('faction_policeDoc', {
        data: {
            type: 0,
            firstName: '',
            secondName: '',
            rank: ''
        },
        methods: {
            onKeyUp: function (e) {
                if (e.which === 27) this.docClose();
            },
            docClose: function () {
                triggerClose();
            }
        },
        load: function (a) {
            a = a || {};
            this.type = Number(a.type) || 0;
            this.firstName = a.firstName || '';
            this.secondName = a.secondName || '';
            this.rank = a.rank || '';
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

    const govDoc = new MenuManager('faction_govDocument', {
        data: {
            data: null
        },
        methods: {
            onKeyUp: function (e) {
                if (e.which === 27) this.docClose();
            },
            docClose: function () {
                triggerClose();
            }
        },
        load: function (a) {
            this.data = a || null;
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

    // Prevent MenuManager from routing close through LSC
    policeDoc.close = function () {
        this.vue.close();
        triggerClose();
    };
    govDoc.close = function () {
        this.vue.close();
        triggerClose();
    };

    window.factionGovDocsShowPolice = function (payload) {
        try { govDoc.vue.close(); } catch (e) {}
        policeDoc.load(payload || {});
    };

    window.factionGovDocsShowGov = function (payload) {
        try { policeDoc.vue.close(); } catch (e) {}
        govDoc.load(payload || {});
    };

    window.factionGovDocsHide = function () {
        try { policeDoc.vue.close(); } catch (e) {}
        try { govDoc.vue.close(); } catch (e) {}
    };

    try { mp.trigger('client_faction_gov_docs_ready'); } catch (e) {}
})();
