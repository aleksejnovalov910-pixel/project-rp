const playerFamilyCreateMenu = new MenuManager("playerFamily_create", {
    data: {
        familyName: "",
        priceDp: 2000,
        priceCash: 800000,
        waitRequest: false
    },
    methods: {
        formatCash(value) {
            return value + " $";
        },
        async create(payType) {
            if (this.waitRequest) return;
            const name = (this.familyName || "").trim();
            if (!name.length) {
                serverAPI.notifyError("Введите название организации");
                return;
            }
            this.waitRequest = true;
            try {
                mp.trigger("__client_familyCreate_confirm", name, payType);
            } catch (err) {
                serverAPI.notifyError(`${err}`);
                this.waitRequest = false;
            }
        },
        cancel() {
            if (this.waitRequest) return;
            this.currentMenu.close();
        },
        onKeyUp(e) {
            if (e.which === 27) this.cancel();
        }
    },
    load(data) {
        if (typeof data === 'string') {
            try {
                data = JSON.parse(data);
            } catch (e) {
                data = {};
            }
        }
        this.waitRequest = false;
        this.familyName = data && data.name ? data.name : "";
        this.priceDp = data && data.priceDp != null ? data.priceDp : 2000;
        this.priceCash = data && data.priceCash != null ? data.priceCash : 800000;
        if (!this.loaded) {
            document.addEventListener("keyup", this.onKeyUp);
            setTimeout(() => {
                const input = document.getElementById("dialog-input");
                if (input) input.focus();
            }, 50);
        }
    },
    close() {
        document.removeEventListener("keyup", this.onKeyUp);
        this.waitRequest = false;
    }
});

window.playerFamilyCreateMenu = playerFamilyCreateMenu;
