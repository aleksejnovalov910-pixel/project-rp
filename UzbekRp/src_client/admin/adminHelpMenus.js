// help / give_licence / voting menus for admin commands rewrite

function openAdminHelpMenu(adminLevel, rawItems) {
    try {
        let items = [];
        try {
            items = typeof rawItems === 'string' ? JSON.parse(rawItems) : (rawItems || []);
        } catch (e) {
            items = [];
        }
        if (!items.length) {
            mp.gui.chat.push(`!{DF5353}Нет доступных команд для уровня ${adminLevel}`);
            return;
        }
        const menuItems = items.map((entry) => {
            const minrank = Array.isArray(entry) ? entry[0] : entry.minrank;
            const cmd = Array.isArray(entry) ? entry[1] : entry.cmd;
            const desc = Array.isArray(entry) ? entry[2] : entry.desc;
            return [`[L${minrank}] /${cmd} — ${desc}`, () => {
                mp.gui.chat.push(`!{AAAAAA}/${cmd} — ${desc}`);
            }];
        });
        if (typeof global.openAdminCommandsBrowser === 'function') {
            global.openAdminCommandsBrowser(menuItems, 'Закрыть', `HELP L${adminLevel}`);
        } else {
            global.createMenuList({ closeLabel: 'Закрыть', items: menuItems });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminHelpMenus', 'help', e.toString());
    }
}

function openAdminLicenceMenu(staticId, rawItems) {
    try {
        let items = [];
        try {
            items = typeof rawItems === 'string' ? JSON.parse(rawItems) : (rawItems || []);
        } catch (e) {
            items = [];
        }
        const sid = parseInt(staticId, 10);
        const menuItems = items.map((entry) => {
            const idx = parseInt(Array.isArray(entry) ? entry[0] : entry.id, 10);
            const label = String(Array.isArray(entry) ? entry[1] : entry.name);
            return [label, () => {
                mp.events.callRemote('server.admin.licenceSelect', sid, idx);
            }];
        });
        if (typeof global.openAdminCommandsBrowser === 'function') {
            global.openAdminCommandsBrowser(menuItems, 'Отмена', 'ЛИЦЕНЗИИ');
        } else {
            global.createMenuList({ closeLabel: 'Отмена', items: menuItems });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminHelpMenus', 'licence', e.toString());
    }
}

function openAdminVotingMenu(rawItems) {
    try {
        let items = [];
        try {
            items = typeof rawItems === 'string' ? JSON.parse(rawItems) : (rawItems || []);
        } catch (e) {
            items = [];
        }
        const menuItems = items.map((entry) => {
            const id = parseInt(Array.isArray(entry) ? entry[0] : entry.id, 10);
            const label = String(Array.isArray(entry) ? entry[1] : entry.name);
            return [label, () => {
                mp.events.callRemote('server.admin.votingSelect', id);
            }];
        });
        if (typeof global.openAdminCommandsBrowser === 'function') {
            global.openAdminCommandsBrowser(menuItems, 'Отмена', 'ГОЛОСОВАНИЕ');
        } else {
            global.createMenuList({ closeLabel: 'Отмена', items: menuItems });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'admin/adminHelpMenus', 'voting', e.toString());
    }
}

gm.events.add('client.admin.helpMenu', openAdminHelpMenu);
mp.events.add('client.admin.helpMenu', openAdminHelpMenu);
gm.events.add('client.admin.licenceMenu', openAdminLicenceMenu);
mp.events.add('client.admin.licenceMenu', openAdminLicenceMenu);
gm.events.add('client.admin.votingMenu', openAdminVotingMenu);
mp.events.add('client.admin.votingMenu', openAdminVotingMenu);

const clearAdminChat = () => {
    try {
        if (mp.gui && mp.gui.chat && typeof mp.gui.chat.clear === 'function')
            mp.gui.chat.clear();
    } catch (e) {}
};
gm.events.add('client.admin.clearChat', clearAdminChat);
mp.events.add('client.admin.clearChat', clearAdminChat);
