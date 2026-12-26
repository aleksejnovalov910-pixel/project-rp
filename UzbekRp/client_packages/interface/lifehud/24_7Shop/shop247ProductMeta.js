(function () {
    var SHOP_UI_BASE = 'package://interface/lifehud/24_7Shop/UI/';
    var CATALOG = window.SHOP247_DAMP_CATALOG || [];

    function parsePrice(value) {
        return parseInt(String(value || '').replace(/[^\d]+/g, ''), 10) || 0;
    }

    function normalizeKey(value) {
        return String(value || '')
            .replace(/<[^>]+>/g, '')
            .trim()
            .toLowerCase()
            .replace(/×/g, 'х');
    }

    function resolveShop247Image(product) {
        if (product && product.ico) {
            return SHOP_UI_BASE + product.ico;
        }
        return '';
    }

    function parseServerItem(element, index) {
        return {
            shopIndex: element.Id != null ? element.Id : (element.id != null ? element.id : index),
            name: String(element.Name || element.name || '').replace(/<[^>]+>/g, '').trim(),
            nameKey: normalizeKey(element.Name || element.name),
            price: parsePrice(element.Price || element.price),
            itemId: Number(element.ItemId != null ? element.ItemId : element.itemId) || 0,
            categoryId: element.CategoryId || element.categoryId || null,
        };
    }

    function catalogMatchKeys(entry) {
        var keys = [entry.name];
        if (entry.busKeys && entry.busKeys.length) {
            keys = keys.concat(entry.busKeys);
        }
        return keys.map(normalizeKey);
    }

    function findServerMatch(entry, serverItems, usedIndexes) {
        var keys = catalogMatchKeys(entry);
        var i;
        for (i = 0; i < serverItems.length; i++) {
            var row = serverItems[i];
            if (usedIndexes[row.shopIndex]) continue;
            if (keys.indexOf(row.nameKey) >= 0) {
                return row;
            }
        }
        return null;
    }

    function buildProductFromCatalog(entry, serverRow) {
        var product = {
            name: entry.name,
            categoryId: entry.categoryId,
            ico: entry.ico,
            data: entry.data ? entry.data.slice() : [],
            price: serverRow ? serverRow.price : (entry.defaultPrice || 0),
            shopIndex: serverRow ? serverRow.shopIndex : -1,
            itemId: serverRow ? serverRow.itemId : 0,
            buyable: !!serverRow,
        };
        product.imageUrl = resolveShop247Image(product);
        return product;
    }

    function mergeCatalogWithServer(serverItems) {
        var usedIndexes = {};
        var products = [];
        var i;

        for (i = 0; i < CATALOG.length; i++) {
            var entry = CATALOG[i];
            var match = findServerMatch(entry, serverItems, usedIndexes);
            if (match) {
                usedIndexes[match.shopIndex] = true;
            }
            products.push(buildProductFromCatalog(entry, match));
        }

        return products;
    }

    function normalizeShop247Payload(raw) {
        if (typeof raw === 'string') {
            try {
                raw = JSON.parse(raw);
            } catch (e) {
                raw = [];
            }
        }

        if (raw && raw.categoryId === 'fishingCategoryRod' && Array.isArray(raw.products)) {
            return {
                name: raw.name || 'Продавец снастей',
                categoryId: 'fishingCategoryRod',
                products: raw.products.map(function (product, index) {
                    return {
                        categoryId: product.categoryId || 'fishingCategoryRod',
                        fishCategory: product.fishCategory || product.categoryId,
                        fishIndex: product.fishIndex != null ? product.fishIndex : index,
                        name: product.name,
                        price: product.price || 0,
                        ico: product.ico,
                        data: product.data || [],
                        shopIndex: index,
                        buyable: product.buyable !== false
                    };
                })
            };
        }

        if (raw && Array.isArray(raw.products) && raw.products.length && raw.products[0].categoryId) {
            return {
                name: raw.name || 'Магазин 24/7',
                categoryId: 'categoryFood',
                products: mergeCatalogWithServer(
                    raw.products.map(function (p, index) {
                        return {
                            shopIndex: p.shopIndex != null ? p.shopIndex : index,
                            name: p.name,
                            nameKey: normalizeKey(p.name),
                            price: p.price || 0,
                            itemId: p.itemId || 0,
                        };
                    })
                ),
            };
        }

        if (raw && Array.isArray(raw.products)) {
            return {
                name: raw.name || 'Secret Shop',
                categoryId: raw.categoryId || 'flowersCategory',
                products: raw.products.map(function (p, index) {
                    var row = parseServerItem(p, index);
                    return {
                        id: index,
                        shopIndex: row.shopIndex,
                        name: row.name,
                        categoryId: row.categoryId || raw.categoryId || 'flowersCategory',
                        price: row.price,
                        itemId: row.itemId,
                        imageUrl: p.Icon ? SHOP_UI_BASE + p.Icon : '',
                        data: [],
                        buyable: true,
                    };
                }),
            };
        }

        var list = Array.isArray(raw) ? raw : [];
        var serverItems = list.map(parseServerItem);

        return {
            name: 'Магазин 24/7',
            categoryId: 'categoryFood',
            products: mergeCatalogWithServer(serverItems),
        };
    }

    window.normalizeShop247Payload = normalizeShop247Payload;
    window.resolveShop247Image = resolveShop247Image;
})();
