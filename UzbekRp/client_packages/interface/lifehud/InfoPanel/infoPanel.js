function __lifeHudInfoPanelQuery(id) {
    const host = document.getElementById("lifehudCoreHost");
    if (host) {
        const scoped = host.querySelector("#" + id);
        if (scoped) return scoped;
    }
    return document.getElementById(id);
}

var __lifeHudZoneGapPx = 16;
var __lifeHudDefaultPanelLeft = 0.19;
var __lifeHudDefaultBottomPct = 0.022;

function __lifeHudScreenSize() {
    return {
        w: window.innerWidth || document.documentElement.clientWidth || 1920,
        h: window.innerHeight || document.documentElement.clientHeight || 1080,
    };
}

function __lifeHudNormalizeAnchor(panelLeft, bottomPct) {
    var edge = Number(panelLeft);
    var bottom = Number(bottomPct);
    if (!Number.isFinite(edge) || edge <= 0) edge = __lifeHudDefaultPanelLeft;
    if (!Number.isFinite(bottom) || bottom <= 0) bottom = __lifeHudDefaultBottomPct;
    return { panelLeft: edge, bottomPct: bottom };
}

function __lifeHudResetPlacetimeAnchor(placetime) {
    if (!placetime) return;

    placetime.style.position = "fixed";
    placetime.style.left = "0";
    placetime.style.bottom = "0";
    placetime.style.width = "0";
    placetime.style.height = "0";
    placetime.style.overflow = "visible";
    placetime.style.pointerEvents = "none";
    placetime.style.zIndex = "12";
}

function __lifeHudApplyBottomPanelLayout(bottomPanel, panelLeft, bottomPct) {
    if (!bottomPanel) return;

    var normalized = __lifeHudNormalizeAnchor(panelLeft, bottomPct);
    var screen = __lifeHudScreenSize();
    var leftPx = Math.round(normalized.panelLeft * screen.w) + __lifeHudZoneGapPx;
    var bottomPx = Math.round(normalized.bottomPct * screen.h) + 1;

    if (!Number.isFinite(leftPx) || leftPx < 0) {
        leftPx = Math.round(__lifeHudDefaultPanelLeft * screen.w) + __lifeHudZoneGapPx;
    }
    if (!Number.isFinite(bottomPx) || bottomPx < 0) {
        bottomPx = Math.round(__lifeHudDefaultBottomPct * screen.h) + 1;
    }

    bottomPanel.style.position = "fixed";
    bottomPanel.style.left = leftPx + "px";
    bottomPanel.style.right = "auto";
    bottomPanel.style.bottom = bottomPx + "px";
    bottomPanel.style.top = "auto";
    bottomPanel.style.zIndex = "13";
    bottomPanel.style.display = "flex";
    bottomPanel.style.flexDirection = "column";
    bottomPanel.style.alignItems = "flex-start";
    bottomPanel.style.visibility = "visible";
    bottomPanel.style.opacity = "1";
    bottomPanel.style.transform = "none";
}

function __lifeHudEnsureZoneStack(bottomPanel, statusPanel, zonePanel) {
    if (!bottomPanel || !zonePanel) return null;

    var bottomRow = bottomPanel.querySelector(".lifehud-zone-bottom-row");
    if (!bottomRow) {
        bottomRow = document.createElement("div");
        bottomRow.className = "lifehud-zone-bottom-row";
        bottomPanel.appendChild(bottomRow);
    }

    if (statusPanel && statusPanel.parentElement !== bottomPanel) {
        bottomPanel.insertBefore(statusPanel, bottomRow);
        statusPanel.style.position = "relative";
        statusPanel.style.left = "auto";
        statusPanel.style.bottom = "auto";
        statusPanel.style.top = "auto";
        statusPanel.style.right = "auto";
        statusPanel.style.height = "auto";
        statusPanel.style.width = "auto";
        statusPanel.style.maxWidth = "100%";
        statusPanel.style.display = "flex";
        statusPanel.style.alignItems = "flex-end";
        statusPanel.style.flexWrap = "wrap";
        statusPanel.style.justifyContent = "flex-start";
        statusPanel.style.marginBottom = "8px";
        statusPanel.style.transform = "translateY(-2px)";
    }

    if (zonePanel.parentElement !== bottomRow) {
        bottomRow.insertBefore(zonePanel, bottomRow.firstChild);
    }

    var ammoPanel = bottomPanel.querySelector(".lifehud-ammo-panel");
    if (ammoPanel && ammoPanel.parentElement !== bottomRow) {
        bottomRow.appendChild(ammoPanel);
    }

    return bottomRow;
}

function __lifeHudShowPlacetimePanel() {
    const placetime = __lifeHudInfoPanelQuery("lifehudPlacetime") || document.querySelector("#lifehudCoreHost .hudevo__placetime");
    const bottomPanel = __lifeHudInfoPanelQuery("bottomInfoPanel");
    const zonePanel = __lifeHudInfoPanelQuery("playerCurrentZonePanel");

    if (placetime) {
        __lifeHudResetPlacetimeAnchor(placetime);
        placetime.style.display = "block";
        placetime.style.visibility = "visible";
        placetime.style.opacity = "1";
    }
    if (bottomPanel) {
        bottomPanel.style.display = "flex";
        bottomPanel.style.visibility = "visible";
        bottomPanel.style.opacity = "1";
    }
    if (zonePanel) {
        zonePanel.style.display = "flex";
        zonePanel.style.visibility = "visible";
        zonePanel.style.opacity = "1";
    }
}

function UI_infoPanel_setMinimapData(a, b, c, d) {
    const panelLeft = Number(b) > Number(a) ? Number(b) : Number(a);
    const bottomPct = Number(d) || 0;
    const topPct = Number(c) || 0;
    const leftPct = Number(a) || 0;

    window.__lifeHudLayoutState = { bottomPct, panelLeft, topPct, leftPct };

    const bottomPanel = __lifeHudInfoPanelQuery("bottomInfoPanel");
    const zonePanel = __lifeHudInfoPanelQuery("playerCurrentZonePanel");
    const statusPanel = __lifeHudInfoPanelQuery("playerIcoStatusPanel");

    __lifeHudEnsureZoneStack(bottomPanel, statusPanel, zonePanel);
    __lifeHudApplyBottomPanelLayout(bottomPanel, panelLeft, bottomPct);
    __lifeHudShowPlacetimePanel();

    const minimapPanel = __lifeHudInfoPanelQuery("minimapInfoPanel");
    if (minimapPanel) {
        minimapPanel.style.display = "none";
        minimapPanel.style.visibility = "hidden";
    }
}

function __lifeHudApplyLayoutFromAnchor() {
    if (!window.__lifeHudMinimapAnchor) return false;
    if (typeof window.lifeHudApplyMinimapLayout !== "function") return false;

    var anchor = window.__lifeHudMinimapAnchor;
    window.lifeHudApplyMinimapLayout(
        anchor.leftX,
        anchor.rightX || anchor.leftX,
        anchor.bottomY,
        anchor.topY,
        anchor.width || 0
    );
    return true;
}

function __lifeHudApplyDefaultLayout() {
    var anchor = window.__lifeHudMinimapAnchor;
    var panelLeft = anchor && anchor.rightX ? anchor.rightX : __lifeHudDefaultPanelLeft;
    var bottomPct = anchor && anchor.bottomY ? anchor.bottomY : __lifeHudDefaultBottomPct;
    var leftPct = anchor && anchor.leftX ? anchor.leftX : 0;
    UI_infoPanel_setMinimapData(leftPct, panelLeft, 0, bottomPct);
}

window.__lifeHudShowPlacetimePanel = __lifeHudShowPlacetimePanel;

function __lifeHudInitMinimapPanelLayout() {
    if (!__lifeHudInfoPanelQuery("bottomInfoPanel")) return;

    if (__lifeHudApplyLayoutFromAnchor()) return;

    if (window.__lifeHudLayoutState) {
        var s = window.__lifeHudLayoutState;
        if (s.panelLeft > 0 || s.bottomPct > 0) {
            UI_infoPanel_setMinimapData(s.leftPct || 0, s.panelLeft, s.topPct || 0, s.bottomPct);
            return;
        }
    }

    __lifeHudApplyDefaultLayout();
}

window.__lifeHudInitMinimapPanelLayout = __lifeHudInitMinimapPanelLayout;
window.UI_infoPanel_setMinimapData = UI_infoPanel_setMinimapData;

window.lifeHudReapplyMinimapLayout = function () {
    __lifeHudInitMinimapPanelLayout();
};

var __lifeHudResizeTimer = null;
window.addEventListener("resize", function () {
    clearTimeout(__lifeHudResizeTimer);
    __lifeHudResizeTimer = setTimeout(function () {
        if (typeof window.lifeHudReapplyMinimapLayout === "function") {
            window.lifeHudReapplyMinimapLayout();
        }
    }, 100);
});

function __lifeHudTryInitLayout() {
    if (!__lifeHudInfoPanelQuery("bottomInfoPanel")) return;
    __lifeHudInitMinimapPanelLayout();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", __lifeHudTryInitLayout);
} else {
    __lifeHudTryInitLayout();
}

Number.prototype.formatCurrency = function (a, b, d, e) {
    var c = "\\d(?=(\\d{" + (b || 3) + "})+" + (0 < a ? "\\D" : "$") + ")",
        f = this.toFixed(Math.max(0, ~~a));
    return (e ? f.replace(".", e) : f).replace(new RegExp(c, "g"), "$&" + (d || ","));
};

const __infoPanelStatusAlias = {
    drug: "drugs",
    drugs: "drugs"
};
const __infoPanelStatusTimerMap = {};

function __infoPanelFormatTimer(a) {
    return "" + Math.max(0, Math.floor(a));
}

function __infoPanelGetTimerNode(a) {
    const b = __lifeHudInfoPanelQuery("statusIco_" + a);
    if (!b) return null;
    let c = document.getElementById("statusIcoTimer_" + a);
    if (!c) {
        c = document.createElement("div");
        c.id = "statusIcoTimer_" + a;
        c.className = "playerico-status-timer";
        b.appendChild(c);
    }
    return c;
}

function __infoPanelStopTimer(a) {
    const b = __infoPanelStatusTimerMap[a];
    b && (clearInterval(b), delete __infoPanelStatusTimerMap[a]);
    const c = document.getElementById("statusIcoTimer_" + a);
    c && (c.style.display = "none", c.innerText = "");
}

function __infoPanelStartTimer(a, b) {
    let c = parseInt(b, 10);
    if (!Number.isFinite(c) || c <= 0) return __infoPanelStopTimer(a);
    const d = __infoPanelGetTimerNode(a);
    if (!d) return;
    __infoPanelStopTimer(a);
    d.style.display = "block";
    d.innerText = __infoPanelFormatTimer(c);
    __infoPanelStatusTimerMap[a] = setInterval(function () {
        c -= 1;
        if (c <= 0) return __infoPanelStopTimer(a);
        d.innerText = __infoPanelFormatTimer(c);
    }, 1000);
}

function UI_infoPanel_toggleStatusIco(a, b, c) {
    const d = (a || "").toString().toLowerCase();
    const e = __infoPanelStatusAlias[d] || d;
    const block = __lifeHudInfoPanelQuery("statusIco_" + e);
    if (!block) return;
    block.style.display = b ? "block" : "none";
    if (b && c != null && Number.isFinite(Number(c)) && Number(c) > 0) {
        __infoPanelStartTimer(e, c);
    } else if (!b) {
        __infoPanelStopTimer(e);
    }
}

window.UI_infoPanel_toggleStatusIco = UI_infoPanel_toggleStatusIco;

function __infoPanelBindEffectTimers() {
    if (window.__infoPanelEffectTimersBound) return;
    window.__infoPanelEffectTimersBound = true;
    if (!window.hudStore) window.hudStore = {};

    function bindEffectTimer(key, icoName) {
        const prev = window.hudStore[key];
        window.hudStore[key] = function (value) {
            if (typeof prev === "function") prev(value);
            const sec = Math.max(0, Math.floor(Number(value) || 0));
            UI_infoPanel_toggleStatusIco(icoName, sec > 0, sec);
        };
    }

    bindEffectTimer("spankTime", "drugs");
    bindEffectTimer("analgesicTime", "drugs");
    bindEffectTimer("alcoTime", "alco");
}

function UI_infoPanel_setNeedsPercent(icoName, percent) {
    const name = (__infoPanelStatusAlias[icoName] || icoName || "").toString().toLowerCase();
    if (!name) return;

    const pct = Math.max(0, Math.min(100, Math.floor(Number(percent) || 0)));
    const block = __lifeHudInfoPanelQuery("statusIco_" + name);
    if (!block) return;

    if ((name === "food" || name === "mood") && pct > 24) {
        block.style.display = "none";
        __infoPanelStopTimer(name);
        return;
    }

    block.style.display = "block";
    __infoPanelStopTimer(name);

    const node = __infoPanelGetTimerNode(name);
    if (!node) return;

    node.className = "playerico-status-timer playerico-status-needs";
    node.style.display = "block";
    node.innerText = pct + "%";
}

function __infoPanelBindNeedsPercent() {
    if (window.__infoPanelNeedsBound) return;
    window.__infoPanelNeedsBound = true;
    if (!window.hudStore) window.hudStore = {};

    function bindNeeds(key, icoName) {
        const prev = window.hudStore[key];
        window.hudStore[key] = function (value) {
            if (typeof prev === "function") prev(value);
            UI_infoPanel_setNeedsPercent(icoName, value);
        };
    }

    bindNeeds("satietyPercent", "food");
    bindNeeds("thirstPercent", "mood");
}

__infoPanelBindEffectTimers();
__infoPanelBindNeedsPercent();

function __lifeHudBindZoneStore() {
    if (window.__lifeHudZoneStoreBound) return;
    window.__lifeHudZoneStoreBound = true;
    if (!window.hudStore) window.hudStore = {};

    const prevStreet = window.hudStore.street;
    window.hudStore.street = function (value) {
        if (typeof prevStreet === 'function') prevStreet(value);
        window.__lifeHudCachedStreet = String(value || '');
        if (typeof mainHud !== 'undefined') {
            mainHud.playerPositionStreenName = window.__lifeHudCachedStreet;
        }
    };

    const prevArea = window.hudStore.area;
    window.hudStore.area = function (value) {
        if (typeof prevArea === 'function') prevArea(value);
        window.__lifeHudCachedArea = String(value || '');
        if (typeof mainHud !== 'undefined') {
            mainHud.playerPositionZoneName = window.__lifeHudCachedArea;
        }
    };

    if (window.__lifeHudCachedStreet && typeof mainHud !== 'undefined') {
        mainHud.playerPositionStreenName = window.__lifeHudCachedStreet;
    }
    if (window.__lifeHudCachedArea && typeof mainHud !== 'undefined') {
        mainHud.playerPositionZoneName = window.__lifeHudCachedArea;
    }
}

function __lifeHudTryBindZoneStore() {
    if (typeof mainHud === 'undefined') return;
    __lifeHudBindZoneStore();
}

__lifeHudTryBindZoneStore();
setInterval(__lifeHudTryBindZoneStore, 1000);

function __lifeHudApplyDateTime(dateTime) {
    if (typeof mainHud === 'undefined') return;

    let raw = dateTime;
    if (typeof raw === 'string') {
        try {
            raw = JSON.parse(raw);
        } catch (e) {}
    }

    const d = raw instanceof Date ? raw : new Date(raw);
    if (isNaN(d.getTime())) return;

    mainHud.serverHour = d.getHours();
    mainHud.serverMin = d.getMinutes();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    mainHud.serverDate = `${day}.${month}`;
}

window.__lifeHudApplyDateTime = __lifeHudApplyDateTime;

function __lifeHudBindTimeStore() {
    if (window.__lifeHudTimeStoreBound) return;
    window.__lifeHudTimeStoreBound = true;

    if (!window.hudStore) window.hudStore = {};
    if (!window.serverStore) window.serverStore = {};

    const prevSetHour = window.hudStore.setHour;
    window.hudStore.setHour = function (value) {
        if (typeof prevSetHour === 'function') prevSetHour(value);
        if (typeof mainHud === 'undefined') return;
        mainHud.serverHour = Number(value) || 0;
    };

    const prevDateTime = window.serverStore.serverDateTime;
    window.serverStore.serverDateTime = function (dateTime) {
        if (typeof prevDateTime === 'function') prevDateTime(dateTime);
        __lifeHudApplyDateTime(dateTime);
    };
}

function __lifeHudTryBindTimeStore() {
    if (typeof mainHud === 'undefined') return;
    __lifeHudBindTimeStore();
}

__lifeHudTryBindTimeStore();
setInterval(__lifeHudTryBindTimeStore, 1000);

if (typeof rpc !== "undefined" && typeof rpc.on === "function") {
    rpc.on("__infoPanel_toggleStatusIco", function (a) {
        UI_infoPanel_toggleStatusIco(a[0], a[1], a[2]);
    });
}
