<script>
    import { accountLogin } from 'store/account'
    import { executeClient } from 'api/rage'
    export let serverId;

    let regusername = "", regemail = "", regpass1 = "", regpass2 = "", regpromo = "";
    let serverPassInput = "";

    const onRegister = () => {
        if (regusername && regemail && regpass1 && regpass2 && $accountLogin !== -99)
            executeClient('client:OnSignUpv2', regusername, regemail, regpromo, regpass1, regpass2, serverPassInput);
    }

    const onKeyUp = (event) => {
        if (event.keyCode === 13) onRegister();
    }
</script>
<svelte:window on:keyup={onKeyUp} />
<div class="menu-input-block">
    <input class="menu-input" bind:value={regusername} placeholder="Логин" type="text" autocomplete="off" style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:value={regemail} placeholder="Почта" type="email" autocomplete="off" style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:value={regpass1} placeholder="Пароль" type="password" autocomplete="off" style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:value={regpass2} placeholder="Повтор пароля" type="password" autocomplete="off" style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:value={regpromo} placeholder="Промокод" type="text" autocomplete="off" style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<div class="menu-input-block" style="margin-top:8px;">
    <input class="menu-input" bind:value={serverPassInput} placeholder="Пароль от сервера (если есть)" type="password" autocomplete="off" style="outline:none!important;border:none!important;box-shadow:none!important;" />
</div>
<button class="menu-btn auth-btn" on:click={onRegister}>Создать аккаунт</button>