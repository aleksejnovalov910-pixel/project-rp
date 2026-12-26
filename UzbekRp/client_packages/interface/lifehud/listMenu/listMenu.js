function ensureListMenuWrapper() {
    let wrap = document.getElementById('listMenuWrapper');
    if (wrap) return wrap;

    wrap = document.createElement('div');
    wrap.id = 'listMenuWrapper';
    wrap.className = 'lifehud-list-menu-wrapper';

    const block = document.createElement('div');
    block.id = 'listMenuBlock';
    block.className = 'lifehud-list-menu-block';
    wrap.appendChild(block);

    const host = document.getElementById('lifehudMenusHost') || document.body;
    host.appendChild(wrap);
    return wrap;
}

function getListMenuBlockEl() {
    return ensureListMenuWrapper().querySelector('#listMenuBlock');
}

function hideLegacyListMenuBlock() {
    const legacy = document.querySelector('#lifehudCoreHost #listMenuBlock');
    if (!legacy || legacy === getListMenuBlockEl()) return;
    legacy.innerHTML = '';
    legacy.style.display = 'none';
    legacy.style.pointerEvents = 'none';
}

function setListMenuWrapperVisible(show) {
    const wrap = ensureListMenuWrapper();
    wrap.classList.toggle('lifehud-list-menu-open', !!show);
    wrap.style.display = show ? 'flex' : 'none';
    wrap.style.pointerEvents = show ? 'auto' : 'none';
    wrap.style.visibility = show ? 'visible' : 'hidden';
    wrap.style.opacity = show ? '1' : '0';

    if (show) {
        hideLegacyListMenuBlock();
        document.body.classList.add('lifehud-list-menu-open');
        document.body.classList.add('lifehud-embedded-menu-front');
    } else {
        document.body.classList.remove('lifehud-list-menu-open');
        document.body.classList.remove('lifehud-embedded-menu-front');
    }
}

function triggerListMenuClick(itemIndex) {
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('client_listMenu_click', itemIndex);
    }
    if (typeof rpc !== 'undefined' && typeof rpc.triggerClient === 'function') {
        rpc.triggerClient('client_listMenu_click', itemIndex);
    } else if (typeof window.rpc !== 'undefined' && typeof window.rpc.triggerClient === 'function') {
        window.rpc.triggerClient('client_listMenu_click', itemIndex);
    }
}

function prepareListMenuLayout(variant) {
    const wrap = ensureListMenuWrapper();
    wrap.className = 'lifehud-list-menu-wrapper';

    if (variant === 'faction-select') {
        wrap.classList.add('listMenu-faction-select');
        wrap.innerHTML = '';

        const panel = document.createElement('div');
        panel.className = 'listMenu-panel';

        const block = document.createElement('div');
        block.id = 'listMenuBlock';
        block.className = 'lifehud-list-menu-block listMenu-scroll';

        const closeBtn = document.createElement('div');
        closeBtn.id = 'listMenuCloseBtn';
        closeBtn.className = 'listMenu-close-btn yk-text s-17';

        panel.appendChild(block);
        panel.appendChild(closeBtn);
        wrap.appendChild(panel);

        return {
            wrap,
            block,
            closeBtn,
        };
    }

    wrap.innerHTML = '';
    const block = document.createElement('div');
    block.id = 'listMenuBlock';
    block.className = 'lifehud-list-menu-block';
    wrap.appendChild(block);

    return {
        wrap,
        block,
        closeBtn: null,
    };
}

function bindListMenuItem(label, itemIndex, target) {
    const el = $(`<div class="listMenu-item-block yk-text s-17">${label}</div>`);
    el.on('mouseenter', function onEnter() {
        $(this).addClass('listMenu-item-block-hover');
    });
    el.on('mouseleave', function onLeave() {
        $(this).removeClass('listMenu-item-block-hover');
    });
    el.on('click', () => {
        triggerListMenuClick(itemIndex);
    });
    target.append(el);
}

function createListMenu(config) {
    const cfg = config || {};
    const variant = cfg.variant || 'default';
    setListMenuWrapperVisible(true);

    const layout = prepareListMenuLayout(variant);
    const block = $(layout.block);
    block.html('');

    if (variant !== 'faction-select') {
        block.css('top', '50%').css('left', '50%').css('transform', 'translateX(-50%) translateY(-50%)');

        const pos = cfg.toPlayer;
        if (pos != null && pos[0] !== 0 && pos[1] !== 0) {
            block
                .css('top', `${100 * pos[1]}%`)
                .css('left', `${100 * pos[0]}%`)
                .css('transform', 'translateX(60px) translateY(-180px)');
        }
    }

    const labels = (cfg.items || []).map((item) => (Array.isArray(item) ? item[0] : item));

    if (variant === 'faction-select') {
        const factionLabels = labels.length > 1 ? labels.slice(0, -1) : labels;
        const closeLabel = cfg.closeLabel || (labels.length > 1 ? labels[labels.length - 1] : 'Закрыть');
        const closeIndex = labels.length > 1 ? labels.length - 1 : factionLabels.length;

        factionLabels.forEach((label, index) => {
            bindListMenuItem(label, index, block);
        });

        if (layout.closeBtn) {
            layout.closeBtn.textContent = closeLabel;
            layout.closeBtn.onclick = () => {
                triggerListMenuClick(closeIndex);
            };
        }
        return;
    }

    labels.forEach((label, index) => {
        bindListMenuItem(label, index, block);
    });
}

function hideListMenu() {
    const blockEl = getListMenuBlockEl();
    if (blockEl) blockEl.innerHTML = '';
    setListMenuWrapperVisible(false);
}

if (typeof rpc !== 'undefined' && typeof rpc.on === 'function') {
    rpc.on('client_browser_listMenu_open', createListMenu);
    rpc.on('client_browser_listMenu_hide', hideListMenu);
} else if (typeof window.rpc !== 'undefined' && typeof window.rpc.on === 'function') {
    window.rpc.on('client_browser_listMenu_open', createListMenu);
    window.rpc.on('client_browser_listMenu_hide', hideListMenu);
}

window.lifeHud_openListMenu = createListMenu;
window.lifeHud_hideListMenu = hideListMenu;
window.lifeHud_isListMenuVisible = () => {
    const wrap = document.getElementById('listMenuWrapper');
    return !!(wrap && wrap.classList.contains('lifehud-list-menu-open'));
};
