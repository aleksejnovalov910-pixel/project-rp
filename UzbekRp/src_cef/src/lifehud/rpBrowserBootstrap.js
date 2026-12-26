(function () {
    const BASE = 'package://interface/lifehud/';
    const BROWSER_BASE = BASE + 'RPBrowser/';
    const LIB_BASE = BASE + 'Smartphone2/Lib/js/';

    const loadedStyles = new Set();
    const loadedScripts = new Set();

    function loadStyle(href) {
        if (loadedStyles.has(href)) return Promise.resolve();
        loadedStyles.add(href);
        return new Promise((resolve) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href + '?r=' + Date.now();
            link.onload = () => resolve();
            link.onerror = () => resolve();
            document.head.appendChild(link);
        });
    }

    function loadScript(src) {
        if (loadedScripts.has(src)) return Promise.resolve();
        loadedScripts.add(src);
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = src + '?r=' + Date.now();
            script.onload = () => resolve();
            script.onerror = () => {
                console.error('[LifeHud] RP browser script failed:', src);
                resolve();
            };
            document.body.appendChild(script);
        });
    }

    function hasJquery() {
        return typeof window.jQuery !== 'undefined' || typeof window.$ !== 'undefined';
    }

    function hasVue() {
        return typeof window.Vue !== 'undefined';
    }

    function hasRpc() {
        return typeof window.rpc !== 'undefined';
    }

    async function ensureLifeHudRpBrowser() {
        if (typeof window.browserOpen === 'function' && window.browserApp) {
            return true;
        }

        if (window.__lifeHudRpBrowserBootPromise) {
            return window.__lifeHudRpBrowserBootPromise;
        }

        window.__lifeHudRpBrowserBootPromise = (async () => {
            if (typeof window.__lifeHudForceBoot === 'function') {
                await window.__lifeHudForceBoot();
            }

            if (!hasJquery()) {
                await loadScript(LIB_BASE + 'jquery.js');
            }

            if (!hasVue()) {
                await loadScript(LIB_BASE + 'vue.js');
            }

            if (!hasRpc()) {
                await loadScript(LIB_BASE + 'rage-rpc.min.js');
            }

            if (!hasJquery()) {
                console.error('[LifeHud] RP browser bootstrap: jQuery missing');
                return false;
            }

            if (!hasVue()) {
                console.error('[LifeHud] RP browser bootstrap: Vue missing');
                return false;
            }

            if (!hasRpc()) {
                console.error('[LifeHud] RP browser bootstrap: rage-rpc missing');
                return false;
            }

            if (typeof window.serverAPI === 'undefined' || !window.serverAPI.getAsync) {
                await loadScript(BASE + 'neptune-bridge.js');
            }

            await loadStyle(BROWSER_BASE + 'browser.css');

            if (typeof window.browserOpen !== 'function') {
                await loadScript(BROWSER_BASE + 'browser.js');
            }

            const ok = typeof window.browserOpen === 'function' && !!window.browserApp;
            if (!ok) console.error('[LifeHud] RP browser bootstrap failed');
            return ok;
        })().finally(() => {
            window.__lifeHudRpBrowserBootPromise = null;
        });

        return window.__lifeHudRpBrowserBootPromise;
    }

    window.ensureLifeHudRpBrowser = ensureLifeHudRpBrowser;
})();
