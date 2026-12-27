<script>
    import { format } from 'api/formatter';
    import { executeClient } from 'api/rage';
    import { onMount, onDestroy } from 'svelte';
    import './shopLayouts.sass';
    import ShopCategoryTabs from './shopCategoryTabs.svelte';

    export let menuData = [];
    export let selectMenu = {};
    export let dictionaryData = [];
    export let selectDictionary = null;
    export let onSelectZone;
    export let onSelectItem;
    export let onBuyCash;
    export let onBuyCard;
    export let onExit;

    let categoryReady = false;
    let shopStartRotate = false;
    let shopMouseX = 0;

    $: displayList = dictionaryData;

    $: priceText = selectDictionary
        ? (selectDictionary.Donate > 0
            ? `DP ${format('money', selectDictionary.Donate)}`
            : `${format('money', selectDictionary.Price || 0)}$`)
        : '';

    const pickCategory = (cat) => {
        if (!cat || !onSelectZone) return;
        categoryReady = true;
        onSelectZone(cat);
    };

    $: if (menuData.length && !categoryReady) {
        pickCategory(menuData[0]);
    }

    const stripHtml = (s) => String(s || '').replace(/<[^>]+>/g, '');

    const stripDisplayName = (s) => stripHtml(s).replace(/\s*\[\d+\]\s*/g, ' ').replace(/\s+/g, ' ').trim();

    const onMouseDown = (e) => {
        if (e.target.closest?.('#shop_tatto .damp-shop-panel')) return;
        shopStartRotate = true;
        shopMouseX = e.clientX;
    };
    const onMouseUp = () => { shopStartRotate = false; };
    const onMouseMove = (e) => {
        if (!shopStartRotate) return;
        const d = e.clientX - shopMouseX;
        shopMouseX = e.clientX;
        if (d !== 0) executeClient('client.shop.rotatePed', d);
    };

    onMount(() => {
        document.addEventListener('mousedown', onMouseDown);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('mousemove', onMouseMove);
    });
    onDestroy(() => {
        document.removeEventListener('mousedown', onMouseDown);
        document.removeEventListener('mouseup', onMouseUp);
        document.removeEventListener('mousemove', onMouseMove);
    });
</script>

<div id="shop_tatto" class="damp-shop-overlay">
    <div class="yk-shadow-block-right damp-shop-panel" style="width: 297px;">
        <div class="damp-shop-panel-inner">
            <div class="damp-shop-tattoo-body">
            <ShopCategoryTabs categories={menuData} {selectMenu} onSelect={pickCategory} />
            <div id="menuMainRightList" class="yk-scroll hidden shop-tattoo-list">
                {#each displayList as data}
                    <div
                        class="yk-shadow-block-item"
                        class:active={data === selectDictionary}
                        role="button"
                        tabindex="0"
                        on:click={() => onSelectItem && onSelectItem(data)}
                        on:keydown={(e) => e.key === 'Enter' && onSelectItem && onSelectItem(data)}
                    >
                        <div class="yk-text w-4 s-18" style="padding: 0 20px;">{stripDisplayName(data.descName || data.Name)}</div>
                    </div>
                {/each}
            </div>
            {#if selectDictionary && selectDictionary !== false && selectDictionary.Id !== undefined}
                <div class="damp-shop-buy-block-tattoo">
                    <div class="yk-text w-7 s-38 text-center">{priceText}</div>
                    <div class="d-flex center mt-10 damp-shop-buy-btns">
                        <button type="button" class="yk-btn s-15 p-10-15 green flex-1" on:click={onBuyCash}>Наличные</button>
                        <button type="button" class="yk-btn s-15 p-10-15 purple flex-1 ml-5" on:click={onBuyCard}>Карта</button>
                    </div>
                    <div class="yk-text w-6 s-13 text-center mt-10 damp-shop-exit-hint" role="button" tabindex="0" on:click={onExit} on:keydown={(e) => e.key === 'Enter' && onExit()}>ПОКИНУТЬ МАГАЗИН (ESC)</div>
                </div>
            {/if}
            <div class="damp-shop-scroll-hint">
                <svg width="26" height="25" viewBox="0 0 26 25"><path fill-rule="evenodd" clip-rule="evenodd" d="M23.0003 8.10027C23.0003 8.38187 22.8914 8.66347 22.6747 8.87797L13.7858 17.6779C13.3514 18.108 12.6492 18.108 12.2147 17.6779L3.32583 8.87797C2.89139 8.44787 2.89139 7.75267 3.32583 7.32257C3.76028 6.89248 4.4625 6.89248 4.89694 7.32257L13.0003 15.3448L21.1036 7.32257C21.538 6.89248 22.2403 6.89248 22.6747 7.32257C22.8914 7.53707 23.0003 7.81867 23.0003 8.10027Z" fill="#3B4662"/></svg>
            </div>
            </div>
        </div>
    </div>
</div>
