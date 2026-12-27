<script>
    import { executeClient, invokeMethod } from "api/rage";

    export let viewData;

    let data = {
        Id: 0,
        Name: "БИЗНЕС",
        Owner: "Государство",
        Type: "",
        Price: 0,
        Tax: 0,
        TaxAmount: 0,
        Mafia: "Нет",
        Address: "",
        IsGov: true,
    };

    $: {
        let parsed = null;
        if (viewData && typeof viewData === "string") {
            try { parsed = JSON.parse(viewData); } catch (e) {}
        } else if (viewData && typeof viewData === "object") {
            parsed = viewData;
        }
        if (parsed) data = { ...data, ...parsed };
    }

    const close = () => executeClient("client.businessInfo.close");
    const buy   = () => {
        close();
        invokeMethod("command", "buybiz");
    };

    function fmt(n) {
        return Number(n || 0).toLocaleString("ru-RU");
    }
</script>

<div class="dialog-block">
    <div class="dialog-content">

        <div class="dialog-header">{data.Name}</div>

        <div class="dialog-content-area">
            <div class="line">
                <span class="label">Владелец:</span>
                <span class="value"> {data.Owner}</span>
            </div>
            {#if data.Type}
            <div class="line">
                <span class="label">Тип:</span>
                <span class="value"> {data.Type}</span>
            </div>
            {/if}
            <div class="line">
                <span class="label">Гос. цена:</span>
                <span class="value"> {fmt(data.Price)}</span>
                <span class="money"> $</span>
            </div>
            <div class="line">
                <span class="label">Налог:</span>
                <span class="value"> {data.Tax} %</span>
            </div>
            <div class="line">
                <span class="label">Крыша:</span>
                <span class="value"> {data.Mafia || "Нет"}</span>
            </div>
        </div>

        <div class="dialog-buttons-area">
            <button class="yk-btn" on:click={buy}>Купить</button>
            <button class="yk-btn green" on:click={close}>Закрыть</button>
        </div>

    </div>
</div>

<style>
    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600&display=swap');

    * { margin: 0; padding: 0; box-sizing: border-box; }

    .dialog-block {
        display: inline-block;
        position: fixed;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        z-index: 10;
    }

    .dialog-content {
        position: relative;
        display: flex;
        flex-direction: column;
        background: rgba(29, 38, 52, 0.95);
        border: 1px solid #30343A;
        box-shadow: 0 4px 4px rgba(0, 0, 0, 0.25);
        border-radius: 10px;
        padding: 30px 30px 50px 30px;
        text-align: center;
        min-width: 380px;
        max-width: 520px;
        font-family: Montserrat, sans-serif;
    }

    .dialog-header {
        font-weight: 600;
        font-size: 18px;
        text-align: center;
        color: #6779A5;
        text-transform: uppercase;
    }

    .dialog-content-area {
        flex: 1;
        min-width: 350px;
        max-width: 700px;
        max-height: 500px;
        overflow-x: hidden;
        overflow-y: auto;
        margin-top: 10px;
        font-weight: 500;
        font-size: 18px;
        line-height: 22px;
        color: #fff;
        text-align: left;
    }

    .line {
        margin-top: 8px;
    }
    .line:first-child {
        margin-top: 0;
    }

    .label { color: #6B7CA4; }
    .value { color: #fff; }
    .money { color: #BDFF00; }

    .dialog-buttons-area {
        position: absolute;
        left: 50%;
        bottom: -20px;
        transform: translateX(-50%);
        min-width: 100%;
        text-align: center;
        display: flex;
        gap: 10px;
        justify-content: center;
    }

    .yk-btn {
        display: inline-flex;
        justify-content: center;
        align-items: center;
        border: none;
        outline: none;
        appearance: none;
        padding: 10px 30px;
        font-family: Montserrat, sans-serif;
        font-weight: 500;
        font-size: 18px;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        min-width: 140px;
        background: linear-gradient(270deg, #2D3957 0%, #4C6283 100%);
    }

    .yk-btn.green {
        background: linear-gradient(270deg, #00CE3A 0%, #BDFF00 100%);
        text-shadow: 0 1px 2px rgba(0, 103, 47, 0.46);
    }

    .yk-btn.green:hover {
        box-shadow: -2px 1px 31px rgba(51, 255, 0, 0.46);
    }
</style>
