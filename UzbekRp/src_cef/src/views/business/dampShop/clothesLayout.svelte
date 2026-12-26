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
    export let isFraction = false;
    export let searchForm = '';
    export let textureSort = [];
    export let selectTexture = 0;
    export let onSelectCategory;
    export let onSelectItem;
    export let onExit;
    export let onBuyCash;
    export let onBuyCard;
    export let onSelectTexture;
    export let getName;

    let categoryReady = false;
    let shopStartRotate = false;
    let shopMouseX = 0;

    $: inCategory = selectMenu && selectMenu.dictionary !== undefined;

    const stripHtml = (s) => (getName ? getName(s) : String(s || '').replace(/<[^>]+>/g, ''));
    const stripDisplayName = (s) => stripHtml(s).replace(/\s*\[\d+\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
    const getItemLabel = (data) => stripDisplayName(data.descName || data.Name || '');

    const hasValidClothesName = (data) => {
        const name = getItemLabel(data);
        if (!name) return false;
        if (/^#?\d+$/i.test(name)) return false;
        if (/^[\d#.\s]+$/.test(name)) return false;
        return true;
    };

    $: displayList = (() => {
        if (!inCategory) return [];
        const q = (searchForm || '').trim().toLowerCase();
        let list = dictionaryData.filter(hasValidClothesName);
        if (q) list = list.filter((d) => getItemLabel(d).toLowerCase().includes(q));
        return list;
    })();

    $: priceText = selectDictionary
        ? (selectDictionary.Donate > 0 && !isFraction
            ? `DP ${format('money', selectDictionary.Donate)}`
            : selectDictionary.Price > 0 && !isFraction
                ? `${format('money', selectDictionary.Price)}$`
                : '')
        : '';

    const pickCategory = (cat) => {
        if (!cat || !onSelectCategory) return;
        categoryReady = true;
        onSelectCategory(cat);
    };

    $: if (menuData.length && !categoryReady) {
        pickCategory(menuData[0]);
    }

    const onMouseDown = (e) => {
        if (e.target !== document.body) return;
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

<div id="shop_clothes" class="damp-shop-overlay">
    <div class="yk-shadow-block-right shop-clothes-panel" style="width: 297px;">
        <div class="shop-clothes-panel-inner">
            <ShopCategoryTabs categories={menuData} {selectMenu} onSelect={pickCategory} />
            {#if inCategory}
                <div class="yk-input-block shop-clothes-search" style="background: rgba(174, 182, 255, 0.18); border-radius: 2px;">
                    <svg width="20" height="20" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M9.0835 0.833496C13.6398 0.833496 17.3335 4.52715 17.3335 9.0835C17.3335 11.0312 16.6585 12.8213 15.5298 14.2326L18.8983 17.602C19.2563 17.96 19.2563 18.5404 18.8983 18.8983L14.2326 15.5298C12.8213 16.6585 11.0312 17.3335 9.0835 17.3335C4.52715 17.3335 0.833496 13.6398 0.833496 9.0835C0.833496 4.52715 4.52715 0.833496 9.0835 0.833496Z" fill="#949DBC" fill-opacity="0.62"/></svg>
                    <input class="yk-input ml-10" placeholder="Поиск" bind:value={searchForm} />
                </div>
            {/if}
            <div id="menuMainRightList" class="yk-scroll hidden shop-clothes-list" style={inCategory ? 'height: calc(100% - 58px);' : 'height: 100%;'}>
                {#each displayList as data}
                    <div
                        class="yk-shadow-block-item"
                        class:active={data === selectDictionary}
                        role="button"
                        tabindex="0"
                        on:click={() => onSelectItem && onSelectItem(data)}
                    >
                        <div class="yk-text w-4 s-18" style="padding: 0 20px;">{stripDisplayName(data.descName)}</div>
                    </div>
                {/each}
            </div>
            <div class="damp-shop-scroll-hint">
                <svg width="26" height="25" viewBox="0 0 26 25"><path fill-rule="evenodd" clip-rule="evenodd" d="M23.0003 8.10027C23.0003 8.38187 22.8914 8.66347 22.6747 8.87797L13.7858 17.6779C13.3514 18.108 12.6492 18.108 12.2147 17.6779L3.32583 8.87797C2.89139 8.44787 2.89139 7.75267 3.32583 7.32257C3.76028 6.89248 4.4625 6.89248 4.89694 7.32257L13.0003 15.3448L21.1036 7.32257C21.538 6.89248 22.2403 6.89248 22.6747 7.32257C22.8914 7.53707 23.0003 7.81867 23.0003 8.10027Z" fill="#3B4662"/></svg>
            </div>
        </div>
    </div>

    {#if selectDictionary}
        <div class="yk-shadow-block-left shop-clothes-colors" style="width: 297px;">
            <div class="shop-clothes-colors-inner">
                <div class="yk-text w-7 s-17 text-center" style="color: #758CC8;">ВЫБЕРИТЕ ЦВЕТ:</div>
                <div class="yk-scroll dark mt-10 shop-clothes-colors-scroll">
                    {#each textureSort as tex, i}
                        <div
                            class="yk-shadow-block-item-left"
                            class:active={selectTexture === tex}
                            role="button"
                            tabindex="0"
                            on:click={() => onSelectTexture && onSelectTexture(tex)}
                        >
                            <div class="yk-text w-4 s-18" style="padding: 0 20px;">Вариант {i + 1}</div>
                        </div>
                    {/each}
                </div>
            </div>
            <div class="shop-clothes-colors-footer">
                {#if priceText}
                    <div class="yk-text w-7 s-38 text-center">{priceText}</div>
                {/if}
                <div class="d-flex center mt-10 damp-shop-buy-btns">
                    <button type="button" class="yk-btn s-15 p-10-15 green flex-1" on:click={onBuyCash}>Наличные</button>
                    <button type="button" class="yk-btn s-15 p-10-15 purple flex-1 ml-5" on:click={onBuyCard}>Карта</button>
                </div>
                <div class="yk-text w-6 s-13 text-center mt-10 damp-shop-exit-hint" role="button" tabindex="0" on:click={onExit}>ПОКИНУТЬ МАГАЗИН (ESC)</div>
            </div>
        </div>
    {/if}

</div>
