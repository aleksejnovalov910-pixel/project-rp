let parkingOpened = false;

const prepareParkingMenuOpen = async () => {
	if (typeof global.closePedTalkMenu === 'function')
		global.closePedTalkMenu();
	else
		mp.events.call('client.pedTalk.close');

	if (typeof global.awaitMenuCheck === 'function')
		await global.awaitMenuCheck();
	else if (global.menuCheck())
		await new Promise((resolve) => setTimeout(resolve, 150));
};

mp.events.add("client.parkingPlace.open", async (data) => {
	await prepareParkingMenuOpen();
	global.menuOpen();
	parkingOpened = true;
	mp.gui.emmit(`window.router.setView("PlayerParkingRetrieve", '${data}');`, 1);
});

mp.events.add("client.parkingPlace.close", () => {
	if (!parkingOpened) return;

	parkingOpened = false;
	global.menuClose();
	mp.gui.emmit(`window.router.setHud();`);
});

mp.events.add("client.parkingPlace.take", (number) => mp.events.callRemote("server.parkingPlace.take", number));
