const POPUP_CARD_STYLE = 'padding: 40px 40px 60px 40px;';
const POPUP_ACTIONS_STYLE =
    'position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); width: 520px; text-align: center;';

function clampCount(value, min, max) {
    let n = Math.floor(Number(value) || min);
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
}

function ensureRoot() {
    const parent = document.getElementById('dialog') || document.body;
    let root = document.getElementById('lifeHudQuantityPopupRoot');
    if (root) {
        if (root.parentNode !== parent) parent.appendChild(root);
        return root;
    }
    root = document.createElement('div');
    root.id = 'lifeHudQuantityPopupRoot';
    root.style.cssText =
        'position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;pointer-events:auto;background:rgba(0,0,0,0.35);';
    parent.appendChild(root);
    return root;
}

function closeQuantityPopup() {
    const root = document.getElementById('lifeHudQuantityPopupRoot');
    if (!root) return;
    root.classList.remove('is-open');
    root.classList.remove('lifeHud-qty-simple');
    root.style.display = 'none';
    root.innerHTML = '';
    window.__lifeHudQuantityPopupState = null;
    const dialog = document.getElementById('dialog');
    if (dialog) dialog.classList.remove('ped-talk-qty-active');
}

function showQuantityPopup(options) {
    const max = Math.max(1, Number(options.max) || 1);
    const initial = options.value != null ? clampCount(options.value, 1, max) : 1;
    const title = options.title || 'Количество';
    const confirmText = options.confirmText || 'Подтвердить';
    const cancelText = options.cancelText || 'Отменить';
    const hint = options.hint == null ? 'Введите количество' : options.hint;
    const simpleInput = options.simpleInput === true;

    const dialog = document.getElementById('dialog');
    if (dialog) dialog.classList.add('ped-talk-qty-active');

    const root = ensureRoot();
    root.style.background = simpleInput ? 'transparent' : 'rgba(0,0,0,0.35)';
    root.classList.toggle('lifeHud-qty-simple', simpleInput);
    root.innerHTML = simpleInput
        ? '<div style="position:relative;width:480px;height:220px;border-radius:7px;background:#172235;box-shadow:0 5px 18px rgba(0,0,0,.28);">' +
              '<div style="padding-top:48px;text-align:center;">' +
                  '<div class="yk-text s-18" style="color:#d8dfeb;">' + title + '</div>' +
                  '<div style="width:280px;height:42px;margin:14px auto 0;background:#101a2b;border-radius:4px;box-shadow:inset 0 2px 8px rgba(0,0,0,.3);">' +
                      '<input id="lifeHudQtyCount" type="text" inputmode="numeric" value="" style="width:100%;height:100%;padding:0 12px;border:0;outline:0;box-sizing:border-box;background:transparent;color:#fff;text-align:center;font-size:18px;">' +
                  '</div>' +
              '</div>' +
              '<div style="position:absolute;bottom:-17px;left:0;width:480px;text-align:center;">' +
                  '<button type="button" id="lifeHudQtyConfirm" class="yk-btn green s-18" style="width:180px;height:42px;">' + confirmText + '</button>' +
                  '<button type="button" id="lifeHudQtyCancel" class="yk-btn purple s-18 ml-10" style="width:180px;height:42px;">' + cancelText + '</button>' +
              '</div>' +
          '</div>'
        : '<div class="content-block center">' +
              '<div class="yk-block yk-content" style="' + POPUP_CARD_STYLE + '">' +
                  '<div class="yk-text w-6 s-18">' + title + '</div>' +
                  (hint ? '<div class="yk-text w-6 s-18" style="margin-top:40px;color:#495779;">' + hint + '</div>' : '') +
                  '<div class="d-flex center-align ' + (hint ? 'mt-5' : 'mt-40') + '">' +
                      '<div class="yk-input-block" style="width:255px">' +
                          '<input id="lifeHudQtyCount" class="yk-input" type="number" min="1" max="' + max + '" value="' + initial + '" placeholder="Количество">' +
                      '</div>' +
                  '</div>' +
              '</div>' +
              '<div style="' + POPUP_ACTIONS_STYLE + '">' +
                  '<button type="button" id="lifeHudQtyMax" class="yk-btn s-18 orange" style="width:120px;">MAX</button>' +
                  '<button type="button" id="lifeHudQtyConfirm" class="yk-btn s-18 green ml-10" style="width:180px;">' + confirmText + '</button>' +
                  '<button type="button" id="lifeHudQtyCancel" class="yk-btn s-18 purple ml-10" style="width:180px;">' + cancelText + '</button>' +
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
            const value = simpleInput
                ? String(inputEl && inputEl.value || '').trim()
                : clampCount(inputEl && inputEl.value, 1, max);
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
