global.lifeHudNeedsStats = { satiety: 100, mood: 100 };

function syncNeedsToHud(golod, water) {
	const satiety = Math.max(0, Math.min(100, parseInt(golod, 10) || 0));
	const mood = Math.max(0, Math.min(100, parseInt(water, 10) || 0));
	global.lifeHudNeedsStats = { satiety, mood };
	mp.gui.emmit(`window.hudStore.satietyPercent(${satiety})`);
	mp.gui.emmit(`window.hudStore.thirstPercent(${mood})`);
	if (typeof global.refreshLifeHudNeedsUi === 'function') {
		global.refreshLifeHudNeedsUi();
	}
}

gm.events.add('update:NeedsSystem::client', (golod, water) => {
	syncNeedsToHud(golod, water);
});

gm.events.add('stop:NeedsSystem::client', () => {
	global.lifeHudNeedsStats = { satiety: 0, mood: 0 };
	mp.gui.emmit('window.hudStore.satietyPercent(0)');
	mp.gui.emmit('window.hudStore.thirstPercent(0)');
	if (typeof global.refreshLifeHudNeedsUi === 'function') {
		global.refreshLifeHudNeedsUi();
	}
});
