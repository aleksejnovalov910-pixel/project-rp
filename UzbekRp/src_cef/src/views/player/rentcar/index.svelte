<script>
    import './assets/css/main.sass'
    import { fade } from 'svelte/transition'

    import { accountVip } from 'store/account'
    import { charMoney, charLVL } from 'store/chars'

    import { format } from 'api/formatter'
    import { executeClient } from 'api/rage'

    export let viewData

    if (!viewData) viewData = '[]'

    let search = ''
    let HourValue = 1
    let SelectVehicle = -1
    let colorId = 0

    const authColors = [
        '#000000',
        '#ffffff',
        '#e60000',
        '#ff7300',
        '#f0f000',
        '#00e600',
        '#00cdff',
        '#0000e6',
        '#be3ca5'
    ]

    const parseVehicles = (data) => {
        try {
            const parsed = JSON.parse(data)
            return Array.isArray(parsed) ? parsed : []
        } catch (e) {
            return []
        }
    }

    $: VehicleArray = parseVehicles(viewData)

    $: selectedVehicle =
        SelectVehicle !== -1 && VehicleArray[SelectVehicle]
            ? VehicleArray[SelectVehicle]
            : null

    $: filteredVehicles = VehicleArray.filter((item) => {
        const q = search.trim().toLowerCase()

        if (!q) return true

        const model = String(item.Model || '').toLowerCase()
        const name = String(item.Name || '').toLowerCase()
        const realName = String(item.RealName || '').toLowerCase()

        return (
            model.includes(q) ||
            name.includes(q) ||
            realName.includes(q)
        )
    })

    const getVehicleName = (item) => {
        return item.RealName || item.Name || item.Model || 'Unknown'
    }

    const getVehicleImage = (model) => {
        if (!model) return ''

        return `${document.cloud}inventoryItems/vehicle/${String(model).toLowerCase()}.png`
    }

    const setColor = (index) => {
        if (index === colorId) return
        colorId = index
    }

    const openCustomize = (index) => {
        SelectVehicle = index
        colorId = 0
        HourValue = 1
    }

    const closeCustomize = () => {
        SelectVehicle = -1
        colorId = 0
        HourValue = 1
    }

    const onExit = () => {
        executeClient('client.rentcar.exit')
    }

    const GetRentCarCashToLevel = (Price) => {
        const level = $charLVL

        if (level <= 2) Price = Math.round(Price * 1.0)
        else if (level <= 4) Price = Math.round(Price * 1.5)
        else if (level <= 6) Price = Math.round(Price * 2.0)
        else if (level <= 9) Price = Math.round(Price * 4.5)
        else if (level <= 19) Price = Math.round(Price * 6.0)
        else Price = Math.round(Price * 8.0)

        return Price
    }

    const GetRentCarCash = (Price) => {
        switch ($accountVip) {
            case 1:
                Price = Math.round(Price * 0.95)
                break
            case 2:
                Price = Math.round(Price * 0.9)
                break
            case 3:
                Price = Math.round(Price * 0.85)
                break
            case 4:
            case 5:
                Price = Math.round(Price * 0.8)
                break
        }

        return GetRentCarCashToLevel(Price)
    }

    $: currentPrice = selectedVehicle
        ? GetRentCarCash(selectedVehicle.Price * HourValue)
        : 0

    const onBuy = () => {
        if (!selectedVehicle) return

        const price = GetRentCarCash(selectedVehicle.Price * HourValue)

        if ($charMoney < price) {
            if (window.notificationAdd) {
                window.notificationAdd(1, 9, 'У Вас нету столько денег!', 3000)
            }

            return
        }

        executeClient(
            'client.rentcar.buy',
            selectedVehicle.Id,
            colorId,
            HourValue
        )
    }

    const handleKeyDown = (event) => {
        const { keyCode } = event

        if (keyCode !== 27) return

        if (SelectVehicle !== -1) closeCustomize()
        else onExit()
    }
</script>

<svelte:window on:keyup={handleKeyDown} />

<div id="arenda-page">
    <div class="rent-layout" class:blurred={SelectVehicle !== -1}>
        <div class="rent-top">
            <div class="rent-breadcrumbs">
                <span class="rent-breadcrumbs__muted">Парковка</span>
                <span class="rent-breadcrumbs__slash">/</span>
                <span class="rent-breadcrumbs__active">Аренда транспорта</span>
            </div>

            <button class="rent-close" on:click={onExit}>
                ×
            </button>
        </div>

        <div class="rent-search">
            <div class="rent-search__icon">
                🔍
            </div>

            <input
                bind:value={search}
                placeholder="Быстрый поиск"
                autocomplete="off"
            />
        </div>

        <div class="rent-content">
            {#if filteredVehicles.length > 0}
                {#each filteredVehicles as item}
                    <div class="rent-card">
                        <div
                            class="rent-card__image"
                            style="background-image: url('{getVehicleImage(item.Model)}')"
                        />

                        <div class="rent-card__name">
                            {getVehicleName(item)}
                        </div>

                        <button
                            class="rent-card__button"
                            on:click={() => openCustomize(VehicleArray.indexOf(item))}
                        >
                            <span>Взять в аренду</span>
                            <b>{format('money', GetRentCarCash(item.Price))} $</b>
                        </button>
                    </div>
                {/each}
            {:else}
                <div class="rent-empty">
                    Транспорт не найден
                </div>
            {/if}
        </div>
    </div>

    {#if selectedVehicle}
        <div class="rent-modal-wrapper" transition:fade={{ duration: 160 }}>
            <div class="rent-modal">
                <button class="rent-modal__close" on:click={closeCustomize}>
                    ×
                </button>

                <div class="rent-modal__header">
                    <div class="rent-modal__title">
                        Аренда транспорта
                    </div>

                    <div class="rent-modal__subtitle">
                        {getVehicleName(selectedVehicle)}
                    </div>
                </div>

                <div
                    class="rent-modal__image"
                    style="background-image: url('{getVehicleImage(selectedVehicle.Model)}')"
                />

                {#if !selectedVehicle.IsJob}
                    <div class="rent-option">
                        <div class="rent-option__top">
                            <span>Срок аренды</span>
                            <b>{HourValue} ч.</b>
                        </div>

                        <input
                            class="rent-range"
                            type="range"
                            min="1"
                            max="8"
                            step="1"
                            bind:value={HourValue}
                        />

                        <div class="rent-range-values">
                            <span>1</span>
                            <span>8</span>
                        </div>
                    </div>
                {/if}

                <div class="rent-option">
                    <div class="rent-option__top">
                        <span>Цвет транспорта</span>
                    </div>

                    <div class="rent-colors">
                        {#each authColors as value, index}
                            <button
                                class="rent-color"
                                class:active={colorId === index}
                                style="background: {value}"
                                on:click={() => setColor(index)}
                            />
                        {/each}
                    </div>
                </div>

                <div class="rent-total">
                    <span>К оплате</span>
                    <b>{format('money', currentPrice)} $</b>
                </div>

                <button class="rent-buy" on:click={onBuy}>
                    Арендовать
                </button>

                <button class="rent-back" on:click={closeCustomize}>
                    Вернуться назад
                </button>
            </div>
        </div>
    {/if}
</div>