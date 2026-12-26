class LotteryCardClass {
    constructor() {
        this.browser = mp.browsers.new(`http://package/interface/modules/Lottery/index.html`);

        mp.events.add("client.lotteryCard.open", (name, type, data) => this.open(name, type, data));
        mp.events.add("client.lotteryCard.confirm", () => this.take());
        mp.events.add("client.lotteryCard.close", () => this.close());
    }

    open(name, type, data) {
        this.browser.execute(`app.open('${name}', '${type}', ${data})`);
        global.menuOpen();
    }

    take() {
        mp.events.callRemote("server.lotteryCard.confirm")
    }

    close() {
        this.browser.execute(`app.reset()`);
        global.menuClose();
    }
};

const LotteryCard = new LotteryCardClass();
export default LotteryCard;