function shop247Trigger() {
    var args = Array.prototype.slice.call(arguments);
    if (typeof window !== 'undefined' && window.mp && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, args);
        return;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, args);
    }
}

const shop247Menu = new MenuManager("shop_247", {
    data: {
        name: "",
        categoryId: "",
        categoryList: [],
        selectedCategoryId: -1,
        productList: [],
        productListCurrent: [],
        products: [],
        selectedProductIndex: -1,
        selectedProduct: null,
        productBuyCount: 1
    },
    methods: {
        selectCategory(categoryId) {
            this.selectedCategoryId = categoryId;
            this.productListCurrent = this.products.filter(function (p) {
                return p.categoryId === categoryId;
            });
        },
        selectProduct(index) {
            this.selectedProductIndex = index;
            this.selectedProduct = this.products[index];
        },
        buy(product, payType) {
            if (!product) return;
            var count = Math.min(Math.max(1, Math.floor(Number(product.buyCount) || 1)), 50);
            product.buyCount = count;
            if (product.fishCategory != null && product.fishIndex != null) {
                shop247Trigger(
                    'client.fishing.store.action',
                    product.fishCategory,
                    product.fishIndex,
                    count,
                    Number(payType) || 0
                );
                return;
            }
            if (product.buyable === false) {
                if (typeof UI_notify_send === 'function') {
                    UI_notify_send('error', 'Товар недоступен');
                }
                return;
            }
            var shopIndex = Number(product.shopIndex);
            if (!isNaN(shopIndex) && shopIndex >= 0) {
                for (var i = 0; i < count; i++) {
                    shop247Trigger('client.lifehud.shop.buy', shopIndex, Number(payType) || 0);
                }
                return;
            }
            if (Number(product.itemId) <= 0) {
                if (typeof UI_notify_send === 'function') {
                    UI_notify_send('error', 'Товар недоступен');
                }
                return;
            }
            for (var j = 0; j < count; j++) {
                shop247Trigger('client.lifehud.shop.buy', JSON.stringify({
                    itemId: product.itemId,
                    shopIndex: Number(product.shopIndex),
                    payType: Number(payType) || 0
                }));
            }
        },
        keyHandler(e) {
            if (e.which === 27) {
                this.currentMenu.close();
            }
        },
        closeShop() {
            this.currentMenu.close();
        }
    },
    load: function (data) {
        if (typeof window.normalizeShop247Payload === 'function') {
            data = window.normalizeShop247Payload(data);
        }
        this.name = data.name;
        this.categoryId = data.categoryId;
        this.categoryList =
            data.categoryId === "categoryFood"
                ? ["categoryFood", "categoryHouse", "categoryTools", "categoryOther"]
                : data.categoryId === "fishingCategoryRod"
                ? ["fishingCategoryRod", "fishingCategoryBait"]
                : [];
        for (var i = 0; i < data.products.length; i++) {
            var item = data.products[i];
            item.id = i;
            var textRow = item.data.find(function (d) {
                return d.type === "text";
            });
            var satietyRow = item.data.find(function (d) {
                return d.type === "satiety";
            });
            var moodRow = item.data.find(function (d) {
                return d.type === "mood";
            });
            var weightRow = item.data.find(function (d) {
                return d.type === "weight";
            });
            item.desc = textRow ? textRow.text : null;
            item.satiety = satietyRow ? satietyRow.value : null;
            item.mood = moodRow ? moodRow.value : null;
            item.weight = weightRow ? (weightRow.value != null ? weightRow.value : weightRow.v) : null;
            item.buyCount = 1;
            item.buyInfo = false;
            item.openInfo = false;
            item.shopIndex = item.shopIndex != null ? item.shopIndex : item.id;
            if (typeof window.resolveShop247Image === 'function') {
                item.imageUrl = window.resolveShop247Image(item);
            }
        }
        this.products = data.products;
        if (this.categoryList.length > 0) {
            this.selectCategory(this.categoryList[0]);
        }
        var wrap = document.getElementById("shop247Wrapper");
        if (wrap) {
            wrap.classList.add("shop247-open");
            wrap.style.display = "flex";
            wrap.style.pointerEvents = "auto";
        }
        if (this._keyHandlerBound) {
            document.removeEventListener("keyup", this._keyHandlerBound);
        }
        this._keyHandlerBound = this.keyHandler.bind(this);
        document.addEventListener("keyup", this._keyHandlerBound);
    },
    close: function () {
        if (this._keyHandlerBound) {
            document.removeEventListener("keyup", this._keyHandlerBound);
            this._keyHandlerBound = null;
        }
        var wrap = document.getElementById("shop247Wrapper");
        if (wrap) {
            wrap.classList.remove("shop247-open");
            wrap.style.pointerEvents = "none";
        }
    }
});

function openShop247Menu() {
    if (typeof shop247Menu === "undefined" || typeof getShop247MockData !== "function") {
        return;
    }
    if (typeof lifeHudCloseEmbeddedMenus === "function") {
        lifeHudCloseEmbeddedMenus();
    }
    $("#mMenuBlock").html("");
    shop247Menu.load(getShop247MockData());
}

window.openShop247Menu = openShop247Menu;
window.shop247Menu = shop247Menu;
