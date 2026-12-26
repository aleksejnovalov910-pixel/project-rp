(function () {
    const BASE = 'package://interface/lifehud/';
    const FETCH_BASE = 'lifehud/';
    const WRAPPER_ID = 'realEstateAgencyMenuWrapper';
    const MENU_NAME = 'realEstateAgencyMenu';
    const SVG_PREFIX =
        '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
        '<defs><linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">' +
        '<stop offset="0%" stop-color="#FFB800"/><stop offset="100%" stop-color="#FA5C01"/>' +
        '</linearGradient></defs></svg>';

    const loadedStyles = new Set();
    const loadedScripts = new Set();

    function fetchFragment(relative) {
        return new Promise((resolve) => {
            try {
                const xhr = new XMLHttpRequest();
                xhr.open('GET', FETCH_BASE + relative + '?r=' + Date.now(), true);
                xhr.onload = () => resolve(xhr.status === 200 ? xhr.responseText : '');
                xhr.onerror = () => resolve('');
                xhr.send();
            } catch (e) {
                resolve('');
            }
        });
    }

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
                console.error('[LifeHud] real estate agency script failed:', src);
                resolve();
            };
            document.body.appendChild(script);
        });
    }

    function getMenuMap() {
        if (typeof menuManagerMap !== 'undefined') return menuManagerMap;
        if (typeof window.menuManagerMap !== 'undefined') return window.menuManagerMap;
        return null;
    }

    function ensureWrapper() {
        let wrap = document.getElementById(WRAPPER_ID);
        if (wrap) return wrap;
        const host = document.getElementById('lifehudMenusHost') || document.body;
        wrap = document.createElement('div');
        wrap.id = WRAPPER_ID;
        wrap.style.cssText =
            'display:none;position:fixed;inset:0;z-index:220;pointer-events:none;align-items:center;justify-content:center;';
        wrap.innerHTML = SVG_PREFIX;
        host.appendChild(wrap);
        return wrap;
    }

    async function ensureLifeHudRealEstateAgency() {
        const map = getMenuMap();
        if (map && map.get(MENU_NAME)) return true;
        if (typeof window.realEstateAgencyMenu !== 'undefined' && typeof window.realEstateAgencyMenu.load === 'function') {
            return true;
        }

        if (window.__lifeHudRealEstateAgencyBootPromise) {
            return window.__lifeHudRealEstateAgencyBootPromise;
        }

        window.__lifeHudRealEstateAgencyBootPromise = (async () => {
            const wrap = ensureWrapper();
            const html = await fetchFragment('realEstateAgencyMenu/realEstateAgencyMenu.fragment.html');
            if (html && !wrap.querySelector('#' + MENU_NAME)) {
                wrap.innerHTML = wrap.innerHTML.split('</svg>')[0] + '</svg>' + html;
            }

            await loadStyle(BASE + 'GMenu/css/yk-text.css');

            if (typeof Vue === 'undefined' && typeof window.Vue === 'undefined') {
                await loadScript(BASE + 'lib/vue.js');
            }

            if (typeof rpc === 'undefined') {
                await loadScript(BASE + 'lib/rage-rpc.min.js');
            }
            if (typeof window.serverAPI === 'undefined' || !window.serverAPI.getAsync) {
                await loadScript(BASE + 'neptune-bridge.js');
            }

            if (typeof MenuManager === 'undefined' && typeof window.MenuManager === 'undefined') {
                await loadScript(BASE + 'FracMenu/js/menuManager.js');
            }

            if (!getMenuMap() || !getMenuMap().get(MENU_NAME)) {
                await loadScript(BASE + 'realEstateAgencyMenu/realEstateAgencyMenu.js');
            }

            if (typeof window.__lifeHudInstallRealEstateAgencyServerApi === 'function') {
                window.__lifeHudInstallRealEstateAgencyServerApi();
            }

            if (typeof window.ensureRealEstateAgencyVue === 'function') {
                window.ensureRealEstateAgencyVue();
            }

            const ok = !!(
                (getMenuMap() && getMenuMap().get(MENU_NAME))
                || (typeof window.realEstateAgencyMenu !== 'undefined' && window.realEstateAgencyMenu.vue)
            );
            if (!ok) console.error('[LifeHud] real estate agency bootstrap failed');
            return ok;
        })().finally(() => {
            window.__lifeHudRealEstateAgencyBootPromise = null;
        });

        return window.__lifeHudRealEstateAgencyBootPromise;
    }

    window.ensureLifeHudRealEstateAgency = ensureLifeHudRealEstateAgency;
})();
