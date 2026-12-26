function lifeHudForceBoot(delay = 0) {
    if (!global.loggedin) return;

    setTimeout(() => {
        try {
            mp.gui.emmit('window.__lifeHudForceBoot && window.__lifeHudForceBoot()');
        } catch (e) {}
    }, delay);
}

let _lifeHudRevealDone = false;
let _lifeHudRestoreTimers = [];

function clearLifeHudRestoreTimers() {
    _lifeHudRestoreTimers.forEach((timerId) => {
        try { clearTimeout(timerId); } catch (e) {}
    });
    _lifeHudRestoreTimers = [];
}

const LIFE_HUD_RESTORE_CEF = `(function(){
window.__lifeHudForceHide=false;
window.__lifeHudForceShowNative=true;
window.__lifeHudKeepInventoryOpen=false;
document.body.classList.remove('barbershop-open','shop-clothes-open','shop-tatto-open','shop-247-open','shop-weapon-open','bank-open','lifehud-embedded-menu-front');
document.body.classList.add('lifehud-visible','lifehud-native-hud-active');
if(typeof window.__lifeHudEnterHint==='function'){window.__lifeHudEnterHint(-1);}
else if(typeof window.hideNotifyHelp==='function'){window.hideNotifyHelp();}
var ids=['hudElement','chat','logoBlock','bonus-block','hudRightColumn','infoPanelBlock','infoPanelTop','minimapInfoPanel','bottomInfoPanel','playerIcoStatusPanel','serverOnlineInfo','vehicleSpeedBlock','captureTimerBlock'];
var host=document.getElementById('lifehudCoreHost');
var hud=document.getElementById('hudElement');
if(hud)hud.removeAttribute('v-cloak');
if(host){
    if(window.__lifeHudPainted===true){
        host.classList.add('lifehud-painted');
        host.classList.remove('lifehud-booting');
        document.body.classList.add('lifehud-hud-ready');
        host.style.opacity='1';
        host.style.visibility='visible';
    }else{
        host.classList.add('lifehud-booting');
        host.style.removeProperty('opacity');
        host.style.removeProperty('visibility');
    }
}
ids.forEach(function(id){
    var el=(host&&host.querySelector('#'+id))||document.getElementById(id);
    if(!el)return;
    el.removeAttribute('v-cloak');
    el.style.removeProperty('display');
    el.style.removeProperty('visibility');
    el.style.removeProperty('opacity');
});
document.querySelectorAll('#notifyHelpBlock').forEach(function(el){
    el.classList.remove('notify-help-visible');
    el.style.setProperty('display','none','important');
    var key=el.querySelector('#notifyHelpKey');
    var text=el.querySelector('#notifyHelpText');
    if(key)key.textContent='';
    if(text)text.textContent='';
});
if(window.router&&window.router.setHud){window.router.setHud();}
if(window.hudStore&&typeof window.hudStore.isHudVisible==='function'){window.hudStore.isHudVisible(true);}
if(typeof window.syncLifeHudVisibility==='function'){window.syncLifeHudVisibility(true);}
if(typeof UI_showUI==='function'){UI_showUI(true);}
if(typeof window.__lifeHudInitMinimapPanelLayout==='function'){window.__lifeHudInitMinimapPanelLayout();}
if(typeof window.lifeHudReapplyMinimapLayout==='function'){window.lifeHudReapplyMinimapLayout();}
if(typeof window.__lifeHudShowPlacetimePanel==='function'){window.__lifeHudShowPlacetimePanel();}
if(typeof window.resyncLifeHudState==='function'){window.resyncLifeHudState();}
if(typeof window.lifeHudNewbieQuestResync==='function'){window.lifeHudNewbieQuestResync();}
})()`;

function lifeHudRefreshMinimapAnchor() {
    try {
        if (typeof global.getMinimapAnchor === 'function') {
            global.getMinimapAnchor();
        }
    } catch (e) {}
}

function lifeHudRestoreGameHud() {
    if (!global.loggedin) return;
    // delayed restore would strip bank-open / shop classes if menu reopens within 1.5s
    if (typeof global.isBankMenuOpen === 'function' && global.isBankMenuOpen()) return;
    if (typeof global.isBusinessShopUiOpen === 'function' && global.isBusinessShopUiOpen()) return;

    clearLifeHudRestoreTimers();
    mp.events.call('showHUD', true);
    mp.gui.emmit(LIFE_HUD_RESTORE_CEF);
    lifeHudRefreshMinimapAnchor();

    [150, 400, 900, 1500].forEach((delay) => {
        const timerId = setTimeout(() => {
            if (typeof global.isBankMenuOpen === 'function' && global.isBankMenuOpen()) return;
            if (typeof global.isBusinessShopUiOpen === 'function' && global.isBusinessShopUiOpen()) return;
            mp.events.call('showHUD', true);
            mp.gui.emmit(LIFE_HUD_RESTORE_CEF);
            lifeHudRefreshMinimapAnchor();
            if (delay >= 900) {
                mp.gui.emmit('window.__lifeHudForceShowNative=false');
            }
        }, delay);
        _lifeHudRestoreTimers.push(timerId);
    });
}

function lifeHudRevealHud() {
    if (_lifeHudRevealDone || !global.loggedin) return;
    _lifeHudRevealDone = true;

    mp.gui.emmit('window.router.setHud && window.router.setHud()');
    mp.events.call('showHUD', true);
    lifeHudRestoreGameHud();

    try {
        if (typeof global.getMinimapAnchor === 'function') global.getMinimapAnchor();
    } catch (e) {}

    global.FadeScreen(false, 500);
    mp.events.call('client.lifeHud.revealed');
}

function lifeHudBeginLoginBoot() {
    _lifeHudRevealDone = false;
    mp.gui.emmit('window.__lifeHudReadyNotified = false');
    lifeHudForceBoot(0);
}

gm.events.add('client:OnSelectCharacterv2', (...args) => {
    _lifeHudRevealDone = false;
});

gm.events.add('client.lifeHud.ready', () => {
    global.lifeHudCefMenusReady = true;
    try {
        mp.gui.emmit(`(function(){
            if (window.__listMenuInited) return;
            var css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = 'package://interface/lifehud/GMenu/css/yk-text.css?r=' + Date.now();
            document.head.appendChild(css);
            var style = document.createElement('link');
            style.rel = 'stylesheet';
            style.href = 'package://interface/lifehud/listMenu/listMenu.css?r=' + Date.now();
            document.head.appendChild(style);
            var script = document.createElement('script');
            script.src = 'package://interface/lifehud/listMenu/listMenu.js?r=' + Date.now();
            document.body.appendChild(script);
        })()`);
    } catch (e) {}
    lifeHudRevealHud();
});

gm.events.add('ready', () => {
    lifeHudBeginLoginBoot();
    setTimeout(() => {
        if (!global.loggedin) return;
        if (_lifeHudRevealDone) return;
        mp.gui.emmit('window.__lifeHudPainted=true;var h=document.getElementById("lifehudCoreHost");if(h){h.classList.add("lifehud-painted");h.classList.remove("lifehud-booting");h.style.opacity="1";h.style.visibility="visible";}document.body.classList.add("lifehud-hud-ready");');
        lifeHudRevealHud();
    }, 4500);
});

global.lifeHudForceBoot = lifeHudForceBoot;
global.lifeHudRevealHud = lifeHudRevealHud;
global.lifeHudRestoreGameHud = lifeHudRestoreGameHud;
global.lifeHudCancelRestore = clearLifeHudRestoreTimers;
global.lifeHudBeginLoginBoot = lifeHudBeginLoginBoot;
