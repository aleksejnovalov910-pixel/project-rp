function escapeForEmmit(value) {
    return String(value || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

global.notifyKeyHelpShow = function (key, text) {
    try {
        if (!text) {
            if (typeof global.notifyKeyHelpHide === 'function') global.notifyKeyHelpHide();
            return;
        }
        const k = key || 'E';
        mp.gui.emmit(`window.showNotifyHelp && window.showNotifyHelp('${escapeForEmmit(k)}', '${escapeForEmmit(text)}')`);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/notifyKeyHelp', 'notifyKeyHelpShow', e.toString());
    }
};

global.notifyKeyHelpHide = function () {
    try {
        mp.gui.emmit('window.hideNotifyHelp()');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/notifyKeyHelp', 'notifyKeyHelpHide', e.toString());
    }
};
