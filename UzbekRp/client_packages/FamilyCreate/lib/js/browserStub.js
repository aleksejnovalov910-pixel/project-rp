window.mp = {
    localTestBrowser: true,
    trigger: function (name) {
        var args = Array.prototype.slice.call(arguments, 1);
        console.log("[FamilyCreate]", name, args);
    }
};

window.rpc = {
    on: function () {},
    off: function () {},
    callServer: function () {
        return Promise.resolve({ data: true });
    },
    callClient: function () {
        return Promise.resolve({ data: true });
    },
    triggerClient: function () {},
    triggerServer: function () {}
};
