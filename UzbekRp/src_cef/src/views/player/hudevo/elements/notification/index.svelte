<script>
    import { fly, fade } from 'svelte/transition';
    import './main.sass';
    import { format } from 'api/formatter'
    import { storeSettings } from 'store/settings'
    import { executeClient } from 'api/rage'

    let notifications = [];

/*     let notifications = [{
        type: "black",
		title: "ЕTitle",
		elements: "ХУй",
		timeout: 12,
		endtime: -1,
		percent: 100,
    }]; */

    window.notification = (json) => {
        if (json) {
            json = JSON.parse(json);
            for (let i = 0; i < json.length; i++) {
                if (typeof json [i] === "object")
                    json [i].text = format("parse", json [i].text);
            }
        }

        notifications = json;
    }

    window.notificationAdd = (type, _, msg, time) => {
        executeClient ("notify", type, _, msg, time);
    }

    const onDelete = (index) => {
        executeClient ("notifyClear", index);
    }

    export let night;

</script>

{#if notifications.length > 0}
    <div class="newhud__notification list" class:night={night}>
        <div class="newhud__notification_list">
            {#each new Array($storeSettings.notifCount <= 1 ? 1 : $storeSettings.notifCount) as _, index}
                {#if notifications[index]}
                <div class="hudevo__notification {notifications[index].type}" in:fly={{ y: 50, duration: 350 }} out:fly={{ y: 50, duration: 350 }} on:click={() => onDelete(index)}>
                    <div class="hudevo__notification_icon {notifications[index].type}">
                        {#if notifications[index].type === 'success'}
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        {:else if notifications[index].type === 'error'}
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="8" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                        {:else}
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="12"></line><line x1="12" y1="7" x2="12.01" y2="7"></line></svg>
                        {/if}
                    </div>
                    <div class="hudevo__notification_text">{@html notifications[index].elements}</div>
                </div>
                {/if}
            {/each}
        </div>
    </div>
{/if}