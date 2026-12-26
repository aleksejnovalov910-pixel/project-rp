(function () {
    "use strict";

    const block = document.getElementById("dialog-block");
    const content = document.getElementById("dialog-content");
    const header = document.getElementById("dialog-header");
    const area = document.getElementById("dialog-content-area");
    const buttonsArea = document.getElementById("dialog-buttons-area");

    function trigger(name) {
        if (!window.mp || typeof window.mp.trigger !== "function") return;
        window.mp.trigger.apply(window.mp, [name].concat(Array.prototype.slice.call(arguments, 1)));
    }

    function colorize(value) {
        return String(value == null ? "" : value)
            .replace(/{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g, '<font color="#$1">')
            .replace(/{SF}/g, '<font color="#6B7CA4">')
            .replace(/{SC}/g, '<font color="#fff">')
            .replace(/<t>/g, "&#9;");
    }

    function resetClasses() {
        content.classList.remove("buttons-vertical-mode", "dialog-content-left");
        buttonsArea.classList.remove("buttons-vertical-mode");
        area.classList.remove("width-large");
    }

    function show(type, title, body, buttons) {
        type = String(type || "MSG").toUpperCase();
        body = String(body == null ? "" : body).replace(/\t/g, "").trim();

        const vertical = body.indexOf("{V_BTN}") !== -1;
        const left = body.indexOf("{T_LEFT}") !== -1;
        const wide = body.indexOf("{W_L}") !== -1;
        const password = body.indexOf("{T_PASS}") !== -1;
        body = body.replace(/{V_BTN}|{T_LEFT}|{W_L}|{T_PASS}/g, "");

        const labels = String(buttons || "") ? String(buttons).split("\n") : [];
        const colors = type === "LIST"
            ? ["orange"]
            : labels.length >= 4 ? ["green", "purple", "orange"] : ["green", "purple", ""];

        resetClasses();
        header.innerHTML = colorize(title);

        if (type === "LIST") {
            const items = body ? body.split("\n") : [];
            area.innerHTML = '<div id="dialog-list-box">' + items.map((item, index) =>
                `<div class="dialog-list-item dialog-list-item-button" data-id="${index}">${colorize(item)}</div>`
            ).join("") + "</div>";
        } else {
            area.innerHTML = `<div>${colorize(body).replace(/\n/g, "<br>")}` +
                (type === "INPUT"
                    ? `<br><div class="yk-input-block mt-10 w-100"><input id="dialog-input" ` +
                        `${password ? 'type="password"' : ""} class="yk-input"></div>`
                    : "") +
                "</div>";
        }

        buttonsArea.innerHTML = labels.map((label, index) =>
            `<button type="button" class="dialog-btn yk-btn ${colors[index] || ""} s-18 ` +
            `${vertical ? "list-mt-10" : "list-ml-10"}" tabindex="-1" ` +
            `data-id="${index}">${colorize(label)}</button>`
        ).join("");

        if (vertical) {
            content.classList.add("buttons-vertical-mode");
            buttonsArea.classList.add("buttons-vertical-mode");
        }
        if (left) content.classList.add("dialog-content-left");
        if (wide) area.classList.add("width-large");

        area.querySelectorAll(".dialog-list-item-button").forEach((item) => {
            item.addEventListener("click", () => trigger("commercial.list", item.dataset.id));
        });
        buttonsArea.querySelectorAll(".dialog-btn").forEach((button) => {
            button.addEventListener("click", () => {
                const input = document.getElementById("dialog-input");
                trigger("commercial.button", button.dataset.id, input ? input.value : "");
            });
        });

        block.style.display = "inline-block";
        const input = document.getElementById("dialog-input");
        if (input) input.focus();
    }

    function hide() {
        header.innerHTML = "";
        area.innerHTML = "";
        buttonsArea.innerHTML = "";
        resetClasses();
        block.style.display = "none";
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && block.style.display !== "none") trigger("commercial.close");
    });

    window.commercialRent = { show, hide };
    trigger("commercial.ready");
})();
