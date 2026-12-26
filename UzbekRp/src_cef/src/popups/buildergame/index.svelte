<script>
    import { onMount, onDestroy } from 'svelte';
    import { executeClient } from 'api/rage';
    import './buildergame.sass';

    const TICK_MS = 80;
    const DRAIN = 0.5;
    const CORRECT_BONUS = 5;
    const WRONG_PENALTY = 2;
    const MIN_WIDTH = 11;

    const KEY_GROUPS = [
        ['Y', 'y', 'Н', 'н'],
        ['E', 'e', 'У', 'у'],
        ['F', 'f', 'А', 'а'],
    ];

    let progress = 25;
    let targetKey = 'Y';
    let targetKeys = KEY_GROUPS[0];
    let finished = false;
    let intervalId = null;

    const isBuilderKey = (key) => KEY_GROUPS.some((group) => group.includes(key));

    const finish = (success) => {
        if (finished) return;
        finished = true;

        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }

        executeClient('client.buildergame.finish', success);
        window.router.setPopUp();
    };

    const onKeyUp = (event) => {
        if (finished) return;
        if (!isBuilderKey(event.key)) return;

        if (!targetKeys.includes(event.key)) {
            progress -= WRONG_PENALTY;
        } else {
            progress += CORRECT_BONUS;
        }
    };

    onMount(() => {
        const group = KEY_GROUPS[Math.floor(Math.random() * KEY_GROUPS.length)];
        targetKeys = group;
        targetKey = group[0];
        progress = 25;
        finished = false;

        intervalId = setInterval(() => {
            if (progress >= 100) {
                finish(true);
                return;
            }

            if (progress <= 0) {
                finish(false);
                return;
            }

            progress -= DRAIN;
        }, TICK_MS);
    });

    onDestroy(() => {
        if (!finished) {
            finish(false);
            return;
        }

        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }
    });
</script>

<svelte:window on:keyup={onKeyUp} />

<div class="buildergame">
    <div class="buildergame__panel">
        <div class="buildergame__track">
            <div class="buildergame__fill" style="width: {Math.max(progress, MIN_WIDTH)}%"></div>
        </div>
        <div class="buildergame__key">{targetKey}</div>
    </div>
</div>
