// Keep payment pages out of the phone/casino shells / RPBrowser iframe.
// RAGE CEF leaves https://life5rp.ru/donate blank inside an iframe.
let lastPaymentOpenAt = 0;

mp.events.add('__client_menu_playerMenu_startDonate', (url) => {
    const raw = String(url || '').trim();
    if (!/^https?:\/\//i.test(raw)) return;

    const now = Date.now();
    if (now - lastPaymentOpenAt < 200) return;
    lastPaymentOpenAt = now;

    try {
        if (typeof global.openDonatePaymentUrl === 'function') {
            global.openDonatePaymentUrl(raw);
        }
    } catch (e) {}
});
