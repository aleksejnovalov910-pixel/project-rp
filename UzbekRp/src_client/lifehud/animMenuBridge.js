let animMenuOpen = false;
let animScenarioPlay = false;

function closeAnimMenu() {
    if (!animMenuOpen) return;
    animMenuOpen = false;
    if (typeof global.lifeHudCloseMenu === 'function') {
        global.lifeHudCloseMenu('animMenu');
    }
    global.menuClose();
}

global.closeAnimMenu = closeAnimMenu;

function registerAnimRpc(name, handler) {
    if (global.rpc && typeof global.rpc.register === 'function') {
        global.rpc.register(name, handler);
    }
}

registerAnimRpc('__client_animMenu_startPlayAnim', (anim) => {
    try {
        if (!anim) return false;
        const key = anim.key || `${anim.categoryId}_${anim.animId}`;
        mp.events.call('client.animation.play', key);
        return true;
    } catch (e) {
        return false;
    }
});

registerAnimRpc('__client_animMenu_stopPlayAnim', () => {
    try {
        mp.events.call('client.animation.stop');
        animScenarioPlay = false;
        return true;
    } catch (e) {
        return false;
    }
});

registerAnimRpc('__client_animMenu_startPlayScenario', () => false);
registerAnimRpc('__client_animMenu_selectWalkStyle', () => true);
registerAnimRpc('__client_animMenu_selectMood', () => true);
registerAnimRpc('__client_animMenu_selectWeaponAnim', () => true);

registerAnimRpc('__client_animMenu_saveFavoriteList', (list) => {
    try {
        mp.events.call('client.animation.favorite', JSON.stringify(list || []));
        return true;
    } catch (e) {
        return false;
    }
});

registerAnimRpc('__client_animMenu_saveFastAnimBinder', (list) => {
    try {
        mp.events.call('client.animation.bind', JSON.stringify(list || []));
        return true;
    } catch (e) {
        return false;
    }
});

gm.events.add('client.lifehud.animMenu.open', (favoriteJson, bindJson) => {
    try {
        if (typeof global.hasPortBox === 'function' && global.hasPortBox()) return;
        if (global.menuCheck && global.menuCheck()) return;
        animMenuOpen = true;
        global.menuOpen(true);
        if (typeof global.lifeHudOpenMenu === 'function') {
            global.lifeHudOpenMenu('animMenu', {
                favoriteJson: favoriteJson || '[]',
                bindJson: bindJson || '[]',
            });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'lifehud/animMenuBridge', 'open', e.toString());
    }
});

gm.events.add('client.lifehud.animMenu.close', () => {
    closeAnimMenu();
});
