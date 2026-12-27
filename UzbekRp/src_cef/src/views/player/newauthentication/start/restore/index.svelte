<script>
    export let OnSelectViews;
    import { executeClient } from 'api/rage'
    import { onDestroy } from 'svelte'

    const onKeyUp = (event) => {
        if (event.keyCode === 13) onSubmitRestore();
    }

    let placeholder = "Введите почту";
    let restoretype = false;
    let restoreInput = "";

    const SetStep = (step) => {
        if (step == 0) { restoretype = false; placeholder = "Введите почту"; restoreInput = ""; }
        else if (step == 1) { restoretype = true; placeholder = "Код из письма"; restoreInput = ""; }
    }
    window.events.addEvent("cef.authentication.restoreStep", SetStep);

    onDestroy(() => {
        window.events.removeEvent("cef.authentication.restoreStep", SetStep);
    });

    const onSubmitRestore = () => {
        if (!restoreInput) return;
        if (!restoretype) {
            executeClient('restorepass', 0, restoreInput);
            placeholder = "Отправка...";
            restoreInput = "";
        } else if (restoreInput.length == 6) {
            executeClient('restorepass', 1, restoreInput);
            placeholder = "Авторизация...";
            restoreInput = "";
        }
    }
</script>
<svelte:window on:keyup={onKeyUp} />
<div class="menu-input-block">
    <input class="menu-input" bind:value={restoreInput} placeholder={placeholder} type="text" autocomplete="off" />
</div>
<button class="menu-btn auth-btn" on:click={onSubmitRestore}>Подтвердить</button>
<div class="auth-forgot" on:click={() => OnSelectViews("Authentication")}>Назад</div>