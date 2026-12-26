import { writable } from 'svelte/store';

function routerStore() {

    const DEATH_POPUP = 'PopupDeath';

    let state = {
        popup: "",
        popupData: null,
        popupFunc: null,
        view: "",
        viewData: null,
        viewEpoch: 0,
        PlayerGameMenu: false,
        PlayerHud: false,
        opacity: 1
    };

    let deathPopupLocked = false;
    let deathPopupData = null;

    const syncLegacyRedAgeClass = () => {
        try {
            // CircleMenu / G interaction — must not hide LifeHUD (same as App.svelte).
            const keepHudPopup =
                state.popup === DEATH_POPUP
                || state.popup === 'PopupPortGame'
                || state.popup === 'PopupBuilderGame'
                || state.popup === 'CircleMenu';
            document.body.classList.toggle(
                'lifehud-legacy-redage-open',
                (!!state.popup && !keepHudPopup) || !!state.view
            );
        } catch (e) {}
    };

    const restoreDeathPopup = () => {
        if (!deathPopupLocked) return false;
        if (state.popup === DEATH_POPUP) return true;

        state = {
            ...state,
            popup: DEATH_POPUP,
            popupData: deathPopupData,
            popupFunc: null,
        };
        set(state);
        syncLegacyRedAgeClass();
        return true;
    };

    const { subscribe, set, update } = writable(state);
    
    window.router = {
        setView: (page, data = null) => {
            if (deathPopupLocked && page) {
                try {
                    if (window.__lifeHudDeathActive === true) {
                        restoreDeathPopup();
                        return;
                    }
                } catch (e) {}
                deathPopupLocked = false;
                deathPopupData = null;
            }

            const applyView = () => {
                state = {
                    popup: "",
                    popupData: null,
                    popupFunc: null,
                    view: page,
                    viewData: data,
                    viewEpoch: (state.viewEpoch || 0) + 1,
                    PlayerGameMenu: false,
                    PlayerHud: false,
                    opacity: 1
                };
                set(state);
                try {
                    document.body.classList.toggle('lifehud-legacy-redage-open', !!page);
                } catch (e) {}
            };

            // Повторное открытие того же view (заправка) — форсируем пересоздание компонента
            if (page && state.view === page) {
                try {
                    document.body.classList.remove('lifehud-legacy-redage-open');
                } catch (e) {}
                state = {
                    ...state,
                    view: "",
                    viewData: null,
                    viewEpoch: (state.viewEpoch || 0) + 1,
                };
                set(state);
                queueMicrotask(applyView);
                return;
            }

            applyView();
        },
        setViewData: (data = null) => {
            state.viewData = data;
            set(state);
        },
        addViewData: (data = null) => {
            state.viewData = {
                ...state.viewData,
                ...data
            };
            set(state);
        },
        setPopUp: (page = "", data = null, func = null) => {
            if (deathPopupLocked) {
                if (page === DEATH_POPUP) {
                    deathPopupData = data;
                } else if (!page) {
                    restoreDeathPopup();
                    return;
                } else {
                    restoreDeathPopup();
                    return;
                }
            }

            if (page === DEATH_POPUP) {
                deathPopupLocked = true;
                deathPopupData = data;
            } else if (!page) {
                deathPopupLocked = false;
                deathPopupData = null;
            }

            state.popup = page;
            state.popupData = data;
            state.popupFunc = func;
            set(state);
            syncLegacyRedAgeClass();
        },
        setPopUpData: (data = null) => {
            if (deathPopupLocked && state.popup === DEATH_POPUP) {
                deathPopupData = data;
            }
            state.popupData = data;
            set(state);
        },
        updateStatic: (page) => {
            if (deathPopupLocked) {
                restoreDeathPopup();
                return;
            }

            if(page === undefined || page === null) page = "";
            state = {
                popup: "",
                popupData: null,
                view: "",
                viewData: null,
                viewEpoch: 0,
                PlayerGameMenu: false,
                PlayerHud: false,
                opacity: 1
            }
            
            if(page !== "") {
                state[page] = true;
            }

            set(state);
        },
        setHud: (page) => {
            if (deathPopupLocked) {
                restoreDeathPopup();
                return;
            }

            if (!page || page === state.view) {
                state = {
                    popup: "",
                    popupData: null,
                    popupFunc: null,
                    view: "",
                    viewData: null,
                    viewEpoch: 0,
                    PlayerGameMenu: false,
                    PlayerHud: true,
                    opacity: 1
                }
                set(state);
                try {
                    document.body.classList.remove('lifehud-legacy-redage-open');
                } catch (e) {}
            }
        },
        close: () => {
            if (deathPopupLocked) {
                restoreDeathPopup();
                return;
            }

            state = {
                popup: "",
                popupData: null,
                view: "",
                viewData: null,
                viewEpoch: 0,
                PlayerGameMenu: false,
                PlayerHud: false,
                opacity: 1
            }
            set(state);
            try {
                document.body.classList.remove('lifehud-legacy-redage-open');
            } catch (e) {}
        },
        closeDeathPopup: () => {
            deathPopupLocked = false;
            deathPopupData = null;
            state = {
                ...state,
                popup: "",
                popupData: null,
                popupFunc: null,
            };
            set(state);
            syncLegacyRedAgeClass();
        },
        ensureDeathPopup: () => {
            restoreDeathPopup();
        },
        isDeathPopupLocked: () => deathPopupLocked,
        opacity: (opacity) => {
            state.opacity = opacity;
            set(state);
        }
    }

	return {
		subscribe
	};
}

export default routerStore();