<script>
    export let charid;
    export let char;

    import CreatedByChar from './createdByChar.svelte'
    import ToCreateChar from './toCreateChar.svelte'
</script>

{#if char === -1}
    <ToCreateChar {charid} />
{:else if char && char.Data}
    <CreatedByChar {charid} {char} />
{/if}
