<script>
    import { translateText } from 'lang'
    import './pedTalkStyles.css';
    import { getQuest, getActors } from 'json/quests/quests.js';
    import { fade, fly } from 'svelte/transition';
    import { executeClient } from 'api/rage';
    import Achivment from '@/views/quests/achivment/index.svelte';
    import { openQuantityPopup, closeLifeHudQuantityPopup } from '@/lifehud/quantityPopup';

    export let viewData;

    const volumeSound = 0.25;

    let questData = {
        actorName: 0,
        data: 0,
        select: 0
    }

    let duration;

    let videoData = {
        data: 0,
        time: 0,
        show: false,
        timeoutId: 0,
        intervalId: 0
    }

    let selectTitleData = 0;
    let titleData = [];
    let QuestCompilityData = false;
    let pedTalkMode = false;
    let pedTalkName = '';
    let pedTalkTheme = '';
    let pedTalkAnswerPending = false;
    let pedTalkPendingIndex = -1;

    const isJacobPedTalkTheme = () => pedTalkTheme && pedTalkTheme.startsWith('jacobHouse');

    const isCompactPedTalkTheme = () => isJacobPedTalkTheme();

    const normalizePedTalkAnswers = (answers) => {
        return (answers || []).map((item) => {
            if (Array.isArray(item)) {
                return {
                    type: item[0] || 'action',
                    name: item[1] || '',
                    params: Array.isArray(item[2]) ? item[2] : undefined,
                };
            }
            if (item && typeof item === 'object') {
                return {
                    type: item.type || 'action',
                    name: item.text || item.name || '',
                    params: Array.isArray(item.params) ? item.params : undefined,
                };
            }
            return { type: 'action', name: String(item || '') };
        });
    };

    const isEvanShopTheme = () =>
        pedTalkTheme === 'evan-shop' || pedTalkTheme === 'evan-shop-leader';

    const openPedTalkParamsModal = (index, paramNames) => {
        if (!Array.isArray(paramNames) || !paramNames.length) return;

        pedTalkPendingIndex = index;
        const evanShop = isEvanShopTheme();
        const title = String(paramNames[0] || 'Количество').replace(/:+$/, '');
        openQuantityPopup({
            title,
            hint: '',
            max: evanShop ? 100 : 60,
            value: evanShop ? 1 : '',
            simpleInput: !evanShop,
            confirmText: 'Подтвердить',
            cancelText: 'Отменить',
            onConfirm: (value) => {
                const answerIndex = pedTalkPendingIndex;
                pedTalkPendingIndex = -1;
                sendPedTalkAnswer(answerIndex, [String(value)]);
            },
            onCancel: () => {
                pedTalkPendingIndex = -1;
            },
        });
    };

    const showPedTalkDialog = (talkData) => {
        if (!talkData) return;

        pedTalkMode = true;
        pedTalkAnswerPending = false;
        pedTalkPendingIndex = -1;
        pedTalkName = talkData.name || '';
        pedTalkTheme = talkData.theme || '';
        questData.select = 0;
        questData.actorName = '_pedTalk';

        const normalizedAnswers = normalizePedTalkAnswers(talkData.answers);
        questData.data = {
            buttons: normalizedAnswers.map((answer) => ({
                name: answer.name,
                type: 'pedTalk',
                params: answer.params,
            })),
        };

        const textLine = talkData.text && talkData.text[0] ? talkData.text[0].text : '';
        titleData = [textLine];
        selectTitleData = 0;
    };

    const clearPedTalkState = () => {
        pedTalkMode = false;
        pedTalkName = '';
        pedTalkTheme = '';
        pedTalkAnswerPending = false;
        pedTalkPendingIndex = -1;
        closeLifeHudQuantityPopup();
    };

    const handleArrowKeys = (events) => {
        const { keyCode } = events;

        switch (keyCode) {
            case 37:
                if (questData && questData.data) {
                    if (--questData.select < 0)
                        questData.select = questData.data.buttons.length - 1;
                }
                break;

            case 39:
                if (questData && questData.data) {
                    if (++questData.select > questData.data.buttons.length - 1)
                        questData.select = 0;
                }
                break;

            case 13:
                handleEnter();
                break;

            case 27:
                handleEsc();
                break;
        }
    }

    const handleEsc = () => {
        if (pedTalkPendingIndex >= 0) {
            closeLifeHudQuantityPopup();
            pedTalkPendingIndex = -1;
            return;
        }

        if (QuestCompilityData) {
            clearData();
            executeClient("client.quest.perform", true);
        } else if (pedTalkMode) {
            clearData();
            executeClient("client.pedTalk.close");
        } else if (questData && questData.data) {
            clearData();
            executeClient("client.quest.close");
        }
    }

    const handleEnter = () => {
        if (pedTalkMode && questData.data && questData.data.buttons && questData.data.buttons.length) {
            clickPedTalkButton(questData.select);
            return;
        }

        if (
            questData.data.buttons &&
            questData.data.buttons.length &&
            questData.data.buttons[questData.select] !== undefined
        ) {
            clickButton(questData.data.buttons[questData.select]);
        } else if (QuestCompilityData && QuestCompilityData.actorName) {
            if (QuestCompilityData.selectId) {
                questData.select = 0;
                questData.actorName = QuestCompilityData.actorName;
                questData.data = getQuest(QuestCompilityData.actorName, QuestCompilityData.selectId);

                if (questData.data.sound)
                    executeClient("sounds.playQuest", questData.data.sound, volumeSound);

                titleData = [...titleData, questData.data.text];
                selectTitleData++;

                QuestCompilityData = false;
                executeClient("client.quest.perform", false);
            } else {
                QuestCompilityData = false;
                executeClient("client.quest.perform", true);
            }
        }
    }

    const handleMouseMove = () => {
        clearTimeout(videoData.timeoutId);
        videoData.timeoutId = setTimeout(() => videoData.show = false, 5000);
        videoData.show = true;
    }

    const sendPedTalkAnswer = (index, params = []) => {
        if (pedTalkAnswerPending) return;
        pedTalkAnswerPending = true;
        executeClient('client.pedTalk.selectAnswer', index, JSON.stringify(params));
    };

    const clickPedTalkButton = (index) => {
        if (pedTalkAnswerPending || pedTalkPendingIndex >= 0) return;

        const button = questData.data?.buttons?.[index];
        if (button?.params?.length) {
            openPedTalkParamsModal(index, button.params);
            return;
        }

        sendPedTalkAnswer(index, []);
    };

    const clickButton = (item, startCutScene = true) => {
        if (pedTalkMode) return;

        if (item.questId) {
            if (item.type === "perform") {
                if (questData.data.Reward) {
                    QuestCompilityData = {
                        actorName: questData.actorName,
                        selectId: item.questId,
                        Desc: questData.data.Desc,
                        Reward: questData.data.Reward
                    };

                    clearData(false);
                } else {
                    executeClient("client.quest.perform", false);

                    questData.select = 0;
                    questData.data = getQuest(questData.actorName, item.questId);

                    if (questData.data.sound)
                        executeClient("sounds.playQuest", questData.data.sound, volumeSound);

                    titleData = [...titleData, questData.data.text];
                    selectTitleData++;
                }
            } else {
                if (item.type === "action")
                    executeClient("client.quest.action", false);

                questData.select = 0;
                questData.data = getQuest(questData.actorName, item.questId);

                if (questData.data.sound)
                    executeClient("sounds.playQuest", questData.data.sound, volumeSound);

                titleData = [...titleData, questData.data.text];
                selectTitleData++;
            }
        } else if (item.type === "take") {
            clearData();

            if (item.index != undefined)
                executeClient("client.quest.take", item.index);
            else
                executeClient("client.quest.take", 0);

        } else if (item.type === "action") {
            clearData();
            executeClient("client.quest.action", true);

        } else if (item.type === "perform") {
            if (questData.data.Reward) {
                QuestCompilityData = {
                    actorName: questData.actorName,
                    Desc: questData.data.Desc,
                    Reward: questData.data.Reward
                };

                clearData(false);
            } else {
                executeClient("client.quest.perform", true);
                clearData();
            }
        } else {
            clearData();
            executeClient("client.quest.close");
        }
    }

    const clearData = (clearCompilityData = true) => {
        if (clearCompilityData)
            QuestCompilityData = false;

        clearPedTalkState();

        questData = {
            actorName: 0,
            data: 0,
            select: 0
        };

        executeClient("sounds.stopQuest");

        titleData = [];
        selectTitleData = 0;
    }

    /**
     * aName string - библиотека бота
     * qID int - номер квеста
     * status bool - взят ли квест
     * compility int - выполнен ли квест
     */
    const showDialogQuests = (aName, qId, status, compility) => {
        questData.select = 0;
        questData.actorName = aName;

        if (qId === -1) {
            questData.data = getQuest(aName, -1);
        } else if (status === 0) {
            questData.data = getQuest(aName, qId);
        } else if (status === 1 && compility == 0) {
            questData.data = getQuest(aName, qId);

            if (typeof questData.data.textError !== "undefined") {
                questData.data.text = questData.data.textError;
                questData.data.buttons = questData.data.buttonsError;
                questData.data.sound = questData.data.soundError;
            }
        } else if (status === 1 && compility != 0) {
            questData.data = getQuest(aName, qId);

            if (typeof questData.data.textSuccess !== "undefined") {
                questData.data.text = questData.data.textSuccess;
                questData.data.buttons = questData.data.buttonsSuccess;
                questData.data.sound = questData.data.soundSuccess;
            }
        }

        if (questData.data.sound)
            executeClient("sounds.playQuest", questData.data.sound, volumeSound);

        titleData = [questData.data.text];
        selectTitleData = 0;
    }

    $: if (viewData && viewData.pedTalk && viewData.talkData) {
        showPedTalkDialog(viewData.talkData);
    } else if (
        viewData &&
        viewData.aName !== undefined &&
        viewData.qId !== undefined &&
        viewData.status !== undefined &&
        viewData.compility !== undefined
    ) {
        clearPedTalkState();
        showDialogQuests(viewData.aName, viewData.qId, viewData.status, viewData.compility);
    }

    const onLeft = () => {
        if (--selectTitleData < 0)
            selectTitleData = titleData.length - 1;
    }

    const onRight = () => {
        if (++selectTitleData >= titleData.length)
            selectTitleData = 0;
    }
</script>

<svelte:window on:keyup={handleArrowKeys} />

{#if questData && questData.data}
    <div id="dialog"
        class:jacob-house={pedTalkMode && isJacobPedTalkTheme()}
        class:jacob-confirm={pedTalkMode && pedTalkTheme === 'jacobHouseConfirm'}
        class:jacob-briefing={pedTalkMode && (pedTalkTheme === 'jacobHouseBriefing' || pedTalkTheme === 'jacobHouseBriefingEnd')}
        class:jacob-briefing-end={pedTalkMode && pedTalkTheme === 'jacobHouseBriefingEnd'}
        class:evan-shop={pedTalkMode && pedTalkTheme === 'evan-shop'}
        class:evan-shop-leader={pedTalkMode && pedTalkTheme === 'evan-shop-leader'}
        class:evan-shop-quantity={pedTalkMode && pedTalkTheme === 'evan-shop-quantity'}>
        <div class="dialog-bg"></div>

        <div id="pedMenu-block">
            {#if typeof titleData[selectTitleData] != 'undefined'}
                <div class="yk-text w-5 pedMenu-text-shadow ped-talk-name" class:s-20={!isCompactPedTalkTheme()}>
                    {pedTalkMode ? pedTalkName : getActors(questData.actorName).name}:
                </div>

                <div class="yk-text mt-5 ped-talk-body" class:s-25={!isCompactPedTalkTheme()}>
                    {titleData[selectTitleData]}
                </div>
            {/if}

            {#if questData.data.buttons && questData.data.buttons.length}
                <div id="pedMenu-scrol" class="yk-scroll">
                    <div class="dialog-buttons-wrap">
                        {#each questData.data.buttons as item, index}
                            <button
                                type="button"
                                class="pedMenu-ansButton"
                                class:active={questData.select === index}
                                on:mouseenter={() => questData.select = index}
                                on:click={() => pedTalkMode ? clickPedTalkButton(index) : clickButton(item)}
                            >
                                <span class="yk-text w-4 pe-none ped-talk-btn-text" class:s-20={!isCompactPedTalkTheme()}>{item.name}</span>
                            </button>
                        {/each}
                    </div>
                </div>
            {/if}
        </div>
    </div>
{:else if QuestCompilityData}
    <Achivment questData={QuestCompilityData} onEnter={handleEnter} />
{/if}

<style>
    :global(body) {
        margin: 0;
        padding: 0;
        overflow: hidden;
        user-select: none;
        background: transparent;
    }

    :global(*) {
        box-sizing: border-box;
    }

    #dialog {
        pointer-events: auto;
    }

    .pedMenu-ansButton {
        pointer-events: auto;
    }
</style>