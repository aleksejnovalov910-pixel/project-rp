// Admin console needs select/copy. Lifehud's preventSelection.js respects these flags.
try { enablePreventSelection = false; } catch (e) {}
try { preventSelection = false; } catch (e) {}
try { window.enablePreventSelection = false; } catch (e) {}
try { window.preventSelection = false; } catch (e) {}

// Keep lifehud from clearing selection while the pointer is inside the console.
(function () {
  function insideConsole(el) {
    return !!(el && el.closest && el.closest("#consoleApp, #consoleModalApp, #consoleInfoModalApp, #consoleHistoryApp"));
  }
  document.addEventListener("mousedown", function (e) {
    if (insideConsole(e.target)) {
      try { enablePreventSelection = false; } catch (err) {}
      try { preventSelection = false; } catch (err) {}
    }
  }, true);
  document.addEventListener("selectstart", function (e) {
    if (insideConsole(e.target)) {
      try { enablePreventSelection = false; } catch (err) {}
      try { preventSelection = false; } catch (err) {}
    }
  }, true);
})();
