let adminPanelState = false;
let browser = mp.browsers.new('http://package/interface/modules/AdminPanel/index.html');

// F3 is handled by adminconsole.js (openAdminCommandsMenu). Do not bind here.


function closeAdminPanel() {
	if (browser) {
		browser.execute("admlist.reset()");
		global.menuClose();
	}

	adminPanelState = false;
}

mp.events.add("client_openAdminPanel", (json, json2) => {
	if (global.localplayer["ALVL"] <= 0) return;

	global.menuOpen();
	adminPanelState = true;

	browser.execute(`admlist.active=true`);
	browser.execute(`admlist.cmdlist=${json}`);
	browser.execute(`admlist.items=${json2}`);
});

mp.events.add("client_closeAdminPanel", closeAdminPanel);
mp.events.add("getPlayerInfo", (id) => mp.events.callRemote('server_getPlayerInfoToAdminPanel', id));
mp.events.add("client_loadPlayerInfo", (json) => browser.execute(`admlist.player=${json}`));