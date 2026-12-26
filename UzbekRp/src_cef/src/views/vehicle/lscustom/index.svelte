<script>
    import { translateText } from 'lang'
    import './main.sass'
    import './fonts/style.css'
    import Item from './item.svelte'
    import { format } from 'api/formatter';
    import Color from './color.svelte'
    import Cover from './cover.svelte'
    import { executeClient } from 'api/rage'
    import { onDestroy } from 'svelte'

    let
        color = false,
        colorListsId = 0,
        category = [],
        categoryMap = {},
        activeGroup = 'paint',
        groupActionsOverride = null,
        colorMode = '',
        coverPanel = false,
        coverTypes = [],
        servicePrice = 0,
        selectCategory = -1,
        selectedAction = null,
        lists = [],
        selectItem = -1,
        mstats_speed = 100,
        mstats_brakes = 100,
        mstats_boost = 100,
        mstats_clutch = 100,
        stats_speed = 12,
        stats_brakes = 52,
        stats_boost = 50,
        stats_clutch = 50

    const menuGroups = [
        {
            id: 'paint',
            title: translateText('vehicle', 'Цвет'),
            icon: 'Color1',
            actions: [
                { title: translateText('vehicle', 'Выбрать цвет'), category: 'Color1' },
                { title: translateText('vehicle', 'Выбрать тип'), category: 'Cover' },
                { title: translateText('vehicle', 'Перламутровый цвет'), category: 'ColorAdditional' },
                { title: translateText('vehicle', 'Хамелеон'), category: 'Color2' },
                { title: translateText('vehicle', 'Цвет панели'), category: 'DashboardColor' },
                { title: translateText('vehicle', 'Цвет салона'), category: 'InteriorColor' },
                { title: translateText('vehicle', 'Цвет колес'), category: 'WheelsColor' }
            ]
        },
        {
            id: 'performance',
            title: translateText('vehicle', 'Внутренние модификации'),
            icon: 'Engine',
            actions: [
                { title: translateText('vehicle', 'Двигатель'), category: 'Engine' },
                { title: translateText('vehicle', 'Тормоза'), category: 'Brakes' },
                { title: translateText('vehicle', 'Трансмиссия'), category: 'Transmission' },
                { title: translateText('vehicle', 'Подвеска'), category: 'Suspension' },
                { title: translateText('vehicle', 'Турбо'), category: 'Turbo' }
            ]
        },
        {
            id: 'wheels',
            title: translateText('vehicle', 'Колеса'),
            icon: 'FrontWheels',
            actions: []
        },
        {
            id: 'lights',
            title: translateText('vehicle', 'Свет'),
            icon: 'Xenon',
            actions: [
                { title: translateText('vehicle', 'Поставить неон'), category: 'Xenon', mode: 'installNeon' },
                { title: translateText('vehicle', 'Удалить неон'), category: 'Xenon', mode: 'removeNeon' },
                { title: translateText('vehicle', 'Цвет фар'), category: 'Headlights' }
            ]
        },
        {
            id: 'tint',
            title: translateText('vehicle', 'Тонировка'),
            icon: 'WindowTint',
            actions: [
                { title: translateText('vehicle', 'Без тонировки'), category: 'WindowTint', tintIndex: -1 },
                { title: translateText('vehicle', 'Дымовые'), category: 'WindowTint', tintIndex: 3 },
                { title: translateText('vehicle', 'Тёмные дымные стёкла'), category: 'WindowTint', tintIndex: 2 },
                { title: translateText('vehicle', 'Лимузин'), category: 'WindowTint', tintIndex: 1 }
            ]
        },
        {
            id: 'horn',
            title: translateText('vehicle', 'Клаксон'),
            icon: 'Horn',
            actions: []
        },
        {
            id: 'keys',
            title: translateText('vehicle', 'Ключи'),
            icon: 'NumberPlate',
            actions: [
                { title: translateText('vehicle', 'Сделать новый ключ'), category: 'MakeKey' },
                { title: translateText('vehicle', 'Сменить замки'), category: 'ChangeLocks' }
            ]
        }
    ];

    const buildCategoryMap = () => {
        const map = {};
        category.forEach((item) => {
            map[item.category] = item;
        });
        categoryMap = map;
    }

    const getGroupActions = (group) => {
        if (!group) return [];
        if (groupActionsOverride && activeGroup === group.id) return groupActionsOverride;
        return group.actions.filter((action) => action.disabled
            || action.tintIndex !== undefined
            || action.hornListIndex !== undefined
            || action.wheelListIndex !== undefined
            || categoryMap[action.category]);
    }

    const swatchCategories = ['ColorAdditional', 'DashboardColor', 'InteriorColor', 'WheelsColor'];
    const serviceCategories = ['MakeKey', 'ChangeLocks', 'WindowTint', 'Horn', 'FrontWheels'];
    const performanceCategories = ['Engine', 'Brakes', 'Transmission', 'Suspension', 'Turbo'];

    $: activeGroupData = menuGroups.find((item) => item.id === activeGroup) || menuGroups[0];
    $: activeActions = getGroupActions(activeGroupData);
    $: hideListPanel = (selectedAction && serviceCategories.includes(selectedAction.category))
        || (color && colorListsId !== 0)
        || colorMode === 'dual'
        || coverPanel;
    $: showRightPanel = selectedAction || color || coverPanel || (lists.length > 0 && !hideListPanel)
        || (hideListPanel && (activePrice > 0 || (selectedAction && serviceCategories.includes(selectedAction.category))));
    $: panelTitle = selectedAction && selectedAction.category === 'Headlights'
        ? translateText('vehicle', 'Выберите цвет:')
        : selectedAction && selectedAction.category === 'ColorAdditional'
        ? translateText('vehicle', 'Выберите основной цвет:')
        : selectedAction && swatchCategories.includes(selectedAction.category)
        ? (selectedAction.category === 'WheelsColor'
            ? translateText('vehicle', 'Выберите основной цвет:')
            : selectedAction.title)
        : selectedAction && performanceCategories.includes(selectedAction.category)
        ? ''
        : (selectedAction ? selectedAction.title : (activeGroupData ? activeGroupData.title : ''));

    $: activePrice = selectItem !== -1 && lists.find((item) => item.index === selectItem)
        ? lists.find((item) => item.index === selectItem).price
        : (lists[0] ? lists[0].price : (servicePrice || (selectedAction && selectedAction.category === 'MakeKey' ? 690 : (selectedAction && selectedAction.category === 'ChangeLocks' ? 1725 : 0))));

    const resetSelection = () => {
        selectCategory = -1;
        selectedAction = null;
        lists = [];
        selectItem = -1;
        color = false;
        colorListsId = 0;
        groupActionsOverride = null;
        colorMode = '';
        coverPanel = false;
        coverTypes = [];
        servicePrice = 0;
    }

    const onSelectGroup = (group) => {
        activeGroup = group.id;
        resetSelection();
        groupActionsOverride = null;
        if (group.id === 'horn') {
            executeClient('client.custom.group', 'horn');
            return;
        }
        if (group.id === 'wheels') {
            executeClient('client.custom.group', 'wheels');
            return;
        }
        if (!group.disabled) executeClient('client.custom.category', 'back');
    }

    const onSelectAction = (action, index) => {
        if (!action || action.disabled) return;

        if (action.tintIndex !== undefined) {
            selectedAction = action;
            selectCategory = index;
            lists = [];
            color = false;
            colorMode = '';
            coverPanel = false;
            selectItem = -1;
            executeClient('client.custom.tintItem', action.tintIndex);
            return;
        }

        if (action.hornListIndex !== undefined) {
            selectedAction = action;
            selectCategory = index;
            lists = [];
            color = false;
            colorMode = '';
            coverPanel = false;
            selectItem = -1;
            executeClient('client.custom.hornItem', action.hornListIndex);
            return;
        }

        if (action.wheelListIndex !== undefined) {
            selectedAction = action;
            selectCategory = index;
            lists = [];
            color = false;
            colorMode = '';
            coverPanel = false;
            selectItem = -1;
            executeClient('client.custom.wheelItem', action.wheelListIndex);
            return;
        }

        if (!action.category) return;
        selectedAction = action;
        selectCategory = index;
        lists = [];
        color = false;
        colorMode = '';
        coverPanel = false;
        colorListsId = 0;
        selectItem = -1;
        servicePrice = 0;
        executeClient('client.custom.category', action.category, action.mode || '');
    }

    const onSelectItem = (index) => {
        selectItem = index;
    }

    const onBuy = () => {
        executeClient('client.custom.buy');
    }

    const handleColor = (toggled, type, mode) => {
        color = toggled;
        colorListsId = typeof type === 'number' ? type : 0;
        colorMode = mode === 'dual' ? 'dual' : '';
        coverPanel = false;
    };

    const handleCoverPanel = (toggled, typesJson) => {
        coverPanel = toggled;
        coverTypes = typesJson ? JSON.parse(typesJson) : [];
        color = false;
        colorMode = '';
    };

    const handlePrice = (price) => {
        servicePrice = Number(price) || 0;
    };

    const handleCategories = (_category) => {
        category = JSON.parse(_category);
        buildCategoryMap();
        resetSelection();
    };

    const handleMaxStats = (_stats_speed, _stats_brakes, _stats_boost, _stats_clutch) => {
        mstats_speed = _stats_speed;
        mstats_brakes = _stats_brakes;
        mstats_boost = _stats_boost;
        mstats_clutch = _stats_clutch;
    };

    const handleStats = (_stats_speed, _stats_brakes, _stats_boost, _stats_clutch) => {
        stats_speed = _stats_speed;
        stats_brakes = _stats_brakes;
        stats_boost = _stats_boost;
        stats_clutch = _stats_clutch;
    };

    const handleLists = (_lists) => {
        const parsedLists = JSON.parse(_lists);
        if (selectedAction && selectedAction.mode === 'removeNeon') {
            lists = parsedLists.filter((item) => item.index === 0);
        } else if (selectedAction && selectedAction.mode === 'installNeon') {
            lists = parsedLists.filter((item) => item.index !== 0);
        } else {
            lists = parsedLists;
        }
        if (lists.length === 1) selectItem = lists[0].index;
        else selectItem = -1;
    };

    const handleGroupActions = (groupId, actionsJson) => {
        if (activeGroup !== groupId) return;
        groupActionsOverride = JSON.parse(actionsJson);
    };

    window.events.addEvent("cef.custom.color", handleColor);
    window.events.addEvent("cef.custom.coverPanel", handleCoverPanel);
    window.events.addEvent("cef.custom.price", handlePrice);
    window.events.addEvent("cef.custom.categories", handleCategories);
    window.events.addEvent("cef.custom.vehicleMaxStats", handleMaxStats);
    window.events.addEvent("cef.custom.vehicleStats", handleStats);
    window.events.addEvent("cef.custom.lists", handleLists);
    window.events.addEvent("cef.custom.groupActions", handleGroupActions);

    onDestroy(() => {
        window.events.removeEvent("cef.custom.color", handleColor);
        window.events.removeEvent("cef.custom.coverPanel", handleCoverPanel);
        window.events.removeEvent("cef.custom.price", handlePrice);
        window.events.removeEvent("cef.custom.categories", handleCategories);
        window.events.removeEvent("cef.custom.vehicleMaxStats", handleMaxStats);
        window.events.removeEvent("cef.custom.vehicleStats", handleStats);
        window.events.removeEvent("cef.custom.lists", handleLists);
        window.events.removeEvent("cef.custom.groupActions", handleGroupActions);
    });

    const statPercent = (value, max) => {
        if (!max) return 0;
        return Math.min(100, Math.max(0, Math.round(value * 100 / max)));
    }
</script>

<div id="lscustoms">
    <div class="lsc-left-panel" on:mouseenter={() => executeClient("client.camera.toggled", false)} on:mouseleave={() => executeClient("client.camera.toggled", true)}>
        <ul class="lsc-submenu">
            {#each activeActions as action, index}
                <li
                    class:active={selectCategory === index}
                    class:disabled={action.disabled}
                    on:click={() => onSelectAction(action, index)}
                    on:mouseenter={() => {
                        if (action.hornListIndex !== undefined) executeClient('client.custom.hornItem', action.hornListIndex);
                        else if (action.tintIndex !== undefined) executeClient('client.custom.tintItem', action.tintIndex);
                        else if (action.wheelListIndex !== undefined) executeClient('client.custom.wheelItem', action.wheelListIndex);
                    }}>
                    {action.title}
                </li>
            {/each}
        </ul>

        <ul class="lsc-main-menu">
            {#each menuGroups as group}
                <li class={'group-' + group.id} class:active={activeGroup === group.id} class:disabled={group.disabled} on:click={() => onSelectGroup(group)}>
                    <i class={'icon ilsc-' + group.icon}></i>
                    <span>{group.title}</span>
                </li>
            {/each}
        </ul>
    </div>

    {#if showRightPanel}
        <div class="lsc-right-panel" on:mouseenter={() => executeClient("client.camera.toggled", false)} on:mouseleave={() => executeClient("client.camera.toggled", true)}>
            {#if colorMode === 'dual'}
                <Color title={translateText('vehicle', 'Выберите основной цвет:')} lists={0} colorTarget="primary" />
                <Color title={translateText('vehicle', 'Выберите второй цвет:')} lists={0} colorTarget="secondary" />
            {:else if color}
                <Color title={panelTitle} lists={colorListsId} />
            {/if}

            {#if coverPanel}
                <Cover types={coverTypes} />
            {/if}

            {#if lists.length > 0 && !hideListPanel}
                <div class="lsc-list-panel" class:compact={color}>
                    <div class="lsc-panel-title">{panelTitle}</div>
                    <ul>
                        {#each lists as item}
                            <Item
                                id={item.index}
                                icon={selectedAction ? selectedAction.category : activeGroupData.icon}
                                text={item.name}
                                price={item.price}
                                onSelectItem={onSelectItem}
                                selectItem={selectItem} />
                        {/each}
                    </ul>
                </div>
            {/if}

            <div class="lsc-specs">
                <div class="spec-line">
                    <span>{translateText('vehicle', 'Скорость')}</span>
                    <div><i style="width: {statPercent(stats_speed, mstats_speed)}%"></i></div>
                </div>
                <div class="spec-line">
                    <span>{translateText('vehicle', 'Ускорение')}</span>
                    <div><i style="width: {statPercent(stats_boost, mstats_boost)}%"></i></div>
                </div>
                <div class="spec-line">
                    <span>{translateText('vehicle', 'Торможение')}</span>
                    <div><i style="width: {statPercent(stats_brakes, mstats_brakes)}%"></i></div>
                </div>
                <div class="spec-line">
                    <span>{translateText('vehicle', 'Сцепление')}</span>
                    <div><i style="width: {statPercent(stats_clutch, mstats_clutch)}%"></i></div>
                </div>
            </div>

            <div class="lsc-price">
                <div class="magnifier"></div>
                <span>{format("money", activePrice)}$</span>
            </div>
            <div class="lsc-buy-row">
                <button on:click={onBuy}>{translateText('vehicle', 'Наличные')}</button>
                <button class="card" on:click={onBuy}>{translateText('vehicle', 'Карта')}</button>
            </div>
            <button class="lsc-exit" on:click={() => executeClient("client.custom.exit")}>{translateText('vehicle', 'Покинуть магазин')} (ESC)</button>
        </div>
    {/if}

</div>
