<script>
    import { fade } from 'svelte/transition';
    import { lifeHudNotifyList } from '@/lifehud/store';
    import { getNotifyIcon } from '@/lifehud/notifyIcons';
    import './notify.scss';

    function fontSize(text) {
        return (text || '').length > 56 ? 14 : 16;
    }
</script>

<div id="customNotifyBlock" class="custom_notify-block">
    {#each $lifeHudNotifyList as n (n.id)}
        <div
            class="yk-text w-5 custom_notify"
            style="font-size: {fontSize(n.text)}px;"
            in:fade={{ duration: 500 }}
            out:fade={{ duration: 600 }}
        >
            {@html getNotifyIcon(n.type)}
            {n.text}
        </div>
    {/each}
</div>
