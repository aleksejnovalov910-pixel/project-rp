(function () {
    // bodyPart ids = lifehud shop_clothes buttons (GTA5RP 1:1)
    const DICT_TO_BODY = {
        Tops: 11,
        Undershort: 8,
        Legs: 4,
        Shoes: 6,
        Hat: 0,
        Accessories: 7,
        Glasses: -1,
        Ears: -2,
        Masks: 1,
        Watches: -6,
        Bracelets: -7,
        Torsos: 3,
        BodyArmors: 7,
        Decals: 10,
        Bugs: 5,
        Bug: 5,
    };

    const DICT_META = {
        Hat: { event: 'setPropIndex', componentId: 0 },
        Glasses: { event: 'setPropIndex', componentId: 1 },
        Ears: { event: 'setPropIndex', componentId: 2 },
        Watches: { event: 'setPropIndex', componentId: 6 },
        Bracelets: { event: 'setPropIndex', componentId: 7 },
        Tops: { event: 'setComponentVariation', componentId: 11 },
        Undershort: { event: 'setComponentVariation', componentId: 8 },
        Legs: { event: 'setComponentVariation', componentId: 4 },
        Shoes: { event: 'setComponentVariation', componentId: 6 },
        Accessories: { event: 'setComponentVariation', componentId: 7 },
        Masks: { event: 'setComponentVariation', componentId: 1 },
        Torsos: { event: 'setComponentVariation', componentId: 3 },
        BodyArmors: { event: 'setComponentVariation', componentId: 9 },
        Decals: { event: 'setComponentVariation', componentId: 10 },
        Bugs: { event: 'setComponentVariation', componentId: 5 },
        Bug: { event: 'setComponentVariation', componentId: 5 },
    };

    const dictCache = {};

    function fetchJsonSync(url) {
        if (dictCache[url]) return dictCache[url];
        try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, false);
            xhr.send(null);
            if ((xhr.status === 0 || xhr.status === 200) && xhr.responseText) {
                dictCache[url] = JSON.parse(xhr.responseText);
                return dictCache[url];
            }
        } catch (e) {}
        return {};
    }

    function getDictionary(genderPrefix, dictionary) {
        // server enum Hat → file clothes_*_Hats.json
        const fileDict = dictionary === 'Hat' ? 'Hats' : dictionary;
        const fileName = dictionary === 'Bugs' ? 'clothes_Bugs' : 'clothes_' + genderPrefix + '_' + fileDict;
        return fetchJsonSync('lifehud/json/clothes/' + fileName + '.json');
    }

    function buildParts(dictionary, meta, item) {
        const parts = [];
        if (meta && meta.componentId != null) {
            parts.push([meta.componentId, item.Variation != null ? item.Variation : item.Id]);
        }
        if (dictionary === 'Tops' && item.Torso != null) {
            parts.push([3, item.Torso]);
        }
        return parts;
    }

    const DICT_NAME_KEYS = {
        Hat: 'Hats',
        Tops: 'Tops',
        Undershort: 'Undershort',
        Legs: 'Legs',
        Shoes: 'Shoes',
        Accessories: 'Accessories',
        Glasses: 'Glasses',
        Ears: 'Ears',
        Masks: 'Masks',
        Torsos: 'Torsos',
        BodyArmors: 'BodyArmors',
        Decals: 'Decals',
        Bugs: 'Bugs',
        Bug: 'Bugs',
    };

    const DICT_FALLBACK_NAMES = {
        Hat: '\u0413\u043e\u043b\u043e\u0432\u043d\u043e\u0439 \u0443\u0431\u043e\u0440',
        Tops: '\u0412\u0435\u0440\u0445\u043d\u044f\u044f \u043e\u0434\u0435\u0436\u0434\u0430',
        Undershort: '\u041d\u0438\u0436\u043d\u044f\u044f \u043e\u0434\u0435\u0436\u0434\u0430',
        Legs: '\u0411\u0440\u044e\u043a\u0438',
        Shoes: '\u041e\u0431\u0443\u0432\u044c',
        Accessories: '\u0410\u043a\u0441\u0435\u0441\u0441\u0443\u0430\u0440',
        Glasses: '\u041e\u0447\u043a\u0438',
        Ears: '\u0423\u043a\u0440\u0430\u0448\u0435\u043d\u0438\u0435',
        Masks: '\u041c\u0430\u0441\u043a\u0430',
        Watches: '\u0427\u0430\u0441\u044b',
        Bracelets: '\u0411\u0440\u0430\u0441\u043b\u0435\u0442',
        Torsos: '\u041f\u0435\u0440\u0447\u0430\u0442\u043a\u0438',
        Bugs: '\u0421\u0443\u043c\u043a\u0430',
        Bug: '\u0421\u0443\u043c\u043a\u0430',
    };

    function decodeClothesName(value) {
        return String(value || '')
            .replace(/&quot;|&#34;/gi, '"')
            .replace(/&amp;|&#38;/gi, '&')
            .replace(/&apos;|&#39;|&#x27;/gi, "'")
            .replace(/&lt;|&#60;/gi, '<')
            .replace(/&gt;|&#62;/gi, '>')
            .trim();
    }

    function getClothesName(dictionary, id, isMan) {
        const names = window.lifeHudClothesNames || {};
        const key = DICT_NAME_KEYS[dictionary] || dictionary;
        return decodeClothesName(names[`${key}_${id}_${isMan ? 'M' : 'F'}`]
            || names[`${key}_${id}`]
            || `${DICT_FALLBACK_NAMES[dictionary] || '\u041e\u0434\u0435\u0436\u0434\u0430'} #${id}`);
    }

    window.buildClothesShopPayload = function (gender, menuList, priceList, priceType) {
        const isMan = gender === true || gender === 1 || gender === 'true' || gender === '1';
        const genderPrefix = isMan ? 'Male' : 'Female';
        const menus = Array.isArray(menuList)
            ? menuList
            : (typeof menuList === 'string' ? JSON.parse(menuList || '[]') : []);
        const prices = typeof priceList === 'string' ? JSON.parse(priceList || '{}') : (priceList || {});
        const isDonateShop = Number(priceType) === 1;
        const currency = '$';

        const list = [];
        const catalog = [];
        let index = 0;

        menus.forEach(function (dictionary) {
            const rows = prices[dictionary];
            const dictData = getDictionary(genderPrefix, dictionary);
            const meta = DICT_META[dictionary];
            const bodyPart = DICT_TO_BODY[dictionary];
            if (!rows || !meta || bodyPart == null) return;

            rows.forEach(function (row) {
                const id = Number(row[0]);
                const price = Number(row[1]) || 0;
                // Cash shop prices are always $ (server strips DP flags)
                const isItemDonate = isDonateShop && Number(row[2]) === 1;
                const item = dictData[String(id)] || dictData[id];
                if (!item) return;

                const textures = Array.isArray(item.Textures) && item.Textures.length ? item.Textures.slice() : [0];
                const name = decodeClothesName(item.Name || getClothesName(dictionary, id, isMan));
                const parts = buildParts(dictionary, meta, item);

                list.push({
                    i: index,
                    price: price,
                    clothes: [bodyPart, null, textures, parts, name],
                });

                catalog[index] = {
                    index: index,
                    dictionary: dictionary,
                    id: id,
                    texture: textures[0] || 0,
                    textures: textures,
                    bodyPart: bodyPart,
                    meta: meta,
                    variation: item.Variation != null ? item.Variation : id,
                    torso: item.Torso,
                    torsos: item.Torsos,
                    tName: item.TName || '',
                    name: item.Name || '',
                    isMan: isMan,
                    isDonate: isItemDonate,
                };

                index += 1;
            });
        });

        window.__shopClothesCatalog = catalog;

        return {
            list: list,
            catalog: catalog,
            isMan: isMan,
            сurrency: currency,
        };
    };
})();
