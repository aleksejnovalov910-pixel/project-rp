export function bindLegacyHudStore(key, localSetter) {
    if (!window.hudStore) window.hudStore = {};

    const prev = window.hudStore[key];
    const usesLifeHud = typeof window.lifeHudBridge !== 'undefined';

    if (usesLifeHud && typeof prev === 'function') {
        window.hudStore[key] = (value) => {
            if (typeof localSetter === 'function') localSetter(value);
            prev(value);
        };
        return;
    }

    window.hudStore[key] = (value) => {
        if (typeof localSetter === 'function') localSetter(value);
    };
}
