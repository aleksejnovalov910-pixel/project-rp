(function () {
    const COMPONENT_MAP = {
        Hair: { key: 'hairList', idField: 'hairId', jsonPrefix: 'Hair' },
        Beard: { key: 'beardList', idField: 'beardId', jsonPrefix: 'Beard' },
        Body: { key: 'chestList', idField: 'chestId', jsonPrefix: 'Body' },
        Eyes: { key: 'eyeList', idField: 'eId', jsonPrefix: 'Eyes' },
        Lips: { key: 'lipsList', idField: 'lId', jsonPrefix: 'Lips' },
        Eyebrows: { key: 'eyebList', idField: 'ebId', jsonPrefix: 'Eyebrows' },
        Makeup: { key: 'makeupList', idField: 'mId', jsonPrefix: 'Makeup' },
        Palette: { key: 'blushList', idField: 'bId', jsonPrefix: 'Palette' },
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

    function buildComponentList(genderPrefix, jsonPrefix, priceRows) {
        const dict = fetchJsonSync('lifehud/json/barber_' + genderPrefix + '_' + jsonPrefix + '.json');
        const list = [];

        (priceRows || []).forEach(function (row) {
            const id = Number(row[0]);
            const price = Number(row[1]) || 0;
            const meta = dict[String(id)] || dict[id];
            if (!meta) return;
            if (!meta.Name || !String(meta.Name).trim()) return;

            list.push([
                // Always use the price-list id as buy key — it matches the server's
                // BarberComponentData dictionary. meta.Id may differ and cause a wrong
                // hairstyle to be purchased.
                id,
                meta.Name || ('Вариант ' + (list.length + 1)),
                meta.Variation != null ? meta.Variation : id,
                price,
            ]);
        });

        return list;
    }

    window.buildBarbershopPayload = function (gender, menuList, priceList) {
        const isMan = gender === true || gender === 1 || gender === 'true' || gender === '1';
        const genderPrefix = isMan ? 'Male' : 'Female';
        const menus = Array.isArray(menuList)
            ? menuList
            : (typeof menuList === 'string' ? JSON.parse(menuList || '[]') : []);
        const prices = typeof priceList === 'string' ? JSON.parse(priceList || '{}') : (priceList || {});

        const payload = {
            isMan: isMan,
            hairList: [],
            hairTattoList: [],
            beardList: [],
            beardCustomList: [],
            chestList: [],
            eyeList: [],
            makeupList: [],
            lipsList: [],
            eyebList: [],
            blushList: [],
        };

        menus.forEach(function (componentName) {
            const map = COMPONENT_MAP[componentName];
            if (!map) return;
            payload[map.key] = buildComponentList(genderPrefix, map.jsonPrefix, prices[componentName]);
        });

        return payload;
    };
})();
