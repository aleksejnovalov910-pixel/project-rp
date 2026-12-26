const browser = mp.browsers.new(`http://package/interface/modules/MiningService/index.html`);

let miningOpened = false;
mp.events.add("client.miningService.open", (data, components) => {
    browser.execute(`app.open(${data}, ${components})`);
    global.menuOpen();

    miningOpened = true;
});

mp.events.add("client.miningService.close", () => {
    if (!miningOpened) return;

    browser.execute(`app.reset()`);
    global.menuClose();

    miningOpened = false;
});

mp.events.add("client.miningService.placeBitmain", (model) => {
	global.binderFunctions.GameMenuClose ();
	
	global.OnObjectEditor (model, null, (pos, rot, _) => {				
		mp.events.callRemote('server.miningService.placeBitmain', pos.x, pos.y, pos.z, rot.x, rot.y, rot.z);
	},
	() => {			
		mp.events.callRemote('server.miningService.cancelPlace');
	}, true);
});

mp.events.add("client.miningService.callServer", (eventName, ...args) => mp.events.callRemote(eventName, ...args));