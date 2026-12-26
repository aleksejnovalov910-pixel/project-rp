<script>
    import { accountIsSession } from 'store/account'
    import { executeClient } from 'api/rage'
    import { accountLogin } from 'store/account'
    import { onMount } from 'svelte'
    export let OnSelectViews;
    export let serverId;

    let loginInput = "";
    let passwordInput = "";
    let serverPassInput = "";
    let authConnectToken = "";
    let authError = "";
    let passInputEl;

    onMount(() => {
        if (typeof window !== 'undefined' && window.accountStore && window.accountStore.authConnectToken) {
            window.accountStore.authConnectToken = (value) => {
                authConnectToken = String(value || '');
            };
        }
    });

    const onLogin = () => {
        authError = "";
        if (!authConnectToken) {
            authError = "Ожидайте подключения к серверу";
            return;
        }
        if (!loginInput || !passwordInput || passwordInput.length < 3) {
            authError = "Заполните логин и пароль";
            return;
        }
        if (!$accountIsSession && $accountLogin !== -99)
            executeClient("client:OnSignInv2", loginInput, passwordInput, authConnectToken, serverPassInput);
    }

    const onKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onLogin();
        }
    }
</script>
<div class="menu-input-block">
    <input class="menu-input" bind:value={loginInput} placeholder="Логин" type="text" autocomplete="off" autocorrect="off" spellcheck="false" on:keydown={onKeyDown} style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:this={passInputEl} bind:value={passwordInput} placeholder="Пароль" type="password" name="life5-password" autocomplete="new-password" on:keydown={onKeyDown} style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:value={serverPassInput} placeholder="Пароль от сервера (если есть)" type="password" name="life5-server-password" on:keydown={onKeyDown} style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
{#if authError}
<p class="menu-text" style="color:#ff6b6b;margin-top:8px;">{authError}</p>
{/if}
<button type="button" class="menu-btn auth-btn" on:click={onLogin}>Войти</button>
