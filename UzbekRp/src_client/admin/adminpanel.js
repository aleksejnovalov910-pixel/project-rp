mp.events.add("openAdminPanel", (json) => {
    if (!global.loggedin || global.chatActive || global.isAdmin !== true) return;
    if (global.AdminMenu) return;

    global.AdminMenu = mp.browsers.new('package://cef/AdminConsole/index.html');
    global.AdminMenu.active = true;
    global.adminConfig.mode = true;
    global.adminConfig.menuOpen = true;
    global.menuOpen();
});

global.adminConfig = {
    mode: false,
    menuOpen: false
};

mp.keys.bind(Keys.VK_F5, false, () => {
    if (!global.loggedin || global.chatActive || global.isAdmin !== true) return;

    if (!global.adminConfig.menuOpen) {
        if (!global.AdminMenu) {
            global.AdminMenu = mp.browsers.new('package://cef/AdminConsole/index.html');
        }
        global.AdminMenu.active = true;
        global.adminConfig.mode = true;
        global.adminConfig.menuOpen = true;
        global.menuOpen();
    } else {
        if (global.AdminMenu) {
            global.AdminMenu.destroy();
            global.AdminMenu = null;
        }
        global.adminConfig.mode = false;
        global.adminConfig.menuOpen = false;
        global.menuClose();
    }
});

mp.events.add("closeAdminPanel", () => {
    if (global.AdminMenu) {
        global.AdminMenu.destroy();
        global.AdminMenu = null;
        global.menuClose();
    }
    global.adminConfig.mode = false;
    global.adminConfig.menuOpen = false;
});