(function () {
    if (typeof window.mp === "undefined") {
        window.mp = { trigger: function () {} };
    }

    var input = document.getElementById('dialog-input');

    function trigger(event, value) {
        if (window.mp && typeof window.mp.trigger === 'function') window.mp.trigger(event, value || '');
    }

    function save() {
        var name = input.value.trim();
        if (!name) {
            input.focus();
            return;
        }
        trigger('__client_faction_outfit_name_submit', name);
    }

    document.getElementById('0').addEventListener('click', save);
    document.getElementById('1').addEventListener('click', function () {
        trigger('__client_faction_outfit_name_cancel');
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') save();
        if (event.key === 'Escape') trigger('__client_faction_outfit_name_cancel');
    });
    window.__factionOutfitNameInit = function (data) {
        if (data && data.defaultName) input.value = String(data.defaultName);
        input.focus();
        input.select();
    };
    window.addEventListener('load', function () { input.focus(); });
}());
