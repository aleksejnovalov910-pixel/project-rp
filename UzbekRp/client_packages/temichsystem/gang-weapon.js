window.openGangWeaponMenu = function(gang) {
    document.getElementById('menuContainer').style.display = 'block';
    document.getElementById('gangTitle').innerText = " (" + gang + ")";
}

window.closeGangWeaponMenu = function() {
    document.getElementById('menuContainer').style.display = 'none';
    mp.trigger('gang_weapon:menuClosed'); // если нужно скрыть курсор на сервере
}

window.takeKit = function(kitId) {
    mp.trigger('gang_weapon:takeKit', kitId);
    // Кнопки сразу блокируются
    Array.from(document.querySelectorAll('.kit-list button')).forEach(btn => btn.disabled = true);
}

window.showGangHint = function(show, gang="") {
    document.getElementById('gangHint').style.display = show ? 'block' : 'none';
};
window.showGangCoolDown = function(minutes) {
    document.getElementById('cdText').innerText = `Ожидайте: Вы сможете взять оружие через ${minutes} мин.`;
    document.getElementById('gangCooldown').style.display = 'block';
    setTimeout(() => document.getElementById('gangCooldown').style.display = 'none', 4000);
}