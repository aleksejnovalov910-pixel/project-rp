// LifeHud port of Damp "faction_gov_locker" (раздевалка гос. фракций — начало рабочего дня).

function mpTrigger(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return true;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
        return true;
    }
    return false;
}

const factionGovLockerMenu = new MenuManager('faction_gov_locker', {
    data: {
        items: [
            'Переодеться в рабочую одежду',
            'Выбрать камуфляж',
            'Раздевалка',
            'Переодеться в гражданскую одежду',
        ],
    },
    methods: {
        selectItem(index) {
            mpTrigger('__client_faction_gov_locker_select', Number(index));
        },
        cancel() {
            mpTrigger('__client_faction_gov_locker_cancel');
        },
        onKeyUp(event) {
            if (event.which === 27) {
                this.cancel();
            }
        },
    },
    load() {
        document.addEventListener('keyup', this.onKeyUp);
    },
    close() {
        document.removeEventListener('keyup', this.onKeyUp);
    },
});

window.factionGovLockerMenu = factionGovLockerMenu;
