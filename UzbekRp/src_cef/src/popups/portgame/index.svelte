<script>
    import { onMount, onDestroy } from 'svelte';
    import { executeClient } from 'api/rage';
    import './portgame.sass';

    const SPEED_PX = 6;
    const TICK_MS = 25;
    const BOUNCE_MIN = 15;
    const BOUNCE_MAX = 325;
    const SUCCESS_MIN = 130;
    const SUCCESS_MAX = 200;
    const INITIAL_POS = 10;

    let pos = INITIAL_POS;
    let goingRight = true;
    let finished = false;
    let intervalId = null;

    const finish = (success) => {
        if (finished) return;
        finished = true;

        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }

        executeClient('client.portgame.finish', success);
        window.router.setPopUp();
    };

    const isPortGameKey = (key) => key === 'E' || key === 'e' || key === 'У' || key === 'у';

    const onKeyUp = (event) => {
        if (finished) return;
        if (!isPortGameKey(event.key)) return;
        finish(pos >= SUCCESS_MIN && pos <= SUCCESS_MAX);
    };

    onMount(() => {
        pos = INITIAL_POS;
        goingRight = true;
        finished = false;

        intervalId = setInterval(() => {
            if (goingRight) {
                pos += SPEED_PX;
                if (pos >= BOUNCE_MAX) goingRight = false;
            } else {
                pos -= SPEED_PX;
                if (pos <= BOUNCE_MIN) goingRight = true;
            }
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

<div class="portgame">
    <div class="portgame__panel">
        <div class="portgame__track">
            <div class="portgame__slider" style="transform: translateX({pos}px)"></div>
        </div>
        <div class="portgame__key">E</div>
    </div>
</div>
