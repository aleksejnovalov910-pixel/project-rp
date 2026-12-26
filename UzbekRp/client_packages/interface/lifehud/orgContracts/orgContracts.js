function orgContractsNotify(type, text) {
    if (typeof window.serverAPI !== 'undefined') {
        if (type === 'success' && window.serverAPI.notifySuccess) {
            window.serverAPI.notifySuccess(text);
            return;
        }
        if (window.serverAPI.notifyError) {
            window.serverAPI.notifyError(text);
            return;
        }
    }
    if (typeof UI_notify_send === 'function') UI_notify_send(type, text);
}

function orgContractsEmit(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
    }
}

const orgContractsMenu = new MenuManager('orgContractsMenu', {
    data: {
        bank: 0,
        reputation: 0,
        factionReputation: 0,
        questList: [],
        openQuest: null,
        openShop: false,
        shopPriceList: [],
        currentTime: 0,
        isOwner: false,
    },
    computed: {
        factionReputationName() {
            const a = Math.abs(this.factionReputation);
            if (this.factionReputation > 0 && a >= 200) return 'Положительный';
            if (this.factionReputation < 0 && a >= 200) return 'Негативный';
            return 'Нейтральный';
        },
    },
    methods: {
        async getContract(q) {
            try {
                if (q.locked) {
                    orgContractsNotify('error', 'Контракт заблокирован');
                    return;
                }
                // server refreshes menu payload on success — no optimistic UI
                orgContractsEmit('client.orgContract.take', q.code);
            } catch (e) {
                orgContractsNotify('error', String(e));
            }
        },
        buyShopItem(item) {
            if (!this.isOwner) {
                orgContractsNotify('error', 'Только лидер организации');
                return;
            }
            if (!item || !item.uId) return;
            orgContractsEmit('client.orgContract.buyReputationShop', item.uId);
        },
        setPointTo(x, y) {
            orgContractsEmit('clientFunc_setWaypoint', x, y);
            orgContractsNotify('success', 'Точка отмечена на карте');
        },
        formatMoney(a) {
            if (typeof window.serverAPI !== 'undefined' && window.serverAPI.currencyFormatSpace) {
                return window.serverAPI.currencyFormatSpace(a);
            }
            return String(a || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        },
        formatUnixToDate(a) {
            const b = (n) => (n < 10 ? '0' + n : n);
            const c = new Date(1000 * a);
            return `${b(c.getDate())}.${b(c.getMonth() + 1)}.${String(c.getFullYear()).slice(2)} ${b(c.getHours())}:${b(c.getMinutes())}`;
        },
        formatUnixToDate00(a) {
            const b = (n) => (n < 10 ? '0' + n : n);
            const c = new Date(1000 * a);
            return `${b(c.getDate())}.${b(c.getMonth() + 1)}.${String(c.getFullYear()).slice(2)} ${b(c.getHours())}:00`;
        },
        onKeyUp(a) {
            if (a.which === 27) {
                if (this.openQuest) this.openQuest = null;
                else this.currentMenu.close();
            }
        },
    },
    load(a) {
        a = a || {};
        this.currentTime = a.currentTime || Math.floor(Date.now() / 1000);
        this.isOwner = !!a.isOwner;
        this.bank = a.bank || 0;
        this.reputation = a.reputation || 0;
        this.factionReputation = a.factionReputation || 0;
        this.questList = a.questList || [];
        this.shopPriceList = a.reputationShopData || [];
        this.openQuest = null;
        this.openShop = false;
        if (!this.loaded) document.addEventListener('keyup', this.onKeyUp);
    },
    close() {
        document.removeEventListener('keyup', this.onKeyUp);
        orgContractsEmit('client.orgContract.menuClosed');
    },
    mounted() {},
});

window.orgContractsMenu = orgContractsMenu;

// Minimal contract minigames (arrow / sewing / circuit)
(function () {
    var root = null;
    var timer = null;
    var keyHandler = null;
    var mode = null;
    var score = 0;
    var ticks = 0;
    var barPos = 10;
    var barDir = 1;
    var needKey = null;
    var hitReady = true;
    var sewingKeys = ['Y', 'F'];
    var sewingNeed = 'Y';

    function el(id) { return document.getElementById(id); }

    function finish(ok) {
        if (timer) { clearInterval(timer); timer = null; }
        if (keyHandler) {
            document.removeEventListener('keydown', keyHandler);
            keyHandler = null;
        }
        if (root) root.style.display = 'none';
        var m = mode;
        mode = null;
        orgContractsEmit('client.orgContract.minigameResult', m, !!ok);
    }

    function setScore(n) {
        score = n;
        var s = el('ocMgScore');
        if (s) s.textContent = String(score);
    }

    function startArrow() {
        var track = el('ocMgTrack');
        var arrow = el('ocMgArrow');
        var zone = el('ocMgZone');
        var bar = el('ocMgBar');
        zone.style.display = 'block';
        bar.style.display = 'none';
        arrow.style.display = 'block';
        arrow.innerHTML = '';
        setScore(0);
        ticks = 0;
        needKey = null;
        hitReady = true;
        var keys = [
            { k: 37, t: '←' }, { k: 38, t: '↑' }, { k: 40, t: '↓' }, { k: 39, t: '→' },
            { k: 65, t: 'A' }, { k: 87, t: 'W' }, { k: 83, t: 'S' }, { k: 68, t: 'D' },
        ];
        var items = [];
        var active = null;
        keyHandler = function (ev) {
            if (!active || !hitReady) return;
            if (keys.every(function (key) { return key.k !== ev.keyCode; })) return;
            if (ev.keyCode === active.k) setScore(score + 1);
            active.el.style.color = ev.keyCode === active.k ? '#00b900' : '#f00';
            hitReady = false;
            active = null;
        };
        document.addEventListener('keydown', keyHandler);
        timer = setInterval(function () {
            ticks++;
            if (ticks >= 2000) return finish(score >= 16);
            if (ticks % 60 === 0) {
                var pick = keys[Math.floor(Math.random() * keys.length)];
                var key = document.createElement('span');
                key.className = 'oc-mg-key';
                key.textContent = pick.t;
                arrow.appendChild(key);
                items.push({ k: pick.k, el: key, offset: 0, active: false });
            }
            items = items.filter(function (item) {
                item.offset += 2;
                item.el.style.right = item.offset + 'px';
                if (item.offset >= 570) {
                    item.el.remove();
                    return false;
                }
                if (item.offset >= 270 && item.offset <= 315 && !item.active) {
                    item.active = true;
                    active = item;
                    needKey = item.k;
                    hitReady = true;
                } else if (item.offset > 315 && item.active) {
                    if (hitReady) item.el.style.color = '#f00';
                    if (active === item) active = null;
                    hitReady = false;
                }
                return true;
            });
        }, 10);
    }

    function startSewing() {
        // downtown startMakeWorkClothes: progress 25→100, decay −0.5 / 80ms, Y/E/F
        var zone = el('ocMgZone');
        var bar = el('ocMgBar');
        var arrow = el('ocMgArrow');
        zone.style.display = 'block';
        zone.style.left = '0px';
        zone.style.width = '100%';
        zone.style.background = 'rgba(80,80,80,0.5)';
        bar.style.display = 'block';
        arrow.style.display = 'none';
        setScore(25);
        ticks = 0;
        sewingKeys = ['Y', 'E', 'F'];
        sewingNeed = sewingKeys[Math.floor(Math.random() * sewingKeys.length)];
        el('ocMgHint').textContent = 'Удерживайте прогресс. Клавиша: ' + sewingNeed;
        keyHandler = function (ev) {
            var k = (ev.key || '').toUpperCase();
            if (sewingKeys.indexOf(k) < 0) return;
            if (k === sewingNeed) setScore(Math.min(100, score + 8));
            else setScore(Math.max(0, score - 10));
            sewingNeed = sewingKeys[Math.floor(Math.random() * sewingKeys.length)];
            el('ocMgHint').textContent = 'Удерживайте прогресс. Клавиша: ' + sewingNeed;
            bar.style.left = '0px';
            bar.style.width = score + '%';
            if (score >= 100) finish(true);
        };
        document.addEventListener('keydown', keyHandler);
        bar.style.left = '0px';
        bar.style.width = score + '%';
        timer = setInterval(function () {
            ticks++;
            setScore(Math.max(0, score - 0.5));
            bar.style.width = score + '%';
            if (score <= 0) finish(false);
        }, 80);
    }

    function startCircuit() {
        var zone = el('ocMgZone');
        var bar = el('ocMgBar');
        var arrow = el('ocMgArrow');
        arrow.style.display = 'none';
        zone.style.display = 'block';
        bar.style.display = 'block';
        barPos = 10;
        barDir = 1;
        setScore(0);
        ticks = 0;
        el('ocMgHint').textContent = 'Нажмите E, когда полоска в зелёной зоне';
        keyHandler = function (ev) {
            if (ev.key !== 'e' && ev.key !== 'E' && ev.key !== 'у' && ev.key !== 'У') return;
            var ok = barPos >= 130 && barPos <= 200;
            finish(ok);
        };
        document.addEventListener('keydown', keyHandler);
        timer = setInterval(function () {
            ticks++;
            if (ticks * 18 >= 7000) return finish(false);
            barPos += barDir * 8;
            if (barPos >= 325) barDir = -1;
            if (barPos <= 15) barDir = 1;
            bar.style.left = barPos + 'px';
        }, 18);
    }

    // keep overlay outside menu wrapper (wrapper is display:none when menu closed)
    setTimeout(function () {
        var mg = el('orgContractMinigame');
        if (mg && mg.parentNode !== document.body) document.body.appendChild(mg);
    }, 0);

    window.orgContractsStartMinigame = function (kind) {
        root = el('orgContractMinigame');
        if (!root) return;
        if (root.parentNode !== document.body) document.body.appendChild(root);
        if (timer) finish(false);
        mode = kind;
        root.className = kind === 'arrow' ? 'oc-mg-arrow-mode' : '';
        root.style.display = 'flex';
        el('ocMgTitle').textContent =
            kind === 'arrow' ? 'Схемы' : kind === 'sewing' ? 'Швейный цех' : 'Электросхема';
        el('ocMgHint').textContent =
            kind === 'arrow' ? 'Нажимайте стрелки / WASD в такт' :
            kind === 'sewing' ? 'Жмите нужные клавиши' : 'Поймайте зону на E';
        if (kind === 'arrow') startArrow();
        else if (kind === 'sewing') startSewing();
        else startCircuit();
    };
})();
