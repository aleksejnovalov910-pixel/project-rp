const menuTaxiAccept = new MenuManager('taxiAcceptMenu', {
    data: {
        data: null,
        formPrice: '',
    },
    methods: {
        async confirm() {
            const price = Number(this.formPrice);
            if (!this.formPrice || Number.isNaN(price)) {
                serverAPI.notifyError('Укажите цену.');
                return;
            }
            if (price < 25 || price > 5000) {
                serverAPI.notifyError('Цена должна быть от 25$ до 5000$.');
                return;
            }
            try {
                const pos = this.data && this.data.position ? this.data.position : [0, 0, 0];
                await serverAPI.getAsync('server_taxiJob_request', this.data.player, price, pos[0], pos[1], pos[2]);
                this.currentMenu.close();
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        cancel() {
            this.currentMenu.close();
        },
    },
    load(data) {
        this.data = data || null;
        this.formPrice = '';
    },
    close() {},
});

window.menuTaxiAccept = menuTaxiAccept;
