(function () {
    var ROOT_ID = "gun-shop-robbery-hud";

    function ensureHud() {
        var el = document.getElementById(ROOT_ID);
        if (el) return el;

        var host =
            document.getElementById("lifehudCoreHost") ||
            document.getElementById("lifehudGMenuHost") ||
            document.body;

        el = document.createElement("div");
        el.id = ROOT_ID;
        el.innerHTML =
            '<div class="gsr-title">Ограбление</div>' +
            '<div class="gsr-shop" id="gsr-shop"></div>' +
            '<div class="gsr-row">Ящиков: <span id="gsr-crates">0</span></div>' +
            '<div class="gsr-row">Материалы: <span id="gsr-mats">0</span> / <span id="gsr-max">0</span></div>';
        host.appendChild(el);
        return el;
    }

    window.gunShopRobberyHudShow = function (data) {
        try {
            var payload = typeof data === "string" ? JSON.parse(data) : data || {};
            var el = ensureHud();
            var shop = document.getElementById("gsr-shop");
            var crates = document.getElementById("gsr-crates");
            var mats = document.getElementById("gsr-mats");
            var max = document.getElementById("gsr-max");
            if (shop) shop.textContent = payload.shopName || "Ammu-Nation";
            if (crates) crates.textContent = String(payload.remainingCrates ?? 0);
            if (mats) mats.textContent = String(payload.matsLoaded ?? 0);
            if (max) max.textContent = String(payload.maxMats ?? 0);
            el.style.display = "block";
        } catch (e) {
            console.error("gunShopRobberyHudShow", e);
        }
    };

    window.gunShopRobberyHudHide = function () {
        var el = document.getElementById(ROOT_ID);
        if (el) el.style.display = "none";
    };
})();
