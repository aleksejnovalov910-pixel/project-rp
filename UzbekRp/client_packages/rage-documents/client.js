// Add require('./rage-documents/client'); to client_packages/index.js.
// Place this folder under client_packages/rage-documents/.
let browser = null;
let ready = false;
let pending = null;
let visible = false;
function applyPending() {
    if (!browser || !ready || !pending) return;
    const request = pending;
    pending = null;
    browser.execute('window.documentsUI.open(' + JSON.stringify(request.data) + ',' + JSON.stringify(request.type) + ');');
    visible = true;
    mp.gui.cursor.show(true, true);
}
mp.events.add('documents:ready', () => { ready = true; applyPending(); });
mp.events.add('documents:open', (payload, type = 'passport') => {
    try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
        if (!data || typeof data !== 'object' || Array.isArray(data)) return;
        pending = { data, type };
        if (!browser) browser = mp.browsers.new('http://package/rage-documents/index.html');
        applyPending();
    } catch (error) { mp.console.logError('Documents: invalid data: ' + String(error)); }
});
mp.events.add('documents:photo', url => {
    if (typeof url !== 'string') return;
    if (pending) pending.data.photo = url;
    if (browser && ready) browser.execute('window.documentsUI.setPhoto(' + JSON.stringify(url) + ');');
});
mp.events.add('documents:close', () => {
    if (!visible) return;
    visible = false;
    if (browser && ready) browser.execute('window.documentsUI.close();');
    mp.gui.cursor.show(false, false);
});
mp.keys.bind(0x1B, true, () => { if (visible) mp.events.call('documents:close'); });
