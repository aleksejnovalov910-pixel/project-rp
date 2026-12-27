(function () {
    const BATTLE_PASS = null;

    function createBaseState() {
        return {currentTab:-1,playerData:null,extraData:null,achievements:[],achievementCount:0,achievementComplete:0,gifts:[],bonusPointShop:[{id:"CHANGEFACE",name:"\u0421\u043C\u0435\u043D\u0430 \u0432\u043D\u0435\u0448\u043D\u043E\u0441\u0442\u0438",ico:"face",price:15},{id:"VIP7",name:"VIP 7 \u0434\u043D\u0435\u0439",ico:"vip",price:65},{id:"VIPGOLD7",name:"Gold VIP 7 \u0434\u043D\u0435\u0439",ico:"vip",price:135},{id:"MONEY1",name:"10.000$",ico:"money_1",price:30},{id:"MONEY2",name:"100.000$",ico:"money_2",price:280},{id:"MONEY3",name:"500.000$",ico:"money_3",price:1300},{id:"VEH_caddy",name:"Caddy",ico:"caddy",price:400},{id:"VEH_btype",name:"Btype",ico:"btype",price:700},{id:"VEH_btype3",name:"Btype 3",ico:"btype3",price:800},{id:"VEH_btype2",name:"Btype 2",ico:"btype2",price:1200},{id:"VEH_ztype",name:"Ztype",ico:"ztype",price:1500}].sort((e,t)=>e.price-t.price),bonusPointShopCurrentImage:1+Math.floor(2*Math.random()),selectedBonusShopItem:null,selectedBonusShopItemIndex:-1,bonusPointInfo:!1,bonusPointFormVK:"",bonusPointFormDS:"",bonusPointFormSubIndex:0,shopTab:0,shopItem:[{code:"CHANGE_NAME",name:"\u0421\u043C\u0435\u043D\u0430 \u0438\u043C\u0435\u043D\u0438 \u043F\u0435\u0440\u0441\u043E\u043D\u0430\u0436\u0430",price:30,desc:"\u041F\u043E\u043A\u0443\u043F\u043A\u0430 \u0434\u0430\u0451\u0442 \u043A\u0443\u043F\u043E\u043D(\u0421\u041D) \u0432 \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u044C. \u0418\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0435\u0433\u043E \u0434\u043B\u044F \u0441\u043C\u0435\u043D\u044B \u0438\u043C\u0435\u043D\u0438."},{code:"CHANGE_FACE",name:"\u0421\u043C\u0435\u043D\u0430 \u0432\u043D\u0435\u0448\u043D\u043E\u0441\u0442\u0438",price:150,desc:"\u041F\u043E\u043A\u0443\u043F\u043A\u0430 \u0434\u0430\u0451\u0442 \u043A\u0443\u043F\u043E\u043D(\u0421\u0412) \u0432 \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u044C. \u0418\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0443 \u0445\u0438\u0440\u0443\u0440\u0433\u0430 \u0432 \u0431\u043E\u043B\u044C\u043D\u0438\u0446\u0435."},{code:"CHANGE_AGE",name:"\u0421\u043C\u0435\u043D\u0430 \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u0430",price:10,desc:"\u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u043F\u043E\u043C\u0435\u043D\u044F\u0442\u044C \u0432\u043E\u0437\u0440\u0430\u0441\u0442 \u0441\u0432\u043E\u0435\u043C\u0443 \u043F\u0435\u0440\u0441\u043E\u043D\u0430\u0436\u0443"},{code:"DELETE_WARN",name:"\u0421\u043D\u044F\u0442\u044C \u0432\u0430\u0440\u043D",price:350,desc:"\u0421\u043D\u0438\u043C\u0430\u0435\u0442 \u043F\u0440\u0435\u0434\u0443\u043F\u0440\u0435\u0436\u0434\u0435\u043D\u0438\u0435 \u0441 \u0432\u0430\u0448\u0435\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430, \u0438 \u0432\u044B \u0441\u043D\u043E\u0432\u0430 \u0441\u043C\u043E\u0436\u0435\u0442\u0435 \u0432\u0441\u0442\u0443\u043F\u0430\u0442\u044C \u0432\u043E \u0444\u0440\u0430\u043A\u0446\u0438\u044E"},{code:"DELETE_DRUGADIC",name:"\u0423\u0431\u0440\u0430\u0442\u044C \u043D\u0430\u0440\u043A\u043E\u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u0441\u0442\u044C",price:100,desc:"\u0421\u043D\u0438\u043C\u0430\u0435\u0442 \u0432\u0441\u0435 \u043F\u043E\u0431\u043E\u0447\u043D\u044B\u0435 \u044D\u0444\u0444\u0435\u043A\u0442\u044B \u043F\u0440\u0438\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043A\u043E\u0441\u044F\u043A\u043E\u0432 \u0438\u043B\u0438 SPANK"},{code:"BUY_MILITARYCARD",name:"\u0412\u043E\u0435\u043D\u043D\u044B\u0439 \u0431\u0438\u043B\u0435\u0442",price:1e3,desc:"\u0412\u044B \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442\u0435 \u0432\u043E\u0435\u043D\u043D\u044B\u0439 \u0431\u0438\u043B\u0435\u0442, \u043D\u0435 \u0441\u043B\u0443\u0436\u0430 \u0432 \u0430\u0440\u043C\u0438\u0438"},{code:"BUY_FAMREP_1",name:"1000 \u0440\u0435\u043F\u0443\u0442\u0430\u0446\u0438\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438",price:1500,desc:"\u041F\u043E\u0441\u043B\u0435 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0431\u0443\u0434\u0435\u0442 \u0443\u0432\u0435\u043B\u0438\u0447\u0435\u043D\u0430 \u0440\u0435\u043F\u0443\u0442\u0430\u0446\u0438\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438, \u0432 \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u0412\u044B \u0441\u043E\u0441\u0442\u043E\u0438\u0442\u0435. \u0415\u0441\u043B\u0438 \u0412\u044B \u043D\u0435 \u044F\u0432\u043B\u044F\u0435\u0442\u0435\u0441\u044C \u043B\u0438\u0434\u0435\u0440\u043E\u043C \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438, \u0442\u043E \u043D\u0435 \u0441\u043C\u043E\u0436\u0435\u0442\u0435 \u0440\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0430\u0442\u044C\u0441\u044F \u044D\u0442\u043E\u0439 \u0440\u0435\u043F\u0443\u0442\u0430\u0446\u0438\u0435\u0439."},{code:"BUY_FAMREP_2",name:"5000 \u0440\u0435\u043F\u0443\u0442\u0430\u0446\u0438\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438",price:5e3,desc:"\u041F\u043E\u0441\u043B\u0435 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0431\u0443\u0434\u0435\u0442 \u0443\u0432\u0435\u043B\u0438\u0447\u0435\u043D\u0430 \u0440\u0435\u043F\u0443\u0442\u0430\u0446\u0438\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438, \u0432 \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u0412\u044B \u0441\u043E\u0441\u0442\u043E\u0438\u0442\u0435. \u0415\u0441\u043B\u0438 \u0412\u044B \u043D\u0435 \u044F\u0432\u043B\u044F\u0435\u0442\u0435\u0441\u044C \u043B\u0438\u0434\u0435\u0440\u043E\u043C \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438, \u0442\u043E \u043D\u0435 \u0441\u043C\u043E\u0436\u0435\u0442\u0435 \u0440\u0430\u0441\u043F\u043E\u0440\u044F\u0436\u0430\u0442\u044C\u0441\u044F \u044D\u0442\u043E\u0439 \u0440\u0435\u043F\u0443\u0442\u0430\u0446\u0438\u0435\u0439."},{code:"FS2_BELL1",name:"1000 \u041A\u043E\u043B\u043E\u043A\u043E\u043B\u044C\u0447\u0438\u043A\u043E\u0432",price:1e3,desc:"\u0412\u0430\u043B\u044E\u0442\u0430 \u0434\u043B\u044F \u0438\u0432\u0435\u043D\u0442\u0430 \"\u041E\u0431\u0440\u0430\u0442\u043D\u043E \u0432 \u0448\u043A\u043E\u043B\u0443 2021\", \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u0435\u0451 \u043C\u043E\u0436\u043D\u043E \u0443 \u0448\u043A\u043E\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u0438\u0440\u0435\u043A\u0442\u043E\u0440\u0430 \u0432 \u0437\u043E\u043D\u0435 \u0438\u0432\u0435\u043D\u0442\u0430."},{code:"FS2_BELL2",name:"2800 \u041A\u043E\u043B\u043E\u043A\u043E\u043B\u044C\u0447\u0438\u043A\u043E\u0432",price:2500,desc:"\u0412\u0430\u043B\u044E\u0442\u0430 \u0434\u043B\u044F \u0438\u0432\u0435\u043D\u0442\u0430 \"\u041E\u0431\u0440\u0430\u0442\u043D\u043E \u0432 \u0448\u043A\u043E\u043B\u0443 2021\", \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u0435\u0451 \u043C\u043E\u0436\u043D\u043E \u0443 \u0448\u043A\u043E\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u0438\u0440\u0435\u043A\u0442\u043E\u0440\u0430 \u0432 \u0437\u043E\u043D\u0435 \u0438\u0432\u0435\u043D\u0442\u0430."},{code:"FS2_BELL3",name:"6000 \u041A\u043E\u043B\u043E\u043A\u043E\u043B\u044C\u0447\u0438\u043A\u043E\u0432",price:5e3,desc:"\u0412\u0430\u043B\u044E\u0442\u0430 \u0434\u043B\u044F \u0438\u0432\u0435\u043D\u0442\u0430 \"\u041E\u0431\u0440\u0430\u0442\u043D\u043E \u0432 \u0448\u043A\u043E\u043B\u0443 2021\", \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u0435\u0451 \u043C\u043E\u0436\u043D\u043E \u0443 \u0448\u043A\u043E\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u0438\u0440\u0435\u043A\u0442\u043E\u0440\u0430 \u0432 \u0437\u043E\u043D\u0435 \u0438\u0432\u0435\u043D\u0442\u0430."}],shopItemForBuy:null,donateFormConvert:0,donateFormPay:1e3,waitDonate:!1,currentHelpTabIndex:0,helpTabSelectStart:!1,currentSetting:{enableHelpBox:!0,enableQuestBox:!0,enableTimerBox:!0,enableNametags:!0,enableTargetMenuRender:!0,enableLocalName:!1,enableCenterInventory:!1,disableScreenEffect:!1,enableHitmarker:!0,enable3dSound:!0,maxVolume3dSound:100,disableVoice:!1,showUI:!0,chatHeight:0,chatLineHeight:0,chatFontSize:0,chatShadow:!0,chatTimestamp:!1,enableCompass:!1,enableSpeedometer:!1,speedometerColor:{rgba:{r:255,g:255,b:255,a:1}},speedometerBackgroundColor:{rgba:{r:255,g:255,b:255,a:1}}},mutedPlayerList:"",binderData:[],binderSelectKey:-1,binderShift:!1,binderCtrl:!1,binderAlt:!1,currentSettingTab:0,settingPromoForm:"",settingReticleTypeList:[],settingReticleCurrent:null,settingReticleTypeSave:"",settingReticleCode:"",waitGift:!1,reportMessages:[],reportMessageForm:"",reportFindAns:[],currentQuestSelectIndex:-1,currentQuestSelect:null,mediaLotteryCount:0,waitMediaLottery:!1,battlePass:null,battlePassData:null,battlePassCase:null,battlePassCasePrizeList:[],battlePassCasePrizeIco:"",battlePassCaseRandomPrizeList:null,battlePassCasePrize:null,battlePassCaseSpinStart:!1,battlePassCaseSpinEnd:!1,battlePassSelectedLevelPrice:-1,battlePassSpinTime:1500,battlePassTestClickCounter:0,battlePassWait:!1,minTimer:null};
    }

    function toNumber(value, fallback) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function formatCash(value) {
        return new Intl.NumberFormat("ru-RU").format(Number(value) || 0);
    }

    function formatMinToTime(total) {
        const minutes = Math.max(0, Number(total) || 0);
        const pad = function (value) {
            return String(value).padStart(2, "0");
        };

        return pad(Math.floor(minutes / 60)) + ":" + pad(minutes % 60);
    }

    function formatPaydayMinutes(total) {
        return Math.max(0, Math.floor(Number(total) || 0));
    }

    function componentColorToHex(value) {
        const rgba = value && value.rgba ? value.rgba : { r: 255, g: 255, b: 255 };
        const toHex = function (channel) {
            return clamp(Math.round(toNumber(channel, 255)), 0, 255).toString(16).padStart(2, "0");
        };

        return "#" + toHex(rgba.r) + toHex(rgba.g) + toHex(rgba.b);
    }

    function hexToRgba(value, alpha) {
        const hex = String(value || "#ffffff").replace("#", "");
        const expanded = hex.length === 3
            ? hex.split("").map(function (part) { return part + part; }).join("")
            : hex.padEnd(6, "f").slice(0, 6);

        return {
            r: parseInt(expanded.slice(0, 2), 16),
            g: parseInt(expanded.slice(2, 4), 16),
            b: parseInt(expanded.slice(4, 6), 16),
            a: clamp(toNumber(alpha, 1), 0, 1)
        };
    }

    function encodeReticleState(payload) {
        try {
            return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
        } catch (error) {
            return "";
        }
    }

    function decodeReticleState(value) {
        try {
            return JSON.parse(decodeURIComponent(escape(atob(String(value || "")))));
        } catch (error) {
            return null;
        }
    }

    // Override preview sample builders with ASCII-safe unicode escapes so
    // Windows PowerShell does not mangle Cyrillic when this extractor runs.
    function createSampleAchievements() {
        return [
            { name: "\u041f\u0435\u0440\u0432\u044b\u0439 \u0443\u0440\u043e\u0432\u0435\u043d\u044c", desc: "\u041f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u043f\u0435\u0440\u0432\u044b\u0439 \u0443\u0440\u043e\u0432\u0435\u043d\u044c \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430.", progress: 1, need: 1 },
            { name: "\u041a\u043e\u043b\u043b\u0435\u043a\u0446\u0438\u043e\u043d\u0435\u0440", desc: "\u041a\u0443\u043f\u0438\u0442\u044c \u043b\u044e\u0431\u043e\u0435 \u0442\u0440\u0430\u043d\u0441\u043f\u043e\u0440\u0442\u043d\u043e\u0435 \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u043e.", progress: 0, need: 1 },
            { name: "\u0422\u0440\u0443\u0434\u044f\u0433\u0430", desc: "\u0417\u0430\u0440\u0430\u0431\u043e\u0442\u0430\u0442\u044c 100 000$.", progress: 52000, need: 100000 },
            { name: "\u041d\u043e\u0432\u043e\u0441\u0451\u043b", desc: "\u041f\u0440\u0438\u043e\u0431\u0440\u0435\u0441\u0442\u0438 \u0436\u0438\u043b\u044c\u0451 \u0432 \u0448\u0442\u0430\u0442\u0435.", progress: 0, need: 1 },
            { name: "\u0421\u0432\u043e\u0439 \u0447\u0435\u043b\u043e\u0432\u0435\u043a", desc: "\u0412\u0441\u0442\u0443\u043f\u0438\u0442\u044c \u0432 \u043e\u0440\u0433\u0430\u043d\u0438\u0437\u0430\u0446\u0438\u044e.", progress: 1, need: 1 },
            { name: "\u041e\u043f\u044b\u0442\u043d\u044b\u0439", desc: "\u041e\u0442\u044b\u0433\u0440\u0430\u0442\u044c 120 \u043c\u0438\u043d\u0443\u0442 \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435.", progress: 45, need: 120 },
            { name: "\u0420\u044b\u0431\u0430\u043a", desc: "\u041f\u043e\u0439\u043c\u0430\u0442\u044c 10 \u0440\u044b\u0431.", progress: 3, need: 10 },
            { name: "\u041f\u043e\u043a\u0443\u043f\u0430\u0442\u0435\u043b\u044c", desc: "\u041f\u043e\u0442\u0440\u0430\u0442\u0438\u0442\u044c 100 Bonus Points.", progress: 60, need: 100 }
        ];
    }

    function createSampleGifts() {
        return [
            { id: 1, name: "\u0421\u0442\u0430\u0440\u0442\u043e\u0432\u044b\u0439 \u043f\u043e\u0434\u0430\u0440\u043e\u043a", desc: "50 000$ \u0438 \u043f\u043e\u043b\u0435\u0437\u043d\u044b\u0439 \u043f\u0440\u0435\u0434\u043c\u0435\u0442." },
            { id: 2, name: "\u041f\u0440\u0430\u0437\u0434\u043d\u0438\u0447\u043d\u0430\u044f \u043a\u043e\u0440\u043e\u0431\u043a\u0430", desc: "\u041a\u043e\u0441\u043c\u0435\u0442\u0438\u0447\u0435\u0441\u043a\u0430\u044f \u043d\u0430\u0433\u0440\u0430\u0434\u0430 \u0434\u043b\u044f \u043f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440\u0430." }
        ];
    }

    function createSampleQuestList() {
        return [
            {
                uid: "quest_preview_1",
                name: "\u041c\u0430\u0440\u0448\u0440\u0443\u0442 \u0434\u043e\u0441\u0442\u0430\u0432\u043a\u0438",
                desc: "\u0412\u044b\u043f\u043e\u043b\u043d\u0438\u0442\u0435 \u0441\u0442\u0430\u0440\u0442\u043e\u0432\u043e\u0435 \u0437\u0430\u0434\u0430\u043d\u0438\u0435 \u043f\u043e \u0434\u043e\u0441\u0442\u0430\u0432\u043a\u0435.",
                cancel: true,
                part: {
                    name: "\u0414\u043e\u0431\u0435\u0440\u0438\u0442\u0435\u0441\u044c \u0434\u043e \u0442\u043e\u0447\u043a\u0438",
                    desc: "\u0414\u043e\u0435\u0434\u044c\u0442\u0435 \u0434\u043e \u043e\u0442\u043c\u0435\u0447\u0435\u043d\u043d\u043e\u0439 \u0442\u043e\u0447\u043a\u0438 \u043d\u0430 \u043a\u0430\u0440\u0442\u0435.",
                    progress: 2,
                    needProgress: 5,
                    position: { x: 111.03, y: -1070.07, z: 0 }
                }
            },
            {
                uid: "quest_preview_2",
                name: "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0441 \u043d\u0430\u0441\u0442\u0430\u0432\u043d\u0438\u043a\u043e\u043c",
                desc: "\u041f\u043e\u0433\u043e\u0432\u043e\u0440\u0438\u0442\u0435 \u0441 \u043d\u0430\u0441\u0442\u0430\u0432\u043d\u0438\u043a\u043e\u043c \u0438 \u0438\u0437\u0443\u0447\u0438\u0442\u0435 \u043e\u0441\u043d\u043e\u0432\u044b.",
                cancel: false,
                part: null
            }
        ];
    }

    function createSampleBinderData() {
        return [
            { action: "INVENTORY_OPEN", desc: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0438\u043d\u0432\u0435\u043d\u0442\u0430\u0440\u044c", keyName: "I" },
            { action: "MENULIST_OPEN", desc: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u043c\u0435\u043d\u044e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430", keyName: "M" },
            { action: "ANIM_OPEN", desc: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u043c\u0435\u043d\u044e \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u0439", keyName: "B" },
            { action: "ANIM_STOP", desc: "\u041e\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044e", keyName: "X" },
            { action: "WEAPON_SLOT_0", desc: "\u0421\u043b\u043e\u0442 \u043e\u0440\u0443\u0436\u0438\u044f 1", keyName: "1" },
            { action: "WEAPON_SLOT_1", desc: "\u0421\u043b\u043e\u0442 \u043e\u0440\u0443\u0436\u0438\u044f 2", keyName: "2" },
            { action: "WEAPON_SLOT_2", desc: "\u0421\u043b\u043e\u0442 \u043e\u0440\u0443\u0436\u0438\u044f 3", keyName: "3" },
            { action: "WEAPON_REMOVE", desc: "\u0423\u0431\u0440\u0430\u0442\u044c \u043e\u0440\u0443\u0436\u0438\u0435", keyName: "4" },
            { action: "WEAPON_RELOAD", desc: "\u041f\u0435\u0440\u0435\u0437\u0430\u0440\u044f\u0434\u0438\u0442\u044c \u043e\u0440\u0443\u0436\u0438\u0435", keyName: "R" },
            { action: "VEHICLE_ENGINE", desc: "\u0417\u0430\u043f\u0443\u0441\u0442\u0438\u0442\u044c \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043b\u044c", keyName: "K" },
            { action: "VEHICLE_LOCK", desc: "\u0417\u0430\u043a\u0440\u044b\u0442\u044c \u0438\u043b\u0438 \u043e\u0442\u043a\u0440\u044b\u0442\u044c \u0442\u0440\u0430\u043d\u0441\u043f\u043e\u0440\u0442", keyName: "L" },
            { action: "VEHICLE_MAXSPEED", desc: "\u041e\u0433\u0440\u0430\u043d\u0438\u0447\u0438\u0442\u0435\u043b\u044c \u0441\u043a\u043e\u0440\u043e\u0441\u0442\u0438", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "VEHICLE_AUTOPILOT", desc: "\u0410\u0432\u0442\u043e\u043f\u0438\u043b\u043e\u0442", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "VEHICLE_SEATBELT", desc: "\u0420\u0435\u043c\u0435\u043d\u044c \u0431\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e\u0441\u0442\u0438", keyName: "G" },
            { action: "VEHICLE_IND0", desc: "\u0410\u0432\u0430\u0440\u0438\u0439\u043d\u044b\u0435 \u043e\u0433\u043d\u0438", keyName: "H" },
            { action: "VEHICLE_IND1", desc: "\u041b\u0435\u0432\u044b\u0439 \u043f\u043e\u0432\u043e\u0440\u043e\u0442\u043d\u0438\u043a", keyName: "Q" },
            { action: "VEHICLE_IND2", desc: "\u041f\u0440\u0430\u0432\u044b\u0439 \u043f\u043e\u0432\u043e\u0440\u043e\u0442\u043d\u0438\u043a", keyName: "E" },
            { action: "VOICE_CHAT_TOGGLE", desc: "\u041f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0433\u043e\u043b\u043e\u0441\u043e\u0432\u043e\u0439 \u0447\u0430\u0442", keyName: "CapsLock" },
            { action: "VOICE_CHAT_RELOAD", desc: "\u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u0433\u043e\u043b\u043e\u0441\u043e\u0432\u043e\u0439 \u0447\u0430\u0442", keyName: "F11" },
            { action: "RADIO_CHAT_OPEN", desc: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0440\u0430\u0434\u0438\u043e-\u0447\u0430\u0442", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "RADIO_CHAT_TOGGLE", desc: "\u041f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0440\u0430\u0434\u0438\u043e-\u0447\u0430\u0442", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "SMARTPHONE_OPEN", desc: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0441\u043c\u0430\u0440\u0442\u0444\u043e\u043d", keyName: "UpArrow" },
            { action: "SMARTPHONE_CLOSE", desc: "\u0417\u0430\u043a\u0440\u044b\u0442\u044c \u0441\u043c\u0430\u0440\u0442\u0444\u043e\u043d", keyName: "Backspace" },
            { action: "TARGET_PLAYER", desc: "\u041c\u0435\u043d\u044e \u0432\u0437\u0430\u0438\u043c\u043e\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044f \u0441 \u0438\u0433\u0440\u043e\u043a\u043e\u043c", keyName: "G" },
            { action: "TARGET_VEH", desc: "\u041c\u0435\u043d\u044e \u0432\u0437\u0430\u0438\u043c\u043e\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044f \u0441 \u0442\u0440\u0430\u043d\u0441\u043f\u043e\u0440\u0442\u043e\u043c", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "TARGET_FAST1", desc: "\u0411\u044b\u0441\u0442\u0440\u043e\u0435 \u0432\u0437\u0430\u0438\u043c\u043e\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 1", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "TARGET_FAST2", desc: "\u0411\u044b\u0441\u0442\u0440\u043e\u0435 \u0432\u0437\u0430\u0438\u043c\u043e\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 2", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "FINGERPOINTER", desc: "\u0423\u043a\u0430\u0437\u0430\u0442\u044c \u043f\u0430\u043b\u044c\u0446\u0435\u043c", keyName: "B" },
            { action: "TOGGLE_CROUCH", desc: "\u041f\u0440\u0438\u0441\u0435\u0441\u0442\u044c", keyName: "LeftCtrl" },
            { action: "TOGGLE_WHISTLE", desc: "\u0421\u0432\u0438\u0441\u0442", keyName: "Z" },
            { action: "HELPMENU_OPEN", desc: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u043c\u0435\u043d\u044e \u043f\u043e\u043c\u043e\u0449\u0438", keyName: "F10" },
            { action: "MAIN_CURSOR", desc: "\u041e\u0441\u043d\u043e\u0432\u043d\u043e\u0439 \u043a\u0443\u0440\u0441\u043e\u0440", keyName: "LeftAlt" },
            { action: "NAMETAGS_TOGGLE", desc: "\u041f\u043e\u043a\u0430\u0437 \u0438\u043c\u0451\u043d", keyName: "F4" },
            { action: "TOGGLE_UI_HUD", desc: "\u041f\u043e\u043a\u0430\u0437 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430", keyName: "F7" },
            { action: "MINIMAP_TOGGLE_STATE", desc: "\u0420\u0435\u0436\u0438\u043c \u043c\u0438\u043d\u0438\u043a\u0430\u0440\u0442\u044b", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "COMPASS_TOGGLE", desc: "\u041f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u043a\u043e\u043c\u043f\u0430\u0441", keyName: "Ctrl+K" },
            { action: "VEHICLE_SENDPOS", desc: "\u041e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c \u0433\u0435\u043e\u043f\u043e\u0437\u0438\u0446\u0438\u044e \u0442\u0440\u0430\u043d\u0441\u043f\u043e\u0440\u0442\u0430", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "VEHICLE_TOGGLE_DRIFT_COUNTER", desc: "\u0421\u0447\u0451\u0442\u0447\u0438\u043a \u0434\u0440\u0438\u0444\u0442\u0430", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "VEHICLE_TOGGLE_DRIFT_HELPER", desc: "\u041f\u043e\u043c\u043e\u0449\u043d\u0438\u043a \u0434\u0440\u0438\u0444\u0442\u0430", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "VEHICLE_CHECKTRUNK", desc: "\u041f\u0440\u043e\u0432\u0435\u0440\u0438\u0442\u044c \u0431\u0430\u0433\u0430\u0436\u043d\u0438\u043a", keyName: "\u041d\u0435 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u043e" },
            { action: "FAST_ANIM_0", desc: "\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044f 1", keyName: "NumPad1" },
            { action: "FAST_ANIM_1", desc: "\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044f 2", keyName: "NumPad2" },
            { action: "FAST_ANIM_2", desc: "\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044f 3", keyName: "NumPad3" },
            { action: "FAST_ANIM_3", desc: "\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044f 4", keyName: "NumPad4" },
            { action: "FAST_ANIM_4", desc: "\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044f 5", keyName: "NumPad5" },
            { action: "FAST_ANIM_5", desc: "\u0411\u044b\u0441\u0442\u0440\u0430\u044f \u0430\u043d\u0438\u043c\u0430\u0446\u0438\u044f 6", keyName: "NumPad6" },
            { action: "MAP_OBJECT_USE", desc: "\u0418\u0441\u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u044c \u043e\u0431\u044a\u0435\u043a\u0442 \u043a\u0430\u0440\u0442\u044b", keyName: "E" }
        ];
    }

    function createSampleReticleTypes() {
        return [
            {
                name: "\u0422\u043e\u0447\u043a\u0430",
                type: "dot",
                params: [
                    { name: "\u0420\u0430\u0437\u043c\u0435\u0440", type: "progress", min: 2, max: 30, value: 10 },
                    { name: "\u0426\u0432\u0435\u0442", type: "color", value: { rgba: { r: 0, g: 170, b: 58, a: 1 } } }
                ]
            },
            {
                name: "\u041a\u0440\u0435\u0441\u0442",
                type: "cross",
                params: [
                    { name: "\u0417\u0430\u0437\u043e\u0440", type: "progress", min: 0, max: 20, value: 6 },
                    { name: "\u0422\u043e\u043b\u0449\u0438\u043d\u0430", type: "progress", min: 1, max: 12, value: 3 },
                    { name: "\u0426\u0432\u0435\u0442", type: "color", value: { rgba: { r: 255, g: 184, b: 0, a: 1 } } }
                ]
            },
            {
                name: "\u041a\u0440\u0443\u0433",
                type: "circle",
                params: [
                    { name: "\u0420\u0430\u0434\u0438\u0443\u0441", type: "progress", min: 4, max: 30, value: 12 },
                    { name: "\u0422\u043e\u043b\u0449\u0438\u043d\u0430", type: "progress", min: 1, max: 10, value: 2 },
                    { name: "\u0426\u0432\u0435\u0442", type: "color", value: { rgba: { r: 113, g: 198, b: 255, a: 1 } } }
                ]
            }
        ];
    }

    function createSamplePlayerData() {
        return {
            name: "Player_Name",
            cash: 25750,
            bank: 312400,
            mood: 86,
            satiety: 73,
            hasVIP: true,
            vipTime: "7 \u0434\u043d\u0435\u0439",
            level: 12,
            exp: 28,
            minutesPlayed: 45,
            donatePoint: 1500,
            donatePrice: 1000,
            bp: 320,
            accountEmail: "preview@example.com",
            donateBonus: [
                [100, 1.00],
                [500, 1.15],
                [1000, 1.30]
            ],
            mutedFirstLevel: 3,
            mutedNews: false,
            skills: [
                [3, 45, 100, 5],
                [4, 82, 100, 5],
                [2, 36, 100, 5],
                [1, 18, 100, 5],
                [0, 0, 0, 0]
            ],
            house: {
                id: 101,
                class: "\u041a\u043e\u043c\u0444\u043e\u0440\u0442",
                price: 350000,
                garage: true
            },
            apartment: {
                name: "Del Perro",
                type: "\u0421\u0440\u0435\u0434\u043d\u0438\u0439",
                price: 120000
            },
            vehList: [
                { model: "Elegy Retro", class: "Sport", price: 950000, mileage: 124 },
                { model: "Baller", class: "SUV", price: 670000, mileage: 58 }
            ],
            businessList: [
                { name: "24/7", price: 2400000 }
            ],
            questList: createSampleQuestList()
        };
    }

    function createSampleFaqAnswers() {
        return [
            {
                question: "\u041a\u0430\u043a \u043e\u0442\u043a\u0440\u044b\u0442\u044c \u0447\u0430\u0442 \u0440\u0435\u043f\u043e\u0440\u0442\u0430?",
                ans: "\u041f\u0435\u0440\u0435\u0439\u0434\u0438\u0442\u0435 \u0432\u043e \u0432\u043a\u043b\u0430\u0434\u043a\u0443 \u043f\u043e\u043c\u043e\u0449\u0438 \u0438\u043b\u0438 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u043a\u043d\u043e\u043f\u043a\u0443 \u0440\u0435\u043f\u043e\u0440\u0442\u0430 \u0432 \u043c\u0435\u043d\u044e \u0438 \u043f\u043e\u0434\u0440\u043e\u0431\u043d\u043e \u043e\u043f\u0438\u0448\u0438\u0442\u0435 \u043f\u0440\u043e\u0431\u043b\u0435\u043c\u0443.",
                keywords: ["\u0440\u0435\u043f\u043e\u0440\u0442", "\u0430\u0434\u043c\u0438\u043d", "\u043f\u043e\u043c\u043e\u0449\u044c", "report"]
            },
            {
                question: "\u0413\u0434\u0435 \u043f\u043e\u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0434\u043e\u043c \u0438\u043b\u0438 \u043a\u0432\u0430\u0440\u0442\u0438\u0440\u0443?",
                ans: "\u041e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u0432\u043a\u043b\u0430\u0434\u043a\u0443 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u0436\u0430. \u0418\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044f \u043e \u043d\u0435\u0434\u0432\u0438\u0436\u0438\u043c\u043e\u0441\u0442\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u043d\u0430 \u0432 \u043f\u0440\u0430\u0432\u043e\u0439 \u043a\u043e\u043b\u043e\u043d\u043a\u0435.",
                keywords: ["\u0434\u043e\u043c", "\u043a\u0432\u0430\u0440\u0442\u0438\u0440\u0430", "\u043d\u0435\u0434\u0432\u0438\u0436\u0438\u043c\u043e\u0441\u0442\u044c", "house", "apartment"]
            },
            {
                question: "\u041a\u0430\u043a \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c Bonus Points?",
                ans: "Bonus Points \u043d\u0430\u0447\u0438\u0441\u043b\u044f\u044e\u0442\u0441\u044f \u0437\u0430 \u0430\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u044c \u043d\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u0438 \u0442\u0440\u0430\u0442\u044f\u0442\u0441\u044f \u0432\u043e \u0432\u043a\u043b\u0430\u0434\u043a\u0435 \u0431\u043e\u043d\u0443\u0441\u043d\u043e\u0433\u043e \u043c\u0430\u0433\u0430\u0437\u0438\u043d\u0430.",
                keywords: ["\u0431\u043e\u043d\u0443\u0441", "bp", "bonus", "points"]
            }
        ];
    }

    function applySampleState(state) {
        state.loaded = true;
        state.currentTab = 0;
        state.currentHelpTabIndex = 0;
        state.currentSettingTab = 0;
        state.shopTab = 0;
        state.playerData = createSamplePlayerData();
        state.achievements = createSampleAchievements();
        state.achievementCount = state.achievements.length;
        state.achievementComplete = state.achievements.filter(function (achievement) {
            return achievement.need > 0 && achievement.progress >= achievement.need;
        }).length;
        state.gifts = createSampleGifts();
        state.shopItemForBuy = null;
        state.currentQuestSelectIndex = 0;
        state.currentQuestSelect = state.playerData.questList[0];
        state.binderData = createSampleBinderData();
        state.mutedPlayerList = "17 24";
        state.settingReticleTypeList = createSampleReticleTypes();
        state.settingReticleCurrent = null;
        state.settingReticleCode = "";
        state.settingPromoForm = "";
        state.reportMessages = [];
        state.reportMessageForm = "";
        state.reportFindAns = [];
        state.mediaLotteryCount = 3;
        state.waitMediaLottery = false;
        state.waitGift = false;
        state.waitDonate = false;
        state.donateFormPay = 500;
        state.donateFormConvert = 10;
        state.dpBonusConvert = 0;
        state.bonusPointShopCurrentImage = 1;
        state.bonusPointInfo = false;
        state.selectedBonusShopItem = null;
        state.selectedBonusShopItemIndex = -1;
        state.bonusPointFormSubIndex = 0;
        state.bonusPointFormVK = "https://vk.com/example";
        state.bonusPointFormDS = "preview#0001";
        state.battlePass = null;
        state.battlePassData = null;
        state.battlePassCase = null;
        state.tabBackground = (window.__PLAYER_MAIN_MENU_UI_BASE || "../../UI/") + "MainMenu/bg.png";
        state.vipName = "Gold VIP";
        state.vipColor = "vipColorGradient2";
        state.lastWaypoint = null;
        state.currentMenu = { close: function () {} };
        return state;
    }

    const previewFaqAnswers = createSampleFaqAnswers();

    Vue.component("mainmenu-helpitem", {
        props: {
            header: {
                type: String,
                default: ""
            }
        },
        data: function () {
            return {
                opened: true
            };
        },
        template: `
            <div class="preview-helpitem">
                <button type="button" class="preview-helpitem-toggle" @click="opened = !opened">
                    <span>{{ header }}</span>
                    <span class="preview-helpitem-arrow">{{ opened ? "-" : "+" }}</span>
                </button>
                <div v-show="opened" class="preview-helpitem-body">
                    <slot></slot>
                </div>
            </div>
        `
    });

    Vue.component("chrome-picker", {
        props: {
            value: {
                type: Object,
                default: function () {
                    return { rgba: { r: 255, g: 255, b: 255, a: 1 } };
                }
            }
        },
        computed: {
            displayColor: function () {
                return componentColorToHex(this.value);
            }
        },
        methods: {
            handleInput: function (event) {
                const rgba = this.value && this.value.rgba ? this.value.rgba : { a: 1 };
                this.$emit("input", {
                    rgba: hexToRgba(event.target.value, rgba.a)
                });
            }
        },
        template: `
            <label class="preview-color-picker">
                <span class="preview-color-picker-swatch" :style="{ background: displayColor }"></span>
                <input type="color" :value="displayColor" @input="handleInput">
                <span class="preview-color-picker-value">{{ displayColor }}</span>
            </label>
        `
    });

    const previewApp = new Vue({
        el: "#playerMainMenuApp",
        data: function () {
            return applySampleState(createBaseState());
        },
        mounted: function () {
            this.updateDonateBonus();
            this.currentMenu.close = this.closePreview.bind(this);
        },
        watch: {
            donateFormPay: function () {
                this.updateDonateBonus();
            }
        },
        methods: {
            closePreview: function () {
                this.currentTab = 0;
                this.shopItemForBuy = null;
                this.selectedBonusShopItem = null;
                this.bonusPointInfo = false;
            },
            resetQuestSelection: function () {
                this.currentQuestSelectIndex = this.playerData.questList.length ? 0 : -1;
                this.currentQuestSelect = this.playerData.questList.length ? this.playerData.questList[0] : null;
            },
            updateDonateBonus: function () {
                const amount = Math.max(0, toNumber(this.donateFormPay, 0));
                let tier = 1;
                const promo = Math.max(1, toNumber(this.playerData && this.playerData.donateMultiplier, 1));

                this.playerData.donateBonus.forEach(function (bonus) {
                    if (amount >= bonus[0]) {
                        tier = bonus[1];
                    }
                });

                // same as site: base*x2 + base*(tier-1)
                this.dpBonusConvert = Math.floor(amount * promo + amount * (tier - 1));
            },
            openTab: function (tabIndex) {
                this.currentTab = tabIndex;
                this.shopItemForBuy = null;
                this.selectedBonusShopItem = null;
                this.selectedBonusShopItemIndex = -1;
                this.bonusPointInfo = false;
                this.battlePassCase = null;

                if (tabIndex === 6) {
                    this.resetQuestSelection();
                }
            },
            openReticleSetting: function () {
                this.currentSettingTab = 4;

                if (!this.settingReticleTypeList.length) {
                    this.settingReticleTypeList = createSampleReticleTypes();
                }

                if (!this.settingReticleCurrent) {
                    this.settingReticleCurrent = this.settingReticleTypeList[0];
                }
            },
            selectReticleType: function (type) {
                this.settingReticleCurrent = type;
            },
            triggerCompass: function () {},
            settingChange: function () {},
            settingChatChange: function () {
                this.currentSetting.chatHeight = Math.max(0, toNumber(this.currentSetting.chatHeight, 0));
                this.currentSetting.chatLineHeight = Math.max(0, toNumber(this.currentSetting.chatLineHeight, 0));
                this.currentSetting.chatFontSize = Math.max(0, toNumber(this.currentSetting.chatFontSize, 0));
            },
            settingReloadVoice: function () {},
            settingReticleSave: function () {},
            settingReticleSaveCode: function () {
                if (!this.settingReticleCurrent) {
                    this.settingReticleCode = "";
                    return;
                }

                this.settingReticleCode = encodeReticleState([
                    this.settingReticleCurrent.type,
                    this.settingReticleCurrent.params.map(function (param) {
                        return param.value;
                    })
                ]);
            },
            settingReticleLoadCode: function () {
                const decoded = decodeReticleState(this.settingReticleCode);

                if (!Array.isArray(decoded) || decoded.length < 2) {
                    return;
                }

                const type = this.settingReticleTypeList.find(function (item) {
                    return item.type === decoded[0];
                });

                if (!type || !Array.isArray(decoded[1])) {
                    return;
                }

                decoded[1].forEach(function (value, index) {
                    if (type.params[index]) {
                        type.params[index].value = value;
                    }
                });

                this.settingReticleCurrent = type;
            },
            settingReticleUpdate: function (param) {
                if (!param || param.type !== "progress") {
                    return;
                }

                param.value = clamp(toNumber(param.value, param.min), param.min, param.max);
            },
            changeMuteStatus: function () {
                this.playerData.mutedFirstLevel = clamp(toNumber(this.playerData.mutedFirstLevel, 0), 0, 999);
            },
            changeNewsMuteStatus: function () {},
            change3dSoundVolume: function () {
                this.currentSetting.maxVolume3dSound = clamp(toNumber(this.currentSetting.maxVolume3dSound, 0), 0, 100);
            },
            saveVoiceStatus: function () {},
            enterPromo: function (value) {
                this.settingPromoForm = String(value || "").trim();
            },
            sendReportMessage: function (message, checkFaq) {
                const text = String(message || "").trim();

                if (!text) {
                    return;
                }

                if (checkFaq) {
                    const lowered = text.toLowerCase();
                    this.reportFindAns = previewFaqAnswers
                        .filter(function (item) {
                            return item.keywords.some(function (keyword) {
                                return lowered.indexOf(keyword) !== -1;
                            });
                        })
                        .map(function (item) {
                            return {
                                question: item.question,
                                ans: item.ans
                            };
                        });

                    if (this.reportFindAns.length) {
                        return;
                    }
                }

                this.reportMessages.push({
                    name: this.playerData.name,
                    text: text
                });
                this.reportMessageForm = "";
                this.reportFindAns = [];
            },
            deleteReport: function () {
                this.reportMessages = [];
                this.reportMessageForm = "";
                this.reportFindAns = [];
            },
            cancelQuest: function (uid) {
                this.playerData.questList = this.playerData.questList.filter(function (quest) {
                    return quest.uid !== uid;
                });
                this.resetQuestSelection();
            },
            bonusShopBuy: function () {
                if (!this.selectedBonusShopItem) {
                    return;
                }

                if (!this.playerData || this.playerData.bp < this.selectedBonusShopItem.price) {
                    return;
                }

                this.selectedBonusShopItem = null;
                this.selectedBonusShopItemIndex = -1;
                this.bonusPointFormSubIndex = 0;
            },
            bonusShopSubIndex: function (step) {
                if (!this.selectedBonusShopItem || !Array.isArray(this.selectedBonusShopItem.subIndex)) {
                    return;
                }

                const maxIndex = this.selectedBonusShopItem.subIndex.length - 1;

                if (maxIndex < 0) {
                    return;
                }

                this.bonusPointFormSubIndex += step;

                if (this.bonusPointFormSubIndex < 0) {
                    this.bonusPointFormSubIndex = maxIndex;
                }

                if (this.bonusPointFormSubIndex > maxIndex) {
                    this.bonusPointFormSubIndex = 0;
                }
            },
            sellDonate: function (amount) {
                const n = Math.floor(Number(amount));
                const dp = Number.isFinite(n) && n > 0 ? Math.min(n, 999999) : 0;
                if (dp <= 0) return;
                if (typeof mp !== 'undefined' && mp.trigger) {
                    mp.trigger('client.donate.change', dp);
                }
            },
            buyDonateFunc: function (price, code) {
                const donatePrice = clamp(toNumber(price, 0), 0, this.playerData.donatePoint);
                this.playerData.donatePoint -= donatePrice;
                this.shopItemForBuy = null;

                if (String(code || "").indexOf("VIP") !== -1) {
                    this.playerData.hasVIP = true;
                }
            },
            openDonateRoulette: function () {
                if (typeof mp !== "undefined") {
                    mp.trigger("client.casinoMenu.open");
                }
            },
            donateStartDonate: function (amount) {
                const value = Math.max(0, Math.floor(toNumber(amount, 0)));
                this.donateFormPay = value;
                this.updateDonateBonus();
                if (value < 10 || value > 50000) return;
                try {
                    if (typeof mp !== 'undefined' && mp.trigger) {
                        mp.trigger('client.playermenu.donate.open', value);
                    }
                } catch (e) {}
            },
            battlePassActive: function () {},
            battlePassAwardClick: function () {},
            battlePassCaseSpin: function () {},
            battlePassAwardGot: function () {},
            battlePassAwardSell: function () {},
            battlePassBuyLevel: function () {},
            battlePassImageClick: function () {},
            battlePassAwardWheel: function () {},
            buyMediaLottery: function () {
                if (this.playerData.cash < 10000) {
                    return;
                }

                this.playerData.cash -= 10000;
                this.mediaLotteryCount += 1;
            },
            gotGift: function (id) {
                this.gifts = this.gifts.filter(function (gift) {
                    return gift.id !== id;
                });
            },
            setPointTo: function (x, y, z) {
                this.lastWaypoint = { x: x, y: y, z: z };
            },
            openWiki: function () {
                window.open("https://rt.pornhub.org/", "_blank");
            },
            formatMinToTime: formatMinToTime,
            formatPaydayMinutes: formatPaydayMinutes,
            formatCash: formatCash,
            formatCashSpace: formatCash
        }
    });

    window.playerMainMenuPreview = previewApp;
})();
