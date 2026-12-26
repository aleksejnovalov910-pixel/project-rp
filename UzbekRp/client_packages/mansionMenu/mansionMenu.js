const playerFamilyMansionBuyMenu = new MenuManager("playerFamily_mansionBuy", {
    data: {
        houseId: -1,
        price: 0,
        rent: 0,
        waitRequest: false,
        bodyHtml: ""
    },
    methods: {
        buildBodyHtml(price, rent) {
            const priceText = serverAPI.currencyFormatSpace(price);
            const rentText = serverAPI.currencyFormatSpace(rent);
            return [
                "<div>",
                "Хотите купить эту недвижимость для своей организации?",
                "<br><br>",
                '<font color="#fff">Цена:</font> <font color="#fff">', priceText, '<font color="#4eff00">$</font></font>',
                "<br>",
                '<font color="#fff">Налог:</font> <font color="#fff">', rentText, '<font color="#4eff00">$</font></font>',
                "<br><br>",
                "После покупки Вы сможете использовать особняк в качестве места<br>входа.",
                "<br>",
                "Вы получите отдельный склад и возможность покупать машины.",
                "<br><br>",
                "Оплата и аренда будет со счёта вашей организации.",
                "</div>"
            ].join("");
        },
        async buy() {
            if (this.waitRequest) return;
            this.waitRequest = true;
            try {
                mp.trigger("client.mansionMenu.buy", this.houseId);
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
        this.waitRequest = false;
        this.houseId = data && data.id != null ? data.id : -1;
        this.price = data && data.price != null ? data.price : 0;
        this.rent = data && data.rent != null ? data.rent : 0;
        this.bodyHtml = this.buildBodyHtml(this.price, this.rent);
        if (!this.loaded) {
            document.addEventListener("keyup", this.onKeyUp);
        }
    },
    close() {
        document.removeEventListener("keyup", this.onKeyUp);
    }
});
