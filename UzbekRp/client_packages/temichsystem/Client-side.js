let currentGang = null;
let canInteract = false;

// Следим за входом в колшейп
mp.events.add('playerEnterColshape', (shape) => {
    if(shape.getVariable('GANG_WEAPON_BOT')) {
        canInteract = true;
        currentGang = shape.getVariable('GANG_WEAPON_BOT');
        mp.gui.execute(`window.showGangHint(true, "${currentGang}")`);
    }
});
mp.events.add('playerExitColshape', (shape) => {
    if(currentGang) {
        canInteract = false;
        currentGang = null;
        mp.gui.execute(`window.showGangHint(false)`);
    }
});
// При нажатии E
mp.events.add('render', () => {
    if(canInteract && mp.game.controls.isControlJustReleased(0, 38)) { // E
        mp.events.callRemote('gang_weapon:tryRequestWeapons', currentGang);
    }
});

// Открытие меню
mp.events.add('gang_weapon:openMenu', (gang) => {
    mp.gui.cursor.show(true, true);
    mp.gui.execute(`window.openGangWeaponMenu('${gang}')`);
});

// Жёсткая защита от двойных нажатий не обязательна
mp.events.add('gang_weapon:cooldown', (minutes) => {
    mp.gui.execute(`window.showGangCoolDown(${minutes})`);
});
mp.events.add('gang_weapon:success', (gang) => {
    mp.gui.cursor.show(false, false);
    mp.gui.execute(`window.closeGangWeaponMenu()`);
});