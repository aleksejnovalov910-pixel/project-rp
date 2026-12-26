const bizwarCaptMenu = new MenuManager('faction_mafia_war', {
    data: {
        tab: 0,
        targetId: 0,
        mode: 'bizwar',
        title: '',
        memberCount: 6,
        enableAlco: false,
        enableDrugs: false,
        enableMedic: false,
        enableArmour: false,
        weaponTypeIndex: 0,
        history: [],
    },
    methods: {
        selectWeaponType(index) {
            this.weaponTypeIndex = Number(index) || 0;
        },
        start() {
            if (this.memberCount < 6 || this.memberCount > 18) {
                if (typeof serverAPI !== 'undefined' && typeof serverAPI.notifyError === 'function') {
                    serverAPI.notifyError('Укажите правильное количество человек');
                } else {
                    mp.trigger('client.mafiaBizWar.notifyError', 'Укажите правильное количество человек');
                }
                return;
            }

            mp.trigger(
                'client.mafiaBizWar.declare',
                this.targetId,
                this.memberCount,
                this.enableAlco,
                this.enableDrugs,
                this.enableMedic,
                this.enableArmour,
                this.weaponTypeIndex,
                this.mode
            );
        },
    },
    load(payload) {
        const p = payload || {};
        this.tab = 0;
        this.targetId = p.targetId != null ? p.targetId : (p.bizId != null ? p.bizId : 0);
        this.mode = p.mode || 'bizwar';
        this.title = p.title || '';
        this.memberCount = 6;
        this.enableAlco = false;
        this.enableDrugs = false;
        this.enableMedic = false;
        this.enableArmour = false;
        this.weaponTypeIndex = 0;
        this.history = Array.isArray(p.history) ? p.history.slice() : [];
        this.history.forEach(function (row) {
            if (!row || row.length < 5) return;
            if (row[4] === -2) row[4] = 'Подготовка';
            else if (row[4] === -1) row[4] = 'В процессе';
            else if (row[4] === 0) row[4] = 'Поражение';
            else if (row[4] === 1) row[4] = 'Победа';
        });
    },
    close() {},
    mounted() {},
});

window.bizwarCaptMenu = bizwarCaptMenu;
