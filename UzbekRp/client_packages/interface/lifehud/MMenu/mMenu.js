function createMMenu(data) {
    $("#mMenuBlock").html("");
    $("#mMenuBlock").css("top", "50%").css("left", "50%").css("transform", "translateX(-50%) translateY(-50%)");
    if (data.toPlayer != null && data.toPlayer[0] != 0 && data.toPlayer[1] != 0) {
        var offsetX = window.mp && window.mp.localTestBrowser ? 85 : 60;
        var offsetY = window.mp && window.mp.localTestBrowser ? -130 : -180;
        $("#mMenuBlock").css("top", 100 * data.toPlayer[1] + "%").css("left", 100 * data.toPlayer[0] + "%").css("transform", "translateX(" + offsetX + "px) translateY(" + offsetY + "px)");
    }
    let index = 0;
    for (const label of data.items.map(item => item[0])) {
        const itemIndex = index;
        const itemNode = $(`<div class="mMenu-item-block yk-text s-17">${label}</div>`);
        itemNode.click(() => {
            if (window.mp && window.mp.localTestBrowser && typeof window.lifeHudMMenuClick === "function") {
                window.lifeHudMMenuClick(itemIndex);
                return;
            }
            rpc.triggerClient("client_mMenu_click", itemIndex);
        });
        $("#mMenuBlock").append(itemNode);
        index++;
    }
}

rpc.on("client_browser_mMenu_open", function(data) {
    createMMenu(data);
});

rpc.on("client_browser_mMenu_hide", function() {
    $("#mMenuBlock").html("");
});
