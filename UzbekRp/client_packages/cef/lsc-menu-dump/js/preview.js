(function () {
    if (window.LSC_MENU_IS_RAGE) return;

    function cloneMock(data) {
        return JSON.parse(JSON.stringify(data));
    }

    function getMock(preset) {
        if (preset === "moto" && typeof LSC_MENU_MOCK_MOTO !== "undefined") {
            return cloneMock(LSC_MENU_MOCK_MOTO);
        }
        return cloneMock(LSC_MENU_MOCK_DATA);
    }

    function openScreen(vue, screen) {
        if (!screen) return;

        if (screen === "color") {
            vue.selectTab(-10);
            vue.selectSub(0);
            return;
        }
        if (screen === "color-type") {
            vue.selectTab(-10);
            vue.selectSub(1);
            return;
        }
        if (screen === "internal") {
            vue.selectMenuTab(0, 11, 0, -1);
            vue.selectTab(11, 0);
            return;
        }
        if (screen === "external") {
            vue.selectMenuTab(1, 0, 0, -1);
            vue.selectTab(0, 1);
            return;
        }
        if (screen === "wheels") {
            vue.selectTab(23);
            return;
        }
        if (screen === "light") {
            vue.selectTab(-30);
            vue.selectSub(0);
            return;
        }
        if (screen === "keys") {
            vue.selectTab(-20);
            vue.selectSub(0);
        }
    }

    function loadPreview(preset, screen) {
        var data = getMock(preset);

        if (typeof lsCustomMenu !== "undefined" && lsCustomMenu.isOpen && lsCustomMenu.isOpen()) {
            lsCustomMenu.close();
        }

        lsCustomMenu.load(data);

        if (!screen) return;

        setTimeout(function () {
            openScreen(lsCustomMenu.vue, screen);
        }, 0);
    }

    function readControls() {
        var presetEl = document.getElementById("lsc-preview-preset");
        var screenEl = document.getElementById("lsc-preview-screen");
        return {
            preset: presetEl ? presetEl.value : "car",
            screen: screenEl ? screenEl.value : ""
        };
    }

    function syncControls(preset, screen) {
        var presetEl = document.getElementById("lsc-preview-preset");
        var screenEl = document.getElementById("lsc-preview-screen");
        if (presetEl) presetEl.value = preset;
        if (screenEl) screenEl.value = screen || "";
    }

    function bindControls() {
        var presetEl = document.getElementById("lsc-preview-preset");
        var screenEl = document.getElementById("lsc-preview-screen");
        var reloadBtn = document.getElementById("lsc-preview-reload");

        function reload() {
            var cfg = readControls();
            var url = new URL(window.location.href);
            url.searchParams.set("preset", cfg.preset);
            if (cfg.screen) url.searchParams.set("screen", cfg.screen);
            else url.searchParams.delete("screen");
            window.history.replaceState(null, "", url.toString());
            loadPreview(cfg.preset, cfg.screen);
        }

        if (presetEl) presetEl.addEventListener("change", reload);
        if (screenEl) screenEl.addEventListener("change", reload);
        if (reloadBtn) reloadBtn.addEventListener("click", reload);
    }

    $(function () {
        var params = new URLSearchParams(window.location.search);
        var preset = params.get("preset") || "car";
        var screen = params.get("screen") || "";

        syncControls(preset, screen);
        bindControls();
        loadPreview(preset, screen);
    });
})();
