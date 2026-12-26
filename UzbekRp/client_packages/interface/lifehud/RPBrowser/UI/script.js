function dynamicScriptLoad(a) {
    document.write('<script type="text/javascript" src="' + a + '?r=' + Math.random() + '"><\/script>');
}

function dynamicStyleLoad(a) {
    var b = document.createElement('link');
    b.setAttribute('rel', 'stylesheet');
    b.setAttribute('type', 'text/css');
    b.setAttribute('href', a + '?r=' + Math.random());
    document.head.appendChild(b);
}

const RP_BASE = 'package://interface/lifehud/RPBrowser/';
const LIFEHUD_BASE = 'package://interface/lifehud/';

let parentBrowser = null;
let hasBrowserParent = false;
try {
    hasBrowserParent = !!window.parent && window.parent !== window;
    if (hasBrowserParent) {
        parentBrowser = window.parent.mainBrowser || null;
    }
} catch (e) {}

let rpPageBridgeRequestId = 0;
const rpPageBridgePending = {};

window.addEventListener('message', function (event) {
    const message = event && event.data;
    if (!message || message.source !== 'lifehud-rpbrowser-host') return;
    const pending = rpPageBridgePending[message.id];
    if (!pending) return;
    delete rpPageBridgePending[message.id];
    clearTimeout(pending.timer);
    if (message.error) pending.reject(message.error);
    else pending.resolve(message.data);
});

function callParentBrowser(action, data) {
    return new Promise(function (resolve, reject) {
        if (!hasBrowserParent) {
            reject('Browser bridge unavailable');
            return;
        }
        const id = ++rpPageBridgeRequestId;
        const timer = setTimeout(function () {
            if (!rpPageBridgePending[id]) return;
            delete rpPageBridgePending[id];
            reject('Browser bridge timeout');
        }, 15000);
        rpPageBridgePending[id] = { resolve: resolve, reject: reject, timer: timer };
        window.parent.postMessage({
            source: 'lifehud-rpbrowser-page',
            id: id,
            action: action,
            data: data || {}
        }, '*');
    });
}

const frameBrowser = hasBrowserParent
    ? {
        getAsync: function (event, payload) {
            const args = payload == null ? [] : payload;
            return callParentBrowser('getAsync', { event: event, payload: args }).catch(function (err) {
                // parent.mainBrowser may be missing during tab swap — use rpc on parent
                try {
                    if (window.parent && window.parent.rpc && typeof window.parent.rpc.callServer === 'function') {
                        return window.parent.rpc.callServer(event, args).then(function (result) {
                            if (result && result.error) throw result.errorText || result.error;
                            if (result && Object.prototype.hasOwnProperty.call(result, 'data')) return result.data;
                            return result;
                        });
                    }
                } catch (e) {}
                throw err;
            });
        },
        callClientAsync: function (event, payload) {
            return callParentBrowser('callClientAsync', { event: event, payload: payload });
        },
        openSite: function (site) {
            return callParentBrowser('openSite', { site: site }).catch(function () {});
        },
        openNewTab: function (site) {
            return callParentBrowser('openNewTab', { site: site }).catch(function () {});
        }
    }
    : null;

// Prefer postMessage bridge (frameBrowser) — direct parent.mainBrowser + rage-rpc
// from iframe tabs often returns empty/null stubs.
const mainBrowser = frameBrowser || parentBrowser || (typeof mp === 'undefined'
    ? {}
    : {
            async getAsync(event, payload) {
                const args = payload == null ? [] : payload;
                const result = await rpc.callServer(event, args);
                if (result && result.error) throw result.errorText || result.error;
                if (result && Object.prototype.hasOwnProperty.call(result, 'data')) return result.data;
                return result;
            },
            callClientAsync(event, payload) {
                return rpc.callClient(event, payload);
            },
            openSite(site) {
                mp.trigger('__client_menu_browserOpenSite', site);
            },
            openNewTab(site) {
                mp.trigger('__client_menu_browserOpenSite', site);
            },
        });

window.mainBrowser = mainBrowser;

dynamicStyleLoad(LIFEHUD_BASE + 'Smartphone2/Lib/css/fonts.css');
dynamicStyleLoad(RP_BASE + 'UI/style.css');
dynamicStyleLoad(LIFEHUD_BASE + 'CasinoMenu/css/help.css');

if (typeof jQuery === 'undefined') dynamicScriptLoad(LIFEHUD_BASE + 'Smartphone2/Lib/js/jquery.js');
if (typeof rpc === 'undefined') dynamicScriptLoad(LIFEHUD_BASE + 'Smartphone2/Lib/js/rage-rpc.min.js');
if (typeof Vue === 'undefined') dynamicScriptLoad(LIFEHUD_BASE + 'Smartphone2/Lib/js/vue.js');

if (typeof mp === 'undefined') {
    mp = { trigger: function () {} };
    document.addEventListener('DOMContentLoaded', function () {
        rpc = { callClient: async function () { return {}; } };
    });
}

document.addEventListener('DOMContentLoaded', function () {
    if (!$('#notifyBlock').length) {
        $('body').append('<div id="notifyBlock"></div>');
    }
});

var siteNotifyError = setInterval(function () {}, 100000);
function notifyError(message) {
    if ($('.notifyError').length >= 5) $('.notifyError').last().remove();
    $('#notifyBlock').prepend('<div class="notifyError" style="display: none;">' + message + '</div>');
    $('.notifyError').first().show('fade');
    clearInterval(siteNotifyError);
    siteNotifyError = setInterval(function () {
        if ($('.notifyError').is(':visible')) {
            $('.notifyError').last().hide(function () { $(this).remove(); });
        } else {
            clearInterval(siteNotifyError);
        }
    }, 5000);
}
