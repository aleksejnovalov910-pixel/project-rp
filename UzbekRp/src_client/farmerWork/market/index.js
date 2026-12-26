global.melogMarket = mp.browsers.new('package://cef/FarmerMarket/index.html');
global.melogMarket.active = false;
let melogMarketLoaded = false;

mp.events.add("loadPage", (page, json) => {
	if (!loggedin || chatActive || cuffed) return;

	if (!melogMarketLoaded) {
		global.menuOpen();
		global.melogMarket.active = true;
		melogMarketLoaded = true;
	}

	global.melogMarket.execute(`melogMarket.active=true`);
	const pageCommands = ["setinfo", "buyitems", "sellitems"];
	if (pageCommands[page] !== undefined) {
		global.melogMarket.execute(`melogMarket.${pageCommands[page]}=${json}`);
	}
});

mp.events.add("closeMarketMenu", () => {
	setTimeout(() => {
		global.menuClose();
		global.melogMarket.active = false;
		melogMarketLoaded = false;
	}, 100);
});

mp.events.add("changePage", (page) => {
	mp.events.callRemote("changePage", page);
});

mp.events.add("farmerBuy", (item, value) => {
	mp.events.callRemote("buyFarmerItem", item, value);
});

mp.events.add("farmerSell", (item, value) => {
	mp.events.callRemote("sellFarmerItem", item, value);
});
