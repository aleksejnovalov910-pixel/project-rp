(function () {

    'use strict';



    var QUEST_HUD_ID = 'newbie_path';

    var CONSTRUCTION_DESC =

        'Отправляйтесь на стройку и заработайте свои первые деньги. Чтобы начать работать найдите прораба и поговорите с ним.';

    var PORT_DESC =

        'Отправляйтесь в порт и заработайте свои первые деньги. Чтобы начать работать найдите бригадира и поговорите с ним.';



    function getPodskazkaRoot() {

        return document.querySelector('#lifehudCoreHost #newbiePodskazkaBlock')

            || document.getElementById('newbiePodskazkaBlock');

    }



    function showNewbiePodskazka() {

        var root = getPodskazkaRoot();

        if (!root) return;

        root.style.display = 'block';

    }



    function hideNewbiePodskazka() {

        var root = getPodskazkaRoot();

        if (root) root.style.display = 'none';

    }



    function bindPodskazkaButton() {

        var btn = document.getElementById('newbiePodskazkaContinue');

        if (!btn || btn.__newbieBound) return;

        btn.__newbieBound = true;

        btn.addEventListener('click', function () {

            window.__lifeHudNewbieQuestHintDismissed = true;

            if (window.__lifeHudNewbieQuestCache) {

                window.__lifeHudNewbieQuestCache.showHint = false;

            }

            hideNewbiePodskazka();

            window.__lifeHudNewbieQuestHintOpen = false;

            if (typeof mp !== 'undefined' && mp.trigger) {

                mp.trigger('client.newbieQuest.podskazkaClosed');

            }

        });

    }



    function getWorkDesc(job) {

        return job === 'port' ? PORT_DESC : CONSTRUCTION_DESC;

    }



    function upsertWorkQuest(job, progress, need) {

        if (typeof mainHud === 'undefined' || !mainHud) return;

        mainHud.uiEnableQuestBox = true;
        if (!Array.isArray(mainHud.questData)) {
            mainHud.questData = [];
        }


        var safeJob = job === 'port' ? 'port' : 'construction';

        var safeProgress = Math.max(0, Number(progress) || 0);

        var safeNeed = Math.max(1, Number(need) || 50);

        var desc = getWorkDesc(safeJob);

        var existing = mainHud.questData.find(function (q) { return q.id === QUEST_HUD_ID; });



        if (existing) {

            existing.desc = desc;

            existing.need = safeNeed;

            existing.progress = safeProgress;

            mainHud.questProgress(QUEST_HUD_ID, safeProgress);

            mainHud.questDesc(QUEST_HUD_ID, desc, safeNeed, safeProgress);

            return;

        }



        mainHud.questStart(QUEST_HUD_ID, 'Начало пути', desc, safeNeed, safeProgress);

    }



    window.lifeHudNewbieQuestSync = function (showHint, job, progress, need) {

        bindPodskazkaButton();

        window.__lifeHudNewbieQuestActive = true;



        if (window.__lifeHudNewbieQuestHintDismissed) {

            showHint = false;

        }



        window.__lifeHudNewbieQuestCache = {

            showHint: !!showHint,

            job: job === 'port' ? 'port' : 'construction',

            progress: Math.max(0, Number(progress) || 0),

            need: Math.max(1, Number(need) || 50),

        };



        upsertWorkQuest(job, progress, need);



        if (showHint) {

            window.__lifeHudNewbieQuestHintOpen = true;

            showNewbiePodskazka();

            if (typeof mp !== 'undefined' && mp.trigger) {

                mp.trigger('client.newbieQuest.podskazkaOpened');

            }

        } else {

            hideNewbiePodskazka();

            window.__lifeHudNewbieQuestHintOpen = false;

        }

    };



    window.lifeHudNewbieQuestResync = function () {

        var cache = window.__lifeHudNewbieQuestCache;

        if (!cache || window.__lifeHudNewbieQuestActive === false) return;

        window.lifeHudNewbieQuestSync(

            window.__lifeHudNewbieQuestHintDismissed ? false : cache.showHint,

            cache.job,

            cache.progress,

            cache.need

        );

    };



    window.lifeHudNewbieQuestHide = function () {

        window.__lifeHudNewbieQuestHintOpen = false;

        hideNewbiePodskazka();

        window.__lifeHudNewbieQuestActive = false;
        window.__lifeHudNewbieQuestCache = null;
        try {
            if (typeof mainHud !== 'undefined' && mainHud && typeof mainHud.questEnd === 'function') {
                mainHud.questEnd(QUEST_HUD_ID);
            } else if (typeof mainHud !== 'undefined' && mainHud && Array.isArray(mainHud.questData)) {
                mainHud.questData = mainHud.questData.filter(function (q) { return q.id !== QUEST_HUD_ID; });
            }
            if (window.__lifeHudQuests) delete window.__lifeHudQuests.newbie_path;
        } catch (e) {}

    };



    bindPodskazkaButton();

    setInterval(function () {
        if (!window.__lifeHudNewbieQuestActive || !window.__lifeHudNewbieQuestCache) return;
        upsertWorkQuest(
            window.__lifeHudNewbieQuestCache.job,
            window.__lifeHudNewbieQuestCache.progress,
            window.__lifeHudNewbieQuestCache.need
        );
    }, 1000);

})();

