<script>
    const LABELS = {
        Hat: 'ШЛЯПЫ',
        Glasses: 'ОЧКИ',
        Ears: 'СЕРЬГИ',
        Masks: 'МАСКИ',
        Accessories: 'АКСЕССУАРЫ',
        Tops: 'ВЕРХ',
        Undershort: 'МАЙКИ',
        Bugs: 'РЮКЗАК',
        Torsos: 'ПЕРЧАТКИ',
        Watches: 'ЧАСЫ',
        Bracelets: 'БРАСЛЕТЫ',
        Legs: 'БРЮКИ',
        Shoes: 'ОБУВЬ',
        BodyArmors: 'БРОНЯ',
        Decals: 'НАШИВКИ',
        Head: 'ГОЛОВА',
        Torso: 'ТОРС',
        LeftArm: 'Л. РУКА',
        RightArm: 'П. РУКА',
        LeftLeg: 'Л. НОГА',
        RightLeg: 'П. НОГА',
    };

    export let categories = [];
    export let selectMenu = null;
    export let onSelect = () => {};

    const getLabel = (cat) => {
        if (!cat) return '';
        return LABELS[cat.dictionary] || String(cat.title || '').toUpperCase();
    };
</script>

{#if categories.length > 1}
    <div class="shop-category-tabs damp-shop-zones">
        {#each categories as cat}
            <div
                class="list-mt-10 shop-category-tab-row"
                role="button"
                tabindex="0"
                on:click={() => onSelect(cat)}
                on:keydown={(e) => e.key === 'Enter' && onSelect(cat)}
            >
                <div
                    class="d-flex center yk-btn-circle"
                    class:active={selectMenu === cat}
                    style="width: 55px; height: 55px;"
                >
                    <svg class="yk-btn-circle-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                        <circle cx="14" cy="14" r="10" fill="currentColor" opacity="0.35"/>
                        <circle cx="14" cy="14" r="4" fill="currentColor"/>
                    </svg>
                </div>
                <div class="yk-text w-6 s-14 shop-category-tab-label">{getLabel(cat)}</div>
            </div>
        {/each}
    </div>
{/if}
