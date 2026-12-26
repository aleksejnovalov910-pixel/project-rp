const shopTattoSalon = new MenuManager("shop_tatto", {
    data: {
        list: [],
        currentList: [],
        selectedZone: -1,
        selectedTatto: null,
        shopStartRotate: false,
        shopMousePositionX: 0,
        shopMousePositionY: 0,
        shopMouseCounter: 0,
    },
    computed: {
        priceText() {
            return serverAPI.currencyFormatSpace(this.selectedTatto.price);
        },
    },
    methods: {
        isTattooUiTarget(target) {
            if (!target || !target.closest) return false;
            return !!target.closest(
                "#shop_tatto .yk-shadow-block-right, #shop_tatto .yk-btn, #shop_tatto .yk-btn-circle, #shop_tatto .yk-shadow-block-item, #shop_tatto .damp-shop-exit-hint, #shop_tatto button"
            );
        },
        selectType(zoneId) {
            this.selectedZone = zoneId;
            mp.trigger("__client_tattoSalon_setCamera", zoneId);
            this.currentList = this.list.filter((item) => item.zone === zoneId);
        },
        selectTatto(tattoo) {
            this.selectedTatto = tattoo;
            mp.trigger("__client_tattoSalon_setTatto", this.selectedTatto.collection, this.selectedTatto.hash);
        },
        async buy(payType) {
            if (!this.selectedTatto) return;
            mp.trigger(
                "__shopTatto_buy",
                payType,
                this.selectedTatto.dictionary,
                this.selectedTatto.id
            );
        },
        mouseDown(event) {
            if (event.button !== 0) return;
            if (this.isTattooUiTarget(event.target)) return;
            this.shopMouseCounter = 0;
            this.shopStartRotate = true;
            this.shopMousePositionX = event.clientX;
            this.shopMousePositionY = event.clientY;
        },
        mouseUp() {
            this.shopStartRotate = false;
        },
        mouseMove(event) {
            if (!this.shopStartRotate) return;
            const delta = event.clientX - this.shopMousePositionX;
            this.shopMouseCounter++;
            if (delta !== 0) mp.trigger("__shopClotehs_rotatePlayer", delta);
            this.shopMousePositionX = event.clientX;
            this.shopMousePositionY = event.clientY;
        },
        keyHandler(event) {
            if (event.which === 27) this.currentMenu.close();
        },
    },
    load(payload) {
        if ((!payload || !Array.isArray(payload.list)) && typeof window.buildTattooShopPayload === "function") {
            payload = window.buildTattooShopPayload(payload && payload.gender, payload && payload.menuList, payload && payload.priceList);
        }
        payload = payload || {};
        this.selectedZone = -1;
        this.currentList = [];
        this.selectedTatto = null;
        this.list = Array.isArray(payload.list) ? payload.list : [];
        window.__shopTattoCatalog = payload.catalog || {};
        if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
            mp.trigger("__shopTatto_setCatalog", JSON.stringify(payload.catalog || {}));
        }
        const firstZone = [0, 1, 3, 2, 5, 4, 6, 7].find((zoneId) =>
            this.list.some((item) => Number(item.zone) === zoneId)
        );
        if (firstZone !== undefined) {
            this.selectType(firstZone);
            if (this.currentList.length) this.selectTatto(this.currentList[0]);
        }
        if (!this.loaded) {
            document.addEventListener("mousedown", this.mouseDown);
            document.addEventListener("mouseup", this.mouseUp);
            document.addEventListener("mousemove", this.mouseMove);
            document.addEventListener("keyup", this.keyHandler);
        }
    },
    close() {
        document.removeEventListener("mousedown", this.mouseDown);
        document.removeEventListener("mouseup", this.mouseUp);
        document.removeEventListener("mousemove", this.mouseMove);
        document.removeEventListener("keyup", this.keyHandler);
    },
    mounted() {},
});
