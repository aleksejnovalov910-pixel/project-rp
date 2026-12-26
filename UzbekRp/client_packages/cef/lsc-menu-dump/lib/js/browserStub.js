window.mp = {
    localTestBrowser: true,
    trigger: function (name) {
        var args = Array.prototype.slice.call(arguments, 1);
        console.log("[LSCMenu]", name, args);
        if (name === "client_lscMenu_taskClose") {
            var menu = menuManagerMap && menuManagerMap.get(args[0]);
            if (menu) menu.vue.close();
        }
    }
};

window.rpc = {
    on: function (name, fn) {
        if (!window._lscRpcHandlers) window._lscRpcHandlers = {};
        window._lscRpcHandlers[name] = fn;
    },
    off: function () {},
    callServer: function () {
        return Promise.resolve({ data: true });
    },
    callClient: function () {
        return Promise.resolve({ data: true });
    },
    triggerClient: function (name) {
        if (name === "clientFunc_notifySuccess") console.log("[LSCMenu] success");
        if (name === "clientFunc_notifyError") console.log("[LSCMenu] error", arguments);
    },
    triggerServer: function () {}
};
