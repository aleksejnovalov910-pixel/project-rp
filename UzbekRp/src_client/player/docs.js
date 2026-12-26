// DOCS //
let showDocs = false;

const FACTION_CERT_PAGES = {
    lspd: 1,
    lspdbadge: 1,
    fib: 1,
    fibbadge: 1,
    sheriff: 1,
    lssd: 1,
    goverment: 1,
    government: 1,
    gov: 1,
    ems: 1,
    lsnews: 1,
    news: 1,
    army: 1,
    ng: 1,
    msc: 1,
    saspa: 1,
    prison: 1
};

gm.events.add('passport', (data) => {
    try
    {
        if (global.menuCheck() && !global.isBSearchActive || showDocs) return;
        if (typeof global.openRageDocuments === 'function') {
            const parsed = typeof data === 'string' ? JSON.parse(data) : data;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                global.openRageDocuments(parsed, 'passport');
                gm.discord(translateText("Смотрит паспорт"));
                return;
            }
        }
        mp.gui.emmit(`window.router.setView("PlayerPassport", ${data})`);
        gm.discord(translateText("Смотрит паспорт"));
        showDocs = true;
        global.menuOpen();
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/docs", "passport", e.toString());
    }
});

gm.events.add('licenses', (data) => {
    try
    {
        if (global.menuCheck() && !global.isBSearchActive || showDocs) return;
        if (typeof global.openRageDocuments === 'function') {
            const parsed = typeof data === 'string' ? JSON.parse(data) : data;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                global.openRageDocuments(parsed, 'licenses');
                gm.discord(translateText("Смотрит лицензии"));
                return;
            }
        }
        mp.gui.emmit(`window.router.setView("PlayerLicense", ${data})`);
        gm.discord(translateText("Смотрит лицензии"));
        
        showDocs = true;
        global.menuOpen();
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/docs", "licenses", e.toString());
    }
});

gm.events.add('dochide', () => {
    try
    {
        if (typeof global.closeRageDocuments === 'function') {
            global.closeRageDocuments();
        }
        if (typeof global.closeFactionGovDocs === 'function') {
            global.closeFactionGovDocs();
        }
        if (!global.isBSearchActive) {
            global.menuClose();
            mp.gui.emmit(`window.router.setHud();`);
        } else {
            mp.gui.emmit(`window.router.setView("FractionsBSearch", ${global.isBSearchActive});`);        
        }
        showDocs = false;
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/docs", "dochide", e.toString());
    }
});

gm.events.add('client.docs', (pageId, data) => {
    try
    {
        const page = String(pageId || '').toLowerCase();

        // Гос-удостоверения — отдельный CEF с картинками из UI/Doc
        if (FACTION_CERT_PAGES[page] && typeof global.openFactionGovDoc === 'function') {
            global.openFactionGovDoc(pageId, data);
            gm.discord(translateText("Смотрит документы"));
            return;
        }

        if (global.menuCheck() && !global.isBSearchActive || showDocs) return;
        mp.gui.emmit(`window.router.setView("PlayerDocumets", {page: '${pageId}', data: ${data}})`);
        gm.discord(translateText("Смотрит документы"));
        showDocs = true;
        global.menuOpen();
    }
    catch (e) 
    {
        mp.events.callRemote("client_trycatch", "player/docs", "client.docs", e.toString());
    }
});

global.CloseDocs = () => {
    if (typeof global.closeRageDocuments === 'function') {
        global.closeRageDocuments();
    }
    if (typeof global.closeFactionGovDocs === 'function') {
        global.closeFactionGovDocs();
    }
    if (!showDocs) return;
    if (!global.isBSearchActive) {
        global.menuClose();
        mp.gui.emmit(`window.router.setHud();`);
    } else {
        mp.gui.emmit(`window.router.setView("FractionsBSearch", ${global.isBSearchActive});`);
    }
    showDocs = false;
}
