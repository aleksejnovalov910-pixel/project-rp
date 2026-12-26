<script>
    import './pedTalkStyles.css';
    import { executeClient } from 'api/rage';

    export let viewData;

    let activeIndex = -1;
    let answerPending = false;

    const formatSetLabel = (set) => {
        const name = String(set?.name || 'Набор').trim();
        const timeout = Number(set?.timeout);
        if (!Number.isNaN(timeout) && timeout > 0)
            return `${name} | ${timeout} min`;
        return name;
    };

    $: talkData = viewData?.talkData || null;
    $: npcName = talkData?.name || 'Стэнли';
    $: dialogText = talkData?.text?.[0]?.text || 'Да?';
    $: sets = Array.isArray(talkData?.sets) ? talkData.sets : [];
    $: leaveIndex = sets.length;
    $: buttonCount = leaveIndex + 1;

    const selectIndex = (index) => {
        activeIndex = index;
    };

    const closeDialog = () => {
        executeClient('client.pedTalk.close');
    };

    const clickButton = (index) => {
        if (answerPending) return;
        answerPending = true;
        executeClient('client.pedTalk.selectAnswer', index);
    };

    const handleKeyUp = (event) => {
        const { keyCode } = event;

        if (keyCode === 27) {
            closeDialog();
            return;
        }

        if (buttonCount === 0) return;

        if (keyCode === 37) {
            activeIndex = activeIndex <= 0 ? buttonCount - 1 : activeIndex - 1;
            return;
        }

        if (keyCode === 39) {
            activeIndex = activeIndex >= buttonCount - 1 ? 0 : activeIndex + 1;
            return;
        }

        if (keyCode === 13 && activeIndex >= 0) {
            clickButton(activeIndex);
        }
    };

    export function resetPending() {
        answerPending = false;
    }

    $: if (viewData?.talkData) {
        answerPending = false;
        activeIndex = buttonCount > 0 ? 0 : -1;
    }
</script>

<svelte:window on:keyup={handleKeyUp} />

<div id="dialog" class="faction-weapon-set">
    <div class="dialog-bg"></div>

    <div id="pedMenu-block">
        <div
            class="yk-text w-5 s-20 pedMenu-text-shadow"
            style="color: #7892B9; text-shadow: 0px 0px 16px rgba(0, 0, 0, 0.78);"
        >
            {npcName}:
        </div>

        <div class="yk-text s-25 mt-5" style="text-shadow: 0px 4px 4px rgba(0, 0, 0, 0.25);">
            {dialogText}
        </div>

        <div id="pedMenu-scrol" class="yk-scroll">
            <div class="dialog-buttons-wrap">
                {#each sets as set, index}
                    <button
                        type="button"
                        class="pedMenu-ansButton"
                        class:active={activeIndex === index}
                        data-index={index}
                        on:mouseenter={() => selectIndex(index)}
                        on:click={() => clickButton(index)}
                    >
                        <span class="yk-text w-4 s-20 pe-none" style="color: #C9D8FF;">
                            {formatSetLabel(set)}
                        </span>
                    </button>
                {/each}

                <button
                    type="button"
                    class="pedMenu-ansButton"
                    class:active={activeIndex === leaveIndex}
                    data-index={leaveIndex}
                    on:mouseenter={() => selectIndex(leaveIndex)}
                    on:click={() => clickButton(leaveIndex)}
                >
                    <span class="yk-text w-4 s-20 pe-none" style="color: #C9D8FF;">[ Уйти ]</span>
                </button>
            </div>
        </div>
    </div>
</div>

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
