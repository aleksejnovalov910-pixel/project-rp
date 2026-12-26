import { writable } from 'svelte/store';

window.hudStore = {};

export const isPlayer = writable(true);
window.hudStore.isPlayer = (value) => isPlayer.set (value);

export const isHelp = writable(true);
window.hudStore.isHelp = (value) => isHelp.set (value);

export const isQuestBox = writable(true);
window.hudStore.isQuestBox = (value) => isQuestBox.set(value);

export const isTimerBox = writable(true);
window.hudStore.isTimerBox = (value) => isTimerBox.set(value);

export const isLocalName = writable(true);
window.hudStore.isLocalName = (value) => isLocalName.set(value);

export const isTargetMenuRender = writable(true);
window.hudStore.isTargetMenuRender = (value) => isTargetMenuRender.set(value);

export const isCompass = writable(false);
window.hudStore.isCompass = (value) => isCompass.set(value);

export const isWorld = writable(true);
window.hudStore.isWorld = (value) => isWorld.set(!!value);

window.hudStore.polygon = (value) => {
    window.__lifeHudPolygonActive = !!Number(value);
};

window.hudStore.isMute = (value) => {
    window.__lifeHudIsMute = !!value;
};

window.updateCase = window.updateCase || ((_caseId) => {});

export const isWaterMark = writable(true);
window.hudStore.isWaterMark = (value) => isWaterMark.set (value);

export const isHudVisible = writable(false);
window.hudStore.isHudVisible = (value) => {
    const visible = !!value;
    window.__lifeHudUiAllowed = visible;
    isHudVisible.set(visible);

    if (typeof window.syncLifeHudVisibility === 'function') {
        window.syncLifeHudVisibility(visible);
    } else {
        document.body.classList.toggle('lifehud-visible', visible);
        if (visible && typeof window.__lifeHudForceBoot === 'function') {
            window.__lifeHudForceBoot();
        }
    }

    if (!visible && typeof hideConfirmMenu === 'function') {
        hideConfirmMenu();
    }
};

export const isInputToggled = writable(false);
window.hudStore.isInputToggled = (value) => {
    isInputToggled.set (value);
    
    if (mp)
        mp.invoke('setTypingInChatState', value);
}

export const isPhone = writable(false);
window.hudStore.isPhone = (value) => isPhone.set (value);

export const inVehicle = writable(false);
window.hudStore.inVehicle = (value) => inVehicle.set (value);

export const activitiesWar = writable({
	// 1: {
	// 	Name: "Test",
	// 	IsDeff: true,
	// 	Time: "4:00"
	// }
});

window.activities = {};
window.hudStore.addActivityFamily = function(id, name, isDeff) {
	activities[id] = {
		Name: name, 
		IsDeff: isDeff,
		Time: "4:00",
	}

	activitiesWar.set(activities);
};

window.hudStore.deleteActivity = function(id) {
	delete activities[id];
	activitiesWar.set(activities);
};

window.hudStore.updateActivityTime = function(id, time) {
	activities[id].Time = time;
	activitiesWar.set(activities);
};