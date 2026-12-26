const localPlayer = mp.players.local;

if (typeof global.actionAntiFlood !== 'function') {
    global.actionAntiFlood = (name, time) => global.antiFlood(name, time);
}

if (typeof global.isPlayerDeath === 'undefined') {
    Object.defineProperty(global, 'isPlayerDeath', {
        get() { return !!global.isDeath; },
        configurable: true,
    });
}

if (typeof global.disableAllAction === 'undefined') global.disableAllAction = false;
if (typeof global.disableAnimList === 'undefined') global.disableAnimList = false;
if (typeof global.enableCameraOnDisabled === 'undefined') global.enableCameraOnDisabled = false;
if (typeof global.fingerPointingEnableOutSync === 'undefined') global.fingerPointingEnableOutSync = true;

if (typeof global.disableChatAndKeys !== 'function') {
    global.disableChatAndKeys = (state) => {
        global.disableKeys = !!state;
        global.disableAllAction = !!state;
    };
}

if (!global.mainMenuItems) global.mainMenuItems = new Map();

let _pointingFlag = false;
if (global.binderFunctions) {
    const prevDown = global.binderFunctions.down_fingerpointing;
    const prevUp = global.binderFunctions.up_fingerpointing;
    global.binderFunctions.down_fingerpointing = () => {
        _pointingFlag = true;
        if (typeof prevDown === 'function') prevDown();
    };
    global.binderFunctions.up_fingerpointing = () => {
        _pointingFlag = false;
        if (typeof prevUp === 'function') prevUp();
    };
}
Object.defineProperty(global, 'fingerPointingActive', {
    get() { return _pointingFlag; },
    set(v) { _pointingFlag = !!v; },
    configurable: true,
});

if (!mp.api) mp.api = {};
if (!mp.api.notify) {
    mp.api.notify = {
        info: (msg) => mp.events.call('notify', 2, 9, String(msg), 3000),
        error: (msg) => mp.events.call('notify', 4, 9, String(msg), 3000),
        success: (msg) => mp.events.call('notify', 2, 9, String(msg), 3000),
        warning: (msg) => mp.events.call('notify', 1, 9, String(msg), 3000),
    };
}
if (!mp.api.server) mp.api.server = {};
if (typeof mp.api.server.getDollarsFromRubles !== 'function') {
    mp.api.server.getDollarsFromRubles = (v) => Math.floor(Number(v) * 100);
}

if (typeof global.Scaleform !== 'function') {
    global.Scaleform = class Scaleform {
        constructor(name) {
            this._handle = mp.game.graphics.requestScaleformMovie(name);
            this.queueCallFunction = new Map();
        }
        get isLoaded() {
            return !!mp.game.graphics.hasScaleformMovieLoaded(this._handle);
        }
        get isValid() {
            return this._handle !== 0;
        }
        callFunction(strFunction, ...args) {
            if (this.isLoaded && this.isValid) {
                const g = mp.game.graphics;
                g.pushScaleformMovieFunction(this._handle, strFunction);
                args.forEach((arg) => {
                    switch (typeof arg) {
                        case 'string': g.pushScaleformMovieFunctionParameterString(arg); break;
                        case 'boolean': g.pushScaleformMovieFunctionParameterBool(arg); break;
                        case 'number':
                            if (arg % 1 !== 0) g.pushScaleformMovieFunctionParameterFloat(arg);
                            else g.pushScaleformMovieFunctionParameterInt(arg);
                            break;
                    }
                });
                g.popScaleformMovieFunctionVoid();
            } else {
                this.queueCallFunction.set(strFunction, args);
            }
        }
        onUpdate() {
            if (this.isLoaded && this.isValid) {
                this.queueCallFunction.forEach((args, fn) => {
                    this.callFunction(fn, ...args);
                    this.queueCallFunction.delete(fn);
                });
            }
        }
        render3D(position, rotation, scale) {
            this.onUpdate();
            if (this.isLoaded && this.isValid) {
                mp.game.graphics.drawScaleformMovie3dNonAdditive(
                    this._handle,
                    position.x, position.y, position.z,
                    rotation.x, rotation.y, rotation.z,
                    2, 2, 1, scale.x, scale.y, scale.z, 2
                );
            }
        }
        render2D() {
            this.onUpdate();
            if (this.isLoaded && this.isValid) {
                mp.game.graphics.drawScaleformMovieFullscreen(this._handle, 255, 255, 255, 255, false);
            }
        }
    };
}

if (!global.mainBrowser) {
    global.mainBrowser = {
        execute(code) {
            try {
                if (typeof code !== 'string') return;
                if (code.includes('progressStart')) {
                    const m = code.match(/progressStart\('([^']*)',\s*(\d+),\s*(\d+)\)/);
                    if (m) {
                        const desc = m[1];
                        const value = Number(m[2]);
                        const interval = Number(m[3]);
                        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;var p={desc:${JSON.stringify(desc)},value:${value},interval:${interval}};if(typeof h.progressStart==='function')h.progressStart(p.desc,p.value,p.interval);else if(typeof h.$set==='function')h.$set(h,'progress',p);else h.progress=p;}catch(e){}})();`);
                    }
                    return;
                }
                if (code.includes('progressValue')) {
                    const m = code.match(/progressValue\((\d+)\)/);
                    if (m) {
                        const v = Number(m[1]);
                        mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressValue==='function')h.progressValue(${v});else if(h.progress&&typeof h.$set==='function')h.$set(h.progress,'value',${v});else if(h.progress)h.progress.value=${v};}catch(e){}})();`);
                    }
                    return;
                }
                if (code.includes('progressStop')) {
                    mp.gui.emmit(`(function(){try{var h=window.mainHud||(typeof mainHud!=='undefined'?mainHud:null);if(!h)return;if(typeof h.progressStop==='function')h.progressStop();else h.progress=null;}catch(e){}})();`);
                    return;
                }
            } catch (e) {}
        },
    };
}

let farmMilkBrowser = null;
const ensureMilkBrowser = () => {
    if (farmMilkBrowser && mp.browsers.exists(farmMilkBrowser)) return farmMilkBrowser;
    farmMilkBrowser = mp.browsers.new('package://cef/FarmMilkGame/index.html');
    farmMilkBrowser.active = false;
    return farmMilkBrowser;
};

const runMilkGame = () => {
    const b = ensureMilkBrowser();
    b.active = true;
    setTimeout(() => {
        try { b.execute('startFarmMilkGame()'); } catch (e) {}
    }, 50);
};

if (!global.menuBrowser) {
    global.menuBrowser = {
        execute(code) {
            if (typeof code === 'string' && code.includes('startFarmMilkGame')) runMilkGame();
        },
    };
} else {
    const prev = global.menuBrowser.execute ? global.menuBrowser.execute.bind(global.menuBrowser) : null;
    global.menuBrowser.execute = function (code) {
        if (typeof code === 'string' && code.includes('startFarmMilkGame')) {
            runMilkGame();
            return;
        }
        if (prev) return prev(code);
    };
}

mp.events.add('__client_farm_milk_game', () => {
    if (farmMilkBrowser && mp.browsers.exists(farmMilkBrowser)) farmMilkBrowser.active = false;
});
