(function () {

    var DIALOG_BLOCK_ID = "lifehud-player-dialog-block";
    var DIALOG_CONTENT_ID = "lifehud-player-dialog-content";
    var DIALOG_HEADER_ID = "lifehud-player-dialog-header";
    var DIALOG_AREA_ID = "lifehud-player-dialog-content-area";
    var DIALOG_BUTTONS_ID = "lifehud-player-dialog-buttons-area";

    function getDialogMountHost() {
        return (
            document.getElementById("lifehudInventoryPopupHost") ||
            document.getElementById("lifehudGMenuHost") ||
            document.getElementById("lifehudCoreHost") ||
            document.body
        );
    }

    function setDialogHostActive(active) {
        if (active) {
            document.body.classList.add("lifehud-inv-popup-active");
        } else {
            document.body.classList.remove("lifehud-inv-popup-active");
        }
    }

    function ensureDialogShell() {
        var host = getDialogMountHost();
        var block = document.getElementById(DIALOG_BLOCK_ID);

        if (block) {
            if (block.parentNode !== host) {
                host.appendChild(block);
            }
            return;
        }

        var wrapper = document.createElement("div");
        wrapper.id = DIALOG_BLOCK_ID;
        wrapper.style.display = "none";
        wrapper.innerHTML =
            '<div id="' + DIALOG_CONTENT_ID + '">' +
            '<div id="' + DIALOG_HEADER_ID + '"></div>' +
            '<div id="' + DIALOG_AREA_ID + '" class="yk-scroll"></div>' +
            '<div id="' + DIALOG_BUTTONS_ID + '"></div>' +
            '</div>';
        host.appendChild(wrapper);
    }

    function bindDialogHandlers() {
        var buttons = document.querySelectorAll("#" + DIALOG_BUTTONS_ID + " .dialog-btn");
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].onclick = function (ev) {
                var inputEl = document.getElementById("dialog-input");
                var value = inputEl ? inputEl.value : "";
                if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                    mp.trigger("_dialog_clickButton", ev.currentTarget.id, value);
                }
            };
        }

        var listItems = document.querySelectorAll("#" + DIALOG_AREA_ID + " .dialog-list-item-button");
        for (var j = 0; j < listItems.length; j++) {
            listItems[j].onclick = function (ev) {
                if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
                    mp.trigger("_dialog_clickListItem", ev.currentTarget.id);
                }
            };
        }
    }

    window.showDialog = function showDialog(type, header, contentHtml, buttonsHtml, options) {
        ensureDialogShell();
        options = options || {};

        var block = document.getElementById(DIALOG_BLOCK_ID);
        var headerEl = document.getElementById(DIALOG_HEADER_ID);
        var areaEl = document.getElementById(DIALOG_AREA_ID);
        var buttonsEl = document.getElementById(DIALOG_BUTTONS_ID);
        var contentEl = document.getElementById(DIALOG_CONTENT_ID);

        if (!block || !headerEl || !areaEl || !buttonsEl || !contentEl) return;

        headerEl.innerHTML = header || "";
        areaEl.innerHTML = contentHtml || "";
        buttonsEl.innerHTML = buttonsHtml || "";

        contentEl.classList.remove("buttons-vertical-mode", "dialog-content-left");
        buttonsEl.classList.remove("buttons-vertical-mode");
        areaEl.classList.remove("width-large");

        if (options.btnVerticalMode) {
            contentEl.classList.add("buttons-vertical-mode");
            buttonsEl.classList.add("buttons-vertical-mode");
        }
        if (options.textAlignLeft) {
            contentEl.classList.add("dialog-content-left");
        }
        if (options.widthLarge) {
            areaEl.classList.add("width-large");
        }

        block.style.display = "block";
        setDialogHostActive(true);
        bindDialogHandlers();

        if (type === "INPUT") {
            setTimeout(function () {
                var input = document.getElementById("dialog-input");
                if (input) input.focus();
            }, 100);
        }
    };

    window.hideDialog = function hideDialog() {
        var block = document.getElementById(DIALOG_BLOCK_ID);
        if (!block) return;

        document.getElementById(DIALOG_HEADER_ID).innerHTML = "";
        document.getElementById(DIALOG_AREA_ID).innerHTML = "";
        document.getElementById(DIALOG_BUTTONS_ID).innerHTML = "";
        document.getElementById(DIALOG_AREA_ID).classList.remove("width-large");
        document.getElementById(DIALOG_CONTENT_ID).classList.remove("buttons-vertical-mode", "dialog-content-left");
        document.getElementById(DIALOG_BUTTONS_ID).classList.remove("buttons-vertical-mode");
        block.style.display = "none";
        setDialogHostActive(false);
    };

    ensureDialogShell();

})();
