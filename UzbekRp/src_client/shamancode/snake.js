let crawlplayer = mp.players.local;
crawlplayer.crawl = false;

let crawlInterval = null;
let standUpTimer = null;
let anim;
let timeoutAnim;

const SNAKE_BIND_INDEX = 61;

function getSnakeKey() {
    const binder = global.userBinder && global.userBinder[SNAKE_BIND_INDEX];
    return binder ? parseInt(binder.keyCode, 10) || 0 : 0;
}

function canStartCrawl() {
    if (crawlplayer.vehicle || crawlplayer.isTypingInTextChat || global.cuffed) return false;
    if (typeof global.hasPortBox === 'function' && global.hasPortBox()) return false;
    if (!global.loggedin || global.chatActive || global.menuCheck() || global.isDeath === true || global.isDemorgan === true || global.attachedtotrunk || global.localplayer.isInAnyVehicle(false) || global.localplayer.isFalling() || global.localplayer.isCuffed() || global.localplayer.isFatallyInjured() || global.localplayer.isShooting() || global.localplayer.isSwimming() || global.localplayer.isClimbing()) return false;
    return true;
}

function startCrawl() {
    if (crawlplayer.crawl || !canStartCrawl()) return;

    if (standUpTimer) {
        clearTimeout(standUpTimer);
        standUpTimer = null;
    }

    crawlInterval = setInterval(handleControls, 0);
    crawlplayer.crawl = true;
    mp.game.streaming.requestAnimDict('move_crawlprone2crawlfront');
    mp.events.callRemote('Snake', true);
    crawlplayer.taskPlayAnim(
        'move_crawlprone2crawlfront',
        'front',
        8.0,
        1000,
        -1,
        2,
        0,
        false,
        false,
        false
    );
}

function stopCrawl() {
    if (!crawlplayer.crawl) return;

    crawlplayer.crawl = false;
    if (crawlInterval) {
        clearInterval(crawlInterval);
        crawlInterval = null;
    }
    anim = undefined;
    if (timeoutAnim) {
        clearTimeout(timeoutAnim);
        timeoutAnim = undefined;
    }
    crawlplayer.clearTasks();
    crawlplayer.clearSecondaryTask();
    mp.events.callRemote('Snake', false);
}

function scheduleStandUp() {
    if (!crawlplayer.crawl || standUpTimer) return;

    standUpTimer = setTimeout(() => {
        standUpTimer = null;
        stopCrawl();
    }, 1000);
}

function cancelStandUp() {
    if (!standUpTimer) return;
    clearTimeout(standUpTimer);
    standUpTimer = null;
}

global.binderFunctions.Snake = () => {
    startCrawl();
};

mp.events.add('render', () => {
    if (!crawlplayer.crawl) return;

    const snakeKey = getSnakeKey();
    if (snakeKey && mp.keys.isDown(snakeKey)) {
        cancelStandUp();
        return;
    }

    scheduleStandUp();
});

function playCrawlAnim(dict, animName) {
    if (anim === animName || timeoutAnim) return;
    anim = animName;
    const timer = mp.game.entity.getEntityAnimDuration(dict, animName);
    mp.game.streaming.requestAnimDict(dict);
    crawlplayer.taskPlayAnim(dict, animName, 8.0, 1000, -1, 2, 0, false, false, false);
    timeoutAnim = setTimeout(() => {
        anim = undefined;
        timeoutAnim = undefined;
    }, (timer - 0.1) * 1000);
}

function handleControls() {
    if (!crawlplayer.crawl || crawlplayer.isCuffed()) return;

    const dict = 'move_crawl';
    const rotation = crawlplayer.getRotation(2);

    mp.game.controls.disableControlAction(0, 32, true);
    mp.game.controls.disableControlAction(0, 33, true);
    mp.game.controls.disableControlAction(0, 34, true);
    mp.game.controls.disableControlAction(0, 35, true);

    const leftPressed = mp.game.controls.isDisabledControlPressed(0, 34);
    const rightPressed = mp.game.controls.isDisabledControlPressed(0, 35);
    const backPressed = mp.game.controls.isDisabledControlPressed(0, 33);

    if (leftPressed) {
        crawlplayer.setRotation(rotation.x, rotation.y, rotation.z + 0.2, 2, true);
        playCrawlAnim(dict, 'onfront_fwd');
    }

    if (rightPressed) {
        crawlplayer.setRotation(rotation.x, rotation.y, rotation.z - 0.2, 2, true);
        playCrawlAnim(dict, 'onfront_fwd');
    }

    if (backPressed) {
        playCrawlAnim(dict, 'onfront_bwd');
    }
}
