const POPUP_CARD_STYLE = 'padding: 40px 40px 60px 40px;';
const POPUP_ACTIONS_STYLE =
    'position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); width: 520px; text-align: center;';
const DUMP_CARD_STYLE = 'padding: 50px 0px 100px 0px; position: relative;';
const DUMP_ACTIONS_STYLE =
    'position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); width: 480px; text-align: center;';

function clampCount(value, min, max) {
    let n = Math.floor(Number(value) || min);
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
}

function ensureRoot(preferDialog) {
    const dialog = preferDialog ? document.getElementById('dialog') : null;
    const parent = dialog || document.body;
    let root = document.getElementById('lifeHudQuantityPopupRoot');
    if (root) {
        if (root.parentNode !== parent) parent.appendChild(root);
        return root;
    }
    root = document.createElement('div');
    root.id = 'lifeHudQuantityPopupRoot';
    root.style.cssText =
        'position:fixed;inset:0;z-index:10000001;display:none;align-items:center;justify-content:center;pointer-events:auto;background:rgba(0,0,0,0.35);';
    parent.appendChild(root);
    return root;
}

function closeQuantityPopup() {
    const root = document.getElementById('lifeHudQuantityPopupRoot');
    if (!root) return;
    root.classList.remove('is-open');
    root.style.display = 'none';
    root.innerHTML = '';
    window.__lifeHudQuantityPopupState = null;
    const dialog = document.getElementById('dialog');
    if (dialog) dialog.classList.remove('ped-talk-qty-active');
}

function showQuantityPopup(options) {
    const max = Math.max(1, Number(options.max) || 1);
    const initial = options.value != null ? clampCount(options.value, 1, max) : 1;
    const title = options.title != null ? options.title : 'Количество';
    const confirmText = options.confirmText || 'Подтвердить';
    const cancelText = options.cancelText || 'Отмена';
    const hint = options.hint != null ? options.hint : 'Введите количество';
    const showMax = options.showMax !== false;
    const dumpStyle = options.dumpStyle === true;

    const dialog = document.getElementById('dialog');
    if (dialog) dialog.classList.add('ped-talk-qty-active');

    const root = ensureRoot(!!dialog);
    if (dumpStyle) {
        root.style.background = 'transparent';
        root.style.alignItems = 'center';
        root.style.justifyContent = 'center';
    } else {
        root.style.background = 'rgba(0,0,0,0.35)';
    }

    const hintHtml = hint
        ? '<div class="yk-text w-6 s-18" style="margin-top: 40px; color: #495779;">' + hint + '</div>'
        : '';
    const maxBtnHtml = showMax
        ? '<button type="button" id="lifeHudQtyMax" class="yk-btn s-18 orange" style="width: 120px;">MAX</button>'
        : '';
    const confirmMargin = showMax ? ' ml-10' : '';
    const cardStyle = dumpStyle ? DUMP_CARD_STYLE : POPUP_CARD_STYLE;
    const actionsStyle = dumpStyle ? DUMP_ACTIONS_STYLE : POPUP_ACTIONS_STYLE;
    const inputWidth = dumpStyle ? '280px' : '255px';
    const titleClass = dumpStyle ? 'yk-text s-18' : 'yk-text w-6 s-18';
    const inputWrapClass = dumpStyle
        ? 'd-flex column center list-mt-10'
        : 'd-flex center-align mt-5';

    root.innerHTML =
        '<div class="content-block center">' +
            '<div class="yk-block yk-content" style="' + cardStyle + '">' +
                '<div class="' + titleClass + '">' + title + '</div>' +
                hintHtml +
                '<div class="' + inputWrapClass + '">' +
                    '<div class="yk-input-block' + (dumpStyle ? ' mt-10' : '') + '" style="width: ' + inputWidth + '">' +
                        '<input id="lifeHudQtyCount" class="yk-input" type="number" min="1" max="' + max + '" value="' + initial + '" placeholder="Количество">' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div style="' + actionsStyle + '">' +
                maxBtnHtml +
                '<button type="button" id="lifeHudQtyConfirm" class="yk-btn s-18 green' + confirmMargin + '" style="width: 180px;">' + confirmText + '</button>' +
                '<button type="button" id="lifeHudQtyCancel" class="yk-btn s-18 purple ml-10" style="width: 180px;">' + cancelText + '</button>' +
            '</div>' +
        '</div>';

    root.style.display = 'flex';
    root.classList.add('is-open');

    const inputEl = document.getElementById('lifeHudQtyCount');
    if (inputEl) {
        setTimeout(() => {
            try { inputEl.focus(); inputEl.select(); } catch (e) {}
        }, 0);
    }

    const cancelBtn = document.getElementById('lifeHudQtyCancel');
    if (cancelBtn) cancelBtn.onclick = () => {
        if (typeof options.onCancel === 'function') options.onCancel();
        closeQuantityPopup();
    };

    const maxBtn = document.getElementById('lifeHudQtyMax');
    if (maxBtn) {
        maxBtn.onclick = () => {
            if (inputEl) {
                inputEl.value = max;
                try { inputEl.focus(); inputEl.select(); } catch (e) {}
            }
        };
    }

    const confirmBtn = document.getElementById('lifeHudQtyConfirm');
    if (confirmBtn) {
        confirmBtn.onclick = () => {
            const value = clampCount(inputEl && inputEl.value, 1, max);
            if (typeof options.onConfirm === 'function') options.onConfirm(value);
            closeQuantityPopup();
        };
    }
}

export function openQuantityPopup(options) {
    if (!options || typeof options.onConfirm !== 'function') return false;
    showQuantityPopup(options);
    return true;
}

export function closeLifeHudQuantityPopup() {
    closeQuantityPopup();
}

if (typeof window !== 'undefined') {
    window.openLifeHudQuantityPopup = openQuantityPopup;
    window.closeLifeHudQuantityPopup = closeLifeHudQuantityPopup;
}
