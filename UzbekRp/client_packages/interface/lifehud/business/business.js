function bizMpTrigger(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
    }
}

var _bizChartInstance = null;

const businessMenu = new MenuManager('business', {
    data: {
        data: { name: '', type: '', rentPrice: 0, tax: 0, cash: 0, price: 0, uid: 0, stat: [], settings: {} },
        moneyModal: 0,
        form: { payMoneySum: 0, withdrawMoneySum: 0, addProductPrice: 0 },
        tab: 0,
    },
    methods: {
        sellBiz: function() {
            bizMpTrigger('__client_business_control_sell', this.data.uid);
        },
        withdrawMoney: function(a) {
            if (!a || a <= 0) return;
            bizMpTrigger('__client_business_control_withdraw', this.data.uid, a);
            this.moneyModal = 0;
        },
        payMoney: function(a) {
            if (!a || a <= 0) return;
            bizMpTrigger('__client_business_control_pay', this.data.uid, a);
            this.moneyModal = 0;
        },
        setProductPrice: function(a) {
            bizMpTrigger('__client_business_control_setProductPrice', this.data.uid, a);
        },
        toggleProductNeedStatus: function(a) {
            bizMpTrigger('__client_business_control_toggleProductNeedStatus', this.data.uid, a ? 1 : 0);
            if (this.data.settings) this.data.settings.productNeedStatus = a;
        },
        toggleCollectionNeedStatus: function(a) {
            bizMpTrigger('__client_business_control_toggleCollectionNeedStatus', this.data.uid, a ? 1 : 0);
            if (this.data.settings) this.data.settings.collectionNeedStatus = a;
        },
    },
    load: function(payload) {
        var p = payload;
        if (typeof p === 'string') {
            try { p = JSON.parse(p); } catch (e) { p = {}; }
        }
        p = p || {};

        this.data = p;
        this.form.addProductPrice = (p.settings && p.settings.addProductPrice) || 0;
        this.tab = 0;
        this.moneyModal = 0;

        if (_bizChartInstance) {
            try { _bizChartInstance.destroy(); } catch(e) {}
            _bizChartInstance = null;
        }

        if (typeof Chart === 'undefined') return;

        // Register custom BizLineType once
        if (!Chart.controllers.BizLineType) {
            try {
                var ShadowLine = Chart.elements.Line.extend({
                    draw: function() {
                        var ctx = this._chart.ctx;
                        var origStroke = ctx.stroke;
                        ctx.stroke = function() {
                            ctx.save();
                            ctx.shadowColor = '#FA5C01';
                            ctx.shadowBlur = 10;
                            ctx.shadowOffsetX = 0;
                            ctx.shadowOffsetY = 4;
                            origStroke.apply(this, arguments);
                            ctx.restore();
                        };
                        Chart.elements.Line.prototype.draw.apply(this, arguments);
                        ctx.stroke = origStroke;
                    },
                });
                Chart.defaults.BizLineType = Chart.defaults.line;
                Chart.controllers.BizLineType = Chart.controllers.line.extend({ datasetElementType: ShadowLine });
            } catch(e) {}
        }

        var self = this;
        var checkInterval = setInterval(function() {
            var canvas = document.getElementById('businessStatChart');
            if (!canvas) return;
            clearInterval(checkInterval);

            try {
                var stat = (self.data && self.data.stat) ? self.data.stat : [];
                _bizChartInstance = new Chart(canvas.getContext('2d'), {
                    type: Chart.controllers.BizLineType ? 'BizLineType' : 'line',
                    data: {
                        labels: stat.map(function(a) { return a.date; }),
                        datasets: [{
                            label: 'Прибыль',
                            data: stat.map(function(a) { return a.sum; }),
                            backgroundColor: '#FF6565',
                            borderColor: '#FF9900',
                            pointBackgroundColor: '#fff',
                            pointRadius: 5,
                            borderWidth: 3,
                            fill: false,
                        }],
                    },
                    options: {
                        responsive: false,
                        maintainAspectRatio: false,
                        legend: { display: false },
                        tooltips: { enabled: false },
                        hover: { mode: 'nearest', intersect: true },
                        scales: {
                            xAxes: [{ display: true, ticks: { fontColor: '#495269', fontSize: 10 } }],
                            yAxes: [{ display: true, ticks: { fontColor: '#495269', fontSize: 10 } }],
                        },
                    },
                });
            } catch(e) {}
        }, 400);
    },
    close: function() {
        this.moneyModal = 0;
        // Notify client-side handler to call menuClose()
        bizMpTrigger('__client_business_control_close');
    },
    mounted: function() {},
});

window.businessMenu = businessMenu;
