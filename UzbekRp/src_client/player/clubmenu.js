let alcoUI = null;
let clubCefBrowser = null;
let clubShopReady = false;
let activeClubId = -1;
global.openAlco = false;

const CLUB_SHOP_URL = "package://cef/ClubShop/index.html";

const ClubNames = {
	10: "Bahama Mamas West",
	11: "Vanila Unicorn",
	12: "Tequi-la-la",
	13: "Diamond Penthouse",
	16: "Galaxy",
};

const ClubAlcos = {
	10: [translateText("Мартини"), translateText("Асти"), translateText("Аморе"), translateText("Чинзаро"), translateText("Бароло")],
	11: [translateText("Водка"), translateText("Самогон"), translateText("Ерофеич"), translateText("Медовуха")],
	12: [translateText("Мартини"), translateText("Асти"), translateText("Аморе"), translateText("Чинзаро"), translateText("Саке")],
	13: [translateText("Ерофеич"), translateText("Водка"), translateText("Чинзаро"), translateText("Арарат")],
	16: [translateText("Мартини"), translateText("Асти"), translateText("Аморе"), translateText("Чинзаро"), translateText("Текила")],
};

/** Иконки товаров (img/Items/) — как в Damp LIFE club_shop */
const ClubDrinkBigIco = {
	10: ["martini.svg", "asti.svg", "amore.svg", "chinzaro.svg", "barolo.svg"],
	11: ["vodka.svg", "samogon.svg", "erofeich.svg", "medovukha.svg"],
	12: ["martini.svg", "asti.svg", "amore.svg", "chinzaro.svg", "sake.svg"],
	13: ["erofeich.svg", "vodka.svg", "chinzaro.svg", "ararat.png"],
	16: ["martini.svg", "asti.svg", "amore.svg", "chinzaro.svg", "tequila.svg"],
};

const ClubSpankBigIco = "tonic.svg";
const ClubSpankBigIcoByClub = {
	11: "spank.png",
};

const ClubDrinks = [75, 115, 150];
const ClubSpankPrice = 200;
const ClubDrinksPrices = {
	10: [300, 300, 250, 400, 500],
	11: [300, 250, 300, 500],
	12: [300, 300, 250, 400, 500],
	13: [300, 300, 400, 500],
	16: [300, 300, 250, 400, 500],
};
const ClubSpankPrices = {
	11: 1200,
};

const VANILLA_UNICORN_CENTER = new mp.Vector3(128.0, -1285.0, 29.0);
const VANILLA_UNICORN_RADIUS = 95;
const VANILLA_UNICORN_EMITTERS = [
	"LOS_SANTOS_VANILLA_UNICORN_01_STAGE",
	"LOS_SANTOS_VANILLA_UNICORN_02_MAIN_ROOM",
	"LOS_SANTOS_VANILLA_UNICORN_03_BACK_ROOM",
];
const NATIVE_SET_STATIC_EMITTER_ENABLED = "0x399D2D3B33F1B8EB";
const NATIVE_SET_EMITTER_RADIO_STATION = "0xACF57305B12AF907";

function buildClubProducts (club, modief) {
	const names = ClubAlcos[club] || [];
	const bigIcos = ClubDrinkBigIco[club] || ["tequila.svg", "whiskey.svg", "vodka.svg"];
	const products = [];

	for (let i = 0; i < names.length; i++) {
		products.push (
			{ name: names[i], price: getClubDrinkPrice (club, i, modief), bigIco: bigIcos[i], serverIndex: i },
		);
	}
	return products;
}

function buildOwnerDrinksList (club, modief) {
	const names = ClubAlcos[club] || [];
	const list = [];

	for (let i = 0; i < names.length; i++)
		list.push (` ${names[i]} ${getClubDrinkPrice (club, i, modief)}$`);

	return list;
}

function buildOwnerInfoText (club, stock) {
	const names = ClubAlcos[club] || [];
	let text = translateText ("Материалы: {0}", stock[0]);

	for (let i = 0; i < names.length; i++) {
		if (i < 3)
			text += `\n${names[i]} - ${stock[i + 1]}`;
		else
			text += `\n${names[i]}`;
	}

	return text;
}

function isNearVanillaUnicorn () {
	const pos = mp.players.local.position;
	return mp.game.system.vdist (pos.x, pos.y, pos.z, VANILLA_UNICORN_CENTER.x, VANILLA_UNICORN_CENTER.y, VANILLA_UNICORN_CENTER.z) < VANILLA_UNICORN_RADIUS;
}

function setVanillaEmitterDisabled (name) {
	try {
		mp.game.audio.setStaticEmitterEnabled (name, false);
	}
	catch (e) {}
	try {
		mp.game.invoke (NATIVE_SET_STATIC_EMITTER_ENABLED, name, false);
	}
	catch (e) {}
	try {
		mp.game.invoke (NATIVE_SET_EMITTER_RADIO_STATION, name, "OFF");
	}
	catch (e) {}
}

function disableVanillaUnicornMusic () {
	try {
		VANILLA_UNICORN_EMITTERS.forEach (setVanillaEmitterDisabled);

		if (!isNearVanillaUnicorn ())
			return;

		try {
			mp.game.audio.setRadioToStationName ("OFF");
		}
		catch (e) {}
		try {
			mp.game.audio.setFrontendRadioActive (false);
		}
		catch (e) {}
		try {
			mp.game.audio.setUserRadioControlEnabled (false);
		}
		catch (e) {}
		try {
			mp.game.invoke ("0x1098355A16064BB3", false);
		}
		catch (e) {}
		mp.events.call ("sounds.stop2DRadio");
	}
	catch (e) {}
}

function ensureClubBrowserInput (browser) {
	if (!browser || !mp.browsers.exists (browser))
		return;
	try {
		browser.markAsChat = false;
		if (typeof browser.mouseInputEnabled !== "undefined")
			browser.mouseInputEnabled = true;
		if (typeof browser.inputEnabled !== "undefined")
			browser.inputEnabled = true;
	}
	catch (e) {}
}

function getClubDrinkPrice (club, index, modief) {
	if (ClubDrinksPrices[club])
		return ClubDrinksPrices[club][index];
	return Math.round (ClubDrinks[index] * modief);
}

function getClubSpankPrice (club, modief) {
	if (ClubSpankPrices[club])
		return ClubSpankPrices[club];
	return Math.round (ClubSpankPrice * modief);
}

function getClubSpankBigIco (club) {
	return ClubSpankBigIcoByClub[club] || ClubSpankBigIco;
}

var selectedAlco = 0;

function clubBrowserAlive () {
	try {
		return !!(clubCefBrowser && mp.browsers.exists (clubCefBrowser));
	}
	catch (e) {
		return false;
	}
}

global.isClubShopOpen = () => clubBrowserAlive () && global.openAlco;

function ensureClubShopBrowser () {
	if (clubBrowserAlive ()) {
		try {
			clubCefBrowser.active = true;
			ensureClubBrowserInput (clubCefBrowser);
		}
		catch (e) {}
		return clubCefBrowser;
	}
	clubShopReady = false;
	clubCefBrowser = mp.browsers.new (`${CLUB_SHOP_URL}?v=${Date.now ()}`);
	try {
		clubCefBrowser.markAsChat = false;
		clubCefBrowser.active = true;
		ensureClubBrowserInput (clubCefBrowser);
	}
	catch (e) {}
	setTimeout (() => { clubShopReady = true; }, 350);
	return clubCefBrowser;
}

function triggerClubShop (eventName, payload) {
	const browser = ensureClubShopBrowser ();
	if (!browser) return;
	if (typeof rpc !== "undefined" && typeof rpc.triggerBrowser === "function") {
		rpc.triggerBrowser (browser, eventName, payload);
		return;
	}
	browser.execute (`rpc.trigger(${JSON.stringify (eventName)}, ${JSON.stringify (payload)})`);
}

function destroyClubCef () {
	const hadMenu = global.openAlco || clubBrowserAlive ();
	global.openAlco = false;
	activeClubId = -1;
	if (clubCefBrowser !== null) {
		try {
			if (mp.browsers.exists (clubCefBrowser)) {
				try {
					clubCefBrowser.execute (`rpc.trigger("menuManager_menu_close", "club_shop")`);
				}
				catch (e) {}
				clubCefBrowser.destroy ();
			}
		}
		catch (e) {}
		clubCefBrowser = null;
	}
	clubShopReady = false;
	if (!hadMenu) return;
	mp.gui.cursor.visible = false;
	if (typeof global.setMainCefOverlayActive === "function")
		global.setMainCefOverlayActive (true);
	global.menuClose ();
}

function openClubShopCef (club, modief) {
	activeClubId = club;
	global.openAlco = true;
	global.menuOpen ();
	if (typeof global.setMainCefOverlayActive === "function")
		global.setMainCefOverlayActive (false);
	mp.gui.cursor.visible = true;
	mp.gui.cursor.show (true, true);
	gm.discord (translateText ("Выбирает алкоголь в клубе"));

	ensureClubShopBrowser ();
	const openPayload = {
		menu: "club_shop",
		data: { id: club, products: buildClubProducts (club, modief) },
	};
	const fire = () => {
		if (!clubBrowserAlive () || !global.openAlco) return;
		ensureClubBrowserInput (clubCefBrowser);
		if (typeof global.setMainCefOverlayActive === "function")
			global.setMainCefOverlayActive (false);
		triggerClubShop ("menuManager_menu_open", openPayload);
	};
	if (clubShopReady) fire ();
	else setTimeout (fire, 350);
	setTimeout (fire, 700);
}

mp.events.add ("client::closeClubMenu", () => {
	destroyClubCef ();
});

gm.events.add ("clubShopClose", () => {
	destroyClubCef ();
});

gm.events.add ("__client_clubShop_close", () => {
	destroyClubCef ();
});

if (global.rpc && typeof global.rpc.register === "function") {
	global.rpc.register ("clubShopClose", () => {
		destroyClubCef ();
	});
	global.rpc.register ("__client_clubShop_close", () => {
		destroyClubCef ();
	});
}

mp.keys.bind (global.Keys.VK_ESCAPE, false, () => {
	if (!global.loggedin)
		return;
	if (global.openAlco && clubBrowserAlive ())
		destroyClubCef ();
});

mp.events.add ("client_menuManager_taskClose", (page) => {
	if (page === "club_shop")
		destroyClubCef ();
});

gm.events.add ("openAlco", (club, modief, isOwner, stock) => {
	try {
		destroyClubCef ();
		if (alcoUI) {
			try { alcoUI.Close (); } catch (e) {}
			alcoUI = null;
			global.openAlco = false;
		}

		if (isOwner) {
			setTimeout (() => {
				global.openAlco = true;
				selectedAlco = 0;
				global.menuOpen ();
				mp.gui.cursor.visible = false;
				var res = mp.game.graphics.getScreenActiveResolution (0, 0);
				const UIPositions = {
					RightMiddle: new global.Point (res.x - 180, res.y / 2),
					LeftMiddle: new global.Point (0, res.y / 2 - 200),
				};
				alcoUI = new global.NativeMenu (translateText ("Клуб"), ClubNames[club], UIPositions.LeftMiddle);
				gm.discord (translateText ("Выбирает алкоголь в клубе"));

				var drinks = buildOwnerDrinksList (club, modief);

				alcoUI.AddItem (new UIMenuListItem (
					translateText ("Напитки"),
					translateText ("Вы можете выбрать любой напиток"),
					new ItemsCollection (drinks)
				));

				alcoUI.AddItem (new UIMenuItem (translateText ("Инфо"), club === 11
					? translateText ("Материалы: {0}\n{1}\n{2}\n{3}\n{4}\n{5} - {6}", stock[0], ClubAlcos[club][0], ClubAlcos[club][1], ClubAlcos[club][2], ClubAlcos[club][3], translateText ("SPANK"), stock[4] !== undefined ? stock[4] : 0)
					: buildOwnerInfoText (club, stock)));
				alcoUI.AddItem (new UIMenuItem (translateText ("Взять"), translateText ("Взять выбранный напиток со склада")));
				alcoUI.AddItem (new UIMenuItem (translateText ("Скрафтить"), translateText ("Скрафтить выбранный напиток")));
				alcoUI.AddItem (new UIMenuItem (translateText ("Установить цену"), translateText ("Установить модификатор цены для всех продуктов (от 50% до 150%)")));

				alcoUI.AddItem (new UIMenuItem (translateText ("Купить"), translateText ("Купить выбранный напиток")));

				var uiItem = new UIMenuItem (translateText ("Закрыть"), translateText ("Закрыть меню"));
				uiItem.BackColor = new Color (255, 0, 0);
				alcoUI.AddItem (uiItem);

				alcoUI.ItemSelect.on (item => {
					if (new Date ().getTime () - global.lastCheck < 100)
						return;
					global.lastCheck = new Date ().getTime ();
					if (item.Text == translateText ("Купить")) {
						mp.events.callRemote ("server::menu_alco", 0, selectedAlco);
					}
					else if (item.Text == translateText ("Взять")) {
						mp.events.callRemote ("server::menu_alco", 1, selectedAlco);
					}
					else if (item.Text == translateText ("Скрафтить")) {
						mp.events.callRemote ("server::menu_alco", 2, selectedAlco);
					}
					else if (item.Text == translateText ("Установить цену")) {
						global.openAlco = false;
						global.menuClose ();
						alcoUI.Close ();
						alcoUI = null;
						mp.events.callRemote ("server::menu_alco", 3, 0);
					}
					else if (item.Text == translateText ("Закрыть")) {
						global.openAlco = false;
						global.menuClose ();
						alcoUI.Close ();
						alcoUI = null;
					}
				});

				alcoUI.ListChange.on ((item, index) => {
					selectedAlco = club === 11 && index === 4 ? 4 : index;
				});

				alcoUI.Open ();

				alcoUI.MenuClose.on (() => {
					if (global.openAlco)
						alcoUI.Open ();
				});

			}, 0);
			return;
		}

		// Damp/downtown: MenuManager club_shop via client_clubShop_open / menuManager_menu_open
		setTimeout (() => openClubShopCef (club, modief), 0);
	}
	catch (e) {
		mp.events.callRemote ("client_trycatch", "player/clubmenu", "openAlco", e.toString ());
	}
});

let vanillaRadioMuted = false;

gm.events.add ("render", () => {
	try {
		if (!global.loggedin)
			return;

		if (isNearVanillaUnicorn ()) {
			disableVanillaUnicornMusic ();
			vanillaRadioMuted = true;
		}
		else {
			if (vanillaRadioMuted) {
				try {
					mp.game.audio.setUserRadioControlEnabled (true);
				}
				catch (e) {}
				vanillaRadioMuted = false;
			}
		}

		if (alcoUI && (mp.gui.cursor.visible || !global.menuCheck ())) {
			global.openAlco = false;
			global.menuClose ();
			alcoUI.Close ();
			alcoUI = null;
		}
	}
	catch (e) {
		if (new Date ().getTime () - global.trycatchtime["casino/roulette"] < 60000)
			return;
		global.trycatchtime["casino/roulette"] = new Date ().getTime ();
		mp.events.callRemote ("client_trycatch", "player/clubmenu", "render", e.toString ());
	}
});
