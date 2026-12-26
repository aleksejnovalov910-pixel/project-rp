let surgeonPayBrowser = null;

function closeSurgeonPayBrowser() {
    try {
        if (surgeonPayBrowser && mp.browsers.exists(surgeonPayBrowser)) {
            surgeonPayBrowser.destroy();
        }
    } catch (e) {}
    surgeonPayBrowser = null;
    mp.gui.cursor.visible = global.inCharCreator === true;
}

gm.events.add('client.surgeon.payment.open', () => {
    try {
        mp.gui.cursor.visible = true;
        if (!surgeonPayBrowser || !mp.browsers.exists(surgeonPayBrowser)) {
            surgeonPayBrowser = mp.browsers.new('package://cef/Surgeon/appearancePay.html');
        } else {
            surgeonPayBrowser.active = true;
        }
        gm.events.call('client.surgeon.payment.resetSave');
    } catch (e) {}
});

gm.events.add('client.surgeon.payment.close', () => {
    closeSurgeonPayBrowser();
});

gm.events.add('client.surgeon.payment.resetSave', () => {
    try {
        gm.events.call('client.surgeon.charCreator.unblockSave');
    } catch (e) {}
});

gm.events.add('server.surgeon.appearance.pay', (...args) => {
    mp.events.callRemote('server.surgeon.appearance.pay', String(args[0] || ''));
});
