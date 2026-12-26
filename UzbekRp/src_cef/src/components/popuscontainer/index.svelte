
<script>
    import './main.sass'
    export let visible = false;
    export let front = false;
    export let opacity;
</script>
<div id="popuscontainer" class:active={visible} class:front={front} style="opacity: {opacity}">
    <slot />
</div>