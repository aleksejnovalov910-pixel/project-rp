const spawnMapBlip = (id, position, options) => mp.blips.new(id, position, options);

const commercialLocations = [
    { id: 1, title: "Склады на Литл-Бигхорн", x: 500.40, y: -1965.33, z: 23.98 },
    { id: 2, title: "Склады на Порт", x: 891.68, y: -2538.74, z: 27.44 },
    { id: 3, title: "Склады на Аэропорт", x: -1070.80, y: -2003.50, z: 13.79 },
    { id: 4, title: "Склады на Сан-Андреас", x: 895.18, y: -882.86, z: 25.11 },
    { id: 5, title: "Склады на Палето", x: 51.69, y: 6486.11, z: 30.43 }
];

for (const loc of commercialLocations) {
    spawnMapBlip(478, new mp.Vector3(loc.x, loc.y, loc.z), {
        name: loc.title,
        scale: 0.8,
        color: 5,
        alpha: 255,
        drawDistance: 100,
        shortRange: true,
        rotation: 0,
        dimension: 0
    });
}

const COMMERCIAL_URL = "package://commercialRent/index.html";

let commercialBrowser = null;
let browserReady = false;
let commercialOpen = false;
let pendingShow = null;
let previousCursor = false;
let readyWatchdog = null;
let recreateAttempts = 0;

function reportClientError(where, error) {
    try {
        mp.events.callRemote("client_trycatch", "commercialRent/client", where, String(error));
    } catch (e) { /* ignore */ }
}

function isBrowserAlive() {
    try {
        return !!(commercialBrowser && mp.browsers.exists(commercialBrowser));
    } catch (e) {
        return false;
    }
}

function clearReadyWatchdog() {
    if (readyWatchdog !== null) {
        clearTimeout(readyWatchdog);
        readyWatchdog = null;
    }
}

function destroyBrowser() {
    clearReadyWatchdog();
    if (commercialBrowser) {
        try { commercialBrowser.destroy(); } catch (e) { /* ignore */ }
    }
    commercialBrowser = null;
    browserReady = false;
}

function armReadyWatchdog() {
    clearReadyWatchdog();
    readyWatchdog = setTimeout(() => {
        readyWatchdog = null;
        if (browserReady || !commercialOpen) return;
        if (recreateAttempts < 2) {
            // CEF page never fired commercial.ready — recreate the browser and resend.
            recreateAttempts++;
            destroyBrowser();
            const args = pendingShow;
            try {
                createBrowser();
                pendingShow = args;
            } catch (e) {
                reportClientError("watchdog-recreate", e);
            }
        } else {
            reportClientError("watchdog", "browser page not ready after recreates");
            mp.gui.chat.push("!{#FF6347}[Аренда] Окно диалога не загрузилось. Попробуйте ещё раз.");
            restoreGameUi();
            commercialOpen = false;
            pendingShow = null;
            recreateAttempts = 0;
        }
    }, 4000);
}

function createBrowser() {
    if (isBrowserAlive()) return commercialBrowser;
    destroyBrowser();
    commercialBrowser = mp.browsers.new(COMMERCIAL_URL);
    commercialBrowser.active = true;
    browserReady = false;
    return commercialBrowser;
}

function executeBrowser(method, args) {
    if (!commercialBrowser || !browserReady) return;
    commercialBrowser.execute(`window.commercialRent.${method}(${args.map((arg) => JSON.stringify(arg)).join(",")});`);
}

function setLifeHudHidden(hidden) {
    mp.gui.emmit(`(() => {
        const hud = document.getElementById("hudElement");
        if (!hud) return;
        if (${hidden}) {
            if (!Object.prototype.hasOwnProperty.call(window, "__commercialRentHudDisplay"))
                window.__commercialRentHudDisplay = hud.style.display;
            hud.style.display = "none";
        } else if (Object.prototype.hasOwnProperty.call(window, "__commercialRentHudDisplay")) {
            hud.style.display = window.__commercialRentHudDisplay;
            delete window.__commercialRentHudDisplay;
        }
    })();`);
}

function hideGameUi() {
    previousCursor = !!mp.gui.cursor.visible;
    setLifeHudHidden(true);
    mp.gui.cursor.show(true, true);
}

function restoreGameUi() {
    setLifeHudHidden(false);
    mp.gui.cursor.show(previousCursor, previousCursor);
    mp.gui.cursor.visible = previousCursor;
}

function showCommercial(...args) {
    try {
        if (!commercialOpen) hideGameUi();
        commercialOpen = true;
        pendingShow = args;
        recreateAttempts = 0;
        const browser = createBrowser();
        browser.active = true;
        if (browserReady) {
            executeBrowser("show", args);
            pendingShow = null;
        } else {
            armReadyWatchdog();
        }
    } catch (e) {
        reportClientError("commercial:show", e);
        restoreGameUi();
        commercialOpen = false;
        pendingShow = null;
    }
}

function hideCommercial() {
    if (!commercialOpen) return;
    commercialOpen = false;
    pendingShow = null;
    clearReadyWatchdog();
    executeBrowser("hide", []);
    restoreGameUi();
}

function closeFromUi() {
    if (!commercialOpen) return;
    mp.events.callRemote("commercial.close");
    hideCommercial();
}

mp.events.add("commercial:show", showCommercial);
mp.events.add("commercial:hide", hideCommercial);

mp.events.add("commercial.ready", () => {
    browserReady = true;
    recreateAttempts = 0;
    clearReadyWatchdog();
    if (!commercialOpen || !pendingShow) return;
    executeBrowser("show", pendingShow);
    pendingShow = null;
});

mp.events.add("commercial.button", (button, input) => {
    if (commercialOpen) mp.events.callRemote("commercial.dialog.button", Number(button), input || "");
});

mp.events.add("commercial.list", (item) => {
    if (commercialOpen) mp.events.callRemote("commercial.dialog.list", Number(item));
});

mp.events.add("commercial.close", closeFromUi);

mp.keys.bind((global.Keys && global.Keys.VK_ESCAPE) || 27, false, closeFromUi);
