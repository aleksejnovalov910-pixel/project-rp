<script>
    import { executeClient } from "api/rage";

    export let viewData;

    let data = {
        uid: 0,
        name: "Бизнес",
        type: "",
        address: "",
        price: 0,
        tax: 0,
        taxAmount: 0,
        cash: 0,
        pribil: 0,
        zatratq: 0,
        whCount: 0,
        whMaxCount: 0,
        products: [],
        orders: [],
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

    let tab = 0;
    let modal = 0; // 0=none, 1=withdraw, 2=deposit
    let withdrawSum = "";
    let depositSum = "";
    let sellConfirm = false;

    const close = () => executeClient("client.businessmanage.close");

    const withdraw = () => {
        const amt = parseInt(withdrawSum);
        if (!amt || amt <= 0) return;
        executeClient("client.businessmanage.withdraw", amt);
        modal = 0;
        withdrawSum = "";
    };

    const deposit = () => {
        const amt = parseInt(depositSum);
        if (!amt || amt <= 0) return;
        executeClient("client.businessmanage.deposit", amt);
        modal = 0;
        depositSum = "";
    };

    const sell = () => {
        executeClient("client.businessmanage.sell");
        sellConfirm = false;
        close();
    };

    function fmt(n) {
        return Number(n || 0).toLocaleString("ru-RU");
    }
</script>

<!-- Backdrop click to close modals -->
{#if modal !== 0 || sellConfirm}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <div class="bm-backdrop" on:click={() => { modal = 0; sellConfirm = false; }}></div>
{/if}

<!-- Withdraw modal -->
{#if modal === 1}
<div class="bm-modal">
    <div class="bm-modal-title">Сколько денег взять из кассы?</div>
    <input class="bm-input" type="number" placeholder="Количество" bind:value={withdrawSum} />
    <div class="bm-modal-btns">
        <button class="bm-btn bm-btn-red" on:click={withdraw}>Забрать</button>
        <button class="bm-btn" on:click={() => modal = 0}>Отмена</button>
    </div>
</div>
{/if}

<!-- Deposit modal -->
{#if modal === 2}
<div class="bm-modal">
    <div class="bm-modal-title">Сколько вы хотите добавить в кассу?</div>
    <input class="bm-input" type="number" placeholder="Количество" bind:value={depositSum} />
    <div class="bm-modal-btns">
        <button class="bm-btn bm-btn-green" on:click={deposit}>Положить</button>
        <button class="bm-btn" on:click={() => modal = 0}>Отмена</button>
    </div>
</div>
{/if}

<!-- Sell confirm modal -->
{#if sellConfirm}
<div class="bm-modal">
    <div class="bm-modal-title">Продать {data.name}?</div>
    <div class="bm-modal-hint">Государство выкупит бизнес за {fmt(data.price)} $</div>
    <div class="bm-modal-btns">
        <button class="bm-btn bm-btn-red" on:click={sell}>Продать</button>
        <button class="bm-btn" on:click={() => sellConfirm = false}>Отмена</button>
    </div>
</div>
{/if}

<div class="bm-overlay">
    <div class="bm-wrap">

        <!-- Header with tabs -->
        <div class="bm-header">
            <div class="bm-tabs">
                <button class="bm-tab" class:active={tab === 0} on:click={() => tab = 0}>
                    <svg class="bm-tab-ico" viewBox="0 0 24 24">
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M12 0C5.38 0 0 5.38 0 12s5.38 12 12 12 12-5.38 12-12S18.62 0 12 0zm0 21.82C6.59 21.82 2.18 17.41 2.18 12S6.59 2.18 12 2.18 21.82 6.59 21.82 12 17.41 21.82 12 21.82zM12 5.09a1.45 1.45 0 1 0 0 2.91 1.45 1.45 0 0 0 0-2.91zM10.91 11.27c0-.6.49-1.09 1.09-1.09s1.09.49 1.09 1.09v6.55c0 .6-.49 1.09-1.09 1.09s-1.09-.49-1.09-1.09v-6.55z"/>
                    </svg>
                    ИНФОРМАЦИЯ
                </button>
                <button class="bm-tab" class:active={tab === 1} on:click={() => tab = 1}>
                    <svg class="bm-tab-ico" viewBox="0 0 24 24">
                        <path d="M23.3 22.59h-3.07V10.28l2.32-2.33v.78c0 .39.31.71.7.71.39 0 .7-.32.7-.71V6.25c0-.39-.31-.7-.7-.7h-2.47c-.39 0-.7.31-.7.7 0 .39.31.7.7.7h.78L15.57 12.96l-3.35-1.81a.7.7 0 0 0-.74.15L3.92 18.76H1.41V0.7C1.41.31 1.09 0 .7 0 .31 0 0 .31 0 .7v22.59C0 23.69.31 24 .7 24h22.6c.39 0 .7-.31.7-.7 0-.39-.31-.71-.7-.71zM18.82 22.59h-2.42V14.12l2.42-2.43v10.9zm-13.9 0V19.76l2.42-2.43v5.26H4.92zm3.83-5.64 2.42-2.43v8.07H8.74v-5.64zm3.83-3.02 2.42 1.31v8.34h-2.42V13.93zm-7.67.81H2.46v2.43h1.4v2.43H2.46V22.59h2.42l-.01-7.85z"/>
                    </svg>
                    СТАТИСТИКА
                </button>
                <button class="bm-tab" class:active={tab === 2} on:click={() => tab = 2}>
                    <svg class="bm-tab-ico" viewBox="0 0 24 24">
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M11 2h2c1.6 0 2.9 1.25 2.99 2.82L16 5v1h3c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H5c-1.66 0-3-1.34-3-3V9c0-1.66 1.34-3 3-3h3V5c0-1.6 1.25-2.9 2.82-2.99L11 2h2-2zM20 16H4v3c0 .55.45 1 1 1h14c.55 0 1-.45 1-1v-3zM19 8H5c-.55 0-1 .45-1 1v5h16V9c0-.55-.45-1-1-1zm-6-4h-2c-.51 0-.94.39-.99.88L10 5v1h4V5c0-.51-.39-.94-.88-.99L13 4z"/>
                    </svg>
                    УПРАВЛЕНИЕ
                </button>
            </div>
            <!-- svelte-ignore a11y-click-events-have-key-events -->
            <div class="bm-close" on:click={close}>
                <svg viewBox="0 0 14 14"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.41 7l5.29-5.29c.39-.39.39-1.02 0-1.41-.39-.39-1.02-.39-1.41 0L7 5.59 1.71.29C1.32-.1.69-.1.29.29c-.39.39-.39 1.02 0 1.41L5.59 7 .29 12.29c-.39.39-.39 1.02 0 1.41.2.2.45.3.71.3.26 0 .51-.1.71-.3L7 8.41l5.29 5.29c.2.2.45.3.71.3.26 0 .51-.1.71-.3.39-.39.39-1.02 0-1.41L8.41 7z" fill="#4D5E77"/></svg>
            </div>
        </div>

        <!-- INFO tab -->
        {#if tab === 0}
        <div class="bm-card bm-info-card">
            <div class="bm-card-inner">
                <div class="bm-biz-title">
                    <svg class="bm-biz-ico" viewBox="0 0 42 42">
                        <defs>
                            <linearGradient id="bmg" x1="21" y1="0" x2="21" y2="42" gradientUnits="userSpaceOnUse">
                                <stop stop-color="#FFB800"/>
                                <stop offset="1" stop-color="#FF5C00"/>
                            </linearGradient>
                        </defs>
                        <path d="M40.77 39.54h-5.37V17.99l4.06-4.07v1.36c0 .68.55 1.23 1.23 1.23s1.23-.55 1.23-1.23v-4.34c0-.68-.55-1.23-1.23-1.23h-4.33c-.68 0-1.23.55-1.23 1.23 0 .68.55 1.23 1.23 1.23h1.37L27.25 22.68l-5.86-3.17a1.23 1.23 0 0 0-1.34.18L6.86 32.84H2.46V1.23C2.46.55 1.91 0 1.23 0 .55 0 0 .55 0 1.23V40.77C0 41.45.55 42 1.23 42h39.54c.68 0 1.23-.55 1.23-1.23 0-.68-.55-1.23-1.23-1.23zm-7.84 0h-4.24V24.71l4.24-4.26v19.09zm-24.32-4.96 4.24-4.25v9.21H8.61v-4.96zm3.69-6.25 4.23-4.26v11.47H12.3V28.33zm3.84-4.07 4.24 1.31v15.97H16.14V24.26zm-13.68 10.98h3.69v4.3H2.46V35.24z" fill="url(#bmg)"/>
                    </svg>
                    <span>{data.name}</span>
                </div>

                <div class="bm-info-rows">
                    <div class="bm-info-row">
                        <span class="bm-lbl">Тип</span>
                        <span class="bm-val">{data.type}</span>
                    </div>
                    <div class="bm-info-row">
                        <span class="bm-lbl">Налог</span>
                        <span class="bm-val">{data.tax}%</span>
                    </div>
                    <div class="bm-info-row">
                        <span class="bm-lbl">Касса</span>
                        <span class="bm-val">{fmt(data.cash)} $</span>
                    </div>
                    <div class="bm-info-row">
                        <span class="bm-lbl">Стоимость</span>
                        <span class="bm-val">{fmt(data.price)} $</span>
                    </div>
                    <div class="bm-info-row">
                        <span class="bm-lbl">Прибыль</span>
                        <span class="bm-val bm-green">{fmt(data.pribil)} $</span>
                    </div>
                    <div class="bm-info-row">
                        <span class="bm-lbl">Расходы</span>
                        <span class="bm-val bm-red">{fmt(data.zatratq)} $</span>
                    </div>
                </div>
            </div>

            <div class="bm-card-footer">
                <button class="bm-btn bm-btn-purple" on:click={() => sellConfirm = true}>Продать</button>
                <button class="bm-btn bm-btn-green" on:click={() => modal = 1}>Снять деньги</button>
                <button class="bm-btn bm-btn-orange" on:click={() => modal = 2}>Пополнить</button>
            </div>
        </div>
        {/if}

        <!-- STATS tab -->
        {#if tab === 1}
        <div class="bm-card bm-stats-card">
            <div class="bm-card-inner bm-stats-inner">
                <div class="bm-stat-grid">
                    <div class="bm-stat-box">
                        <div class="bm-stat-label">Прибыль сегодня</div>
                        <div class="bm-stat-value bm-green">{fmt(data.pribil)} $</div>
                    </div>
                    <div class="bm-stat-box">
                        <div class="bm-stat-label">Расходы сегодня</div>
                        <div class="bm-stat-value bm-red">{fmt(data.zatratq)} $</div>
                    </div>
                    <div class="bm-stat-box">
                        <div class="bm-stat-label">Касса</div>
                        <div class="bm-stat-value">{fmt(data.cash)} $</div>
                    </div>
                    <div class="bm-stat-box">
                        <div class="bm-stat-label">Налог</div>
                        <div class="bm-stat-value">{fmt(data.taxAmount)} $</div>
                    </div>
                    <div class="bm-stat-box">
                        <div class="bm-stat-label">Товаров на складе</div>
                        <div class="bm-stat-value">{data.whCount} / {data.whMaxCount}</div>
                    </div>
                    <div class="bm-stat-box">
                        <div class="bm-stat-label">Активных заказов</div>
                        <div class="bm-stat-value">{(data.orders || []).length}</div>
                    </div>
                </div>
            </div>
        </div>
        {/if}

        <!-- MANAGE tab -->
        {#if tab === 2}
        <div class="bm-card bm-manage-card">
            <div class="bm-card-inner">
                {#if data.products && data.products.length > 0}
                <div class="bm-section-title">Товары</div>
                <div class="bm-product-list">
                    {#each data.products as p}
                    <div class="bm-product-row">
                        <span class="bm-product-name">{p.name}</span>
                        <span class="bm-product-stock">{p.count} / {p.maxCount}</span>
                        <span class="bm-product-price">{fmt(p.price)} $</span>
                        <span class="bm-product-badge" class:bm-ordered={p.ordered}>
                            {p.ordered ? "Заказано" : "Есть"}
                        </span>
                    </div>
                    {/each}
                </div>
                {:else}
                <div class="bm-empty">Нет данных о товарах</div>
                {/if}

                {#if data.orders && data.orders.length > 0}
                <div class="bm-section-title bm-mt">Активные заказы</div>
                <div class="bm-product-list">
                    {#each data.orders as o}
                    <div class="bm-product-row">
                        <span class="bm-product-name">{o.name}</span>
                        <span class="bm-product-stock">x{o.amount}</span>
                        <span class="bm-product-badge bm-ordered">Доставка</span>
                    </div>
                    {/each}
                </div>
                {/if}
            </div>
        </div>
        {/if}

    </div>
</div>

<style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    .bm-overlay {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: "ProximaNova", Montserrat, Arial, sans-serif;
        pointer-events: none;
    }

    .bm-wrap {
        width: 600px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        pointer-events: auto;
    }

    /* Header */
    .bm-header {
        display: flex;
        align-items: center;
        background: radial-gradient(122% 217% at 1.56% 94.83%, #293342 0%, #121720 100%);
        border-radius: 8px;
        border: 1px solid #1e2a39;
        padding: 6px 10px;
        gap: 4px;
    }

    .bm-tabs {
        display: flex;
        flex: 1;
        gap: 4px;
    }

    .bm-tab {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        background: none;
        border: none;
        border-bottom: 2px solid transparent;
        color: #4D5E77;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: 0.04em;
        cursor: pointer;
        transition: color 0.15s, border-color 0.15s;
    }

    .bm-tab.active {
        color: #FFB800;
        border-bottom-color: #FFB800;
    }

    .bm-tab-ico {
        width: 18px;
        height: 18px;
        fill: currentColor;
        flex-shrink: 0;
    }

    .bm-close {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 4px;
        transition: background 0.15s;
        margin-left: auto;
    }
    .bm-close:hover { background: rgba(255,255,255,0.06); }
    .bm-close svg { width: 12px; height: 12px; }

    /* Card */
    .bm-card {
        position: relative;
        background: radial-gradient(122% 217% at 1.56% 94.83%, #293342 0%, #121720 100%);
        border-radius: 8px;
        border: 1px solid #1e2a39;
        overflow: visible;
    }

    .bm-card-inner {
        padding: 24px 24px 60px 24px;
    }

    .bm-card-footer {
        position: absolute;
        left: 50%;
        bottom: -18px;
        transform: translateX(-50%);
        display: flex;
        gap: 10px;
    }

    /* Business title */
    .bm-biz-title {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 20px;
    }
    .bm-biz-ico {
        width: 38px;
        height: 38px;
        flex-shrink: 0;
    }
    .bm-biz-title span {
        color: #fff;
        font-size: 20px;
        font-weight: 700;
    }

    /* Info rows */
    .bm-info-rows {
        display: flex;
        flex-direction: column;
        gap: 0;
    }
    .bm-info-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 0;
        border-bottom: 1px solid #2A374A;
        font-size: 16px;
        font-weight: 500;
    }
    .bm-lbl { color: #6B7CA4; }
    .bm-val { color: #fff; }
    .bm-green { color: #BDFF00; }
    .bm-red { color: #FF6565; }

    /* Buttons */
    .bm-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: none;
        outline: none;
        padding: 10px 22px;
        font-family: inherit;
        font-size: 14px;
        font-weight: 600;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        min-width: 130px;
        transition: filter 0.15s;
    }
    .bm-btn:hover { filter: brightness(1.1); }

    .bm-btn-green { background: linear-gradient(270deg, #00CE3A 0%, #BDFF00 100%); }
    .bm-btn-red { background: linear-gradient(270deg, #ff4d4d 0%, #ff7a7a 100%); }
    .bm-btn-orange { background: linear-gradient(270deg, #ff6b00 0%, #FFB800 100%); }
    .bm-btn-purple { background: linear-gradient(270deg, #3a2d70 0%, #6a52c8 100%); }

    /* Stats */
    .bm-stats-card .bm-card-inner {
        padding-bottom: 24px;
    }
    .bm-stats-inner { overflow: auto; }

    .bm-stat-grid {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 10px;
    }

    .bm-stat-box {
        background: #1e2a3a;
        border-radius: 6px;
        padding: 14px 16px;
    }
    .bm-stat-label {
        font-size: 12px;
        color: #6B7CA4;
        font-weight: 500;
        margin-bottom: 6px;
    }
    .bm-stat-value {
        font-size: 18px;
        font-weight: 700;
        color: #fff;
    }

    /* Manage */
    .bm-manage-card .bm-card-inner {
        padding-bottom: 24px;
        max-height: 340px;
        overflow-y: auto;
    }

    .bm-section-title {
        font-size: 14px;
        font-weight: 700;
        color: #9BAAC0;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }
    .bm-mt { margin-top: 20px; }

    .bm-product-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .bm-product-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px;
        background: #1e2a3a;
        border-radius: 5px;
        font-size: 14px;
    }

    .bm-product-name {
        flex: 1;
        color: #fff;
        font-weight: 500;
    }
    .bm-product-stock { color: #6B7CA4; min-width: 60px; text-align: center; }
    .bm-product-price { color: #BDFF00; min-width: 80px; text-align: right; }
    .bm-product-badge {
        font-size: 11px;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 3px;
        background: #2c3d52;
        color: #6B7CA4;
        min-width: 62px;
        text-align: center;
    }
    .bm-ordered {
        background: rgba(255, 184, 0, 0.15);
        color: #FFB800;
    }

    .bm-empty {
        color: #4D5E77;
        font-size: 14px;
        text-align: center;
        padding: 30px 0;
    }

    /* Backdrop */
    .bm-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100;
        background: rgba(0,0,0,0.4);
    }

    /* Modal */
    .bm-modal {
        position: fixed;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        z-index: 110;
        background: radial-gradient(122% 217% at 1.56% 94.83%, #293342 0%, #121720 100%);
        border: 1px solid #1e2a39;
        border-radius: 8px;
        padding: 28px 28px 24px;
        min-width: 280px;
        text-align: center;
    }

    .bm-modal-title {
        font-size: 16px;
        font-weight: 600;
        color: #fff;
        margin-bottom: 16px;
    }
    .bm-modal-hint {
        font-size: 13px;
        color: #6B7CA4;
        margin-bottom: 16px;
    }

    .bm-input {
        width: 100%;
        background: #1e2a3a;
        border: 1px solid #2A374A;
        border-radius: 4px;
        color: #fff;
        font-family: inherit;
        font-size: 15px;
        padding: 10px 12px;
        outline: none;
        margin-bottom: 16px;
        text-align: center;
    }
    .bm-input::placeholder { color: #4D5E77; }

    .bm-modal-btns {
        display: flex;
        gap: 10px;
        justify-content: center;
    }
</style>
