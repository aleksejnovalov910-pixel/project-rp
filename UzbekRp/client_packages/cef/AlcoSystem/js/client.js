
mp.events.add ("start:AlcoSystem::client", (mode = "alco", time = 0) => {
	const safeTime = parseInt (time, 10) || 0;
	if (mode === "spank")
		mp.gui.emmit (`window.hudStore.spankTime (${safeTime})`);
	else if (mode === "analgesic")
		mp.gui.emmit (`window.hudStore.analgesicTime (${safeTime})`);
	else {
		mp.gui.emmit ("window.hudStore.alcoTime (0)");
		setTimeout (() => {
			mp.gui.emmit (`window.hudStore.alcoTime (${safeTime})`);
		}, 0);
	}
});

mp.events.add ("stop:AlcoSystem::client", (mode = "alco") => {
	if (mode === "all") {
		mp.gui.emmit ("window.hudStore.alcoTime (0)");
		mp.gui.emmit ("window.hudStore.spankTime (0)");
		mp.gui.emmit ("window.hudStore.analgesicTime (0)");
	}
	else if (mode === "spank")
		mp.gui.emmit ("window.hudStore.spankTime (0)");
	else if (mode === "analgesic")
		mp.gui.emmit ("window.hudStore.analgesicTime (0)");
	else
		mp.gui.emmit ("window.hudStore.alcoTime (0)");
});

mp.events.add ("update:AlcoSystem::client", (time, mode = "alco") => {
	const safeTime = parseInt (time, 10) || 0;
	if (mode === "spank")
		mp.gui.emmit (`window.hudStore.spankTime (${safeTime})`);
	else if (mode === "analgesic")
		mp.gui.emmit (`window.hudStore.analgesicTime (${safeTime})`);
	else
		mp.gui.emmit (`window.hudStore.alcoTime (${safeTime})`);
});
