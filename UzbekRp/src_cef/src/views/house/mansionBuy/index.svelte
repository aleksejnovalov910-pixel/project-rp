<script>
    import { executeClient } from 'api/rage'
    import { format } from 'api/formatter'
    import './main.sass'

    export let viewData = {};

    let waitRequest = false;

    $: if (viewData && typeof viewData === 'string') {
        viewData = JSON.parse(viewData)
    }

    $: data = viewData || {};
    $: houseId = data.id ?? -1;
    $: price = data.price ?? 0;
    $: rent = data.rent !== undefined ? data.rent : data.tax;
    $: orgName = data.orgName || '';
    $: orgMoney = data.orgMoney;

    const formatMoney = (value) => {
        if (value === null || value === undefined)
            return '-';

        return `${format('money', value)}$`;
    }

    const handleKeyUp = (event) => {
        if (event.keyCode === 27)
            onCancel();
    }

    const onCancel = () => {
        if (waitRequest)
            return;

        executeClient('client.houseinfo.close');
    }

    const onBuy = async () => {
        if (waitRequest)
            return;

        waitRequest = true;
        executeClient('client.houseinfo.action', 'buy');
    }
</script>

<svelte:window on:keyup={handleKeyUp} />

<div id="mansion-buy">
    <div class="mansion-dialog">
        <div class="mansion-header">Особняк</div>

        <div class="mansion-body">
            <div>Хотите купить эту недвижимость для своей организации?</div>

            <div class="mansion-row">
                <span class="mansion-muted">Цена:</span> {formatMoney(price)}
            </div>
            <div class="mansion-row">
                <span class="mansion-muted">Налог:</span> {formatMoney(rent)}
            </div>
            {#if orgName}
                <div class="mansion-row">
                    <span class="mansion-muted">Семья:</span> {orgName}
                </div>
            {/if}
            {#if orgMoney !== undefined && orgMoney !== null}
                <div class="mansion-row">
                    <span class="mansion-muted">На счёте семьи:</span> {formatMoney(orgMoney)}
                </div>
            {/if}

            <div class="mansion-row" style="margin-top: 18px;">
                После покупки вы сможете использовать особняк в качестве места входа.
            </div>
            <div class="mansion-row">
                Вы получите отдельный склад и возможность покупать машины.
            </div>
            <div class="mansion-row" style="margin-top: 14px;">
                Оплата и аренда будут со счёта вашей организации.
            </div>
        </div>

        <div class="mansion-actions">
            <button class="mansion-btn buy" on:click={onBuy} disabled={waitRequest || houseId < 0}>Купить</button>
            <button class="mansion-btn cancel" on:click={onCancel} disabled={waitRequest}>Отмена</button>
        </div>
    </div>
</div>
