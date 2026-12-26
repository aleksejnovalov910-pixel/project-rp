<script>
    import { fly } from 'svelte/transition';
    import { addListernEvent } from "api/functions";

    let visible = false;
    let title = "";
    let time = "00:00";
    let attackName = "";
    let protectingName = "";
    let attackingCount = 0;
    let protectingCount = 0;
    let attackingPlayersInZone = 0;
    let protectingPlayersInZone = 0;
    let centerCounter = 0;
    let centerCounterInterval = null;

    const formatTime = (value) => {
        if (typeof value === "string") return value;
        const secondsTotal = Math.max(0, Number(value) || 0);
        const minutes = Math.floor(secondsTotal / 60);
        const seconds = secondsTotal % 60;
        return `${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
    };

    const timeChars = () => formatTime(time).replace(":", "").padStart(4, "0").slice(0, 4).split("");
    const timeGroups = () => {
        const chars = timeChars();
        return [
            [chars[0], chars[1]],
            [chars[2], chars[3]],
        ];
    };

    const startCenterCounter = (seconds = 6) => {
        if (centerCounterInterval) clearInterval(centerCounterInterval);
        centerCounter = seconds;
        centerCounterInterval = setInterval(() => {
            centerCounter -= 1;
            if (centerCounter <= 0) {
                centerCounter = 0;
                clearInterval(centerCounterInterval);
                centerCounterInterval = null;
            }
        }, 1000);
    };

    addListernEvent("hud.war.open", (_warType, _warGripType, _weaponType, _title, _attackName, _protectingName, _time) => {
        title = _title || "Война семей";
        attackName = _attackName || "-";
        protectingName = _protectingName || "-";
        time = formatTime(_time || 0);
        attackingCount = 0;
        protectingCount = 0;
        attackingPlayersInZone = 0;
        protectingPlayersInZone = 0;
        visible = true;
        startCenterCounter(6);
    });

    addListernEvent("hud.war.update", (type, value1, value2) => {
        if (type === "count") {
            attackingCount = value1 || 0;
            protectingCount = value2 || 0;
        }

        if (type === "playersCount") {
            attackingPlayersInZone = value1 || 0;
            protectingPlayersInZone = value2 || 0;
        }

        if (type === "time") {
            time = formatTime(value1);
        }
    });

    addListernEvent("hud.war.close", () => {
        visible = false;
        attackingPlayersInZone = 0;
        protectingPlayersInZone = 0;
        attackingCount = 0;
        protectingCount = 0;
        centerCounter = 0;
        if (centerCounterInterval) clearInterval(centerCounterInterval);
        centerCounterInterval = null;
    });
</script>

{#if visible}
    <div class="hudevo__familywar" in:fly={{ y: -50, duration: 350 }} out:fly={{ y: -50, duration: 200 }}>
        <div class="hudevo__familywar_bg"></div>
        <div class="hudevo__familywar_side attack">
            <span>Атака</span>
            <b>{attackingPlayersInZone}</b>
        </div>
        <div class="hudevo__familywar_name attack">{attackName}</div>

        <div class="hudevo__familywar_timer">
            {#each timeGroups() as group}
                <div class="hudevo__familywar_timegroup">
                    <span>{group[0]}</span>
                    <span>{group[1]}</span>
                </div>
            {/each}
        </div>

        <div class="hudevo__familywar_name defend">{protectingName}</div>
        <div class="hudevo__familywar_side defend">
            <b>{protectingPlayersInZone}</b>
            <span>Защита</span>
        </div>
        <div class="hudevo__familywar_score attack">{attackingCount}</div>
        <div class="hudevo__familywar_score defend">{protectingCount}</div>
        <div class="hudevo__familywar_title">{title}</div>
    </div>
{/if}

{#if centerCounter > 0}
    {#key centerCounter}
        <div class="hudevo__familywar_bigcounter" in:fly={{ y: -35, duration: 180 }}>
            {centerCounter}
        </div>
    {/key}
{/if}
