if (typeof window.mp === "undefined") {
    window.mp = { trigger: function () {} };
}

document.addEventListener("DOMContentLoaded", function () {
    var box = document.getElementById("dialog-list-box");
    var block = document.getElementById("dialog-block");
    var cancel = document.querySelector(".dialog-btn");

    function renderItems(items) {
        box.innerHTML = "";
        (items || []).forEach(function (item) {
            var el = document.createElement("div");
            el.className = "dialog-list-item dialog-list-item-button";
            el.dataset.fractionId = String(item.id);
            el.textContent = item.label;
            box.appendChild(el);
        });
        if (block) block.style.display = "inline-block";
    }

    if (window.__orgsItems) renderItems(window.__orgsItems);

    cancel.addEventListener("click", function () {
        if (block) block.style.display = "none";
        mp.trigger("__client_orgs_cancel");
    });

    box.addEventListener("click", function (e) {
        var target = e.target.closest(".dialog-list-item-button");
        if (!target) return;
        var fractionId = parseInt(target.dataset.fractionId, 10);
        mp.trigger("__client_orgs_select", fractionId);
        if (block) block.style.display = "none";
    });

    window.__orgsRender = renderItems;
});
