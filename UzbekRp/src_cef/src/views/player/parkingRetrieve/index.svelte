<script>
    import '@/views/player/tickets/main.sass'
    import '@/views/player/tickets/fonts/style.css'
    import { executeClient } from 'api/rage'

    export let viewData;

    if (!viewData)
        viewData = []

    if (viewData && typeof viewData === "string")
        viewData = JSON.parse(viewData)

    let selectData = null;
    let hoverIndex = 0;

    const onKeyUp = (event) => {
        const { keyCode } = event;

        switch (keyCode) {
            case 38:
                if (--hoverIndex < 0)
                    hoverIndex = viewData.length - 1;
                break;
            case 40:
                if (++hoverIndex >= viewData.length)
                    hoverIndex = 0;
                break;
            case 13:
                onSelect(hoverIndex);
                break;
            case 27:
                onExit();
                break;
        }
    }

    const onSelect = (index) => {
        if (!viewData.length)
            return;

        if (selectData == null) {
            hoverIndex = index;
            selectData = viewData[index];
            return;
        }

        executeClient("client.parkingPlace.take", selectData.Number);
        executeClient("client.parkingPlace.close");
    }

    const onExit = () => {
        if (selectData !== null)
            selectData = null;
        else
            executeClient("client.parkingPlace.close");
    }
</script>

<svelte:window on:keyup={onKeyUp} />

<div id="playerticket">
    {#if selectData == null}
        <div class="playerticket__title">Штрафстоянка</div>
        <div class="playerticket__header">
            <div class="playerticket__carname">Модель</div>
            <div class="playerticket__date">Тип</div>
            <div class="playerticket__text">Номер</div>
        </div>
        <div class="playerticket__list">
            {#each viewData as vehicle, index}
            <div class="playerticket__element" class:active={hoverIndex === index} on:click={() => onSelect(index)}>
                <div class="playerticket__carname">
                    <span class="houseicon-car"></span>
                    {vehicle.RealName || vehicle.Model}
                </div>
                <div class="playerticket__date">{vehicle.Type}</div>
                <div class="playerticket__text">{vehicle.Number}</div>
            </div>
            {/each}
        </div>
        <div class="playerticket__buttons">
            <div class="playerticket_bottom_buttons center" on:click={() => onSelect(hoverIndex)}>
                <div class="playerticket_bottom_button">ENTER</div>
                <div>Выбрать</div>
            </div>
            <div class="playerticket_bottom_buttons esc" on:click={onExit}>
                <div>Выйти</div>
                <div class="playerticket_bottom_button">ESC</div>
            </div>
        </div>
    {:else}
        <div class="playerticket__title">Забрать транспорт</div>
        <div class="box-between">
            <div class="gray">Модель:</div>
            <div class="playerticket__line"></div>
            <div class="playerticket__name">{selectData.RealName || selectData.Model}</div>
        </div>
        <div class="box-between">
            <div class="gray">Номер:</div>
            <div class="playerticket__line"></div>
            <div class="playerticket__name">{selectData.Number}</div>
        </div>
        <div class="box-between">
            <div class="gray">Тип:</div>
            <div class="playerticket__line"></div>
            <div class="playerticket__name">{selectData.Type}</div>
        </div>
        <div class="playerticket__buttons">
            <div class="playerticket_bottom_buttons center" on:click={onSelect}>
                <div class="playerticket_bottom_button">ENTER</div>
                <div>Забрать</div>
            </div>
            <div class="playerticket_bottom_buttons esc" on:click={onExit}>
                <div>Выйти</div>
                <div class="playerticket_bottom_button">ESC</div>
            </div>
        </div>
    {/if}
</div>
