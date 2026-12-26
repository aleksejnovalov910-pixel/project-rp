<script>
    import { mMenuVisible, mMenuItems, mMenuPosition } from '@/lifehud/store';
    import { executeClient } from 'api/rage';
    import { onMount, onDestroy } from 'svelte';
    import './mmenu.scss';

    function getStyle(pos) {
        if (!pos || !pos[0] || !pos[1]) {
            return 'top:50%;left:50%;transform:translate(-50%,-50%);';
        }
        const offsetX = 60;
        const offsetY = -180;
        return `top:${100 * pos[1]}%;left:${100 * pos[0]}%;transform:translate(${offsetX}px, ${offsetY}px);`;
    }

    function onClick(index) {
        executeClient('client_mMenu_click', index);
        mMenuVisible.set(false);
        mMenuItems.set([]);
        mMenuPosition.set(null);
    }

    function onKeyDown(e) {
        if (e.keyCode === 27 && $mMenuVisible) {
            executeClient('client_browser_mMenu_hide');
            mMenuVisible.set(false);
            mMenuItems.set([]);
            mMenuPosition.set(null);
        }
    }

    onMount(() => window.addEventListener('keydown', onKeyDown));
    onDestroy(() => window.removeEventListener('keydown', onKeyDown));
</script>

{#if $mMenuVisible && $mMenuItems.length}
    <div id="mMenuBlock" class="lifehud-mmenu" style={getStyle($mMenuPosition)}>
        {#each $mMenuItems as item, index}
            <div class="mMenu-item-block yk-text s-17" on:click={() => onClick(index)}>
                {Array.isArray(item) ? item[0] : item}
            </div>
        {/each}
    </div>
{/if}
