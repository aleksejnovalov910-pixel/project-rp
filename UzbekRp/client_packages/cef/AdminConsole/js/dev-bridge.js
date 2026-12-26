(function () {
  if (typeof window.mp !== "undefined" && window.mp.trigger) return;

  window.MP_TEST = true;
  window.mp = {
    trigger: function (eventName) {
      const args = Array.prototype.slice.call(arguments, 1);
      console.log("[dev-bridge] mp.trigger", eventName, args);
      if (eventName === "client:AdminPassEnter") {
        setTimeout(function () {
          if (typeof adminConsole !== "undefined" && adminConsole.console_resolve) {
            adminConsole.console_resolve(true);
          }
        }, 300);
      }
      if (eventName === "AdminAuthSuccess") {
        if (typeof adminConsole !== "undefined" && adminConsole.app) {
          adminConsole.app.auth = true;
        }
      }
    },
    invoke: function () {}
  };

  window.rpc = {
    _handlers: {},
    on: function (name, fn) { this._handlers[name] = fn; },
    register: function (name, fn) { this._handlers[name] = fn; },
    triggerClient: function (name, args) {
      const fn = this._handlers[name];
      if (typeof fn === "function") return fn(args);
      return Promise.resolve(true);
    },
    triggerServer: function () { return Promise.resolve({ data: true }); },
    callServer: function () { return Promise.resolve({ data: true }); },
    callClient: function (name) {
      if (name === "client_getGlobalValue") {
        const key = arguments[1];
        if (key === "isAuth") return Promise.resolve(false);
        if (key === "startAdminAuth") return Promise.resolve(true);
        if (key === "adminLevel") return Promise.resolve(8);
        if (key === "isChatOpen") return Promise.resolve(false);
        return Promise.resolve(false);
      }
      return Promise.resolve(true);
    }
  };
})();
