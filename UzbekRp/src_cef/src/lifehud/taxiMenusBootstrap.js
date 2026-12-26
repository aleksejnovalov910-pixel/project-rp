const BASE = 'package://interface/lifehud/';
const FETCH_BASE = 'lifehud/';

const MENUS = [
    { menu: 'taxiEndWork', wrapper: 'taxiEndWorkWrapper', fragment: 'taxiEndWork/taxiEndWork.fragment.html', css: ['taxiEndWork/taxiEndWork.css'], script: 'taxiEndWork/taxiEndWork.js' },
    { menu: 'taxiListMenu', wrapper: 'taxiListMenuWrapper', fragment: 'taxiListMenu/taxiListMenu.fragment.html', css: ['listMenu/listMenu.css'], script: 'taxiListMenu/taxiListMenu.js' },
    { menu: 'taxiAcceptMenu', wrapper: 'taxiAcceptMenuWrapper', fragment: 'taxiAcceptMenu/taxiAcceptMenu.fragment.html', css: ['listMenu/listMenu.css'], script: 'taxiAcceptMenu/taxiAcceptMenu.js' },
];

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
            console.error('[LifeHud] taxi menu script failed:', src);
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

function ensureWrapper(id) {
    let wrap = document.getElementById(id);
    if (wrap) return wrap;
    const host = document.getElementById('lifehudMenusHost') || document.body;
    wrap = document.createElement('div');
    wrap.id = id;
    wrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:220;pointer-events:none;align-items:center;justify-content:center;';
    host.appendChild(wrap);
    return wrap;
}

let bootPromise = null;

export async function ensureLifeHudTaxiMenus() {
    const map = getMenuMap();
    if (map && map.get('taxiEndWork') && map.get('taxiListMenu') && map.get('taxiAcceptMenu')) {
        return true;
    }

    if (bootPromise) return bootPromise;

    bootPromise = (async () => {
        const fragments = await Promise.all(MENUS.map((item) => fetchFragment(item.fragment)));

        for (let i = 0; i < MENUS.length; i++) {
            const item = MENUS[i];
            const html = fragments[i];
            const wrap = ensureWrapper(item.wrapper);
            if (html && !wrap.querySelector('#' + item.menu)) {
                wrap.innerHTML = html;
            }
            for (const css of item.css) {
                await loadStyle(BASE + css);
            }
        }

        for (const item of MENUS) {
            if (!getMenuMap() || !getMenuMap().get(item.menu)) {
                if (item.menu === 'taxiEndWork' && typeof window.taxiEndWorkMenu !== 'undefined') {
                    continue;
                }
                await loadScript(BASE + item.script);
            }
        }

        const ok = !!(
            (getMenuMap() && getMenuMap().get('taxiEndWork'))
            || (typeof window.taxiEndWorkMenu !== 'undefined' && window.taxiEndWorkMenu.load)
        );
        if (!ok) console.error('[LifeHud] taxi menus bootstrap failed');
        return ok;
    })().finally(() => {
        bootPromise = null;
    });

    return bootPromise;
}

if (typeof window !== 'undefined') {
    window.ensureLifeHudTaxiMenus = ensureLifeHudTaxiMenus;
}
