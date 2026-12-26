<script>
    import { translateText } from 'lang'
    import { charIsPet } from 'store/chars'
    import { fly } from 'svelte/transition';
    import { isInputToggled, isHelp } from 'store/hud'
    import keys from 'store/keys'
    import keysName from 'json/keys.js'
	import router from 'router';

    let isHint = false;
    window.hudStore.isHint = (value) => isHint = value;

    let HideHelp = false;
    window.hudStore.HideHelp = (value) => HideHelp = value;
</script>
{#if !$charIsPet && $isHelp}
    <div class="center-left-block">
        <div class="bg-text">
            <span class="text-after-gb">{keysName[$keys[8]]}</span> {translateText ('player2' , 'Анимации')}
        </div>
        <div class="bg-text">
            <span class="text-after-gb">{keysName[$keys[43]]}</span> {translateText ('player2' , 'Биндер')}
        </div>
        <div class="bg-text">
            <span class="text-after-gb">{keysName[$keys[45]]}</span> {translateText ('player2' , 'Указать пальцем')}
        </div>
        <div class="bg-text">
            <span class="text-after-gb">{keysName[$keys[27]]}</span> {translateText ('player2' , 'Скрыть HUD')}
        </div>
        <div class="bg-text">
            <span class="text-after-gb">{keysName[$keys[49]]}</span> {translateText ('player2' , 'Скрыть уведомление')}
        </div>
    </div>
{/if}