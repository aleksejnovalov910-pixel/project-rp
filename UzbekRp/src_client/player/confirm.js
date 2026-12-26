var text = "";

var canback = "";



let isInterface = false;

let offerDialogActive = false;



const LIFEHUD_OFFER_DIALOGS = new Set([
	'BIZ_SELL_TOGOV',
	'CAR_SELL_TOGOV',
	'HOUSE_SELL_TOGOV',
	'TRAINING_CLUB_ACCEPT',
	'FamilyZones',
]);



const cefJson = (value) => JSON.stringify(String(value ?? ""));



function stripDialogHtml(value) {

    return String(value || "")

        .replace(/<br\s*\/?>/gi, "\n")

        .replace(/<[^>]+>/g, "");

}



function showLifeHudOfferDialog(header, body) {

    if (typeof global.lifeHudForceBoot === 'function') {

        global.lifeHudForceBoot(0);

    }



    mp.gui.emmit(

        `(function(){var fn=window.lifeHudShowOfferConfirm||window.showConfirmMenu;if(typeof fn==='function'){fn(${cefJson(header)},${cefJson(body)});}})();`

    );

}



function openOfferDialog(callback, bodyText) {

    canback = callback;

    offerDialogActive = true;

    global.isPopup = false;



    if (typeof global.lifeHudActiveMenu === 'function' && global.lifeHudActiveMenu() === 'business') {

        if (typeof global.closeBizManageMenuUiOnly === 'function') {

            global.closeBizManageMenuUiOnly();

        } else {

            mp.gui.emmit(`window.lifeHud_menuClose && window.lifeHud_menuClose('business')`);

        }

    }



    if (global.menuOpened) {

        global.menuClose();

    }



    const header = callback === 'CAR_SELL_TOGOV'
        ? 'ПРОДАЖА МАШИНЫ'
        : translateText('Предложение');
    showLifeHudOfferDialog(header, stripDialogHtml(bodyText));

}



global.tryAnswerOfferDialog = (accepted) => {

    if (!offerDialogActive || !canback) return false;



    const callbackName = canback;

    offerDialogActive = false;

    canback = '';

    text = '';



    if (typeof global.hideOfferConfirm === 'function') {

        global.hideOfferConfirm();

    }



    mp.events.callRemote('dialogCallback', callbackName, !!accepted);

    return true;

};



global.isOfferDialogActive = () => offerDialogActive;



global.openDialog = () => {

    if (LIFEHUD_OFFER_DIALOGS.has(canback)) {

        openOfferDialog(canback, text);

        return;

    }



    const popupData = JSON.stringify({

        title: translateText("Подтверждение"),

        text: String(text || "")

    });



    global.isPopup = true;

    global.menuOpen(true);

    isInterface = true;



    mp.gui.emmit(`window.router.setPopUp("PopupConfirm", ${popupData});`);



    if (typeof global.lifeHudActiveMenu === 'function' && global.lifeHudActiveMenu() === 'business') {

        if (typeof global.closeBizManageMenuUiOnly === 'function') {

            global.closeBizManageMenuUiOnly();

        } else {

            mp.gui.emmit(`window.lifeHud_menuClose && window.lifeHud_menuClose('business')`);

        }

    }



    mp.gui.cursor.visible = true;

    mp.gui.cursor.show(true, true);

    if (typeof global.ensureCefMouseInput === 'function') {

        global.ensureCefMouseInput();

    }

}



global.closeDialog = () => {

    if (offerDialogActive) {

        offerDialogActive = false;

        canback = '';

        text = '';

        if (typeof global.hideOfferConfirm === 'function') {

            global.hideOfferConfirm();

        }

        return;

    }



    mp.gui.emmit('window.router.setPopUp()');

    mp.gui.emmit('window.hideConfirmMenu && window.hideConfirmMenu();');

    global.isPopup = false;

    if (isInterface)

        global.menuClose();

    else if (isOpenPopupList)

        mp.events.callRemote('popup.list.callback', null);



    isInterface = false;

    isOpenPopupList = false;

}



gm.events.add('openDialog', (cback, ctext) => {

    canback = cback;

    text = ctext;

    global.openDialog();

})



gm.events.add('client:OnDialogCallback', (state) => {

    if (offerDialogActive) {

        global.tryAnswerOfferDialog(!!state);

        return;

    }



    if (canback == 'tuningbuy') mp.events.call('client.custom.sbuy', state);

    else mp.events.callRemote('dialogCallback', canback, state);

    global.closeDialog();

})



//



let deathPopupWatchId = null;



const ensureDeathPopupVisible = () => {

    if (!global.isDeathPopup) return;

    mp.gui.emmit('window.router.ensureDeathPopup && window.router.ensureDeathPopup()');

    mp.gui.cursor.visible = true;

    mp.gui.cursor.show(true, true);

    global.isPopup = true;

};



const startDeathPopupWatch = () => {

    if (deathPopupWatchId) return;

    deathPopupWatchId = setInterval(ensureDeathPopupVisible, 400);

};



const stopDeathPopupWatch = () => {

    if (!deathPopupWatchId) return;

    clearInterval(deathPopupWatchId);

    deathPopupWatchId = null;

};



gm.events.add('openHospitalDialog', (killer = '', timer = 180) => {

    const deathTimer = Number(timer) > 0 ? Number(timer) : 180;

    const payload = JSON.stringify({

        killer: String(killer || ''),

        timer: deathTimer,

    });

    mp.gui.emmit(`window.__lifeHudDeathActive=true;window.router.setPopUp("PopupDeath", ${payload});`);

    mp.gui.cursor.visible = true;

    mp.gui.cursor.show(true, true);

    isInterface = false;

    global.isDeathPopup = true;

    global.isPopup = true;

    if (!global.menuOpened) {

        global.menuOpen(true);

        isInterface = true;

    }

    startDeathPopupWatch();

    gm.discord('Без сознания');

})



gm.events.add('client:OnHospitalDialogCallback', (state) => {

    mp.events.callRemote('server:OnHospitalDialogCallback', Number(state));

    if (Number(state) === 3) {

        stopDeathPopupWatch();

        mp.gui.emmit('window.__lifeHudDeathActive=false;window.router.closeDeathPopup && window.router.closeDeathPopup()');

        global.isDeathPopup = false;

        global.isPopup = false;

        if (isInterface) global.menuClose();

        isInterface = false;

        mp.gui.cursor.visible = false;

    }

})



gm.events.add('client:closeDeathMenu', () => {

    stopDeathPopupWatch();

    mp.gui.emmit('window.__lifeHudDeathActive=false;window.router.closeDeathPopup && window.router.closeDeathPopup()');

    global.isDeathPopup = false;

    global.isPopup = false;

    mp.gui.cursor.visible = false;

})





//list



let isOpenPopupList = false;



gm.events.add('popup.list.open', (header, list) => {

    const popupData = JSON.stringify({
        title: String(header || ""),
        elements: String(list || "[]")
    });

    isOpenPopupList = true;

    global.isPopup = true;

    global.menuOpen(true);

    isInterface = true;

    mp.gui.emmit(`window.router.setPopUp("PopupSelect", ${popupData});`);


})



gm.events.add('popup.list.selected', (listItem) => {

    global.closeDialog ();

    mp.events.callRemote('popup.list.callback', listItem);

})

