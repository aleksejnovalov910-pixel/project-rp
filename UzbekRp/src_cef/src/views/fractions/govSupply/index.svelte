<script>
    import { executeClient } from 'api/rage';

    export let viewData;

    const MATS = 0;
    const MEDS = 1;

    /** @type {'type'|'amount'|'comment'|'recipient'} */
    let step = 'type';
    let type = MATS;
    let amount = '';
    let comment = '';
    let recipientId = 0;
    let treasury = 0;
    let recipients = [];

    $: {
        if (viewData) {
            treasury = viewData.treasury ?? 0;
            recipients = Array.isArray(viewData.recipients) ? viewData.recipients : [];
        }
    }

    $: isMats = type === MATS;
    $: min = isMats ? 10000 : 300;
    $: max = isMats ? 75000 : 3000;
    $: pricePer = isMats ? 35 : 300;
    $: title =
        step === 'type'
            ? 'Заказ поставок'
            : step === 'amount'
              ? isMats
                  ? 'Заказ материалов'
                  : 'Заказ аптечек'
              : step === 'comment'
                ? 'Комментарий к поставке'
                : 'Выбор получателя';

    const close = () => executeClient('client.frac.supply.govClose');

    const pickType = (t) => {
        type = t;
        amount = '';
        step = 'amount';
    };

    const notify = (text) => {
        try {
            if (typeof window.notificationAdd === 'function') {
                window.notificationAdd(4, 9, text, 3500);
                return;
            }
        } catch (e) {}
        try {
            executeClient('notify', 4, 9, text, 3500);
        } catch (e2) {}
    };

    const parseAmount = () => {
        let n = parseInt(String(amount).replace(/\D/g, ''), 10);
        if (Number.isNaN(n)) return null;
        return n;
    };

    const backFromAmount = () => {
        step = 'type';
    };

    const nextFromAmount = () => {
        let n = parseAmount();
        if (n == null) n = min;
        if (n < min || n > max) {
            notify(`Введите количество от ${min.toLocaleString('ru-RU')} до ${max.toLocaleString('ru-RU')}`);
            return;
        }
        const cash = Number(treasury) || 0;
        const total = n * pricePer;
        if (total > cash) {
            notify(`Недостаточно средств в казне (нужно ${total.toLocaleString('ru-RU')}$, есть ${cash.toLocaleString('ru-RU')}$)`);
            return;
        }
        amount = String(n);
        step = 'comment';
    };

    const backFromComment = () => {
        step = 'amount';
    };

    const nextFromComment = () => {
        if (!recipients.length) {
            notify('Нет доступных получателей (гос. фракции).');
            return;
        }
        step = 'recipient';
        if (!recipientId && recipients.length) recipientId = recipients[0].id;
    };

    const backFromRecipient = () => {
        step = 'comment';
    };

    const pickRecipient = (id) => {
        recipientId = id;
        let n = parseAmount();
        if (n == null) n = min;
        n = Math.min(max, Math.max(min, n));
        executeClient('client.frac.supply.govOrder', type, n, id, comment || '');
    };

    const onKey = (e) => {
        if (e.keyCode === 27) {
            if (step === 'type') close();
            else if (step === 'amount') backFromAmount();
            else if (step === 'comment') backFromComment();
            else backFromRecipient();
        } else if (e.keyCode === 13 && step === 'amount') {
            nextFromAmount();
        }
    };
</script>

<svelte:window on:keyup={onKey} />

<div id="dialog-block">
    <div id="dialog-content">
        <div id="dialog-header">{title}</div>

        <div id="dialog-content-area">
            {#if step === 'type'}
                <div id="dialog-list-box">
                    <div class="dialog-list-item" on:click={() => pickType(MATS)} on:keydown={() => {}}>Материалы</div>
                    <div class="dialog-list-item" on:click={() => pickType(MEDS)} on:keydown={() => {}}>Аптечки</div>
                </div>
            {:else if step === 'amount'}
                {#if isMats}
                    <div>
                        Цена: 35$ за 1 кг.<br />
                        Минимум для заказа: 10000 кг.<br />
                        Максимум для заказа: 75000 кг.<br />
                        Деньги для заказа будут списаны из казны ([ {treasury.toLocaleString('ru-RU')}$ ]).<br />
                        После заказа у армии будет 20 минут на погрузку материалов, поэтому к моменту заказа солдаты
                        должны быть полностью готовы выезжать.<br />
                        <span class="dialog-warn">Разгрузить можно только на склад выбранной фракции-получателя.</span
                        ><br /><br />
                        Сколько заказать?<br />
                        <div class="yk-input-block mt-10 w-100">
                            <input class="yk-input" bind:value={amount} />
                        </div>
                    </div>
                {:else}
                    <div>
                        Цена: 300$ за 1 шт.<br />
                        Минимум для заказа: 300 шт.<br />
                        Максимум для заказа: 3000 шт.<br />
                        Деньги для заказа будут списаны из казны ([ {treasury.toLocaleString('ru-RU')}$ ]).<br />
                        После заказа у EMS будет 20 минут на погрузку аптечек, поэтому к моменту заказа медики должны
                        быть полностью готовы выезжать.<br />
                        <span class="dialog-warn">Разгрузить можно только на склад выбранной фракции-получателя.</span
                        ><br /><br />
                        Сколько заказать?<br />
                        <div class="yk-input-block mt-10 w-100">
                            <input class="yk-input" bind:value={amount} />
                        </div>
                    </div>
                {/if}
            {:else if step === 'comment'}
                <div>
                    Укажите комментарий к поставке.<br />
                    <div class="yk-input-block mt-10 w-100">
                        <input class="yk-input" maxlength="64" bind:value={comment} />
                    </div>
                </div>
            {:else}
                <div id="dialog-list-box">
                    {#each recipients as r}
                        <div class="dialog-list-item" on:click={() => pickRecipient(r.id)} on:keydown={() => {}}>
                            {r.name}
                        </div>
                    {/each}
                </div>
            {/if}
        </div>

        <div id="dialog-buttons-area">
            {#if step === 'type'}
                <button class="dialog-btn yk-btn purple s-18 list-ml-10" tabindex="-1" on:click={close}>Назад</button>
            {:else if step === 'amount'}
                <button class="dialog-btn yk-btn green s-18 list-ml-10" tabindex="-1" on:click={nextFromAmount}
                    >Заказать</button
                >
                <button class="dialog-btn yk-btn purple s-18 list-ml-10" tabindex="-1" on:click={backFromAmount}
                    >Назад</button
                >
            {:else if step === 'comment'}
                <button class="dialog-btn yk-btn green s-18 list-ml-10" tabindex="-1" on:click={nextFromComment}
                    >Далее</button
                >
                <button class="dialog-btn yk-btn purple s-18 list-ml-10" tabindex="-1" on:click={backFromComment}
                    >Назад</button
                >
            {:else}
                <button class="dialog-btn yk-btn purple s-18 list-ml-10" tabindex="-1" on:click={backFromRecipient}
                    >Назад</button
                >
            {/if}
        </div>
    </div>
</div>

<style>
    #dialog-block {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        font-family: Montserrat, 'Geometria Regular', sans-serif;
    }

    #dialog-content {
        position: relative;
        display: flex;
        flex-direction: column;
        background: rgba(29, 38, 52, 0.95);
        border: 1px solid #30343a;
        box-sizing: border-box;
        box-shadow: 0px 4px 4px rgba(0, 0, 0, 0.25);
        border-radius: 10px;
        padding: 30px 30px 50px 30px;
        text-align: center;
    }

    #dialog-header {
        font-family: Montserrat, sans-serif;
        font-style: normal;
        font-weight: 600;
        font-size: 18px;
        text-align: center;
        color: #6779a5;
        text-transform: uppercase;
    }

    #dialog-content-area {
        flex: 1;
        width: max-content;
        min-width: 350px;
        max-width: 700px;
        max-height: 500px;
        overflow-x: hidden;
        overflow-y: auto;
        margin-top: 10px;
        font-family: Montserrat, sans-serif;
        font-style: normal;
        font-weight: 500;
        font-size: 18px;
        line-height: 22px;
        color: #fff;
        box-sizing: border-box;
    }

    .dialog-warn {
        color: #ff6347;
    }

    #dialog-buttons-area {
        position: absolute;
        left: 50%;
        bottom: -20px;
        transform: translateX(-50%);
        min-width: 100%;
        text-align: center;
        white-space: nowrap;
    }

    #dialog-list-box {
        text-align: center;
    }

    .dialog-list-item {
        margin-top: 10px;
        padding: 15px;
        background: linear-gradient(270deg, #374976 0%, #556d91 100%);
        border-radius: 4px;
        font-family: Montserrat, sans-serif;
        font-style: normal;
        font-weight: 600;
        font-size: 18px;
        line-height: 22px;
        text-align: center;
        color: #ffffff;
        text-shadow: 0px 1px 2px rgba(0, 103, 47, 0.46);
        cursor: pointer;
    }

    .dialog-list-item:first-child {
        margin-top: 0;
    }

    .dialog-list-item:hover {
        box-shadow: 4px 1px 31px #1c3356;
    }

    .mt-10 {
        margin-top: 10px;
    }

    .w-100 {
        width: 100%;
        box-sizing: border-box;
    }

    .yk-input-block {
        display: flex;
        padding: 10px;
        background: #171d27;
        box-shadow: inset 0px 4px 4px rgba(0, 0, 0, 0.07);
        border-radius: 4px;
        border: none;
    }

    .yk-input {
        min-width: 0;
        flex: 1;
        background: none;
        border: none;
        outline: none;
        box-shadow: none;
        appearance: none;
        -webkit-appearance: none;
        font-family: Montserrat, sans-serif;
        font-style: normal;
        font-weight: 500;
        font-size: 16px;
        color: #fff;
        resize: none;
        text-align: center;
    }

    .yk-btn {
        display: inline-flex;
        justify-content: center;
        align-items: center;
        background: none;
        border: none;
        outline: none;
        box-shadow: none;
        appearance: none;
        -webkit-appearance: none;
        padding: 10px 30px;
        font-family: Montserrat, sans-serif;
        font-style: normal;
        font-weight: 500;
        font-size: 20px;
        color: #fff;
        text-shadow: 0px 1px 2px rgba(0, 103, 47, 0.46);
        text-align: center;
        background: linear-gradient(270deg, #2d3957 0%, #4c6283 100%);
        border-radius: 4px;
        cursor: pointer;
    }

    .yk-btn.s-18 {
        font-size: 18px;
    }

    .yk-btn.list-ml-10 {
        margin-left: 10px;
    }

    .yk-btn.list-ml-10:first-child {
        margin-left: 0;
    }

    .yk-btn:hover {
        box-shadow: 4px 1px 31px #1c3356;
    }

    .yk-btn.green {
        background: linear-gradient(270deg, #00ce3a 0%, #bdff00 100%);
    }

    .yk-btn.green:hover {
        box-shadow: -2px 1px 31px rgba(51, 255, 0, 0.46);
    }

    .yk-btn.purple {
        background: linear-gradient(270deg, #ac43ff 0%, #4232ff 100%);
    }

    .yk-btn.purple:hover {
        box-shadow: -2px 1px 31px #4232ff;
    }
</style>
