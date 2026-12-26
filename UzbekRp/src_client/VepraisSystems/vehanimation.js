// Ловим нажатие L (можно заменить на свой обработчик, если уже есть логика блокировки)
mp.keys.bind(0x4C, false, () => { // 0x4C = L
    let player = mp.players.local;
    if (!player.vehicle || player.seat !== -1) return; // Должен быть в авто, быть водителем

    // Сообщаем серверу: нажали L для закрытия/открытия
    mp.events.callRemote('vehicleLock');
});

// Проигрываем анимацию с ключом
mp.events.add('playKeyAnim', () => {
    let dict = "anim@mp_player_intmenu@key_fob@"; // стандартная анимация GTA Online "клацанье ключом"
    let name = "fob_click";
    mp.game.streaming.requestAnimDict(dict);

    let interval = setInterval(() => {
        if (mp.game.streaming.hasAnimDictLoaded(dict)) {
            clearInterval(interval);

            let player = mp.players.local;
            player.taskPlayAnim(
                dict,
                name,
                4.0, // скорость
                -1,   // длительность
                -1,   // флаг
                49,   // флаг - верхняя часть тела, looped
                false,
                false,
                false
            );

            // Через 1.1 секунды сбрасываем анимацию
            setTimeout(() => {
                player.clearTasks();
            }, 1100);
        }
    }, 10);
});