const cefJson = (value) => JSON.stringify(String(value ?? ""));

function formatDialogText(raw) {
    let text = String(raw || "");
    text = text
        .replace(/{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g, '<font color="#$1">')
        .replace(/{SF}/g, '<font color="#6B7CA4">')
        .replace(/{SC}/g, '<font color="#fff">')
        .replace(/<t>/g, "&#9;")
        .replace(/\t/g, "")
        .trim();

    let btnVerticalMode = false;
    let textAlignLeft = false;
    let widthLarge = false;

    if (text.indexOf("{V_BTN}") !== -1) {
        text = text.replace("{V_BTN}", "");
        btnVerticalMode = true;
    }
    if (text.indexOf("{T_LEFT}") !== -1) {
        text = text.replace("{T_LEFT}", "");
        textAlignLeft = true;
    }
    if (text.indexOf("{W_L}") !== -1) {
        text = text.replace("{W_L}", "");
        widthLarge = true;
    }

    let passwordInput = false;
    if (text.indexOf("{T_PASS}") !== -1) {
        text = text.replace("{T_PASS}", "");
        passwordInput = true;
    }

    return { text, btnVerticalMode, textAlignLeft, widthLarge, passwordInput };
}

function buildDialogPayload(type, header, rawText, rawButtons) {
    const formatted = formatDialogText(rawText);
    const buttonLines = String(rawButtons || "").length ? String(rawButtons).split("\n") : [];
    let buttonColors = [];

    let contentHtml = "";
    if (type !== "LIST") {
        contentHtml = `<div>${formatted.text.replace(/\n/g, "<br>")}</div>`;
        buttonColors = buttonLines.length >= 4 ? ["green", "purple", "orange"] : ["green", "purple", ""];
    } else {
        const listItems = formatted.text.length ? formatted.text.split("\n") : [];
        contentHtml = '<div id="dialog-list-box">';
        for (let i = 0; i < listItems.length; i++) {
            contentHtml += `<div class="dialog-list-item dialog-list-item-button" id="${i}">${listItems[i]}</div>`;
        }
        contentHtml += "</div>";
        buttonColors = ["orange"];
    }

    if (type === "INPUT") {
        const inputType = formatted.passwordInput ? "password" : "text";
        const placeholder = formatted.passwordInput ? "" : "Введите цену";
        contentHtml = `<div>${formatted.text.replace(/\n/g, "<br>")}<br><div class="yk-input-block mt-10 w-100"><input id="dialog-input" type="${inputType}" class="yk-input" autocomplete="off" placeholder="${placeholder}"></div></div>`;
        buttonColors = buttonLines.length >= 4 ? ["green", "purple", "orange"] : ["green", "purple", ""];
    }

    let buttonsHtml = "";
    for (let i = 0; i < buttonLines.length; i++) {
        const color = buttonColors[i] || "";
        const verticalClass = formatted.btnVerticalMode ? "list-mt-10" : "list-ml-10";
        buttonsHtml += `<button class="dialog-btn yk-btn ${color} s-18 ${verticalClass}" tabindex="-1" id="${i}">${buttonLines[i]}</button>`;
    }

    return {
        contentHtml,
        buttonsHtml,
        options: {
            btnVerticalMode: formatted.btnVerticalMode,
            textAlignLeft: formatted.textAlignLeft,
            widthLarge: formatted.widthLarge,
        },
    };
}

function emitShowDialog(type, header, payload, attempt) {
    mp.gui.emmit(
        `(function(){` +
        `var a=${attempt || 0};` +
        `if(typeof showDialog!=='function'){` +
        `if(a<12){setTimeout(function(){` +
        `if(typeof mp!=='undefined'&&mp.trigger){mp.trigger('__lifeHudRetryDialog',${cefJson(type)},${cefJson(header)},${cefJson(payload.contentHtml)},${cefJson(payload.buttonsHtml)},${JSON.stringify(payload.options)},a+1);}` +
        `},120);}` +
        `return;` +
        `}` +
        `showDialog(${cefJson(type)},${cefJson(header)},${cefJson(payload.contentHtml)},${cefJson(payload.buttonsHtml)},${JSON.stringify(payload.options)});` +
        `})();`
    );
}

function openPlayerDialog(type, header, text, buttons) {
    if (typeof global.lifeHudForceBoot === "function") {
        global.lifeHudForceBoot(0);
    }

    const payload = buildDialogPayload(type, header, text, buttons);
    emitShowDialog(type, header, payload, 0);

    if (typeof global.menuOpen === "function") {
        global.menuOpen();
    }
    mp.gui.cursor.show(true, true);
}

gm.events.add("__lifeHudRetryDialog", (type, header, contentHtml, buttonsHtml, optionsJson, attempt) => {
    let options = {};
    try {
        options = typeof optionsJson === "string" ? JSON.parse(optionsJson) : (optionsJson || {});
    } catch (e) {
        options = {};
    }
    emitShowDialog(
        type,
        header,
        { contentHtml, buttonsHtml, options },
        Number(attempt) || 0
    );
});

function closePlayerDialog() {
    mp.gui.emmit(`window.hideDialog&&window.hideDialog();`);
    if (typeof global.menuClose === "function") {
        global.menuClose();
    }
    mp.gui.cursor.show(false, false);
}

gm.events.add("client_dialog_show", (type, header, text, buttons) => {
    openPlayerDialog(type, header, text, buttons);
});

gm.events.add("client_dialog_hide", () => {
    closePlayerDialog();
});

gm.events.add("_dialog_clickButton", (buttonId, inputValue) => {
    if (global.isFullScreenBrowserOpen && global.isFullScreenBrowserOpen()) return;
    mp.events.callRemote("server_dialog_clickButton", parseInt(buttonId, 10) || 0, String(inputValue || ""));
});

gm.events.add("_dialog_clickListItem", (itemId) => {
    if (global.isFullScreenBrowserOpen && global.isFullScreenBrowserOpen()) return;
    mp.events.callRemote("server_dialog_clickListItem", parseInt(itemId, 10) || 0);
});
