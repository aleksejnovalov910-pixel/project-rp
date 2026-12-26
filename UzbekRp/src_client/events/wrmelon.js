let watermelonMarkers = [];
const pickUpDistance = 2.0;

// Загрузка точек от сервера
mp.events.add('loadWatermelonMarkers', (jsonList) => {
    watermelonMarkers = JSON.parse(jsonList);
});

// Удаление маркера, если уже собрали
mp.events.add('removeWatermelonMarker', (idx) => {
    watermelonMarkers.splice(idx, 1);
});

mp.keys.bind(0x45, false, function() { // E
    let player = mp.players.local;
    let myPos = player.position;
    for (let i = 0; i < watermelonMarkers.length; i++) {
        let marker = watermelonMarkers[i];
        let dist = mp.game.gameplay.getDistanceBetweenCoords(myPos.x, myPos.y, myPos.z, marker.x, marker.y, marker.z, true);
        if (dist < pickUpDistance) {
            mp.events.callRemote('tryPickupWatermelon'); // Отправляем на сервер попытку подобрать
            player.setVariable("lastWatermelonCheckPos", marker);
            break;
        }
    }
});

// Рисуем маркеры
mp.events.add('render', () => {
    let player = mp.players.local;
    let myPos = player.position;

    for (let i = 0; i < watermelonMarkers.length; i++) {
        let marker = watermelonMarkers[i];
        let dist = mp.game.gameplay.getDistanceBetweenCoords(myPos.x, myPos.y, myPos.z, marker.x, marker.y, marker.z, true);

        if (dist < 50) {
            mp.game.graphics.drawMarker(
                1, marker.x, marker.y, marker.z - 1.2, 0, 0, 0, 0, 0, 0,
                1.0, 1.0, 1.0, 0, 255, 0, 180, false, false, 2, false, "", "", false
            );
        }
        if (dist < 2.0) {
            mp.game.graphics.drawText("Нажмите E чтобы подобрать арбуз", [0.5, 0.93], {
                font: 4, color: [255,255,255,230], scale: [0.6, 0.6], outline: true
            });
        }
    }
});

// После авторизации игрок сам пишет /getwatermelons чтобы получить актуальные точки