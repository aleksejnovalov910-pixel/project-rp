function bizInfoMpTrigger(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
    }
}

const bizInfoMenu = new MenuManager('biz_info', {
    data: {
        name: 'БИЗНЕС',
        owner: 'Государство',
        type: '',
        price: 0,
        rent: 0,
        tax: 0,
        mafia: 'Нет',
        isGov: true,
        canWar: false,
        canBuy: true,
        bizId: 0,
    },
    methods: {
        fmtMoney: function(value) {
            return Number(value || 0).toLocaleString('ru-RU');
        },
        buy: function() {
            bizInfoMpTrigger('__client_biz_info_buy');
        },
        declareWar: function() {
            bizInfoMpTrigger('__client_biz_info_war', this.bizId);
        },
        closeMenu: function() {
            bizInfoMpTrigger('__client_biz_info_close');
        },
        isStateOwnerName: function(owner) {
            var name = String(owner || '').trim();
            if (!name) return true;
            if (name === 'Государство') return true;
            if (name.toLowerCase() === 'государство') return true;
            if (name.indexOf('?') >= 0) return true;
            return false;
        },
        onKeyUp: function(event) {
            if (event.which === 27) this.closeMenu();
        },
    },
    load: function(payload) {
        var p = payload;
        if (typeof p === 'string') {
            try { p = JSON.parse(p); } catch (e) { p = {}; }
        }
        p = p || {};
        this.name  = p.Name  || p.name  || 'БИЗНЕС';
        this.owner = p.Owner || p.owner || 'Государство';
        this.type  = p.Type  || p.type  || '';
        this.price = p.Price != null ? p.Price : (p.price != null ? p.price : 0);
        this.rent  = p.Rent  != null ? p.Rent  : (p.rent  != null ? p.rent  : 0);
        this.tax   = p.Tax   != null ? p.Tax   : (p.tax   != null ? p.tax   : 0);
        this.mafia = p.Mafia || p.mafia || 'Нет';
        this.bizId = p.Id != null ? p.Id : (p.id != null ? p.id : 0);
        this.isGov = p.IsGov != null ? !!p.IsGov : (p.isGov != null ? !!p.isGov : this.isStateOwnerName(this.owner));
        this.canBuy = this.isGov;
        this.canWar = !this.isGov;
        document.addEventListener('keyup', this.onKeyUp.bind(this));
    },
    close: function() {
        document.removeEventListener('keyup', this.onKeyUp);
    },
    mounted: function() {},
});

window.bizInfoMenu = bizInfoMenu;
