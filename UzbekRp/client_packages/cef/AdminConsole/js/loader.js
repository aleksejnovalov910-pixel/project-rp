(function (global) {
  const BASE = "package://cef/AdminConsole/";
  let loadingPromise = null;

  function loadStyle(href) {
    return new Promise(function (resolve, reject) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.type = "text/css";
      link.href = href + "?r=" + Math.random();
      link.onload = function () { resolve(); };
      link.onerror = function () { reject(new Error("style:" + href)); };
      document.head.appendChild(link);
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = src + "?r=" + Math.random();
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("script:" + src)); };
      document.head.appendChild(script);
    });
  }

  function hasRpcBridge() {
    return typeof global.rpc !== "undefined"
      && typeof global.rpc.callClient === "function"
      && typeof global.rpc.triggerClient === "function";
  }

  function installAdminConsoleCefBridge() {
    if (global.__adminConsoleCefBridge || typeof global.rpc === "undefined") return;
    global.__adminConsoleCefBridge = true;

    const nativeCallServer = typeof global.rpc.callServer === "function"
      ? global.rpc.callServer.bind(global.rpc)
      : null;
    const nativeTriggerServer = typeof global.rpc.triggerServer === "function"
      ? global.rpc.triggerServer.bind(global.rpc)
      : null;
    const nativeTriggerClient = typeof global.rpc.triggerClient === "function"
      ? global.rpc.triggerClient.bind(global.rpc)
      : null;

    function isAdminServerEvent(name) {
      const eventName = String(name || "");
      return eventName.indexOf("server_adminConsole") === 0
        || eventName.indexOf("server_reportSystem") === 0;
    }

    function isAdminClientEvent(name) {
      const eventName = String(name || "");
      return eventName.indexOf("client_console_") === 0
        || eventName.indexOf("client_browser_adminConsole") === 0
        || eventName.indexOf("client_adminConsole") === 0;
    }

    function triggerAdminRemote(eventName, arg) {
      if (typeof global.rpc === "undefined" || typeof global.rpc.callClient !== "function") return;
      const payload = arg === undefined ? [eventName] : [eventName, arg];
      global.rpc.callClient("client.adminConsole.triggerRemote", payload).catch(function () {});
    }

    global.rpc.callServer = async function (eventName, arg) {
      if (isAdminServerEvent(eventName)) {
        return global.rpc.callClient("client.adminConsole.remoteCall", [eventName, arg]);
      }
      if (nativeCallServer) return nativeCallServer(eventName, arg);
      return null;
    };

    global.rpc.triggerServer = function (eventName, arg) {
      if (isAdminServerEvent(eventName)) {
        triggerAdminRemote(eventName, arg);
        return;
      }
      if (nativeTriggerServer) return nativeTriggerServer(eventName, arg);
    };

    global.rpc.triggerClient = function (eventName, arg) {
      if (isAdminClientEvent(eventName)) {
        if (typeof global.mp !== "undefined" && typeof global.mp.trigger === "function") {
          global.mp.trigger(eventName, arg);
        }
        return;
      }
      if (nativeTriggerClient) return nativeTriggerClient(eventName, arg);
    };
  }

  function loadIf(test, src) {
    return test ? loadScript(BASE + src) : Promise.resolve();
  }

  function ensureLoaded() {
    if (global.__adminConsoleReady) return Promise.resolve(true);
    if (loadingPromise) return loadingPromise;

    loadingPromise = Promise.resolve()
      .then(function () { return loadStyle(BASE + "css/fonts.css"); })
      .then(function () { return loadStyle(BASE + "css/help.css"); })
      .then(function () { return loadStyle(BASE + "css/style.css"); })
      .then(function () { return loadStyle(BASE + "css/notify.css"); })
      .then(function () { return loadStyle(BASE + "css/console.css"); })
      .then(function () { return loadIf(typeof global.jQuery === "undefined", "js/jquery.js"); })
      .then(function () { return loadIf(typeof global.Vue === "undefined", "js/vue.js"); })
      .then(function () { return loadIf(typeof global.Vuex === "undefined", "js/vuex.js"); })
      .then(function () {
        return loadIf(typeof global.VueColor === "undefined" && typeof global.VColor === "undefined", "js/vue-color.min.js");
      })
      .then(function () { return loadScript(BASE + "js/preventSelection.js"); })
      .then(function () { return loadScript(BASE + "js/binderKeyInfo.js"); })
      .then(function () { return loadScript(BASE + "js/rangeslider.min.js"); })
      .then(function () { return loadScript(BASE + "js/arc-progress.min.js"); })
      .then(function () { return loadScript(BASE + "js/notify.js"); })
      .then(function () { return loadIf(!hasRpcBridge(), "js/rage-rpc.min.js"); })
      .then(function () { return loadScript(BASE + "js/serverAPI.js"); })
      .then(function () {
        installAdminConsoleCefBridge();
        return loadScript(BASE + "js/console.js");
      })
      .then(function () {
        global.__adminConsoleReady = true;
        return true;
      })
      .catch(function (err) {
        loadingPromise = null;
        throw err;
      });

    return loadingPromise;
  }

  global.AdminConsoleLoader = {
    ensureLoaded: ensureLoaded,
    isReady: function () { return !!global.__adminConsoleReady; }
  };
})(window);
