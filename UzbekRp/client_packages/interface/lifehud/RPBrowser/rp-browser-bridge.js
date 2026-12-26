(function () {
  'use strict';

  var BROWSER_SERVER_PREFIXES = [
    'server_forbes_',
    'server_arrest_',
    'server_faction_',
    'server_5vito_',
    'server_gRoulette_',
    'server_playerGift_',
    'server_casino_site_'
  ];

  var rpBrowserCallClientReqId = 0;
  var rpBrowserCallClientPending = {};

  function isBrowserServerEvent(name) {
    var eventName = String(name || '');
    for (var i = 0; i < BROWSER_SERVER_PREFIXES.length; i++) {
      if (eventName.indexOf(BROWSER_SERVER_PREFIXES[i]) === 0) return true;
    }
    return false;
  }

  function mpTrigger() {
    try {
      if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, arguments);
      }
    } catch (e) {}
  }

  window.__rpBrowserOnCallClientResult = function (reqId, payload) {
    var pending = rpBrowserCallClientPending[reqId];
    if (!pending) return;
    delete rpBrowserCallClientPending[reqId];
    try {
      var parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
      if (parsed && parsed.error) pending.reject(parsed.errorText || 'error');
      else pending.resolve(parsed ? parsed.data : null);
    } catch (e) {
      pending.reject(String(e));
    }
  };

  function requestCallClientViaTrigger(eventName, arg) {
    return new Promise(function (resolve, reject) {
      var reqId = ++rpBrowserCallClientReqId;
      rpBrowserCallClientPending[reqId] = { resolve: resolve, reject: reject };
      var argsJson = JSON.stringify(arg == null ? null : arg);

      try {
        mpTrigger('client.rpBrowser.callClient', reqId, String(eventName || ''), argsJson);
      } catch (e) {
        delete rpBrowserCallClientPending[reqId];
        reject(e);
        return;
      }

      setTimeout(function () {
        if (!rpBrowserCallClientPending[reqId]) return;
        delete rpBrowserCallClientPending[reqId];
        reject('timeout');
      }, 10000);
    });
  }

  function installServerApiStubs() {
    if (!window.serverAPI) window.serverAPI = {};
    if (typeof window.serverAPI.setGlobalValueAsync !== 'function') {
      window.serverAPI.setGlobalValueAsync = function (key, value) {
        try {
          if (typeof rpc !== 'undefined' && typeof rpc.triggerClient === 'function') {
            rpc.triggerClient('client_setGlobalValue', [key, value]);
          } else {
            mpTrigger('client_setGlobalValue', [key, value]);
          }
        } catch (e) {}
      };
    }
  }

  function installRpcBridge() {
    if (typeof rpc === 'undefined' || window.__rpBrowserRpcBridge) return;
    window.__rpBrowserRpcBridge = true;

    var nativeCallServer = typeof rpc.callServer === 'function'
      ? rpc.callServer.bind(rpc)
      : null;
    var nativeCallClient = typeof rpc.callClient === 'function'
      ? rpc.callClient.bind(rpc)
      : null;
    var nativeTriggerClient = typeof rpc.triggerClient === 'function'
      ? rpc.triggerClient.bind(rpc)
      : null;

    rpc.callServer = async function (eventName, arg) {
      if (isBrowserServerEvent(eventName)) {
        try {
          // Prefer mp.trigger path — rage-rpc from iframe/site tabs is flaky
          var payload = arg == null ? [] : arg;
          var data = await requestCallClientViaTrigger('lifehud.rpBrowser.server', [eventName, payload]);
          return { data: data };
        } catch (e) {
          return { error: true, errorText: String(e && e.message ? e.message : e) };
        }
      }
      if (nativeCallServer) return nativeCallServer(eventName, arg);
      return { error: true, errorText: 'RPC недоступен' };
    };

    rpc.callClient = async function (eventName, arg) {
      try {
        return await requestCallClientViaTrigger(eventName, arg);
      } catch (e) {
        if (nativeCallClient) {
          try {
            return await nativeCallClient(eventName, arg);
          } catch (e2) {}
        }
        throw e;
      }
    };

    rpc.triggerClient = function (eventName, arg) {
      if (nativeTriggerClient) {
        try {
          return nativeTriggerClient(eventName, arg);
        } catch (e) {}
      }
      try {
        mpTrigger(String(eventName || ''), arg);
      } catch (e2) {}
    };
  }

  function patchBrowserAppOpen() {
    if (!window.browserApp || window.__rpBrowserOpenPatched) return;
    window.__rpBrowserOpenPatched = true;

    window.browserApp.open = function () {
      var self = this;
      this.opened = true;

      if (window.RPSite && window.RPSite.rpSiteList) {
        this.sites = Array.from(window.RPSite.rpSiteList);
      }

      function ensureFirstTab() {
        if (self.tabs.length === 0 && typeof self.openNewTab === 'function') {
          try {
            self.openNewTab(window.DEFAULT_PAGE || undefined);
          } catch (e) {}
        }
      }

      ensureFirstTab();

      if (typeof IS_TEST !== 'undefined' && IS_TEST) {
        return;
      }

      var playerDataPromise = Promise.resolve(null);
      if (typeof rpc !== 'undefined' && typeof rpc.callClient === 'function') {
        playerDataPromise = Promise.resolve(rpc.callClient('client_rpBrowser_getPlayerData')).catch(function () {
          return null;
        });
      }

      playerDataPromise
        .then(function (playerData) {
          if (!playerData || !window.RPSite) return;
          var pages = ['startPage', 'gameForum', 'casino', 'casino_luckyWheel', 'casino_roulette', '5vito', 'forbes', 'gov'];
          self.sites = pages
            .map(function (page) { return window.RPSite.getSiteByPage(page); })
            .filter(function (site) { return site != null; });
        })
        .catch(function () {});
    };
  }

  function patchBrowserLifecycle() {
    if (window.__rpBrowserClosePatched) return;
    window.__rpBrowserClosePatched = true;

    var waitAttempts = 0;
    var timer = setInterval(function () {
      waitAttempts++;
      if (typeof window.browserOpen !== 'function' || !window.browserApp) {
        if (waitAttempts > 200) clearInterval(timer);
        return;
      }

      clearInterval(timer);
      patchBrowserAppOpen();

      var originalOpen = window.browserOpen;
      window.browserOpen = function () {
        try {
          document.body.classList.add('rp-browser-visible');
          document.body.classList.add('lifehud-rpbrowser-open');
        } catch (e) {}
        try {
          if (typeof originalOpen === 'function') originalOpen();
        } catch (e2) {}
      };

      var originalClose = window.browserClose;
      window.browserClose = function () {
        if (window.__rpBrowserClientClosing) return;
        try {
          if (window.browserApp) window.browserApp.close();
        } catch (e) {}
        if (typeof originalClose === 'function') {
          try { originalClose(); } catch (e2) {}
        }
        try {
          document.body.classList.remove('rp-browser-visible');
          document.body.classList.remove('lifehud-rpbrowser-open');
        } catch (e3) {}
        mpTrigger('client.rpBrowser.close');
      };

      mpTrigger('client.lifehud.rpBrowser.ready');
    }, 25);
  }

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' && event.keyCode !== 27) return;
    event.preventDefault();
    mpTrigger('client.rpBrowser.close');
  });

  window.addEventListener('message', function (event) {
    var request = event.data;
    if (!request || request.source !== 'lifehud-rpbrowser-page' || !event.source) return;

    var browser = window.mainBrowser;
    var data = request.data || {};
    var action = request.action;
    var task;
    try {
      if (['openSite', 'openNewTab', 'getAsync', 'callClientAsync'].indexOf(action) === -1) throw new Error('Browser action is forbidden');
      if (!browser || typeof browser[action] !== 'function') throw new Error('Browser action is unavailable');
      if (action === 'openSite' || action === 'openNewTab') task = browser[action](data.site);
      else task = browser[action](data.event, data.payload);
    } catch (error) {
      task = Promise.reject(error);
    }

    Promise.resolve(task).then(function (result) {
      event.source.postMessage({ source: 'lifehud-rpbrowser-host', id: request.id, data: result }, '*');
    }).catch(function (error) {
      event.source.postMessage({ source: 'lifehud-rpbrowser-host', id: request.id, error: String(error) }, '*');
    });
  });

  installServerApiStubs();
  installRpcBridge();
  patchBrowserLifecycle();
})();
