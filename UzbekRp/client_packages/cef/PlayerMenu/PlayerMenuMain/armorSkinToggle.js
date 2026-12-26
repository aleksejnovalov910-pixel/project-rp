(function () {
    const buttonId = 'armorSkinMenuButton';
    const panelId = 'armorSkinMenuPanel';
    let skins = [];

    function render() {
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const rows = skins.length ? skins.map(([skin, name]) => `
            <div class="armor-skin-row">
                <span>${name}</span>
                <button class="armor-skin-activate" data-skin="${skin}">Активировать</button>
                <button class="armor-skin-pack">Упаковать</button>
            </div>`).join('') : '<div class="armor-skin-empty">У вас нет скинов криминальной брони</div>';
        panel.innerHTML = `
            <div class="armor-skin-tabs"><button>НАКЛЕЙКИ</button><button>ПОКРАСКА</button><button class="active">БРОНЯ</button></div>
            <div class="armor-skin-list">${rows}</div>`;
        panel.querySelectorAll('.armor-skin-activate').forEach((node) => node.onclick = () => window.mp.trigger('client.playermenu.armor.activate', node.dataset.skin));
        panel.querySelectorAll('.armor-skin-pack').forEach((node) => node.onclick = () => window.mp.trigger('client.playermenu.armor.pack'));
    }

    window.__setArmorSkinList = (json) => {
        try { skins = JSON.parse(json); } catch (_) { skins = []; }
        render();
    };

    function create() {
        const style = document.createElement('style');
        style.textContent = '#armorSkinMenuButton{display:none;position:fixed;top:25px;left:125px;z-index:10001;border:0;background:transparent;color:#fff;font-size:38px;cursor:pointer}#armorSkinMenuPanel{display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10000;width:920px;min-height:420px;padding:68px 34px 34px;box-sizing:border-box;background:linear-gradient(180deg,#123d70,#052b52);color:#fff;font:20px Montserrat,Arial,sans-serif}.armor-skin-tabs{position:absolute;left:34px;top:36px;display:flex;gap:20px}.armor-skin-tabs button{width:150px;height:48px;border:0;border-radius:4px;background:#507596;color:#fff;font:700 16px Montserrat}.armor-skin-tabs .active{background:#809db7}.armor-skin-list{margin-top:20px}.armor-skin-row{height:66px;margin-bottom:12px;padding:0 18px;display:flex;align-items:center;background:#082d57}.armor-skin-row span{flex:1}.armor-skin-row button{border:0;border-radius:5px;color:#fff;font:700 16px Montserrat;height:40px;width:176px;margin-left:16px}.armor-skin-activate{background:linear-gradient(90deg,#9dff00,#04c90b)}.armor-skin-pack{background:linear-gradient(90deg,#4721ff,#b039ed)}.armor-skin-empty{padding:35px;text-align:center;color:#aac3db}';
        document.head.appendChild(style);
        const button = document.createElement('button');
        button.id = buttonId;
        button.textContent = '★';
        button.title = 'Стикеры, покраска и броня';
        button.onclick = () => {
            const panel = document.getElementById(panelId);
            panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
            if (panel.style.display === 'block') window.mp.trigger('client.playermenu.armor.open');
        };
        document.body.appendChild(button);
        const panel = document.createElement('div');
        panel.id = panelId;
        document.body.appendChild(panel);
        render();
    }

    setInterval(() => {
        if (!document.getElementById(buttonId)) create();
        const menu = window.palyerMainMenuMenu && window.palyerMainMenuMenu.vue;
        const visible = !!(menu && menu.loaded);
        document.getElementById(buttonId).style.display = visible ? 'block' : 'none';
        if (!visible) document.getElementById(panelId).style.display = 'none';
    }, 200);
})();
