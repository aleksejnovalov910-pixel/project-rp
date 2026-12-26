<script>
    import { executeClient } from 'api/rage';
    import { translateText } from 'lang';
    import { ItemId, itemsInfo } from 'json/itemsInfo.js';
    import { getPng } from '@/views/business/menu/getPng.js';
    import {
        categoryListDefault,
        categoryLabels,
        mergeShopWithDampCatalog,
    } from '@/views/business/dampShop/productMeta.js';
    import '../dampShop/help.css';
    import '../dampShop/style.css';
    import '../dampShop/shop-overrides.css';
    import './shopProduct.sass';

    let products = [];
    let productListCurrent = [];
    let selectedCategoryId = categoryListDefault[0];
    let categoryList = [...categoryListDefault];

    const shopImages = require.context('../dampShop/ShopProductImages', false, /\.(png|svg|jpg|jpeg|gif)$/);

    const getImageSrc = (p) => {
        if (p.ico) {
            try {
                return shopImages(`./${p.ico}`);
            } catch (e) { /* fallback */ }
        }
        if (p.itemId && p.itemId > 0 && itemsInfo[p.itemId]) {
            return getPng({ ItemId: p.itemId }, itemsInfo[p.itemId]);
        }
        return null;
    };

    const selectCategory = (catId) => {
        selectedCategoryId = catId;
        productListCurrent = products.filter((p) => p.categoryId === selectedCategoryId);
    };

    const buy = (p) => {
        if (!p.buyCount || p.buyCount < 1 || isNaN(p.buyCount) || p.id < 0) return;
        for (let i = 0; i < p.buyCount; i++) {
            executeClient('client.sm.click', p.id);
        }
    };

    const exit = () => executeClient('client.sm.exit');

    window.smOpen = (_title, _titleIcon, _btn, _json) => {
        const raw = typeof _json === 'string' ? JSON.parse(_json) : _json;
        products = mergeShopWithDampCatalog(raw, itemsInfo);
        selectCategory(categoryList[0]);
    };

    const HandleKeyDown = (e) => {
        if (e.keyCode === 27) exit();
    };
</script>

<svelte:window on:keyup={HandleKeyDown} />

<div id="shop_product" class="content-block center">
    <div class="yk-block shop-product-header">
        <div class="yk-tab-block-h">
            {#each categoryList as catId}
                <button
                    type="button"
                    class="yk-tab-button"
                    class:active={selectedCategoryId === catId}
                    on:click={() => selectCategory(catId)}
                >
                    <span class="yk-tab-button-text">{categoryLabels[catId]}</span>
                </button>
            {/each}
            <svg class="ml-auto shop-product-close" width="14" height="14" viewBox="0 0 14 14" role="button" tabindex="0" on:click={exit} on:keydown={(e) => e.key === 'Enter' && exit()}>
                <path fill-rule="evenodd" clip-rule="evenodd" d="M8.41425 7.00025L13.7072 1.70725C14.0982 1.31625 14.0982 0.68425 13.7072 0.29325C13.3162 -0.09775 12.6842 -0.09775 12.2933 0.29325L7.00025 5.58625L1.70725 0.29325C1.31625 -0.09775 0.68425 -0.09775 0.29325 0.29325C-0.09775 0.68425 -0.09775 1.31625 0.29325 1.70725L5.58625 7.00025L0.29325 12.2933C-0.09775 12.6842 -0.09775 13.3162 0.29325 13.7072C0.48825 13.9022 0.74425 14.0002 1.00025 14.0002C1.25625 14.0002 1.51225 13.9022 1.70725 13.7072L7.00025 8.41425L12.2933 13.7072C12.4882 13.9022 12.7443 14.0002 13.0002 14.0002C13.2562 14.0002 13.5122 13.9022 13.7072 13.7072C14.0982 13.3162 14.0982 12.6842 13.7072 12.2933L8.41425 7.00025Z" fill="#4D5E77"/>
            </svg>
        </div>
    </div>

    <div class="yk-block d-flex flex-1 mt-20 shop-product-grid-wrap">
        <div class="yk-content d-flex flex-1 shop-product-grid-inner">
            <div class="yk-scroll text-center flex-1">
                {#each productListCurrent as p (p.id)}
                    <div
                        class="shop-product-card"
                        class:selected={false}
                    >
                        {#if !p.openInfo}
                            {#if p.desc}
                                <div class="shop-product-info-btn" role="button" tabindex="0" on:click={() => p.openInfo = true}>
                                    <svg width="17" height="18" viewBox="0 0 17 18"><path d="M8.33326 0.766174C3.80292 0.766174 0.117188 4.45196 0.117188 8.9823C0.117188 13.5126 3.80292 17.1983 8.33326 17.1983C12.8636 17.1983 16.5493 13.5126 16.5493 8.9823C16.5493 4.45196 12.8636 0.766174 8.33326 0.766174Z" fill="white"/></svg>
                                </div>
                            {/if}
                            {#if getImageSrc(p)}
                                <img class="shop-product-img" src={getImageSrc(p)} alt="" />
                            {/if}
                            <div class="yk-text w-7 s-14 shop-product-name">{p.name}</div>
                            <div
                                class="shop-product-buy-row"
                                on:mouseenter={() => p.buyInfo = true}
                                on:mouseleave={() => p.buyInfo = false}
                            >
                                {#if !p.buyInfo}
                                    <button type="button" class="yk-btn s-16 p-5 orange flex-1 shop-product-price-btn">{p.priceText}</button>
                                {:else}
                                    <button type="button" class="yk-btn s-16 p-5 green flex-1" on:click={() => buy(p)}>{translateText('business', 'Купить')}</button>
                                {/if}
                                <div class="yk-input-block ml-5 shop-product-qty">
                                    <input class="yk-input center" type="number" min="1" bind:value={p.buyCount} />
                                </div>
                            </div>
                        {:else}
                            <div class="shop-product-info-btn" role="button" tabindex="0" on:click={() => p.openInfo = false}>
                                <svg width="17" height="18" viewBox="0 0 17 18"><path d="M8.33326 0.766174C3.80292 0.766174 0.117188 4.45196 0.117188 8.9823Z" fill="white"/></svg>
                            </div>
                            <div class="yk-text w-5 s-13 shop-product-desc">{p.desc}</div>
                        {/if}
                    </div>
                {/each}
            </div>
        </div>
    </div>
</div>
