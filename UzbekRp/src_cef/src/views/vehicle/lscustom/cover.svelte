<script>
    import { translateText } from 'lang'
    import { executeClient } from 'api/rage'

    export let types = [];

    let primaryIndex = 0;
    let secondaryIndex = 0;

    const onSelect = (target, index) => {
        if (target === 'primary') primaryIndex = index;
        else secondaryIndex = index;
        executeClient('client.custom.cover', target, index);
    }
</script>

<div
    class="lsc-cover-panel"
    on:mouseenter={() => executeClient('client.camera.toggled', false)}
    on:mouseleave={() => executeClient('client.camera.toggled', true)}>
    <div class="lsc-cover-section">
        <div class="lsc-panel-title">{translateText('vehicle', 'Выберите основной цвет:')}</div>
        {#each types as type}
            <button
                type="button"
                class="lsc-cover-item"
                class:active={primaryIndex === type.index}
                on:click={() => onSelect('primary', type.index)}>
                {type.name}
            </button>
        {/each}
    </div>

    <div class="lsc-cover-section">
        <div class="lsc-panel-title">{translateText('vehicle', 'Выберите второй цвет:')}</div>
        {#each types as type}
            <button
                type="button"
                class="lsc-cover-item"
                class:active={secondaryIndex === type.index}
                on:click={() => onSelect('secondary', type.index)}>
                {type.name}
            </button>
        {/each}
    </div>
</div>
