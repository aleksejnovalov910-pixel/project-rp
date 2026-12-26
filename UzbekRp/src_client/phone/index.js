require("./phoneEmit.js");

/***
 * Blacklist - [Number - int...]
 *
 */

/***
 * Messages - {}
 *      [Number - int] - {}
 *          Time - DateTime
 *          Type - Tynyint
 *          Text - Text
 *          Data - Text
 */

global.phoneData = { }

require("./gps/index.js");
require("./taxi/index.js");
require("./mechanic/index.js");
require("./message.js");
require("./call.js");
require("./gallery");
require("./weather");
require("./news");
require("./property/index");
require("./recents");
require("./cars");
require("./job/index");
require("./settings");
require("./forbes");
require("./notify");
require("./auction");

require('./camera/index');
require("./phoneAnim");
require("./tinder");

const
    clientName = "client.phone.",
    rpcName = "rpc.phone.",
    serverName = "server.phone.";


global.phoneSound = (id, name, volume = 0.25, loop = false) => {
    mp.events.call("sounds.playAmbient", "cloud/sound/iphone/" + name, {
        id: id,
        volume: volume,
        loop: loop
    });
}

global.isPhoneOpen = false;
gm.events.add(clientName + "finger", (direction) => {
    mp.game.mobile.moveFinger(direction);
})


global.binderFunctions.openPlayerMenu = () => {
    if (typeof global.hasPortBox === 'function' && global.hasPortBox()) return;
    if (global.disableKeys) return;
    if (global.isPhoneOpen) {
        if (phoneOpenAntiFlood > Date.now()) return;
        mp.events.call(clientName + 'close');
        return;
    }
    mp.events.call(clientName + 'open');
};

global.binderFunctions.closeSmartphone = () => {
    if (!global.isPhoneOpen) return;
    try {
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute('typeof ___closeSmarphone === "function" && ___closeSmarphone()');
        }
    } catch (e) {}
    setTimeout(() => {
        if (global.isPhoneOpen) {
            mp.events.call(clientName + 'close');
        }
    }, 120);
};

function smartphoneExecuteFromPhone(code) {
    try {
        if (typeof global.smartphoneBrowserExecute === 'function') {
            global.smartphoneBrowserExecute(code);
        }
    } catch (e) {}
}

let inFocus = false;
function applyPhoneInputFocus(toggled) {
    if (!global.isPhoneOpen) return;
    inFocus = !!toggled;
    global.isFocusInput = inFocus;
    global.menuOpen(!inFocus); // true = walk/run with phone; false = typing
    if (typeof global.syncPhoneBrowserKeyboard === 'function') {
        global.syncPhoneBrowserKeyboard();
    }
}
gm.events.add(clientName + "inputFocus", applyPhoneInputFocus);
mp.events.add(clientName + "inputFocus", applyPhoneInputFocus);

/* Backspace closes phone only when not typing (keyboard is with the game) */
try {
    mp.keys.bind(global.Keys.VK_BACK, false, () => {
        if (!global.isPhoneOpen || inFocus || global.isFocusInput || global.chatActive) return;
        mp.events.call(clientName + 'close');
    });
} catch (e) {}

let phoneOpenAntiFlood = 0;

gm.events.add(clientName + "open", () => {
    if (!global.loggedin || global.chatActive || global.editing || global.cuffed || global.isDeath == true || global.isDemorgan == true || global.attachedtotrunk || phoneOpenAntiFlood > Date.now() || global.phoneCameraOpen) return;
    if (typeof global.hasPortBox === 'function' && global.hasPortBox()) return;
    // Don't block reopen just because a text field left inFocus stuck
    if (inFocus && global.isPhoneOpen) {
        inFocus = false;
        global.isFocusInput = false;
    }

    /* Ghost open: flag says open but CEF UI is gone — clear and reopen */
    if (global.isPhoneOpen) {
        const uiOpen = typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen();
        if (uiOpen) {
            mp.events.call(clientName + "close");
            return;
        }
        inFocus = false;
        global.isFocusInput = false;
        global.isPhoneOpen = false;
        global.isSmartphoneOpen = false;
        try { global.menuClose(); } catch (e) {}
    }

    if (global.lifeHudInventoryOpen && typeof global.closeLifeHudInventory === 'function') {
        global.closeLifeHudInventory();
    }
    /* Ghost menuOpened after phone/RP close blocks reopen — clear if no real UI owns it */
    if (global.menuOpened && !global.isGameBrowserOpen && !global.isPlayerMenuOpen
        && !global.lifeHudMMenuOpen && !global.lifeHudFractionMenuOpen) {
        try { global.menuClose(); } catch (e) {}
    }
    if (global.menuCheck()) return;

    phoneOpenAntiFlood = Date.now() + 400;
    mp.events.callRemote(serverName + "open");

    const opened = typeof global.openPhoneBrowser === 'function' && global.openPhoneBrowser();
    if (!opened) return;

    global.isPhoneOpen = true;
    global.isSmartphoneOpen = true;
    inFocus = false;
    global.isFocusInput = false;
    if (typeof global.syncPhoneBrowserKeyboard === 'function') {
        global.syncPhoneBrowserKeyboard();
    }
    mp.events.call('client.phone.onOpen');
});

gm.events.add(clientName + "close", () => {
    if (!global.isPhoneOpen)
        return;

    phoneOpenAntiFlood = Date.now() + 400;

    inFocus = false;
    global.isFocusInput = false;
    global.isPhoneOpen = false;
    global.isSmartphoneOpen = false;
    if (typeof global.syncSmartphoneHudState === 'function') {
        global.syncSmartphoneHudState(false);
    }
    if (typeof global.closePhoneBrowser === 'function') {
        global.closePhoneBrowser();
    }
    mp.gui.emmit(`window.hudStore.isHudNewPhone (false)`);
    mp.events.callRemote(serverName + "close");
    global.menuClose();

    setTimeout(() => {
        if (global.isPhoneOpen) return;
        if (typeof global.isPhoneBrowserOpen === 'function' && global.isPhoneBrowserOpen()) return;
        if (typeof global.cefPrepareForMenu === 'function') {
            global.cefPrepareForMenu();
        }
    }, 100);

    try {
        mp.game.invoke('0x3BC861DF703E5097');
    } catch (e) {}
});

/***
 * contacts - {}
 *      [Number - int]: Name - String (50)
 *
 */

const defaultContacts = {
    112: {
        Name: translateText("Полиция"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/police.jpg",
        IsSystem: true
    },
    911: {
        Name: translateText("Больница"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/ems.jpg",
        IsSystem: true
    },
    333: {
        Name: translateText("Механик"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/mech.jpg",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },
    228: {
        Name: translateText("Такси"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/taxi.jpg",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    101: {
        Name: "UzbekRP",
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/ra.jpg",
        IsSystem: true,
        DefaultMessage: translateText("Привет! :cowboy_hat_face: Сюда ты можешь отправить найденный бонус-код или промо-код и сразу получить свои бонусы. Просто пришли его в ответном сообщении! :gift: :gift: :gift:")
    },

    4386: {
        Name: translateText("Банк"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/bank.jpg",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    99999999: {
        Name: translateText("Информатор"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/inform.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    99999998: {
        Name: translateText("Склад"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/sklad.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    99999997: {
        Name: translateText("Аукцион"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/auc.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    995105: {
        Name: "Weazel News",
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/news.png",
        IsSystem: true,
        IsNotShow: false,
        NoSend: false
    },

    99999995: {
        Name: translateText("Арендатор"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/rent.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    99999994: {
        Name: translateText("Палатка"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/tent.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    99999993: {
        Name: translateText("Подсказки"),
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/help.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },

    99999992: {
        Name: "Tinder",
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/tinder.png",
        IsSystem: true,
        IsNotShow: true,
        NoSend: true
    },
    99999991: {
        Name: "Прямой эфир",
        Avatar: "https://cdn-ra3.ragemp.su/cloud/img/iphone/efir.png",
        IsSystem: true,
        IsNotShow: false,
        NoSend: false
    },
}


phoneData.contacts = defaultContacts;

gm.events.add(clientName + "initContacts", (json) => {
    phoneData.contacts = defaultContacts;

    json = JSON.parse(json);
    for (let key in json) {
        phoneData.contacts [key] = {
            Name: json [key][0],
            Avatar: json [key][1]
        };
    }
});

phoneData.blackList = [];
gm.events.add(clientName + "initBalckList", (json) => {
    phoneData.blackList = JSON.parse(json);
});

//********************* Functions

global.getContact = (number) => {
    let rContactData = {
        Name: number.toString(),
        Number: number,
        IsBlackList: phoneData.blackList.includes (number),
        Avatar: null,
        IsAdded: false
    }

    const contactData = phoneData.contacts [number];
    if (typeof contactData === "object") {
        rContactData = {
            ...rContactData,
            ...contactData,
        }

        rContactData.IsAdded = true;
    }

    return rContactData;
}

const getContacts = () => {
    let contactsData = []
    Object.keys (phoneData.contacts).forEach((number) => {
        contactsData.push({
            ...getContact (number),
            Number: number
        });
    });

    let rContactsData = [];
    contactsData.forEach((data) => {
        const letterName = data.Name[0].toUpperCase();
        const index = rContactsData.findIndex(ld => ld.Name === letterName);

        if (index === -1) {
            const letterData = {
                Name: letterName,
                List: []
            };

            letterData.List.push(data)

            rContactsData.push(letterData);
        } else {

            rContactsData[index].List.push(data);
        }

    });

    return rContactsData;
}
//

gm.events.add(clientName + "addContact", (number, name, avatar) => {
    if (typeof phoneData.contacts [number] !== "object") {
        phoneData.contacts [number] = {
            Name: name,
            Avatar: avatar
        }
        mp.events.callRemote(serverName + "addContact", number, name, avatar);
    }
});

gm.events.add(clientName + "updateContact", (number, name, avatar) => {
    if (typeof phoneData.contacts [number] === "object") {
        phoneData.contacts [number] = {
            Name: name,
            Avatar: avatar
        };
        mp.events.callRemote(serverName + "updateContact", number, name, avatar);
    }
});

gm.events.add(clientName + "dellContact", (number) => {
    if (typeof phoneData.contacts [number] === "object") {
        delete phoneData.contacts [number];
        mp.events.callRemote(serverName + "dellContact", number);
    }
});

rpc.register(rpcName + "getContacts", () => {
    return JSON.stringify (getContacts ());
});

rpc.register(rpcName + "getContact", (number) => {
    return JSON.stringify (getContact (number));
});

//

rpc.register(rpcName + "addBlackList", (number) => {;
    const index = phoneData.blackList.findIndex(n => n === number);
    if (index === -1) {
        phoneData.blackList.push(number);
        mp.events.callRemote(serverName + "addBlackList", number);
        return true;
    }
    return false;
});

rpc.register(rpcName + "dellBlackList", (number) => {
    const index = phoneData.blackList.findIndex(n => n === number);
    if (index !== -1) {
        phoneData.blackList.splice(index, 1);
        mp.events.callRemote(serverName + "dellBlackList", number);
        return true;
    }
    return false;
});

rpc.register(rpcName + "dellContact", (number) => {
    if (typeof phoneData.contacts [number] === "object") {
        delete phoneData.contacts [number];
        mp.events.callRemote(serverName + "dellContact", number);
        return true;
    }
    return false;
});

//




//Messages
