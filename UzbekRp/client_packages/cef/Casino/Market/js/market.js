Vue.filter('formatThousands', function (value) {
    value = Number(value) || 0;
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
});

var casinoMarket = new Vue({
    el: '#app',

    data: {
        active: false,

        // ID предмета фишек.
        // Поставь тут ID своих фишек из RedAge.
        itemId: 393,

        // Балансы
        cash: 4938747,
        chips: 0,

        // Курсы
        buyRate: 100,
        sellRate: 95,

        // Значения в input
        buyValue: '1',
        sellValue: '1'
    },

    methods: {
        /**
         * Открытие меню.
         * Можно вызвать из CEF:
         * casinoMarket.open([4938747, 0, 100, 95]);
         *
         * Или:
         * casinoMarket.open({
         *     cash: 4938747,
         *     chips: 0,
         *     buyRate: 100,
         *     sellRate: 95
         * });
         */
        open: function (data) {
            this.active = true;

            if (!data) return;

            if (typeof data === 'string') {
                try {
                    data = JSON.parse(data);
                } catch (e) {
                    return;
                }
            }

            if (Array.isArray(data)) {
                this.cash = Number(data[0]) || 0;
                this.chips = Number(data[1]) || 0;
                this.buyRate = Number(data[2]) || 100;
                this.sellRate = Number(data[3]) || 95;
                return;
            }

            if (typeof data === 'object') {
                this.cash = Number(data.cash) || 0;
                this.chips = Number(data.chips) || 0;
                this.buyRate = Number(data.buyRate) || 100;
                this.sellRate = Number(data.sellRate) || 95;
            }
        },

        /**
         * Если хочешь оставить старый вызов setinfo из своего кода.
         */
        setinfo: function (json) {
            this.open(json);
        },

        onlyDigits: function (model) {
            var value = String(this[model] || '');

            value = value.replace(/\D/g, '');

            if (value.length > 1) {
                value = value.replace(/^0+/, '');
            }

            this[model] = value;
        },

        getAmount: function (model) {
            var amount = parseInt(this[model]);

            if (!amount || amount <= 0) {
                amount = 1;
            }

            this[model] = String(amount);

            return amount;
        },

        buy: function () {
            var amount = this.getAmount('buyValue');

            /**
             * Я оставил твой старый trigger:
             * farmerBuy2
             *
             * Если на сервере у тебя другой trigger для казино,
             * просто замени название.
             */
            this.callMp('farmerBuy2', this.itemId, amount);
        },

        sell: function () {
            var amount = this.getAmount('sellValue');

            /**
             * Я оставил твой старый trigger:
             * farmerSell2
             *
             * Если на сервере у тебя другой trigger для казино,
             * просто замени название.
             */
            this.callMp('farmerSell2', this.itemId, amount);
        },

        closeMenu: function () {
            this.active = false;

            /**
             * Старый trigger закрытия.
             * Можешь заменить на свой.
             */
            this.callMp('closeMarketMenu2');
        },

        takeTestChips: function () {
            this.callMp('notify', 4, 9, 'Турнирные фишки для покера сейчас недоступны', 3000);
        },

        callMp: function () {
            if (typeof mp !== 'undefined' && mp.trigger) {
                mp.trigger.apply(mp, arguments);
            } else {
                console.log('[CEF trigger]', arguments);
            }
        }
    }
});