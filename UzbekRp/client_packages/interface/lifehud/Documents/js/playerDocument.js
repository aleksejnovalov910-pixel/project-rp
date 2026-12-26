const playerDocumentMenu = new MenuManager("playerDocumentMenu", {
    data: {
        type: 0,
        currentYear: 0,
        data: null,
        docUi: "package://interface/lifehud/Documents/UI/Doc/"
    },
    methods: {
        onKeyUp: function (e) {
            if (e.which === 27) {
                this.currentMenu.close();
            }
        },
        docClose: function () {
            if (this.currentMenu && typeof this.currentMenu.close === 'function') {
                this.currentMenu.close();
            }
        },
        formatPasNumber: function (value) {
            if (value == null || value === '') return '';
            var digits = String(value).replace(/\D/g, '');
            if (!digits) return '';
            return String(parseInt(digits, 10));
        }
    },
    load: function (a) {
        this.type = 0;
        this.currentYear = new Date().getFullYear();
        this.data = a;
        if (!this._docKeyBound) {
            document.addEventListener("keyup", this.onKeyUp);
            this._docKeyBound = true;
        }
    },
    close: function () {
        if (this._docKeyBound) {
            document.removeEventListener("keyup", this.onKeyUp);
            this._docKeyBound = false;
        }
    }
});

window.playerDocumentMenu = playerDocumentMenu;
