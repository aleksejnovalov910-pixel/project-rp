// Separate CEF browser for /makeleader and similar org-selection dialogs.
// Replaces the in-LifeHud AdminCommandsMenu overlay with a standalone
// dialog-list window matching the Damp "orgs" dump.

let orgsBrowser = null;
let orgsPending = null;
let orgsMenuOpened = false;

const ORGS_MENU_URL = 'package://cef/OrgsMenu/orgs.html';

function orgsBrowserExists() {
    try {
        return !!(orgsBrowser && mp.browsers.exists(orgsBrowser));
    } catch (e) {
        return false;
    }
}

function closeOrgsBrowser() {
    if (orgsBrowserExists()) {
        try { orgsBrowser.destroy(); } catch (e) {}
    }
    orgsBrowser = null;
    orgsPending = null;
    if (orgsMenuOpened) {
        orgsMenuOpened = false;
        try { global.menuClose(); } catch (e) {}
    }
    try { mp.gui.cursor.visible = false; } catch (e) {}
}

function openOrgsBrowser(action, targetId, items) {
    closeOrgsBrowser();
    orgsPending = { action: String(action || ''), targetId: parseInt(targetId, 10) };
    orgsBrowser = mp.browsers.new(ORGS_MENU_URL + '?v=' + Date.now());
    try {
        orgsBrowser.active = true;
        orgsBrowser.markAsChat = false;
        orgsBrowser.mouseInputEnabled = true;
    } catch (e) {}
    if (!global.menuOpened) {
        try { global.menuOpen(); orgsMenuOpened = true; } catch (e) {}
    }
    mp.gui.cursor.visible = true;
    mp.gui.cursor.show(true, true);

    const payload = JSON.stringify(items || []);
    const script = 'if(window.__orgsRender){window.__orgsRender(' + payload + ')}else{window.__orgsItems=' + payload + '}';
    [100, 300, 600, 1200].forEach((delay) => {
        setTimeout(() => {
            if (!orgsBrowserExists()) return;
            try { orgsBrowser.execute(script); } catch (e) {}
        }, delay);
    });
}

function onAdminFractionMenu(action, targetId, rawItems) {
    try {
        let items = [];
        try { items = typeof rawItems === 'string' ? JSON.parse(rawItems) : (Array.isArray(rawItems) ? rawItems : []); }
        catch (e) { items = []; }
        if (!Array.isArray(items) || !items.length) {
            try { mp.events.call('notify', 1, 9, 'Список фракций пуст', 4000); } catch (e) {}
            return;
        }

        const menuItems = items.map((entry) => ({
            id: parseInt(Array.isArray(entry) ? entry[0] : entry.id, 10),
            label: String(Array.isArray(entry) ? entry[1] : (entry.name || '')),
        }));

        openOrgsBrowser(action, targetId, menuItems);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/orgsMenuBrowser', 'open', e.toString());
    }
}

function onOrgsSelect(fractionId) {
    try {
        const pending = orgsPending;
        closeOrgsBrowser();
        if (!pending) return;
        mp.events.callRemote(
            'server.admin.fractionMenuSelect',
            pending.action,
            pending.targetId,
            parseInt(fractionId, 10) || 0,
            0
        );
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/orgsMenuBrowser', 'select', e.toString());
    }
}

gm.events.add('client.admin.fractionMenu', onAdminFractionMenu);
mp.events.add('client.admin.fractionMenu', onAdminFractionMenu);

gm.events.add('__client_orgs_select', onOrgsSelect);
mp.events.add('__client_orgs_select', onOrgsSelect);

gm.events.add('__client_orgs_cancel', closeOrgsBrowser);
mp.events.add('__client_orgs_cancel', closeOrgsBrowser);

global.closeOrgsBrowser = closeOrgsBrowser;
