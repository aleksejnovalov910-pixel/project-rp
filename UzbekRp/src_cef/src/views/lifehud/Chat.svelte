<script>
    import Chat from '@/views/player/hudevo/elements/chat.svelte';
    import './chat-lifehud.scss';

    export let SafeSone;
</script>

<div class="lifehud-chat-wrap">
    <Chat {SafeSone} />
</div>
