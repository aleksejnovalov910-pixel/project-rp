
let cefInit = false;
let cefInitData = [];

let last_pausemenustatus = false;
let last_cursorstate = false;
let last_warningactive = false;
//mp.gui.chat.show(false);
let main_browser = null;
//main_browser.reload(true);
//const main_browser = mp.browsers.new("package://interface/index.html");

/** Восстанавливает main CEF после редактора внешности / зависшего состояния. */
global.cefPrepareForMenu = () => {
	try {
		if (global.isPhoneOpen) return;
		if (typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen()) return;
		if (typeof global.isCasinoMenuOpen === 'function' && global.isCasinoMenuOpen()) return;
		// F10 player menu is a separate browser — don't pull main CEF on top of it
		if (global.isPlayerMenuOpen) return;
		const restoreBody = `document.body.style.display='';document.body.style.visibility='visible';document.body.style.opacity='1';`;
		mp.gui.emmit(restoreBody);
		if (main_browser && mp.browsers.exists(main_browser)) {
			try { main_browser.execute(restoreBody); } catch (e) {}
			main_browser.active = true;
			main_browser.mouseInputEnabled = true;
			if (typeof main_browser.inputEnabled !== 'undefined')
				main_browser.inputEnabled = true;
		}
		if (!global.isDeathPopup)
			mp.gui.emmit(`try{if(window.router&&window.router.closeDeathPopup)window.router.closeDeathPopup();}catch(e){}`);
		if (typeof global.setMainCefOverlayActive === 'function')
			global.setMainCefOverlayActive(true);
		global.ensureCefMouseInput();
	} catch (e) {}
};

/** CEF должен принимать клики по меню (автосалон, 24/7). markAsChat оставляет мышь только для чата. */
global.ensureCefMouseInput = () => {
	try {
		// RP browser (LS.GOV etc.) opened from phone — don't keep keyboard on suspended phone CEF
		if (global.isGameBrowserOpen || global.__rpBrowserPhoneSuspended) {
			if (main_browser && mp.browsers.exists(main_browser)) {
				main_browser.active = true;
				if (typeof main_browser.mouseInputEnabled !== 'undefined')
					main_browser.mouseInputEnabled = false;
				if (typeof main_browser.inputEnabled !== 'undefined')
					main_browser.inputEnabled = false;
			}
			if (global.rpBrowserBrowser && mp.browsers.exists(global.rpBrowserBrowser)) {
				global.rpBrowserBrowser.active = true;
				if (typeof global.rpBrowserBrowser.mouseInputEnabled !== 'undefined')
					global.rpBrowserBrowser.mouseInputEnabled = true;
				if (typeof global.rpBrowserBrowser.inputEnabled !== 'undefined')
					global.rpBrowserBrowser.inputEnabled = true;
			}
			return;
		}
        if (typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen()) {
            if (global.phoneBrowser && mp.browsers.exists(global.phoneBrowser)) {
                global.phoneBrowser.mouseInputEnabled = true;
                // Keyboard only while typing in a phone text field — otherwise WASD/sprint die
                if (typeof global.phoneBrowser.inputEnabled !== 'undefined')
                    global.phoneBrowser.inputEnabled = !!global.isFocusInput;
                global.phoneBrowser.active = true;
            }
            if (main_browser && mp.browsers.exists(main_browser)) {
                main_browser.active = true;
                if (typeof main_browser.mouseInputEnabled !== 'undefined')
                    main_browser.mouseInputEnabled = false;
            }
            return;
        }
		if (typeof global.isClubShopOpen === 'function' && global.isClubShopOpen()) {
			if (main_browser && mp.browsers.exists(main_browser)) {
				main_browser.active = false;
				if (typeof main_browser.mouseInputEnabled !== 'undefined')
					main_browser.mouseInputEnabled = false;
				if (typeof main_browser.inputEnabled !== 'undefined')
					main_browser.inputEnabled = false;
			}
			return;
		}
		if (global.isPlayerMenuOpen || (global.lifeHudKeepHudWhileMenu && !global.lifeHudGMenuOpen)) {
			// HUD stays on (main CEF active), clicks go to overlay browser only
			if (main_browser && mp.browsers.exists(main_browser)) {
				main_browser.active = true;
				if (typeof main_browser.mouseInputEnabled !== 'undefined')
					main_browser.mouseInputEnabled = false;
				if (typeof main_browser.inputEnabled !== 'undefined')
					main_browser.inputEnabled = false;
			}
			if (global.isPlayerMenuOpen && global.playerMenuBrowser && mp.browsers.exists(global.playerMenuBrowser)) {
				global.playerMenuBrowser.active = true;
				if (typeof global.playerMenuBrowser.mouseInputEnabled !== 'undefined')
					global.playerMenuBrowser.mouseInputEnabled = true;
				if (typeof global.playerMenuBrowser.inputEnabled !== 'undefined')
					global.playerMenuBrowser.inputEnabled = true;
			}
			// Admin dump / other overlay browsers keep mouse when lifeHudKeepHudWhileMenu
			return;
		}
		if (!main_browser) return;
		if (typeof global.isCasinoMenuOpen === 'function' && global.isCasinoMenuOpen()) return;
		if (typeof global.isListMenuOpen === 'function' && global.isListMenuOpen()) {
			main_browser.mouseInputEnabled = true;
			if (typeof main_browser.inputEnabled !== 'undefined')
				main_browser.inputEnabled = true;
			main_browser.active = true;
			return;
		}
		main_browser.mouseInputEnabled = true;
		if (typeof main_browser.inputEnabled !== 'undefined')
			main_browser.inputEnabled = true;
		main_browser.active = true;
	} catch (e) {}
};

global.setMainCefOverlayActive = (active) => {
	try {
		if (!main_browser || !mp.browsers.exists(main_browser)) return;
		main_browser.active = !!active;
	} catch (e) {}
};


//package://interface/local.html

const getInterfaceUrl = (serverId) => {
	// Always use local CEF build from client_packages (never CDN cloud bundle).
	return 'package://interface/local.html';
}

gm.events.add('client.init', async (serverId) => {
	mp.gui.cursor.visible = true;
	mp.game.ui.setPauseMenuActive(false);

	mp.gui.chat.show(false);

	if (main_browser !== null)
		main_browser.destroy();

	// Новый браузер ещё не готов — emmit'ы до client:OnBrowserInit должны
	// снова копиться в очередь, иначе стейт (открытые меню, HUD) потерян.
	cefInit = false;
	main_browser = mp.browsers.new(getInterfaceUrl (serverId));
	global.mainBrowser = main_browser;
	global.consoleBrowser = main_browser;
	// Не markAsChat: иначе клики не доходят до RedAge-меню (только чат LifeHud).
	global.ensureCefMouseInput();
});

mp.gui.emmit = (execute, log = 0) => {
	try
	{
		if (log) {
			const text = `[cef debug] ${execute}`;
			if (cefInit) main_browser.execute(`console.log(${JSON.stringify(text)})`);
			else cefInitData.push(`console.log(${JSON.stringify(text)})`);
			//if (cefInit) 
			//	mp.gui.chat.push(text);
		}
		if (cefInit) main_browser.execute (execute);
		else cefInitData.push (execute);
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "utils/cef", "mp.gui.emmit", e.toString());
	}
}

mp.gui.json = (name, json) => {
	try
	{
		if (cefInit) 
			main_browser.execute (`${name}('${JSON.stringify (json)}')`);
		else 
			cefInitData.push (execute);
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "utils/cef", "mp.gui.emmit", e.toString());
	}
}


//mp.gui.execute (`window.location='package://interface/index.html'`, false);

gm.events.add("client:AuthInit", () => {

	cefInit = true;
	flushCefInitQueue();

	setTimeout(() => {
		global.FadeScreen (false, 2500);
	}, 500);


});

function flushCefInitQueue() {
	if (!main_browser) return;
	cefInitData.forEach((execute) => {
		try {
			main_browser.execute(execute);
		} catch (e) {}
	});
	cefInitData = [];
}

gm.events.add("client:OnBrowserInit", () => {
	try
	{
		if (!cefInit && main_browser) {
			cefInit = true;
			flushCefInitQueue();
		}

		// Исправляем баг с курсором в меню паузы
		if (last_pausemenustatus == false && mp.game.ui.isPauseMenuActive())
		{
			last_pausemenustatus = true;
			last_cursorstate = mp.gui.cursor.visible;
			mp.gui.cursor.visible = false;
		}
		else if(last_pausemenustatus == true && !mp.game.ui.isPauseMenuActive())
		{
			last_pausemenustatus = false;
			mp.gui.cursor.visible = last_cursorstate;
		}
	}
	catch (e) 
	{
		mp.events.callRemote("client_trycatch", "utils/cef", "client:OnBrowserInit", e.toString());
	}
    
});

global.IsJsonString = (str) => {
    try 
	{
        JSON.parse(str);
    } 
	catch (e) 
	{
        return false;
    }
    return true;
}
