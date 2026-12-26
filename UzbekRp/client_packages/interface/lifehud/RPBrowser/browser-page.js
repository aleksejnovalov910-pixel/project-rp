/**
 * Навигация между сайтами RP Browser + ускоренное колесо удачи в превью.
 */
(function () {
  "use strict";

  function getBridge() {
    try {
      if (window.parent && window.parent !== window && window.parent.mainBrowser) {
        return window.parent.mainBrowser;
      }
    } catch (e) {}
    try { return window.mainBrowser || null; } catch (e) { return null; }
  }

  function triggerSite(url) {
    try {
      if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('__client_menu_browserOpenSite', url);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function navigateToUrl(url) {
    var bridge = getBridge();
    if (bridge && bridge.openSite) {
      try { bridge.openSite(url); return; } catch (e) {}
    }
    try {
      var parent = window.parent;
      if (parent && parent.browserApp && parent.RPSite) {
        var site = parent.RPSite.getSiteByUrl(url);
        if (site) { parent.browserApp.selectNewSite(site); return; }
      }
    } catch (e) {}
    triggerSite(url);
  }

  function navigateNewTab(url) {
    var bridge = getBridge();
    if (bridge && bridge.openNewTab) {
      try { bridge.openNewTab(url); return; } catch (e) {}
    }
    navigateToUrl(url);
  }

  $(function () {
    $("body").on("click", "[site-button]", function (e) {
      e.preventDefault();
      var url = $(this).attr("site-button");
      if (url) navigateNewTab(url);
    });

    $("body").on("click", "[site-button-open]", function (e) {
      e.preventDefault();
      var url = $(this).attr("site-button-open");
      if (url) navigateToUrl(url);
    });

    $("body").on("click", "[data-browser-site]", function (e) {
      e.preventDefault();
      var url = $(this).attr("data-browser-site");
      if (url) navigateToUrl(url);
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.keyCode !== 27) return;
    e.preventDefault();
    if (window.parent && typeof window.parent.browserClose === "function") {
      window.parent.browserClose();
    }
  });

  /* JS-вращение колеса (CSS transition в RAGE CEF часто молчит) */
  window.rotateWheel = function (sectorIndex, onComplete) {
      var wheel = document.getElementById("luckyWheel");
      if (!wheel) {
        if (onComplete) onComplete();
        return;
      }
      var sector = typeof sectorIndex === "number" ? sectorIndex : Number(sectorIndex) || 0;
      var target = -(7200 + 18 * sector);
      var started = Date.now();
      var duration = 18000;
      var timer = 0;
      var finished = false;
      var paint = function (deg) {
        wheel.style.transform = "translateZ(0) rotate(" + deg + "deg)";
      };
      var finish = function () {
        if (finished) return;
        finished = true;
        if (timer) clearInterval(timer);
        paint(target);
        if (onComplete) onComplete();
      };
      wheel.style.transition = "none";
      wheel.style.willChange = "transform";
      paint(0);
      void wheel.offsetWidth;
      timer = setInterval(function () {
        var t = Math.min(1, (Date.now() - started) / duration);
        paint(target * (1 - Math.pow(1 - t, 5)));
        if (t >= 1) finish();
      }, 16);
      setTimeout(finish, duration + 400);
    };
})();
