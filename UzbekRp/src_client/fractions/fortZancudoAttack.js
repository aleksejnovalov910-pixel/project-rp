const state = {
    attackBlip: null,
    repairBlip: null,
    progressVisible: false,
    empTimer: null,
    empStartedAt: 0,
    empDurationSec: 0,
    repairDurationSec: 0,
    lightsOut: false,
    active: false,
};

const LIGHT_INDICES = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15];

function hideProgress() {
    if (!state.progressVisible) return;
    state.progressVisible = false;
    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressStop==='function')h.progressStop();else if(typeof h.$set==='function')h.$set(h,'progress',null);else h.progress=null;}catch(e){}})();`);
}

function showProgress(description, value) {
    const clamped = Math.max(0, Math.min(100, Number(value) || 0));
    if (!state.progressVisible) {
        state.progressVisible = true;
        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;var p={desc:${JSON.stringify(String(description || ''))},value:${clamped},interval:200};if(typeof h.progressStart==='function'){h.progressStart(p.desc,p.value,p.interval);}else if(typeof h.$set==='function'){h.$set(h,'progress',p);}else{h.progress=p;}}catch(e){}})();`);
        return;
    }

    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressValue==='function'){h.progressValue(${clamped});}else if(h.progress&&typeof h.$set==='function'){h.$set(h.progress,'value',${clamped});}else if(h.progress){h.progress.value=${clamped};}}catch(e){}})();`);
}

function clearEmpTimer() {
    if (state.empTimer) {
        clearInterval(state.empTimer);
        state.empTimer = null;
    }
}

function setFortLights(out) {
    try {
        LIGHT_INDICES.forEach((i) => {
            try { mp.game.graphics.setLightsState(i, !!out); } catch (e) {}
        });
        // SET_ARTIFICIAL_LIGHTS_STATE
        try { mp.game.invoke('0xE2B187C0939B3D32', !out); } catch (e) {}
        state.lightsOut = !!out;
    } catch (e) {}
}

function destroyAttackBlip() {
    if (state.attackBlip) {
        try { state.attackBlip.destroy(); } catch (e) {}
        state.attackBlip = null;
    }
}

function destroyRepairBlip() {
    if (state.repairBlip) {
        try { state.repairBlip.destroy(); } catch (e) {}
        state.repairBlip = null;
    }
}

gm.events.add('client.fortZancudoAttack.empStart', (durationSec) => {
    try {
        clearEmpTimer();
        state.empDurationSec = Math.max(1, Number(durationSec) || 15);
        state.empStartedAt = Date.now();
        showProgress('Активация ЭМИ', 0);

        state.empTimer = setInterval(() => {
            const elapsedSec = (Date.now() - state.empStartedAt) / 1000;
            const progress = Math.min(100, (elapsedSec / state.empDurationSec) * 100);
            showProgress('Активация ЭМИ', progress);

            if (elapsedSec < state.empDurationSec) return;

            clearEmpTimer();
            hideProgress();
            mp.events.callRemote('server.fortZancudoAttack.empFinish', true);
        }, 200);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fortZancudoAttack', 'empStart', e.toString());
    }
});

gm.events.add('client.fortZancudoAttack.repairStart', (durationSec, progressSec) => {
    try {
        state.repairDurationSec = Math.max(1, Number(durationSec) || 420);
        const progress = Math.max(0, Math.min(100, ((Number(progressSec) || 0) / state.repairDurationSec) * 100));
        showProgress('Восстановление питания ФЗ', progress);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fortZancudoAttack', 'repairStart', e.toString());
    }
});

gm.events.add('client.fortZancudoAttack.repairProgress', (progressSec, durationSec) => {
    try {
        const duration = Math.max(1, Number(durationSec) || state.repairDurationSec || 420);
        const progress = Math.max(0, Math.min(100, ((Number(progressSec) || 0) / duration) * 100));
        showProgress('Восстановление питания ФЗ', progress);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fortZancudoAttack', 'repairProgress', e.toString());
    }
});

gm.events.add('client.fortZancudoAttack.repairEnd', () => {
    hideProgress();
});

gm.events.add('client.fortZancudoAttack.start', (x, y, z, attackerName, rx, ry, rz) => {
    try {
        state.active = true;
        destroyAttackBlip();
        destroyRepairBlip();
        setFortLights(true);
        state.attackBlip = mp.blips.new(478, new mp.Vector3(Number(x), Number(y), Number(z)), {
            name: `Нападение на ФЗ${attackerName ? `: ${attackerName}` : ''}`,
            color: 1,
            scale: 1.2,
            shortRange: false,
            alpha: 255,
        });
        if (rx != null && ry != null && rz != null) {
            state.repairBlip = mp.blips.new(402, new mp.Vector3(Number(rx), Number(ry), Number(rz)), {
                name: 'Починка электричества ФЗ',
                color: 1,
                scale: 1.0,
                shortRange: false,
                alpha: 255,
            });
        }
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/fortZancudoAttack', 'start', e.toString());
    }
});

gm.events.add('client.fortZancudoAttack.end', () => {
    state.active = false;
    clearEmpTimer();
    hideProgress();
    destroyAttackBlip();
    destroyRepairBlip();
    setFortLights(false);
});
