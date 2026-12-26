rpc.on("client_browser_notifyHelp_show",function(a){
    var key = (a && a.key) || 'E';
    var text = a && a.text;
    var shopOpen = document.body.classList.contains('shop-clothes-open')
        || document.body.classList.contains('shop-tatto-open')
        || document.body.classList.contains('barbershop-open')
        || document.body.classList.contains('shop-247-open')
        || document.body.classList.contains('shop-weapon-open')
        || window.__lifeHudForceHide === true;
    if (!text || shopOpen) {
        $("#notifyHelpBlock").hide();
        return;
    }
    $("#notifyHelpKey").text(key);
    $("#notifyHelpText").text(text);
    $("#notifyHelpBlock").show();
}),rpc.on("client_browser_notifyHelp_hide",function(){$("#notifyHelpBlock").hide()});