<script>
    import { onMount, onDestroy } from 'svelte';
    import { executeClient } from 'api/rage';
    import './doorHack.css';

    export let viewData = {};

    let active = true;
    let activeChannel = 0;
    let moveLock = false;
    let liftLock = false;
    let pickLeft = -230;
    let pickRotate = 0;
    let pins = [
        { top: 35, fix: false },
        { top: 35, fix: false },
        { top: 35, fix: false },
    ];

    let tickTimer = null;
    let timeoutTimer = null;

    const pickPositions = [-230, -145, -55];
    const source = (viewData && viewData.source) === 'carTheft' ? 'carTheft' : 'house';

    function sendServerEnd(success) {
        const eventName = source === 'carTheft' ? 'server_carTheft_hackEnd' : 'server_house_hackDoor_end';
        if (typeof window !== 'undefined' && window.mp && typeof window.mp.trigger === 'function') {
            window.mp.trigger('__call_remote_event', eventName, success);
        }
    }

    function finish(success) {
        if (!active) return;
        active = false;
        if (tickTimer) clearInterval(tickTimer);
        if (timeoutTimer) clearTimeout(timeoutTimer);
        tickTimer = null;
        timeoutTimer = null;
        sendServerEnd(success);
        executeClient(source === 'carTheft' ? 'client_carTheft_hackEnd' : 'client_house_hackDoor_end');
    }

    function updatePickPosition() {
        pickLeft = pickPositions[activeChannel] ?? -230;
    }

    function handleKey(keyCode) {
        if (!active) return;

        if (keyCode === 39) {
            if (moveLock || activeChannel >= 2) return;
            activeChannel += 1;
            updatePickPosition();
            moveLock = true;
            setTimeout(() => { moveLock = false; }, 700);
        }

        if (keyCode === 37) {
            if (moveLock || activeChannel <= 0) return;
            activeChannel -= 1;
            updatePickPosition();
            moveLock = true;
            setTimeout(() => { moveLock = false; }, 700);
        }

        if (keyCode === 38) {
            if (liftLock) return;
            const pin = pins[activeChannel];
            if (!pin || pin.fix || pin.top <= 1) return;
            pins = pins.map((item, index) => {
                if (index !== activeChannel) return item;
                return { ...item, top: Math.max(1, item.top - 6) };
            });
            pickRotate = -10;
            setTimeout(() => { pickRotate = 0; }, 300);
            liftLock = true;
            setTimeout(() => { liftLock = false; }, 250);
        }

        if (keyCode === 32) {
            const pin = pins[activeChannel];
            if (!pin || pin.fix) return;
            if (pin.top <= 10) {
                pins = pins.map((item, index) => {
                    if (index !== activeChannel) return item;
                    return { ...item, fix: true, top: 1 };
                });
                if (pins.every((item) => item.fix)) finish(true);
            } else {
                liftLock = true;
                setTimeout(() => { liftLock = false; }, 800);
            }
        }
    }

    const onKeyUp = (event) => {
        handleKey(event.which);
    };

    onMount(() => {
        updatePickPosition();
        tickTimer = setInterval(() => {
            if (!active) return;
            pins = pins.map((pin) => {
                if (pin.fix || pin.top >= 35) return pin;
                return { ...pin, top: pin.top + 5.5 / 60 };
            });
        }, 1000 / 60);
        timeoutTimer = setTimeout(() => finish(false), 50000);
    });

    onDestroy(() => {
        active = false;
        if (tickTimer) clearInterval(tickTimer);
        if (timeoutTimer) clearTimeout(timeoutTimer);
    });
</script>

<svelte:window on:keyup={onKeyUp} />

<div class="door-hack-screen">
    <div class="door-hack-outer d-flex column center jobsGame-outer">
        <div id="doorHackBackground">
            <div id="doorHackMainContainer">
                {#each pins as pin, index}
                    <div
                        class="doorHackKey"
                        class:active={pin.fix}
                        style="top: {pin.top}px; left: {35 + index * 85}px;"
                    ></div>
                {/each}
                <div id="doorHackUse" style="left: {pickLeft}px; transform: rotate({pickRotate}deg);"></div>
            </div>
        </div>
        <div class="menu-block opacity-7 door-hack-hint">
            <div class="menu-content">
                <div class="menu-text text-center">Используйте клавиши</div>
                <div class="menu-text text-center">[Влево] [Вправо] для перемещения отмычки.</div>
                <div class="menu-text text-center">[Вверх] для поднятия затвора.</div>
                <div class="menu-text text-center">[Пробел] для фиксации.</div>
            </div>
        </div>
    </div>
</div>
