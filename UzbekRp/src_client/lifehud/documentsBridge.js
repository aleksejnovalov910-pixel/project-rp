function requestLifeHudDocumentsMenu() {
    try {
        if (!global.loggedin || global.chatActive || global.editing) return;
        mp.events.callRemote('server.player.documents.open');
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/documentsBridge', 'requestLifeHudDocumentsMenu', e.toString());
    }
}

function onLifeHudDocumentsOpen(json) {
    try {
        let data = json;
        if (typeof data === 'string') {
            data = JSON.parse(data);
        }

        if (global.disableDocumentPhoto && data && typeof data === 'object') {
            data.image = '';
        }

        if (typeof global.openRageDocuments === 'function') {
            global.openRageDocuments(data, 'passport');
            return;
        }

        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('playerDocumentMenu', data);
            global.menuOpen(true);
            mp.gui.cursor.visible = true;
            mp.gui.cursor.show(true, true);
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/documentsBridge', 'onLifeHudDocumentsOpen', e.toString());
    }
}

function closeLifeHudDocumentsMenu() {
    if (typeof global.closeRageDocuments === 'function') {
        global.closeRageDocuments();
    }
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('playerDocumentMenu');
    }
    global.menuClose();
}

global.lifeHudOpenDocumentsMenu = requestLifeHudDocumentsMenu;
global.closeLifeHudDocumentsMenu = closeLifeHudDocumentsMenu;

gm.events.add('client.lifehud.documents.open', onLifeHudDocumentsOpen);
mp.events.add('client.lifehud.documents.open', onLifeHudDocumentsOpen);
