if (typeof mp === "undefined") {
    window.mp = {
        trigger: function () {},
        invoke: function () {},
        localTestBrowser: true
    };
}

if (typeof rpc === "undefined") {
    window.rpc = {
        on: function () {},
        triggerClient: function () {},
        triggerServer: function () {},
        callClient: async function (name, arg) {
            if (name === "client_chat_canBeOpen") {
                return true;
            }
            if (name === "client_chat_procedure") {
                return [arg, 12, 30, 45];
            }
            return null;
        },
        callServer: async function () {
            return { data: "ok" };
        }
    };
}

if (typeof serverAPI === "undefined") {
    window.serverAPI = {
        getAsync: async function () {
            return "ok";
        },
        send: function () {},
        triggerRemote: function () {},
        notifyError: function (msg) {
            console.warn("[LifeHud]", msg);
        },
        notifySuccess: function (msg) {
            console.log("[LifeHud]", msg);
        }
    };
}
