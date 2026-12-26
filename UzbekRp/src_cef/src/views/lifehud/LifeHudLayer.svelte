<script>

    import router from 'router';

    import { isHudVisible } from 'store/hud';

    import Notify from './Notify.svelte';

    import MMenu from './MMenu.svelte';

    import '@/lifehud/hud-chrome.scss';



    let coreHost;

    let menusRoot;

    let bootstrapped = false;



    $: hudActive = $router.PlayerHud && $isHudVisible;



    async function bootstrap() {

        if (!window.lifeHudBridge) return false;

        let ok = true;

        if (coreHost) ok = (await window.lifeHudBridge.initCore(coreHost)) && ok;

        if (menusRoot) ok = (await window.lifeHudBridge.initMenus(menusRoot)) && ok;

        if (ok) {

            if (typeof window.resyncLifeHudState === 'function') {

                window.resyncLifeHudState();

            } else if (typeof window.lifeHudReapplyMinimapLayout === 'function') {

                window.lifeHudReapplyMinimapLayout();

            }

        }

        return ok;

    }



    async function ensureBootstrapped() {

        // ponytail: do NOT resync on every $router tick — that was flashing HUD
        // (resyncLifeHudState → sync true/false + revealNativeHudPanels).
        if (bootstrapped && window.__lifeHudCoreInit === true) return true;

        const ok = await bootstrap();

        if (ok) bootstrapped = true;

        return ok;

    }



    $: if ($router.PlayerHud) {

        ensureBootstrapped();

    }

</script>



<div

    bind:this={coreHost}

    id="lifehudCoreHost"

    class="lifehud-core-host"

></div>



<div id="lifehudHudChrome" class="lifehud-hud-chrome">

    <Notify />

    <MMenu />

</div>



<div

    bind:this={menusRoot}

    id="lifehudMenusHost"

    class="lifehud-menus-root"

></div>



<div id="lifehudAtmHost" class="lifehud-atm-host"></div>

<div id="lifehudGMenuHost" class="lifehud-gmenu-host"></div>

<div id="lifehudInventoryPopupHost" class="lifehud-inv-popup-host"></div>



<style>

    .lifehud-core-host {

        position: fixed;

        inset: 0;

        z-index: 8;

        pointer-events: none;

    }



    .lifehud-menus-root {

        position: fixed;

        inset: 0;

        z-index: 50;

        pointer-events: none;

    }



    .lifehud-menus-root :global(#inventoryWrapper),

    .lifehud-menus-root :global(#shop247Wrapper),

    .lifehud-menus-root :global(#embeddedMenus),

    .lifehud-menus-root :global(#atmWrapperHost),

    .lifehud-menus-root :global(#bankWrapper),

    .lifehud-menus-root :global(#barbershopWrapper),

    .lifehud-menus-root :global(#shopClothesWrapper),

    .lifehud-menus-root :global(#shopTattoWrapper),

    .lifehud-menus-root :global(#bizInfoWrapper),

    .lifehud-menus-root :global(#factionMafiaWarWrapper),

    .lifehud-menus-root :global(#apartmentsDoorMenuWrapper),

    .lifehud-menus-root :global(#apartmentsHouseMenuWrapper),

    .lifehud-menus-root :global(#apartmentsMenuWrapper),

    .lifehud-menus-root :global(#apartmentsElevatorWrapper),

    .lifehud-menus-root :global(#furnitureShopWrapper),

    .lifehud-menus-root :global(#playerTradeWrapper) {

        pointer-events: auto;

    }



    :global(#lifehudAtmHost.lifehud-atm-host) {

        position: fixed;

        inset: 0;

        z-index: 2147483639;

        pointer-events: none;

    }



    :global(#lifehudAtmHost.lifehud-atm-host.lifehud-atm-active) {

        pointer-events: auto;

    }



    :global(#lifehudGMenuHost.lifehud-gmenu-host) {

        position: fixed;

        inset: 0;

        z-index: 2147483640;

        pointer-events: none;

    }



    :global(#lifehudGMenuHost.lifehud-gmenu-host.lifehud-gmenu-active) {

        pointer-events: auto;

    }



    :global(#lifehudInventoryPopupHost.lifehud-inv-popup-host) {

        position: fixed;

        inset: 0;

        z-index: 2147483647;

        pointer-events: none;

    }



    :global(body.lifehud-inv-popup-active #lifehudInventoryPopupHost.lifehud-inv-popup-host) {

        pointer-events: auto;

    }

</style>


