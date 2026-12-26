/***
 * phoneEmit.js — dual-target push relay
 *
 * Redirects server-pushed phone events to BOTH:
 *  1. The main HUD CEF (Svelte) via mp.gui.emmit — keeps legacy phone working.
 *  2. The standalone phone CEF via phoneBrowser.execute — powers the new UI.
 *
 * Usage: replace all mp.gui.emmit(`window.listernEvent(...)`) calls
 * in src_client/phone/*.js with global.phoneEmit(eventName, ...args).
 */

global.phoneEmit = function phoneEmit(eventName, ...args) {
    // 1. Legacy path — main HUD CEF (Svelte)
    try {
        const rendered = args.map((a) => {
            if (typeof a === 'number' || typeof a === 'boolean') return String(a);
            if (typeof a === 'string') return `'${a.replace(/'/g, "\\'")}'`;
            return JSON.stringify(a);
        }).join(', ');
        mp.gui.emmit(
            `window.listernEvent ('${eventName}'${rendered ? ', ' + rendered : ''})`
        );
    } catch (e) {}

    // 2. Smartphone2 iframe (only when open)
    try {
        if (
            typeof global.isPhoneBrowserOpen === 'function' &&
            global.isPhoneBrowserOpen() &&
            typeof global.smartphoneBrowserExecute === 'function'
        ) {
            const payload = JSON.stringify({ event: eventName, args: args });
            global.smartphoneBrowserExecute(
                `if (window.phoneListernEvent) window.phoneListernEvent(${payload});`
            );
        }
    } catch (e) {}

    if (typeof global.smartphonePhoneEmit === 'function') {
        global.smartphonePhoneEmit(eventName, ...args);
    }
};
