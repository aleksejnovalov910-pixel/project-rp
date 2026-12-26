function factionNewsBossRemote(event, ...args) {
    if (window.mp && typeof window.mp.trigger === "function") {
        window.mp.trigger("lifehud.serverRemote", event, ...args);
        return Promise.resolve("ok");
    }
    return serverAPI.getAsync(event, args.length <= 1 ? args[0] : args);
}

const factionNewsBossMenu = new MenuManager("faction_news_boss", {
    data: {
        adPrice: 0,
        top: [],
        form: { adPrice: 0, dateY: 0, dateM: 0, dateD: 0 }
    },
    methods: {
        async updatePrice(price) {
            price = Number(price);
            if (!Number.isFinite(price) || price < 1 || price > 1000) {
                return serverAPI.notifyError("Цена должна быть от 1 до 1000 долларов за символ");
            }
            await factionNewsBossRemote("server_faction_news_manage_setPrice", price);
            this.adPrice = price;
            this.form.adPrice = price;
            serverAPI.notifySuccess("Стоимость объявления сохранена");
        },
        async getTop(year, month, day) {
            await factionNewsBossRemote("server_faction_news_manage_getTop", year, month, day);
        }
    },
    load(data) {
        this.adPrice = Number(data.adPrice) || 0;
        this.top = data.top || [];
        this.form.adPrice = this.adPrice;
        this.form.dateY = data.dateY;
        this.form.dateM = data.dateM;
        this.form.dateD = data.dateD;
    },
    close() {},
    mounted() {}
});

window.factionNewsBossMenu = factionNewsBossMenu;
