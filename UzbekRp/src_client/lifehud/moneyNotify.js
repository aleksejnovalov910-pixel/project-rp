function formatMoneyNotifyAmount(amount) {
    const n = Math.abs(Math.floor(Number(amount) || 0));
    return n.toLocaleString('ru-RU');
}

function pushLifeHudMoneyNotify(delta) {
    const value = Math.floor(Number(delta) || 0);
    if (!value) return;

    const type = value > 0 ? 'money+' : 'money-';
    const text = (value > 0 ? '+' : '-') + formatMoneyNotifyAmount(value) + '$';
    const safe = text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    mp.gui.emmit(`window.UI_notify_send&&window.UI_notify_send('${type}','${safe}')`);
}

// Только gm.events: mp.events на тот же event даёт двойной нотиф
gm.events.add('client.lifehud.moneyNotify', (amount) => {
    pushLifeHudMoneyNotify(amount);
});

global.pushLifeHudMoneyNotify = pushLifeHudMoneyNotify;
