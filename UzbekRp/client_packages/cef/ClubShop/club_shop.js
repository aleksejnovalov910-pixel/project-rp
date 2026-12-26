// Damp LIFE 2.0 club_shop -> Life5RP (buy via client bridge, not rpc.callServer)
const clubShopMenu = new MenuManager("club_shop", {
    data: {
        id: -1,
        products: [],
        selectedProduct: null,
    },
    methods: {
        buy(paymentType) {
            try {
                const product = this.selectedProduct;
                if (!product) return;
                const serverIndex = product.serverIndex !== undefined
                    ? product.serverIndex
                    : this.products.indexOf(product);
                if (serverIndex < 0) return;
                const clubId = this.id;
                if (clubId <= 0) return;
                if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                    mp.trigger("__client_clubShop_buy", clubId, paymentType, serverIndex);
                }
            } catch (e) {
                if (typeof serverAPI !== "undefined") serverAPI.notifyError(String(e));
            }
        },
    },
    load(a) {
        this.id = a && a.id != null ? a.id : -1;
        this.products = (a && a.products) || [];
        this.selectedProduct = this.products.length ? this.products[0] : null;
    },
    close() {},
    mounted() {},
});

window.__clubBarMenu = clubShopMenu;

document.addEventListener("keyup", function (e) {
    if (e.keyCode === 27 && clubShopMenu.isOpen()) clubShopMenu.close();
});