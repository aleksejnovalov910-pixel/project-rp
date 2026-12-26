/** Открытие RedAge CEF-view поверх LifeHud (без LifeHud embedded-меню). */
global.cefOpenView = (viewName, viewData = null) => {
    if (typeof global.cefPrepareForMenu === 'function')
        global.cefPrepareForMenu();

    global.menuOpen(false);

    if (viewData === null || viewData === undefined) {
        mp.gui.emmit(`window.router.setView(${JSON.stringify(String(viewName))})`);
    } else if (typeof viewData === 'string') {
        mp.gui.emmit(`window.router.setView(${JSON.stringify(String(viewName))}, ${viewData})`);
    } else {
        mp.gui.emmit(
            `window.router.setView(${JSON.stringify(String(viewName))}, ${JSON.stringify(viewData)})`
        );
    }

    return true;
};

global.cefCloseView = () => {
    mp.gui.emmit('window.router.setHud();');
    if (global.menuClose) global.menuClose();
};
