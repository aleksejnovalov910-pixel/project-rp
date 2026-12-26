mp.keys.bind(Keys.VK_F8, false, () => {
    if (!loggedin || chatActive || global.isAdmin !== true) return;
    if (typeof global.openAdminCommandsMenu === 'function') {
        global.openAdminCommandsMenu();
        return;
    }
    mp.events.call('client.admin.commandsMenu');
});
