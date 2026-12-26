const localPlayer = mp.players.local;

const state = {
    active: false,
    ready: false,
    position: null,
    progressVisible: false,
};

let lastProgressValue = -1;

function hideProgress() {
    if (!state.progressVisible) return;
    state.progressVisible = false;
    lastProgressValue = -1;
    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressStop==='function')h.progressStop();else if(typeof h.$set==='function')h.$set(h,'progress',null);else h.progress=null;}catch(e){}})();`);
}

function showProgress(value) {
    const clamped = Math.max(0, Math.min(100, Number(value) || 0));
    if (!state.progressVisible) {
        state.progressVisible = true;
        lastProgressValue = clamped;
        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;var p={desc:'Ограбление оружейного магазина',value:${clamped},interval:200};if(typeof h.progressStart==='function'){h.progressStart(p.desc,p.value,p.interval);}else if(typeof h.$set==='function'){h.$set(h,'progress',p);}else{h.progress=p;}}catch(e){}})();`);
        return;
    }

    if (lastProgressValue === clamped) return;
    lastProgressValue = clamped;
    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressValue==='function'){h.progressValue(${clamped});}else if(h.progress&&typeof h.$set==='function'){h.$set(h.progress,'value',${clamped});}else if(h.progress){h.progress.value=${clamped};}}catch(e){}})();`);
}

gm.events.add('client.gunStoreHoldUp.start', (bizId, x, y, z) => {
    try {
        state.active = true;
        state.ready = false;
        state.position = new mp.Vector3(Number(x), Number(y), Number(z));
        showProgress(0);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunStoreHoldUp', 'start', e.toString());
    }
});

gm.events.add('client.gunStoreHoldUp.progress', (value) => {
    try {
        if (!state.active || state.ready) return;
        showProgress(value);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunStoreHoldUp', 'progress', e.toString());
    }
});

gm.events.add('client.gunStoreHoldUp.ready', () => {
    try {
        state.active = true;
        state.ready = true;
        hideProgress();
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunStoreHoldUp', 'ready', e.toString());
    }
});

gm.events.add('client.gunStoreHoldUp.end', () => {
    try {
        hideProgress();
        state.active = false;
        state.ready = false;
        state.position = null;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunStoreHoldUp', 'end', e.toString());
    }
});

gm.events.add('render', () => {
    try {
        if (!(global.loggedin && global.showhud && state.ready && state.position)) return;
        if (mp.game.system.vdist(
            localPlayer.position.x, localPlayer.position.y, localPlayer.position.z,
            state.position.x, state.position.y, state.position.z
        ) > 8) return;

        mp.game.graphics.drawText('Нажмите E или G, чтобы забрать лут', [state.position.x, state.position.y, state.position.z + 1.2], {
            font: 0,
            color: [255, 255, 255, 230],
            outline: true,
            scale: [0.35, 0.35],
            centre: true,
        });
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunStoreHoldUp', 'render', e.toString());
    }
});

global.gunStoreHoldUpTryTake = () => {
    try {
        if (!global.loggedin || global.chatActive || global.menuCheck() || !state.ready) return false;
        mp.events.callRemote('server.gunStoreHoldUp.takeLoot');
        return true;
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/gunStoreHoldUp', 'gunStoreHoldUpTryTake', e.toString());
        return false;
    }
};
