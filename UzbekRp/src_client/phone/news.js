const
    clientName = "client.phone.",
    rpcName = "rpc.phone.",
    serverName = "server.phone.";

let newsList = []
let newsPriceOneSymbol = 0

const pushSmartphoneNewsData = () => {
    if (typeof global.smartphoneBrowserExecute !== 'function') return;

    const list = newsList.map((item) => ({
        title: item.text,
        text: item.text,
        author: item.name,
        phone: item.number,
        time: item.time
    }));
    const payload = JSON.stringify({ list, price: newsPriceOneSymbol });
    global.smartphoneBrowserExecute(
        `window.smartphoneApplyNewsData && window.smartphoneApplyNewsData(${JSON.stringify(payload)});`
    );
};

gm.events.add(clientName + "loadNews", () => {
    mp.events.callRemote(serverName + "loadNews");
});

gm.events.add(clientName + "initNews", (priceOneSymbol, json) => {
    newsPriceOneSymbol = priceOneSymbol;

    newsList = [];

    json = JSON.parse(json);

    json.forEach((item) => {
        newsList.push({
            name: item [1],
            number: item [2],
            text: item [3],
            link: item [4],
            time: item [7],
            type: item [5],
            isPremium: item [6]
        })
    });


    global.phoneEmit('phoneNewsLoad');
    pushSmartphoneNewsData();
});


rpc.register(rpcName + "getNews", () => {
    return JSON.stringify(newsList.slice().reverse());
});

rpc.register(rpcName + "newsPriceOneSymbol", () => {
    return newsPriceOneSymbol;
});

gm.events.add(clientName + "successNews", () => {
    global.phoneEmit('adSuccess');
    if (typeof global.smartphoneBrowserExecute === 'function') {
        global.smartphoneBrowserExecute(
            'window.smartphoneNewsSubmitSuccess && window.smartphoneNewsSubmitSuccess();'
        );
    }
})

const submitNewsAdvert = (text, link, type, isPremium) => {
    mp.events.callRemote(serverName + "addNews", text, link, type, isPremium);
};

gm.events.add(clientName + "addNews", submitNewsAdvert);
gm.events.add("lifehud.phone.addNews", submitNewsAdvert);

mp.events.add('client.smartphone.news.refresh', () => {
    mp.events.callRemote(serverName + 'loadNews');
});

mp.events.add('client.smartphone.news.submit', (text) => {
    submitNewsAdvert(String(text || '').trim(), '', 0, false);
});

gm.events.add('client.factionNews.adPrice', (price) => {
    const value = Math.max(25, Number(price) || 25);
    newsPriceOneSymbol = value;
    global.phoneEmit('newsPriceOneSymbol', value);
    if (typeof global.smartphoneBrowserExecute === 'function') {
        global.smartphoneBrowserExecute(
            `window.smartphoneApplyAdPrice && window.smartphoneApplyAdPrice(${value});`
        );
    }
});
