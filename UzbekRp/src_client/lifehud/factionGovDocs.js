const FACTION_GOV_DOCS_URL = 'package://cef/FactionGovDocs/index.html';

let govDocsBrowser = null;
let govDocsOpen = false;
let govDocsHudWasVisible = true;
let govDocsOverlayKeepAlive = null;
let govDocsPending = null;

function govDocsBrowserExists() {
    try {
        return !!govDocsBrowser && mp.browsers.exists(govDocsBrowser);
    } catch (e) {
        return false;
    }
}

function ensureGovDocsInput() {
    if (!govDocsBrowserExists()) return;
    try {
        govDocsBrowser.active = true;
        govDocsBrowser.markAsChat = false;
        govDocsBrowser.mouseInputEnabled = true;
        if (typeof govDocsBrowser.inputEnabled !== 'undefined') {
            govDocsBrowser.inputEnabled = true;
        }
    } catch (e) {}
}

function keepGovDocsOnTop() {
    if (!govDocsOpen) return;
    if (typeof global.setMainCefOverlayActive === 'function') {
        global.setMainCefOverlayActive(false);
    }
    ensureGovDocsInput();
}

function startGovDocsOverlayKeepAlive() {
    if (govDocsOverlayKeepAlive) return;
    keepGovDocsOnTop();
    govDocsOverlayKeepAlive = setInterval(keepGovDocsOnTop, 250);
}

function stopGovDocsOverlayKeepAlive() {
    if (!govDocsOverlayKeepAlive) return;
    clearInterval(govDocsOverlayKeepAlive);
    govDocsOverlayKeepAlive = null;
}

function hideGovDocsHud() {
    govDocsHudWasVisible = global.showhud !== false;
    mp.events.call('showHUD', false);
    mp.gui.emmit(
        'window.__lifeHudForceHide=true;' +
        'window.__lifeHudForceShowNative=false;' +
        'window.hudStore&&window.hudStore.isHudVisible(false);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(false);}'
    );
}

function restoreGovDocsHud() {
    if (!govDocsHudWasVisible) return;
    if (typeof global.lifeHudRestoreGameHud === 'function') {
        global.lifeHudRestoreGameHud();
        return;
    }
    mp.events.call('showHUD', true);
    mp.gui.emmit(
        'window.__lifeHudForceHide=false;' +
        'window.__lifeHudForceShowNative=true;' +
        'window.hudStore&&window.hudStore.isHudVisible(true);' +
        'if(typeof window.syncLifeHudVisibility==="function"){window.syncLifeHudVisibility(true);}'
    );
}

function pushPendingToBrowser() {
    if (!govDocsOpen || !govDocsPending || !govDocsBrowserExists()) return;
    const pending = govDocsPending;
    const json = JSON.stringify(pending.payload);
    const fn = pending.kind === 'police'
        ? 'window.factionGovDocsShowPolice'
        : 'window.factionGovDocsShowGov';
    [0, 50, 150, 350].forEach((delay) => {
        setTimeout(() => {
            if (!govDocsOpen || !govDocsBrowserExists()) return;
            try {
                ensureGovDocsInput();
                govDocsBrowser.execute(`${fn} && ${fn}(${json})`);
            } catch (e) {}
        }, delay);
    });
}

function openGovDocsBrowser() {
    if (typeof global.cefPrepareForMenu === 'function') {
        global.cefPrepareForMenu();
    }
    govDocsOpen = true;
    hideGovDocsHud();
    if (!govDocsBrowserExists()) {
        govDocsBrowser = mp.browsers.new(`${FACTION_GOV_DOCS_URL}?v=${Date.now()}`);
    }
    if (typeof global.menuOpen === 'function') {
        global.menuOpen(false);
    }
    startGovDocsOverlayKeepAlive();
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);
    pushPendingToBrowser();
}

function closeFactionGovDocs() {
    if (!govDocsOpen) return;
    govDocsOpen = false;
    govDocsPending = null;
    stopGovDocsOverlayKeepAlive();
    if (govDocsBrowserExists()) {
        try {
            govDocsBrowser.execute('window.factionGovDocsHide && window.factionGovDocsHide()');
            govDocsBrowser.active = false;
            govDocsBrowser.mouseInputEnabled = false;
        } catch (e) {}
    }
    if (typeof global.menuClose === 'function') {
        global.menuClose();
    }
    if (typeof global.setMainCefOverlayActive === 'function') {
        global.setMainCefOverlayActive(true);
    }
    restoreGovDocsHud();
}

/**
 * Map server pageId + JSON data → downtown-style CEF payload.
 * Police family: lspd / sheriff / fib / lspdbadge / fibbadge
 * Gov family: goverment / ems / lsnews / army / msc
 */
function openFactionGovDoc(pageId, dataRaw) {
    try {
        let data = dataRaw;
        if (typeof data === 'string') {
            try { data = JSON.parse(data); } catch (e) { data = {}; }
        }
        data = data || {};

        const name = String(data.name || data.firstName || '');
        const surname = String(data.surname || data.secondName || data.lastName || '');
        const rank = String(data.rank || '');
        const page = String(pageId || '').toLowerCase();

        let pending = null;

        if (page === 'lspd' || page === 'lspdbadge') {
            pending = {
                kind: 'police',
                payload: { type: 0, firstName: name, secondName: surname, rank }
            };
        } else if (page === 'fib' || page === 'fibbadge') {
            pending = {
                kind: 'police',
                payload: {
                    type: 1,
                    firstName: name || surname,
                    secondName: surname && name ? surname : '',
                    rank
                }
            };
        } else if (page === 'sheriff' || page === 'lssd') {
            pending = {
                kind: 'police',
                payload: { type: 2, firstName: name, secondName: surname, rank }
            };
        } else {
            const govTypeMap = {
                goverment: 0,
                government: 0,
                gov: 0,
                ems: 1,
                lsnews: 2,
                news: 2,
                army: 3,
                ng: 3,
                msc: 4,
                saspa: 4,
                prison: 4
            };
            const type = govTypeMap[page];
            if (type == null) {
                mp.events.call('notify', 4, 9, 'Неизвестный тип удостоверения', 3000);
                return;
            }
            pending = {
                kind: 'gov',
                payload: {
                    type,
                    name: surname ? `${name}_${surname}` : name,
                    rank,
                    image: data.image || ''
                }
            };
        }

        // Close old Svelte docs if open
        if (typeof global.CloseDocs === 'function') {
            try { global.CloseDocs(); } catch (e) {}
        }

        govDocsPending = pending;
        openGovDocsBrowser();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/factionGovDocs', 'openFactionGovDoc', e.toString());
    }
}

function bindEvt(name, handler) {
    mp.events.add(name, handler);
    gm.events.add(name, handler);
}

bindEvt('client_faction_gov_docs_close', closeFactionGovDocs);
bindEvt('client_faction_gov_docs_ready', pushPendingToBrowser);

global.openFactionGovDoc = openFactionGovDoc;
global.closeFactionGovDocs = closeFactionGovDocs;
