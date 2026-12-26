function getDemoMMenu() {
    return {
        toPlayer: [0.62, 0.54],
        items: [
            ["Меню персонажа"],
            ["Меню фракции"],
            ["Меню организации"],
            ["Документы"],
            ["Планшет"]
        ]
    };
}

function getDemoGMenuContext() {
    return {
        type: "vehicle",
        playerFaction: "",
        playerFactionType: 0,
        jobId: -1,
        familyId: -1,
        familyFuncs: [],
        door: true,
        trunk: false,
        hood: false,
        maxSeatCount: 4,
        dimension: 0,
        isTheftForPlayer: false,
        isBoatTrailer: false,
        isPlayerInWater: false,
        itemInHandOffers: []
    };
}

function toggleMMenu() {
    if (!$("#mMenuBlock").children().length) {
        if (typeof createMMenu === "function") {
            createMMenu(getDemoMMenu());
        }
    } else {
        $("#mMenuBlock").html("");
    }
}

window.lifeHudCloseEmbeddedMenus = function () {
    var wrap = document.getElementById("embeddedMenus");
    if (typeof factionMenu !== "undefined" && factionMenu.isOpen && factionMenu.isOpen()) {
        factionMenu.vue.loaded = false;
    }
    if (typeof organizationMenu !== "undefined" && organizationMenu.isOpen && organizationMenu.isOpen()) {
        organizationMenu.vue.loaded = false;
    }
    if (typeof playerDocumentMenu !== "undefined" && playerDocumentMenu.isOpen && playerDocumentMenu.isOpen()) {
        playerDocumentMenu.close();
    }
    if (typeof factionPoliceDispatcherMenu !== "undefined" && factionPoliceDispatcherMenu.isOpen && factionPoliceDispatcherMenu.isOpen()) {
        factionPoliceDispatcherMenu.close();
    }
    if (typeof shop247Menu !== "undefined" && shop247Menu.isOpen && shop247Menu.isOpen()) {
        shop247Menu.close();
    }
    if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.isOpen && playerInventoryMenu.isOpen()) {
        playerInventoryMenu.close();
    }
    if (wrap) {
        wrap.style.display = "none";
        wrap.style.pointerEvents = "none";
        wrap.className = "";
    }
};

function openEmbeddedMenu(menu) {
    var wrap = document.getElementById("embeddedMenus");
    if (!wrap || !menu) {
        return;
    }
    if (typeof factionMenu !== "undefined" && menu !== factionMenu && factionMenu.isOpen && factionMenu.isOpen()) {
        factionMenu.vue.loaded = false;
    }
    if (typeof organizationMenu !== "undefined" && menu !== organizationMenu && organizationMenu.isOpen && organizationMenu.isOpen()) {
        organizationMenu.vue.loaded = false;
    }
    if (typeof playerDocumentMenu !== "undefined" && menu !== playerDocumentMenu && playerDocumentMenu.isOpen && playerDocumentMenu.isOpen()) {
        playerDocumentMenu.close();
    }
    if (typeof factionPoliceDispatcherMenu !== "undefined" && menu !== factionPoliceDispatcherMenu && factionPoliceDispatcherMenu.isOpen && factionPoliceDispatcherMenu.isOpen()) {
        factionPoliceDispatcherMenu.close();
    }
    wrap.className = "";
    if (menu === factionMenu) {
        wrap.classList.add("menu-faction");
    } else if (menu === organizationMenu) {
        wrap.classList.add("menu-organization");
    } else if (menu === playerDocumentMenu) {
        wrap.classList.add("menu-documents");
    } else if (typeof factionPoliceDispatcherMenu !== "undefined" && menu === factionPoliceDispatcherMenu) {
        wrap.classList.add("menu-tablet");
    }
    wrap.style.display = "block";
    wrap.style.pointerEvents = "auto";
    if (menu === factionMenu) {
        menu.load(getFracMenuMockData());
    } else if (menu === organizationMenu) {
        menu.load(getOrgMenuMockData());
    } else if (menu === playerDocumentMenu && typeof getPlayerDocMockData === "function") {
        menu.load(getPlayerDocMockData());
    } else if (menu === factionPoliceDispatcherMenu && typeof getPoliceTabletMockLoadData === "function") {
        menu.load(getPoliceTabletMockLoadData());
    }
}

function openPoliceTabletMenu() {
    if (typeof factionPoliceDispatcherMenu === "undefined") {
        return;
    }
    openEmbeddedMenu(factionPoliceDispatcherMenu);
}

function openFactionMenu() {
    if (typeof factionMenu === "undefined") {
        return;
    }
    openEmbeddedMenu(factionMenu);
}

function openOrganizationMenu() {
    if (typeof organizationMenu === "undefined") {
        return;
    }
    openEmbeddedMenu(organizationMenu);
}

function openPlayerDocumentMenu() {
    if (typeof playerDocumentMenu === "undefined") {
        return;
    }
    openEmbeddedMenu(playerDocumentMenu);
}

window.lifeHudMMenuClick = function (itemIndex) {
    $("#mMenuBlock").html("");
    if (itemIndex === 1) {
        openFactionMenu();
    } else if (itemIndex === 2) {
        openOrganizationMenu();
    } else if (itemIndex === 3) {
        openPlayerDocumentMenu();
    } else if (itemIndex === 4) {
        openPoliceTabletMenu();
    }
};

function toggleGMenu() {
    if (!$("#playerTargetMenuBlock").length || typeof window.openGMenu !== "function") {
        return;
    }
    var bg = document.getElementById("playerTargetMenuBackground");
    if (bg && bg.style.display === "block") {
        window.closeGMenu();
    } else {
        window.applyGMenuContext(getDemoGMenuContext());
        window.openGMenu();
    }
}

function initLifeHudDemo() {
    if (!window.mainHud) {
        return;
    }

    mainHud.serverName = "Rancho";
    mainHud.customLogo = "";
    mainHud.serverOnline = 128;
    mainHud.serverLocalId = 1;
    mainHud.serverLocalName = "Shmoxie_Adminov";
    mainHud.serverDate = "03.06";
    mainHud.serverHour = 16;
    mainHud.serverMin = 41;
    mainHud.playerPositionZoneName = "Downtown";
    mainHud.playerPositionStreenName = "Alta Street";
    mainHud.playerCash = 250000;
    mainHud.playerBank = 500000;
    mainHud.playerAmmo = 120;
    mainHud.questData = [];
    mainHud.bizWarNotify = "";
    if (mainHud.rouletteNotifyTimeout) {
        clearTimeout(mainHud.rouletteNotifyTimeout);
        mainHud.rouletteNotifyTimeout = null;
    }
    mainHud.rouletteNotifyData = ["Колесо Удачи", "orange", "car.png", "Везунчик", "Infernus"];
    mainHud.gangCaptureNotify = "Ваша организация забила BULLET войну за Склад US Post на 20:17, 25x25, на 5.56 mm, 7.62 mm, 9 mm калибрах.";
    mainHud.timerData = [{ uid: 1, min: 92 }];

    if (typeof UI_showUI === "function") {
        UI_showUI(true);
    }

    if (typeof chat !== "undefined") {
        chat.active = true;
        chat.shadow = false;
        if (typeof chatAPI !== "undefined") {
            chatAPI.show(true);
        }
        $("#chat").stop(true, true).css("opacity", 1);
    }

    if (typeof UI_infoPanel_setMinimapData === "function") {
        UI_infoPanel_setMinimapData(0.02, 0.02, 0.18, 0.22);
    }

    if (typeof UI_notify_send === "function") {
        UI_notify_send("success", "Добро пожаловать на сервер Rancho");
    }

    if (typeof showConfirmMenu === "function") {
        showConfirmMenu("Подтверждение", "Принять условия сервера Rancho?");
    }

    if (typeof chatAPI !== "undefined") {
        chatAPI.push("!{FFA500}M — меню | I — инвентарь | 7 — магазин 24/7 | G — G-меню | Y/N — подтверждение");
    }
}

function initLifeHudDemoKeys() {
    $(document).on("keydown", function (e) {
        if ($(e.target).closest("input, textarea").length) {
            return;
        }

        if ($("#confirmMenuBlockWrapper").is(":visible")) {
            if (e.which === 89) {
                hideConfirmMenu();
                e.preventDefault();
                return;
            }
            if (e.which === 78) {
                hideConfirmMenu();
                e.preventDefault();
                return;
            }
        }

        if (e.which === 27) {
            if (typeof playerInventoryMenu !== "undefined" && playerInventoryMenu.isOpen && playerInventoryMenu.isOpen()) {
                playerInventoryMenu.close();
                e.preventDefault();
                return;
            }
            if (typeof shop247Menu !== "undefined" && shop247Menu.isOpen && shop247Menu.isOpen()) {
                shop247Menu.close();
                e.preventDefault();
                return;
            }
            if (document.getElementById("embeddedMenus") && document.getElementById("embeddedMenus").style.display !== "none") {
                lifeHudCloseEmbeddedMenus();
                e.preventDefault();
                return;
            }
        }

        if (e.which === 73) {
            if (typeof toggleInventoryMenu === "function") {
                toggleInventoryMenu();
            }
            e.preventDefault();
        } else if (e.which === 55) {
            if (typeof openShop247Menu === "function") {
                openShop247Menu();
            }
            e.preventDefault();
        } else if (e.which === 77) {
            toggleMMenu();
            e.preventDefault();
        } else if (e.which === 71) {
            toggleGMenu();
            e.preventDefault();
        }
    });
}

function bootLifeHudDemo(attempt) {
    if (!window.mainHud) {
        if (attempt < 80) {
            setTimeout(function () {
                bootLifeHudDemo(attempt + 1);
            }, 50);
        }
        return;
    }
    initLifeHudDemo();
}

$(function () {
    initLifeHudDemoKeys();
    bootLifeHudDemo(0);
});
