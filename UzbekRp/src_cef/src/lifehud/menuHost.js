const HOST_ID = 'lifehudMenusHost';
const EMBEDDED_ID = 'embeddedMenus';
const POLL_MS = 50;
const MAX_WAIT_MS = 15000;

function findMenusHost() {
    const el = document.getElementById(HOST_ID);
    return el && el.isConnected ? el : null;
}

export function getEmbeddedMenusEl() {
    return document.getElementById(EMBEDDED_ID);
}

export function waitForMenusHost() {
    const existing = findMenusHost();
    if (existing) return Promise.resolve(existing);

    return new Promise((resolve) => {
        const started = Date.now();

        const tick = () => {
            const host = findMenusHost();
            if (host) {
                resolve(host);
                return;
            }

            if (Date.now() - started >= MAX_WAIT_MS) {
                resolve(null);
                return;
            }

            setTimeout(tick, POLL_MS);
        };

        tick();
    });
}
