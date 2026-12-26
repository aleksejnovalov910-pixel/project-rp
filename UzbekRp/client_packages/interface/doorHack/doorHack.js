// doorHackGame — GTA5RP lockpick minigame (1:1 from doorHackGame-GTA5RP-dump)

function doorHackSendServerEnd(success) {
    if (typeof rpc !== 'undefined' && typeof rpc.triggerServer === 'function') {
        rpc.triggerServer('server_house_hackDoor_end', success);
        return;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('__call_remote_event', 'server_house_hackDoor_end', success);
    }
}

let doorHackActive = false;
let doorHackTickTimer = null;
let doorHackTimeoutTimer = null;
let doorHackOnKeyUp = null;

function stopDoorHackGame() {
    doorHackActive = false;
    if (doorHackOnKeyUp) {
        try { $('body').unbind('keyup', doorHackOnKeyUp); } catch (e) {}
        doorHackOnKeyUp = null;
    }
    if (doorHackTickTimer) {
        clearInterval(doorHackTickTimer);
        doorHackTickTimer = null;
    }
    if (doorHackTimeoutTimer) {
        clearTimeout(doorHackTimeoutTimer);
        doorHackTimeoutTimer = null;
    }
    $('#doorHackGameContent').hide();
}

function startDoorHackGame() {
    stopDoorHackGame();

    let activeChannel = 0;
    let moveLock = false;
    let liftLock = false;

    const pins = [
        { top: 35, fix: false, object: $('#doorKey1') },
        { top: 35, fix: false, object: $('#doorKey2') },
        { top: 35, fix: false, object: $('#doorKey3') }
    ];
    pins.forEach((pin) => pin.object.css('top', pin.top + 'px').removeClass('active'));

    const pick = $('#doorHackUse');
    pick.css('left', '-230px');

    function finish(success) {
        if (!doorHackActive) return;
        stopDoorHackGame();
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_house_hackDoor_end');
        }
        doorHackSendServerEnd(success);
    }

    function handleKey(key) {
        if (!doorHackActive) return;
        if (key === 39) {
            if (moveLock === true) return;
            if (activeChannel === 2) return;
            activeChannel++;
            if (activeChannel === 1) pick.css('left', '-145px');
            if (activeChannel === 2) pick.css('left', '-55px');
            moveLock = true;
            setTimeout(() => { moveLock = false; }, 700);
        }
        if (key === 37) {
            if (moveLock === true) return;
            if (activeChannel === 0) return;
            activeChannel--;
            if (activeChannel === 0) pick.css('left', '-230px');
            if (activeChannel === 1) pick.css('left', '-145px');
            moveLock = true;
            setTimeout(() => { moveLock = false; }, 700);
        }
        if (key === 38) {
            if (liftLock === true) return;
            const pin = pins[activeChannel];
            if (!pin.fix && pin.top >= 6) {
                pin.top -= 5;
                pin.object.css('top', pin.top + 'px');
            }
            pick.css('transform', 'rotate(-10deg)');
            setTimeout(() => pick.css('transform', 'rotate(0deg)'), 300);
            liftLock = true;
            setTimeout(() => { liftLock = false; }, 400);
        }
        if (key === 32) {
            const pin = pins[activeChannel];
            if (pin.fix) return;
            if (pin.top <= 6) {
                pin.fix = true;
                pin.top = 1;
                pin.object.css('top', pin.top + 'px');
                pin.object.addClass('active');
                if (pins.filter((p) => p.fix).length === 3) finish(true);
            } else {
                liftLock = true;
                setTimeout(() => { liftLock = false; }, 2000);
            }
        }
    }

    doorHackOnKeyUp = function (e) {
        handleKey(e.which);
    };

    $('#doorHackGameContent').show();
    doorHackActive = true;
    $('body').bind('keyup', doorHackOnKeyUp);

    doorHackTickTimer = setInterval(() => {
        if (!doorHackActive) return;
        pins.forEach((pin) => {
            if (!pin.fix && pin.top < 35) {
                pin.top += 5.5 / 60;
                pin.object.css('top', pin.top + 'px');
            }
        });
    }, 1000 / 60);

    doorHackTimeoutTimer = setTimeout(() => finish(false), 50000);
}

window.__doorHackOnKey = function (keyCode) {
    if (!doorHackActive || !doorHackOnKeyUp) return;
    doorHackOnKeyUp({ which: Number(keyCode) || 0 });
};

window.startDoorHackGame = startDoorHackGame;
window.stopDoorHackGame = stopDoorHackGame;
