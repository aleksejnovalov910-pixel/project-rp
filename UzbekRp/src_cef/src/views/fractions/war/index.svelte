<script>
    import './main.sass'
    import { onDestroy, onMount } from 'svelte'
    import { executeClient } from "api/rage";
    export let viewData;

    const MAP_SIZE = 8192;
    const MAP_SCALE = 1.51821820693;
    const MAP_OX = 3756;
    const MAP_OY = 5528;

    const calibersList = [
        { key: 'c556', label: '5.56 mm' },
        { key: 'c762', label: '7.62 mm' },
        { key: 'c1143', label: '11.43 mm' },
        { key: 'c9', label: '9 mm' },
        { key: 'c12', label: '12 mm' },
    ];

    function normalizePayload(payload) {
        if (payload && typeof payload === "string") {
            try {
                return JSON.parse(payload);
            } catch (e) {
                return {};
            }
        }
        return payload || {};
    }

    function worldToPixel(x, y) {
        return {
            px: MAP_OX + Number(x || 0) / MAP_SCALE,
            py: MAP_OY - Number(y || 0) / MAP_SCALE,
        };
    }

    function fallbackPoint(index) {
        return {
            x: -1400 + (index % 10) * 360,
            y: -2100 + Math.floor(index / 10) * 650,
        };
    }

    function zonesToEnterprises(zones) {
        return (zones || []).map((zone, index) => {
            const point = fallbackPoint(index);
            const id = zone.id ?? zone[0];
            const owner = zone.owner ?? zone[1] ?? 'Нет владельца';
            const ownerId = Number(zone.ownerId ?? zone.familyId ?? zone[6] ?? 0);
            return {
                uId: id,
                id,
                name: zone.name || `Предприятие ${Number(id) + 1}`,
                family: ownerId > 0 ? owner : 'Нет владельца',
                owner: ownerId > 0 ? owner : 'Нет владельца',
                familyId: ownerId,
                ownerId,
                x: point.x,
                y: point.y,
                lastAttack: 'Нет данных',
                lastOrgAttack: 'Нет данных',
                profit: 2000,
                reputation: 40,
                canAttack: true,
                isWar: zone.isWar ?? zone[3] ?? 0,
            };
        });
    }

    function getOwnerId(enterprise) {
        return Number(enterprise && (enterprise.ownerId || enterprise.familyId) || 0);
    }

    function getOwnerName(enterprise) {
        return getOwnerId(enterprise) > 0
            ? (enterprise.family || enterprise.owner || '-')
            : 'Нет владельца';
    }

    function formatHistoryField(row, key) {
        if (!row) return '';
        if (key === 'attacker') return row.attacker || row.attack || row[0] || '';
        if (key === 'defender') return row.defender || row.defense || row[1] || '';
        if (key === 'point') return row.point || row.enterprise || row.name || row[2] || '';
        return row.time || row.date || row[3] || '';
    }

    $: payload = normalizePayload(viewData);
    $: enterprises = (payload.enterprises && payload.enterprises.length)
        ? payload.enterprises
        : zonesToEnterprises(payload.zones || []);
    $: rating = payload.rating || (payload.topNames || []).map((name, index) => ({ name, score: index + 1 }));
    $: history = payload.history || [];
    $: myOrganization = payload.myOrganization || {};
    $: selectedOwnerId = getOwnerId(selectedEnterprise);
    $: orgTerritories = selectedEnterprise
        ? (selectedOwnerId > 0 ? enterprises.filter(e => getOwnerId(e) === selectedOwnerId) : [])
        : enterprises.filter(e => getOwnerId(e) === Number(myOrganization.id || 0));
    $: sidebarOrgName = selectedEnterprise ? getOwnerName(selectedEnterprise) : (myOrganization.name || '-');
    $: mapMarkers = enterprises.map((enterprise, index) => {
        const point = enterprise.x == null || enterprise.y == null ? fallbackPoint(index) : enterprise;
        return Object.assign({}, enterprise, worldToPixel(point.x, point.y));
    });
    $: filteredHistory = history.filter(row => {
        const q = statsSearch.trim().toLowerCase();
        const d = statsDate.trim().toLowerCase();
        const line = [
            formatHistoryField(row, 'attacker'),
            formatHistoryField(row, 'defender'),
            formatHistoryField(row, 'point'),
            formatHistoryField(row, 'time'),
        ].join(' ').toLowerCase();
        return (!q || line.indexOf(q) !== -1) && (!d || formatHistoryField(row, 'time').toLowerCase().indexOf(d) !== -1);
    });

    let selectedEnterprise = null;
    let showAttackPanel = false;
    let showStatsPanel = false;
    let memberCount = 5;
    let enableAlco = false;
    let enableDrugs = false;
    let enableMedic = false;
    let enableArmour = false;
    let calibers = { c556: true, c762: true, c1143: true, c9: true, c12: true };
    let mapZoom = 0.56;
    let offsetX = 3200;
    let offsetY = 2100;
    let mouseX = 0;
    let mouseY = 0;
    let moving = false;
    let statsSearch = '';
    let statsDate = '';
    let mapImage = '';
    let mapLoaded = false;
    let mapLoadTimer = null;
    let moveRaf = 0;
    let pendingMoveX = 0;
    let pendingMoveY = 0;

    onMount(() => {
        mapLoadTimer = setTimeout(async () => {
            try {
                const module = await import('./map/map.jpg');
                mapImage = module.default || module;
            } catch (e) {
                mapImage = '';
            }
        }, 120);
    });

    onDestroy(() => {
        if (mapLoadTimer !== null) {
            clearTimeout(mapLoadTimer);
            mapLoadTimer = null;
        }

        if (moveRaf) {
            cancelAnimationFrame(moveRaf);
            moveRaf = 0;
        }
    });

    function notifyError(text) {
        if (typeof window !== 'undefined' && typeof window.notificationAdd === 'function') {
            window.notificationAdd(4, 9, text, 3000);
        }
    }

    function selectEnterprise(enterprise) {
        selectedEnterprise = enterprise;
        showAttackPanel = false;
        showStatsPanel = false;
    }

    function canAttackEnterprise(enterprise) {
        return enterprise && enterprise.canAttack !== false;
    }

    function openAttackPanel(enterprise = selectedEnterprise) {
        if (!canAttackEnterprise(enterprise)) return;
        selectedEnterprise = enterprise;
        memberCount = 5;
        enableAlco = false;
        enableDrugs = false;
        enableMedic = false;
        enableArmour = false;
        calibers = { c556: true, c762: true, c1143: true, c9: true, c12: true };
        showAttackPanel = true;
        showStatsPanel = false;
    }

    function closeAttackPanel() {
        showAttackPanel = false;
    }

    function startWar() {
        if (!selectedEnterprise) return;

        let count = Math.round(Number(memberCount) || 0);
        if (count < 5) count = 5;
        if (count > 29) count = 29;
        memberCount = count;

        const pickedCalibers = calibersList.filter(item => calibers[item.key]).map(item => item.label);
        if (!pickedCalibers.length) {
            notifyError('Выберите хотя бы один калибр.');
            return;
        }

        executeClient('client.familyZoneAttackSettings', JSON.stringify({
            id: Number(selectedEnterprise.id != null ? selectedEnterprise.id : selectedEnterprise.uId),
            memberCount: count,
            allowAlco: enableAlco,
            allowDrugs: enableDrugs,
            allowMedic: enableMedic,
            allowArmour: enableArmour,
            calibers: pickedCalibers,
        }));
        showAttackPanel = false;
        selectedEnterprise = null;
    }

    function openStatsPanel() {
        showStatsPanel = true;
        showAttackPanel = false;
        selectedEnterprise = null;
    }

    function closeStatsPanel() {
        showStatsPanel = false;
    }

    function startMove(event) {
        if (showAttackPanel || showStatsPanel) return;
        if (event.target.closest('.fw-point, .fw-attack-panel, .fw-stats-panel, .fw-info-popup')) return;
        moving = true;
        mouseX = event.clientX;
        mouseY = event.clientY;
    }

    function onMouseMove(event) {
        if (!moving) return;

        pendingMoveX += event.clientX - mouseX;
        pendingMoveY += event.clientY - mouseY;
        mouseX = event.clientX;
        mouseY = event.clientY;

        if (moveRaf) return;
        moveRaf = requestAnimationFrame(() => {
            const maxX = MAP_SIZE - 800 / mapZoom;
            const maxY = MAP_SIZE - 600 / mapZoom;
            const k = 1.15 / mapZoom;
            offsetX = Math.max(0, Math.min(maxX, offsetX - pendingMoveX * k));
            offsetY = Math.max(0, Math.min(maxY, offsetY - pendingMoveY * k));
            pendingMoveX = 0;
            pendingMoveY = 0;
            moveRaf = 0;
        });
    }

    function endMove() {
        moving = false;
        pendingMoveX = 0;
        pendingMoveY = 0;
    }

    function onKeyUp(event) {
        if (event.which !== 27) return;
        if (showAttackPanel) closeAttackPanel();
        else if (showStatsPanel) closeStatsPanel();
        else if (selectedEnterprise) selectedEnterprise = null;
        else executeClient('client.familyZoneClose');
    }
</script>

<svelte:window on:mousemove={onMouseMove} on:mouseup={endMove} on:keyup={onKeyUp} />

<div id="war">
    <div class="fw-bg"></div>
    <div class="fw-shell">
        <div class="fw-map-wrap" class:moving={moving} on:mousedown={startMove}>
            <div class="fw-map-rotator" style="transform: rotate(-22deg) scale({mapZoom});">
                <div class="fw-map-slide" style="transform: translate({-offsetX}px, {-offsetY}px);">
                    {#if mapImage}
                        <img class="fw-map-img" class:loaded={mapLoaded} src={mapImage} decoding="async" draggable="false" alt="" on:load={() => mapLoaded = true}>
                    {/if}
                    <div class="fw-map-placeholder" class:hidden={mapLoaded}></div>
                    {#if mapLoaded}
                        <div class="fw-map-dim"></div>
                    {/if}
                    <div class="fw-points-layer">
                        {#each mapMarkers as marker}
                            <div
                                class="fw-point"
                                class:selected={selectedEnterprise && String(selectedEnterprise.uId) === String(marker.uId)}
                                class:owned={getOwnerId(marker) > 0}
                                class:neutral={getOwnerId(marker) <= 0}
                                class:attacked={Number(marker.isWar || marker.warStatus || 0) > 0}
                                style="left:{marker.px}px; top:{marker.py}px;"
                                on:mousedown|stopPropagation={() => {}}
                                on:click|stopPropagation={() => selectEnterprise(marker)}
                            >
                                <div class="fw-point-inner" style="transform: rotate(22deg) scale({1 / mapZoom});">
                                    <div class="fw-point-dot"></div>
                                    <div class="fw-point-labels">
                                        <div class="name">{marker.name}</div>
                                        <div class="owner">{getOwnerName(marker)}</div>
                                    </div>
                                </div>
                                {#if selectedEnterprise && String(selectedEnterprise.uId) === String(marker.uId) && !showAttackPanel}
                                    <div class="fw-info-popup" style="transform: translateY(-50%) rotate(22deg) scale({1 / mapZoom});" on:mousedown|stopPropagation={() => {}} on:click|stopPropagation={() => {}}>
                                        <div class="fw-info-title">{marker.name}</div>
                                        <div class="fw-info-owner">{getOwnerName(marker)}</div>
                                        <div class="fw-info-desc">Последнее нападение на организацию</div>
                                        <div class="fw-info-time">{marker.lastOrgAttack || 'Нет данных'}</div>
                                        <div class="fw-info-desc">Последнее нападение на точку</div>
                                        <div class="fw-info-time">{marker.lastAttack || 'Нет данных'}</div>
                                        <button class="fw-info-attack-btn" class:disabled={!canAttackEnterprise(marker)} disabled={!canAttackEnterprise(marker)} on:click|stopPropagation={() => openAttackPanel(marker)}>Напасть</button>
                                    </div>
                                {/if}
                            </div>
                        {/each}
                    </div>
                </div>
            </div>

            <div class="fw-hud-tl">
                <div>Текущая прибыль в час:</div>
                <b>{payload.profitHour || 0} $</b>
                <div>{payload.reputation || 0} репутации</div>
            </div>

            <div class="fw-hud-tr">
                <div>Ваша последняя защита:</div>
                <b>{payload.lastDefense || 'Нет данных'}</b>
            </div>

            {#if showAttackPanel}
                <div class="fw-attack-panel" on:mousedown|stopPropagation={() => {}} on:click|stopPropagation={() => {}}>
                    <div class="fw-attack-block">
                        <div class="fw-attack-section-title">Число участников (5-29)</div>
                        <div class="fw-input-block">
                            <input bind:value={memberCount} class="fw-input" type="number" min="5" max="29">
                        </div>
                    </div>

                    <div class="fw-attack-block">
                        <div class="fw-attack-section-title">Калибры:</div>
                        {#each calibersList as caliber}
                            <label class="fw-check">
                                <input type="checkbox" bind:checked={calibers[caliber.key]}>
                                <span>{caliber.label}</span>
                            </label>
                        {/each}
                    </div>

                    <div class="fw-attack-block">
                        <div class="fw-attack-section-title">Дополнительно</div>
                        <label class="fw-check"><input type="checkbox" bind:checked={enableMedic}><span>Аптечки</span></label>
                        <label class="fw-check"><input type="checkbox" bind:checked={enableAlco}><span>Алкоголь/анальгетик</span></label>
                        <label class="fw-check"><input type="checkbox" bind:checked={enableDrugs}><span>Косяки/SPANK</span></label>
                        <label class="fw-check"><input type="checkbox" bind:checked={enableArmour}><span>Броня</span></label>
                    </div>

                    <div class="fw-attack-actions">
                        <button class="fw-attack-btn green" on:click={startWar}>Напасть</button>
                        <button class="fw-attack-btn purple" on:click={closeAttackPanel}>Отмена</button>
                    </div>
                </div>
            {/if}

            {#if showStatsPanel}
                <div class="fw-stats-panel" on:mousedown|stopPropagation={() => {}} on:click|stopPropagation={() => {}}>
                    <button class="fw-stats-close" on:click={closeStatsPanel}>×</button>
                    <div class="fw-stats-title">История</div>
                    <div class="fw-stats-filters">
                        <input bind:value={statsSearch} class="fw-stats-input" type="text" placeholder="Название организации или точки">
                        <input bind:value={statsDate} class="fw-stats-input date" type="text" placeholder="Дата">
                    </div>
                    <div class="fw-stats-head"><div>Нападающий</div><div>Защита</div><div>Точка</div><div>Дата</div></div>
                    <div class="fw-stats-list">
                        {#each filteredHistory as row}
                            <div class="fw-stats-row">
                                <div>{formatHistoryField(row, 'attacker')}</div>
                                <div>{formatHistoryField(row, 'defender')}</div>
                                <div>{formatHistoryField(row, 'point')}</div>
                                <div>{formatHistoryField(row, 'time')}</div>
                            </div>
                        {/each}
                    </div>
                </div>
            {/if}
        </div>

        <div class="fw-sidebar">
            <div class="fw-sidebar-title">Рейтинг организаций:</div>
            <div class="fw-list top">
                {#each rating as item, index}
                    <div class="fw-list-row">
                        <span class="fw-list-num">{index + 1}.</span>
                        <span class="fw-list-name">{item.name} {item.id ? `(${item.id})` : ''}</span>
                        <span class="fw-list-score">{item.score || item.count || 0}</span>
                    </div>
                {/each}
            </div>

            <div class="fw-sidebar-title small">Территории организации '{sidebarOrgName}'</div>
            <div class="fw-list territories">
                {#each orgTerritories as item, index}
                    <div class="fw-list-row">
                        <span class="fw-list-num">{index + 1}</span>
                        <span class="fw-list-name">{item.name}</span>
                    </div>
                {/each}
            </div>

            <button class="fw-sidebar-btn" on:click={openStatsPanel}>Статистика</button>
        </div>
    </div>
    <button class="fw-close" on:click={() => executeClient('client.familyZoneClose')}>Закрыть меню (ESC)</button>
</div>
