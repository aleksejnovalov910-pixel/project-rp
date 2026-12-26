const ATM_ASSET_BASE = 'package://interface/lifehud/Menu/UI/ATM/';

function getRpcClient() {
    if (typeof window.rpc !== 'undefined' && window.rpc && typeof window.rpc.callClient === 'function') {
        return window.rpc;
    }
    if (typeof rpc !== 'undefined' && rpc && typeof rpc.callClient === 'function') {
        return rpc;
    }
    return null;
}

function readAtmWithdrawAmount(vm) {
    let raw = vm.bankMoneyForm;
    if (raw == null || raw === '') {
        const input = document.querySelector('#atmWrapperHost .atm-input');
        raw = input ? input.value : '';
    }
    const str = String(raw ?? '').replace(/\s/g, '').replace(/[^\d]/g, '');
    return Math.floor(Math.abs(Number(str) || 0));
}

function clearAtmWithdrawForm(vm) {
    vm.bankMoneyForm = '';
    const input = document.querySelector('#atmWrapperHost .atm-input');
    if (input) input.value = '';
}

function notifyAtm(type, text) {
    const message = String((text && text.message) ? text.message : text || '').trim();
    if (!message) return;

    if (typeof window.UI_notify_send === 'function') {
        window.UI_notify_send(type, message);
        return;
    }
    if (typeof UI_notify_send === 'function') {
        UI_notify_send(type, message);
        return;
    }
    if (window.serverAPI && typeof window.serverAPI.notifyError === 'function') {
        window.serverAPI.notifyError(message);
    }
}

function formatAtmBalance(value) {
    const num = Number(value) || 0;
    if (typeof window.serverAPI !== 'undefined' && typeof window.serverAPI.currencyFormatSpace === 'function') {
        return window.serverAPI.currencyFormatSpace(num);
    }
    if (typeof serverAPI !== 'undefined' && typeof serverAPI.currencyFormatSpace === 'function') {
        return serverAPI.currencyFormatSpace(num);
    }
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

async function fetchAtmBalance() {
    const rpcClient = getRpcClient();
    if (rpcClient) {
        return rpcClient.callClient('client.lifehud.atm.checkBank');
    }
    if (typeof window.lifeHudAtmBalance === 'function') {
        return window.lifeHudAtmBalance();
    }
    return 0;
}

function applyAtmBalanceToMenu(balance) {
    const mapRef = window.menuManagerMap;
    const entry = mapRef && mapRef.get('atm');
    if (!entry || !entry.vue) return;
    entry.vue.bankMoney = formatAtmBalance(balance);
}

window.lifeHud_atmUpdateBalance = function lifeHud_atmUpdateBalance(balance) {
    applyAtmBalanceToMenu(balance);
};

if (typeof window.lifeHud_atmOnWithdrawResponse !== 'function') {
    window.lifeHud_atmOnWithdrawResponse = function lifeHud_atmOnWithdrawResponse(data) {
        const resolve = window.__lifeHudAtmWithdrawResolve;
        if (typeof resolve !== 'function') return;
        window.__lifeHudAtmWithdrawResolve = null;
        resolve(data || { ok: false, error: 'Пустой ответ' });
    };
}

window.lifeHud_atmCancelWithdraw = function lifeHud_atmCancelWithdraw() {
    window.__lifeHudAtmWithdrawResolve = null;
};

function triggerAtmWithdraw(value) {
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger('client.lifehud.atm.withdraw.direct', value);
        return true;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('client.lifehud.atm.withdraw.direct', value);
        return true;
    }
    return false;
}

function waitAtmWithdrawDirect(value) {
    return new Promise((resolve) => {
        window.__lifeHudAtmWithdrawResolve = resolve;
        setTimeout(() => {
            if (window.__lifeHudAtmWithdrawResolve === resolve) {
                window.__lifeHudAtmWithdrawResolve = null;
                resolve({ ok: false, error: 'Таймаут операции' });
            }
        }, 8000);

        if (!triggerAtmWithdraw(value)) {
            window.__lifeHudAtmWithdrawResolve = null;
            resolve({ ok: false, error: 'ATM bridge unavailable' });
        }
    });
}

function isAtmWithdrawResponse(value) {
    return value && (value.ok === true || value.ok === false);
}

async function requestAtmWithdraw(value) {
    return waitAtmWithdrawDirect(value);
}

const menuAtm = new MenuManager('atm', {
    el: '#atmWrapperHost #atm',
    data: {
        type: 'lombank',
        image: ATM_ASSET_BASE + 'lombank-ico.png',
        menuMode: 0,
        bankMoney: '',
        bankMoneyForm: '',
        withdrawBusy: false,
    },
    methods: {
        exit() {
            if (this.menuMode === 0) {
                this.currentMenu.close();
                return;
            }
            this.menuMode = 0;
        },
        async checkBank() {
            try {
                const balance = await fetchAtmBalance();
                this.bankMoney = formatAtmBalance(balance);
                this.menuMode = 1;
            } catch (e) {
                notifyAtm('error', e && e.message ? e.message : e);
            }
        },
        async withdraw() {
            if (this.withdrawBusy) return;

            const value = readAtmWithdrawAmount(this);
            if (value <= 0) {
                notifyAtm('error', 'Введите корректное значение.');
                return;
            }

            this.withdrawBusy = true;
            try {
                const response = await requestAtmWithdraw(value);
                if (!isAtmWithdrawResponse(response) || response.ok !== true) {
                    notifyAtm('error', (response && response.error) || 'Не удалось выполнить операцию');
                    return;
                }

                clearAtmWithdrawForm(this);
                notifyAtm('success', `Снято ${formatAtmBalance(value)} $`);

                if (response.balance != null) {
                    applyAtmBalanceToMenu(response.balance);
                } else {
                    fetchAtmBalance().then((balance) => applyAtmBalanceToMenu(balance)).catch(() => {});
                }
            } catch (e) {
                notifyAtm('error', e && e.message ? e.message : e);
            } finally {
                this.withdrawBusy = false;
            }
        },
    },
    load(type) {
        this.type = type || 'lombank';
        this.menuMode = 0;
        this.bankMoneyForm = '';
        this.bankMoney = '';
        this.withdrawBusy = false;

        fetchAtmBalance().then((balance) => {
            applyAtmBalanceToMenu(balance);
        }).catch(() => {});

        const themes = {
            lombank: { first: '#4765e7', second: '#c61417', ico: 'lombank-ico.png' },
            mazebank: { first: '#e40000', second: '#11c415', ico: 'mazebank-ico.png' },
            fleecabank: { first: '#268d39', second: '#dfa423', ico: 'fleecabank-ico.png' },
        };

        const theme = themes[this.type] || themes.lombank;
        const icoUrl = ATM_ASSET_BASE + theme.ico;

        document.documentElement.style.setProperty('--atm-firstColor', theme.first);
        document.documentElement.style.setProperty('--atm-secondColor', theme.second);
        document.documentElement.style.setProperty('--atm-ico', "url('" + icoUrl + "')");
        this.image = icoUrl;
    },
    close() {
        this.menuMode = 0;
        this.bankMoneyForm = '';
        this.withdrawBusy = false;
        if (typeof window.lifeHud_atmCancelWithdraw === 'function') {
            window.lifeHud_atmCancelWithdraw();
        }
    },
});

window.menuAtm = menuAtm;

window.initLifeHudAtmMenu = function initLifeHudAtmMenu() {
    return !!(window.menuManagerMap && window.menuManagerMap.get('atm'));
};
