var casino = new Vue({
    el: '#casino-root',

    data: {
        active: false,
        minus: 100,
        minn: 100,
        maxx: 1000,
        plus: 100,
        val: 0,
        chips: 600,
        betDelta: null,
        betDeltaTimer: null,
        timeToStart: 0,
        spinning: false,
        recentNumbers: []
    },

    computed: {
        countdownText() {
            if (this.spinning) return 'Ожидание результатов';
            if (this.timeToStart == 0) return 'Ожидание ставок';
            return 'До начала ' + this.timeToStart + ' с.';
        }
    },

    methods: {
        show (data){
            var res = JSON.parse(data);

            this.minn = res[0];
            this.timeToStart = res[4] || 0;
            this.val = res[0];
            this.maxx = res[2];

            this.plus = res[0];
            this.minus = res[0];

            this.chips = res[3];
            this.setRecentNumbers(res[5] || []);

            this.active = true;
            this.$nextTick(() => this.syncBet());
        },
        rest(){
            this.active = true;
        },
        hide (){
            this.active = false;
            this.val = this.minn || 0;
            this.betDelta = null;
            clearTimeout(this.betDeltaTimer);
            this.betDeltaTimer = null;
            this.timeToStart = 0;
            this.spinning = false;
            this.recentNumbers = [];
            this.chips = 0;
            if (typeof this.syncBet === 'function') this.syncBet();
        },
        minusAct() {
            this.val = parseInt(this.val, 10) || this.minn;
            if (this.val - this.minus < this.minn) return;

            this.val -= this.minus;
            this.syncBet();
        },

        plusAct() {
            this.val = parseInt(this.val, 10) || this.minn;
            if (this.val + this.plus > this.maxx) return;
            this.val += this.plus;
            this.syncBet();
        },
		pdouble() {
            this.val = parseInt(this.val, 10) || this.minn;
			this.testval = this.val*2
			if (this.testval > this.maxx) return;
            this.val *= 2;
            this.syncBet();
        },
        syncBet() {
            this.val = parseInt(this.val, 10) || this.minn;
            if (this.val < this.minn) this.val = this.minn;
            if (this.val > this.maxx) this.val = this.maxx;
            mp.trigger('casinoBetSync', this.val);
        },
        accept() {
            this.syncBet();
            mp.trigger('casinoBet', this.val);
        },

        onlyDigits() {
            var value = String(this.val || '').replace(/\D/g, '');
            this.val = value === '' ? this.minn : parseInt(value, 10);
            this.syncBet();
        },

        setChips(chips) {
            this.chips = chips;
        },

        showBet(chips) {
            this.betDelta = Math.abs(parseInt(chips, 10) || 0);
            clearTimeout(this.betDeltaTimer);
            this.betDeltaTimer = setTimeout(() => {
                this.betDelta = null;
            }, 2000);
        },

        setTimeToStart(time) {
            this.timeToStart = time;
        },

        setSpinning(state) {
            this.spinning = !!state;
        },

        setRecentNumbers(numbers) {
            this.recentNumbers = Array.isArray(numbers) ? numbers.slice(0, 10) : [];
        },

        numberClass(number) {
            var redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
            return redNumbers.indexOf(Number(number)) !== -1 ? 'red' : 'black';
        },

        displayNumber(number) {
            return Number(number) === -1 ? '00' : number;
        },

        close() {
            mp.trigger("ExitMenu_casino");
        }
    }
});
