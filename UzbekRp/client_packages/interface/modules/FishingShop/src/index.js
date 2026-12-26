var app = new Vue({
    el: "#app",
    data: {
        Opened: false,
        storeName: "",
        isSellStore: false,
        categories: ["fishingCategoryRod", "fishingCategoryBait"],
        selectedCategoryId: "fishingCategoryRod",
        selectedProductIndex: -1,
        products: {}
    },
    computed: {
        currentProducts() {
            return this.products[this.selectedCategoryId] || [];
        }
    },
    methods: {
        Open(payload) {
            let data = payload;
            if (typeof payload === "string") {
                try { data = JSON.parse(payload); } catch (e) { return; }
            }
            if (!data) return;

            this.storeName = data.name || "";
            this.isSellStore = !!data.isSell;
            this.categories = data.categories || Object.keys(data.products || data.items || {});
            const rawProducts = data.products || data.items || {};
            this.products = {};
            this.categories.forEach((category) => {
                const list = rawProducts[category] || [];
                this.products[category] = list.map((item) => ({
                    ...item,
                    openInfo: false,
                    buyInfo: false,
                    Value: item.Value != null ? item.Value : 1
                }));
            });
            this.selectedCategoryId = data.categoryId || this.categories[0] || "fishingCategoryRod";
            this.selectedProductIndex = -1;
            this.Opened = true;
            this.$forceUpdate();
        },

        TryClose() {
            this.CallClient("client.fishing.store.close");
        },

        Reset() {
            this.Opened = false;
            this.selectedProductIndex = -1;
        },

        KeyUp(event) {
            if (!this.Opened) return;
            if (event.keyCode === 27) this.TryClose();
        },

        CallClient(eventName, ...args) {
            try {
                mp.trigger(eventName, ...args);
            } catch (e) {
                console.log(`eventName: ${eventName} | ${args}`);
            }
        },

        selectCategory(category) {
            this.selectedCategoryId = category;
            this.selectedProductIndex = -1;
        },

        selectProduct(index) {
            this.selectedProductIndex = index;
        },

        buy(product, payType) {
            const count = Math.max(1, parseInt(product.Value || product.buyCount, 10) || 1);
            const category = product.categoryId || this.selectedCategoryId;
            const index = product.index != null ? product.index : this.currentProducts.indexOf(product);
            this.CallClient("client.fishing.store.action", category, index, count, Number(payType) || 0);
        },

        categoryLabel(category) {
            switch (category) {
                case "fishingCategoryRod": return "УДОЧКИ";
                case "fishingCategoryBait": return "НАЖИВКА";
                case "campingCategoryCamping": return "КЕМПИНГ";
                case "fishingCategoryFish": return "ПРОДАЖА РЫБЫ";
                default: return category;
            }
        }
    }
});

document.addEventListener("keyup", app.KeyUp);
