function getConfirmMenuRoot() {
    return document.querySelector("#lifehudCoreHost #confirmMenuBlockWrapper")
        || document.getElementById("confirmMenuBlockWrapper");
}

function lifeHudT(s) {
    if (s == null || s === "") return s;
    const map = window.__lifeHudI18n;
    if (map && Object.prototype.hasOwnProperty.call(map, s)) return map[s];
    return s;
}

function decodeOfferText(value) {
    if (value == null || value === "") return value;
    var s = String(value);
    if (s.indexOf("%") === -1) return s;
    try {
        return decodeURIComponent(s.replace(/\+/g, " "));
    } catch (e) {
        try {
            return unescape(s);
        } catch (e2) {
            return s;
        }
    }
}

function showConfirmMenu(header, text) {
    var wrapper = getConfirmMenuRoot();
    if (!wrapper) {
        window.__pendingLifeHudOffer = [header, text];
        return;
    }

    var body = lifeHudT(decodeOfferText(text));
    var fontSize = 17;
    if (body.length > 70) {
        fontSize = 14;
    }
    if (body.length > 100) {
        fontSize = 12;
    }
    var lines = body.split("\n");
    var html = "";
    for (var i = 0; i < lines.length; i++) {
        if (lines[i].length > 0 && lines[i] !== "\r") {
            html += "<div>" + lifeHudT(lines[i]) + "</div>";
        }
    }

    var headerEl = wrapper.querySelector("#confirmMenuHeader");
    var textEl = wrapper.querySelector("#confirmMenuText");
    if (headerEl) headerEl.textContent = lifeHudT(decodeOfferText(header));
    if (textEl) textEl.style.fontSize = fontSize + "px";
    if (textEl) textEl.innerHTML = html;

    wrapper.style.display = "flex";
    wrapper.style.visibility = "visible";
    wrapper.style.zIndex = "200001";
}

function hideConfirmMenu() {
    var wrapper = getConfirmMenuRoot();
    if (wrapper) wrapper.style.display = "none";
    window.__pendingLifeHudOffer = null;
}

function lifeHudShowOfferConfirm(header, text) {
    showConfirmMenu(header, text);
}

function flushPendingLifeHudOffer() {
    if (!window.__pendingLifeHudOffer) return;
    var pending = window.__pendingLifeHudOffer;
    window.__pendingLifeHudOffer = null;
    showConfirmMenu(pending[0], pending[1]);
}

window.showConfirmMenu = showConfirmMenu;
window.hideConfirmMenu = hideConfirmMenu;
window.lifeHudShowOfferConfirm = lifeHudShowOfferConfirm;
window.__lifeHudFlushPendingOffer = flushPendingLifeHudOffer;
