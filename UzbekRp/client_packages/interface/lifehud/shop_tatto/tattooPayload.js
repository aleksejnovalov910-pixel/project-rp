(function () {
    const ZONE_MAP = {
        Head: 0,
        Torso: 1,
        LeftArm: 2,
        RightArm: 3,
        LeftLeg: 4,
        RightLeg: 5,
    };

    const TATTOO_ID_MAP = {
        Head: 0,
        Torso: 1,
        LeftArm: 2,
        RightArm: 3,
        LeftLeg: 4,
        RightLeg: 5,
    };

    const dictCache = {};

    function fetchJsonSync(url) {
        if (dictCache[url]) return dictCache[url];
        try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, false);
            xhr.send(null);
            if (xhr.status === 200 && xhr.responseText) {
                dictCache[url] = JSON.parse(xhr.responseText);
                return dictCache[url];
            }
        } catch (e) {}
        return {};
    }

    window.buildTattooShopPayload = function (gender, menuList, priceList) {
        const isMan = gender === true || gender === 1 || gender === 'true' || gender === '1';
        const menus = Array.isArray(menuList)
            ? menuList
            : (typeof menuList === 'string' ? JSON.parse(menuList || '[]') : []);
        const prices = typeof priceList === 'string' ? JSON.parse(priceList || '{}') : (priceList || {});

        const list = [];
        const catalog = {};

        menus.forEach(function (dictionary) {
            const rows = prices[dictionary];
            const dictData = fetchJsonSync('lifehud/json/clothes/tattoo_' + dictionary + '.json');
            const zone = ZONE_MAP[dictionary];
            if (zone == null || !rows) return;

            rows.forEach(function (row) {
                const id = Number(row[0]);
                const price = Number(row[1]) || 0;
                const item = dictData[String(id)] || dictData[id];
                if (!item) return;

                const hash = isMan ? item.MaleHash : (item.FemaleHash || item.MaleHash);
                if (!hash) return;

                // catalog key must be unique across zones (ids collide: Head#5 vs Torso#5)
                const catalogKey = dictionary + '_' + id;

                list.push({
                    id: id,
                    catalogKey: catalogKey,
                    name: String(item.Name || ('Тату ' + id)),
                    price: price,
                    zone: zone,
                    collection: item.Dictionary,
                    hash: hash,
                    slots: item.Slots || [],
                    tattooId: TATTOO_ID_MAP[dictionary],
                    dictionary: dictionary,
                });

                catalog[catalogKey] = {
                    id: id,
                    dictionary: dictionary,
                    tattooId: TATTOO_ID_MAP[dictionary],
                    collection: item.Dictionary,
                    hash: hash,
                    slots: item.Slots || [],
                    isMale: isMan,
                };
            });
        });

        window.__shopTattoCatalog = catalog;

        return { list: list, catalog: catalog };
    };
})();
