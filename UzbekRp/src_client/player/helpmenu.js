let helpMenuState = false;

global.closeHelpMenu = () => {
    if (helpMenuState) {
        mp.gui.emmit(`window.router.setHud();`);
        helpMenuState = false;
        global.menuClose();
        mp.gui.cursor.visible = false;
    }
};

gm.events.add('client:OnOpenHelpMenu', () => {});

gm.events.add('client:OnCloseHelpMenu', () => {
    closeHelpMenu();
});

global.binderFunctions.o_help = () => {};

global.binderFunctions.c_help = () => {
    closeHelpMenu();
};
