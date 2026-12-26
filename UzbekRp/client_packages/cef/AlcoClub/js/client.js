// Buy bridge for AlcoClub CEF → server. Open/close owns src_client/player/clubmenu.js.

function parseClubShopArgs(clubId, paymentType, productIndex) {
    if (Array.isArray(clubId) && clubId.length >= 3) {
        return {
            clubId: parseInt(clubId[0], 10) || 0,
            paymentType: parseInt(clubId[1], 10) || 0,
            productIndex: parseInt(clubId[2], 10) || 0,
        };
    }
    return {
        clubId: parseInt(clubId, 10) || 0,
        paymentType: parseInt(paymentType, 10) || 0,
        productIndex: parseInt(productIndex, 10) || 0,
    };
}

function sendClubShopBuy(clubId, paymentType, productIndex) {
    const args = parseClubShopArgs(clubId, paymentType, productIndex);
    // clubs have up to 5 drinks (indices 0..4)
    if (args.productIndex < 0 || args.productIndex > 9) return;
    if (args.clubId <= 0) return;

    mp.events.callRemote(
        "server_clubShop_buy",
        args.clubId,
        args.paymentType,
        args.productIndex
    );
}

mp.events.add("__client_clubShop_buy", sendClubShopBuy);
mp.events.add("client::clubShopBuy", sendClubShopBuy);
mp.events.add("clubShopBuy", sendClubShopBuy);
