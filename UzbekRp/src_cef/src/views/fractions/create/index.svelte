<script>
    import { format } from "api/formatter";
    import { executeClient } from "api/rage";

    export let viewData;

    if (typeof viewData === 'string') {
        try { viewData = JSON.parse(viewData); } catch (e) { viewData = {}; }
    }
    if (typeof viewData === 'number') viewData = { money: viewData, dp: 0 };
    if (!viewData) viewData = {};

    $: money = viewData.money || 0;
    $: dp = viewData.dp || 0;

    let orgName = "";

    const fmtMoney = (n) => { try { return format("money", n); } catch (e) { return n; } };

    const onCreate = (payMethod) => {
        const check = format("createOrg", orgName);
        if (!check.valid) {
            window.notificationAdd(4, 9, check.text, 3000);
            return;
        }
        executeClient('client.org.create.buy', orgName, payMethod);
    };

    const onClose = () => executeClient('client.org.create.close');

    const onKeyUp = (event) => {
        if (event.keyCode == 13) onCreate(0);
        if (event.keyCode == 27) onClose();
    };
</script>

<svelte:window on:keyup={onKeyUp} />

<div id="org-create-root">
    <div class="oc-card">
        <div class="oc-header">РЕГИСТРАЦИЯ ОРГАНИЗАЦИИ</div>
        <div class="oc-body">
            <div class="oc-label">Введите название будущей организации:</div>
            <input class="oc-input" placeholder="Название организации" bind:value={orgName} maxlength="30" autocomplete="off" spellcheck="false" />
            <div class="oc-buttons">
                <button class="oc-btn oc-btn-dp" on:click={() => onCreate(1)}>{dp} DP</button>
                <button class="oc-btn oc-btn-money" on:click={() => onCreate(0)}>{fmtMoney(money)} $</button>
                <button class="oc-btn oc-btn-cancel" on:click={onClose}>Отмена</button>
            </div>
        </div>
    </div>
</div>

<style>
    #org-create-root {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Montserrat', 'Segoe UI', Arial, sans-serif;
        user-select: none;
    }

    .oc-card {
        width: 440px;
        background: linear-gradient(180deg, rgba(28, 38, 64, 0.98) 0%, rgba(18, 25, 44, 0.98) 100%);
        border: 1px solid rgba(90, 120, 190, 0.28);
        border-radius: 8px;
        box-shadow: 0 14px 50px rgba(0, 0, 0, 0.65);
        overflow: hidden;
    }

    .oc-header {
        background: rgba(40, 56, 96, 0.55);
        color: #8fb0ee;
        font-weight: 700;
        font-size: 16px;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        text-align: center;
        padding: 14px 16px;
        border-bottom: 1px solid rgba(90, 120, 190, 0.22);
    }

    .oc-body { padding: 22px 26px 24px; }

    .oc-label {
        color: #c7d2ec;
        font-size: 14px;
        text-align: center;
        margin-bottom: 14px;
    }

    .oc-input {
        width: 100%;
        padding: 12px 14px;
        background: #0f1526;
        border: 1px solid #2b3856;
        border-radius: 5px;
        color: #ffffff;
        font-family: inherit;
        font-size: 15px;
        outline: none;
        transition: border-color 0.15s;
        box-sizing: border-box;
    }
    .oc-input:focus { border-color: #4a6fc0; }
    .oc-input::placeholder { color: #56638a; }

    .oc-buttons {
        display: flex;
        gap: 10px;
        margin-top: 20px;
    }

    .oc-btn {
        flex: 1;
        border: none;
        outline: none;
        border-radius: 5px;
        padding: 12px 8px;
        color: #fff;
        font-family: inherit;
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
        transition: filter 0.15s, transform 0.1s;
        white-space: nowrap;
    }
    .oc-btn:hover { filter: brightness(1.08); }
    .oc-btn:active { transform: scale(0.97); }

    .oc-btn-dp { background: linear-gradient(270deg, #00CE3A 0%, #BDFF00 100%); color: #0b210b; }
    .oc-btn-money { background: linear-gradient(270deg, #AC43FF 0%, #4232FF 100%); }
    .oc-btn-cancel { background: linear-gradient(270deg, #3a465e 0%, #2a3447 100%); }
</style>
