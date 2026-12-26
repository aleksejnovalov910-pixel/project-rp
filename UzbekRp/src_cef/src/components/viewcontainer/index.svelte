
<script>
    import './main.sass'
    export let visible = false;
    export let front = false;
    export let opacity = 1;
    $: interactive = front || !visible;
</script>
<div
    id="viewcontainer"
    class:active={interactive}
    class:front={front}
    style="opacity: {opacity}; pointer-events: {interactive ? 'auto' : 'none'}; z-index: {front ? 2147483646 : ''};"
>
    <slot />
</div>