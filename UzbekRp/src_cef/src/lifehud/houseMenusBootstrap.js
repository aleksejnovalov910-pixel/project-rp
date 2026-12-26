(function () {
    const BASE = 'package://interface/lifehud/';
    const FETCH_BASE = 'lifehud/';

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
                console.error('[LifeHud] house menu script failed:', src);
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
        let wrap = document.getElementById('houseMenuWrapper');
        if (wrap) return wrap;
        const host = document.getElementById('lifehudMenusHost') || document.body;
        wrap = document.createElement('div');
        wrap.id = 'houseMenuWrapper';
        wrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:215;pointer-events:none;align-items:center;justify-content:center;';
        host.appendChild(wrap);
        return wrap;
    }

    async function ensureLifeHudHouseMenu() {
        if (typeof window.houseMenu !== 'undefined' && typeof window.houseMenu.load === 'function') {
            return true;
        }

        const map = getMenuMap();
        if (map && map.get('houseMenu')) {
            return true;
        }

        if (window.__lifeHudHouseMenusBootPromise) {
            return window.__lifeHudHouseMenusBootPromise;
        }

        window.__lifeHudHouseMenusBootPromise = (async () => {
            const wrap = ensureWrapper();
            const html = await fetchFragment('houseMenu/houseMenu.fragment.html');
            if (html && !wrap.querySelector('#houseMenu')) {
                wrap.innerHTML = html;
            }

            await loadStyle(BASE + 'GMenu/css/yk-text.css');

            if (typeof MenuManager === 'undefined' && typeof window.MenuManager === 'undefined') {
                await loadScript(BASE + 'FracMenu/js/menuManager.js');
            }

            if (!getMenuMap() || !getMenuMap().get('houseMenu')) {
                if (typeof window.houseMenu === 'undefined') {
                    await loadScript(BASE + 'houseMenu/houseMenu.js');
                }
            }

            const ok = !!(typeof window.houseMenu !== 'undefined' && typeof window.houseMenu.load === 'function');
            if (!ok) console.error('[LifeHud] house menu bootstrap failed');
            return ok;
        })().finally(() => {
            window.__lifeHudHouseMenusBootPromise = null;
        });

        return window.__lifeHudHouseMenusBootPromise;
    }

    window.ensureLifeHudHouseMenu = ensureLifeHudHouseMenu;
})();
