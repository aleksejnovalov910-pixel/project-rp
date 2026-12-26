<script>
    import "./main.scss";
    import { onDestroy } from "svelte";
    import { executeClient } from "api/rage";
    import keys from 'store/keys'

    export let popupData = [
        {
            func: "doc",
            index: 1,
            name: "TEST",
        },
        {
            func: "doc",
            index: 1,
            name: "TEST",
        },
        {
            func: "doc",
            index: 1,
            name: "TEST",
        },
        {
            func: "doc",
            index: 1,
            name: "TEST",
            menu: [
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
            ]
        },
        {
            func: "doc",
            index: 1,
            name: "TEST",
            menu: [
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
                {
                    func: "doc",
                    index: 1,
                    name: "TEST",
                },
            ]
        },
        {
            func: "doc",
            index: 1,
            name: "TEST",
        },
        {
            func: "doc",
            index: 1,
            name: "TEST",
        },
    ]

    let selectedInner = -1;
    let name = "Закрыть";

    $: if (popupData && typeof popupData === "string") popupData = JSON.parse(popupData);

    const updateCategory = (json) => {
        popupData = JSON.parse(json);
    };

    window.events.addEvent("cef.circle.updateCategory", updateCategory);

    onDestroy(() => {
        window.events.removeEvent("cef.circle.updateCategory", updateCategory);
    });

    const onCircleClick = (func, index = 0) => {
        selectedInner = -1;

        if (!popupData) return;

        if (popupData[index].menu && func !== 'back') {
            selectedInner = index;
        } else {
            executeClient("client.circle.select", func, index);
        }
    };

    function getRotate(idx) {
        if (!popupData) return 0;

        const section = 360 / popupData.length;
        const offset = [0, 45, 195, 180, 170, 165, 160, 158, 154, 152];
        const result = section * (idx + 1);

        return offset[popupData.length - 1] + result;
    }

    const handleKeyDown = (event) => {
        const { keyCode } = event;

        if (keyCode === $keys[31]) return onCircleClick("back");
    }
</script>

<svelte:window on:keydown={handleKeyDown} />

<div class="circle">
    <div class="circle__middle" on:click={() => onCircleClick("back")}>
        <h1>{name}</h1>
    </div>

    <div class="circle__inner">
        {#if popupData}
            {#each popupData as item, idx}
                <div
                    class="circle__inner_action"
                    style={`transform: rotate(${(360 / popupData.length) * (idx + 1)}deg); --rotate: -${(360 / popupData.length) * (idx + 1)}deg;--rotate2: ${getRotate(idx)}deg`}
                >
                    <svg class="circle__inner_action-circle">
                        <circle
                            cx="50%"
                            cy="50%"
                            r="50%"
                            stroke-dasharray={`${305 / popupData.length}% 630%`}
                            class="circle__inner_action-circle__inner"
                            on:click={() => onCircleClick(item.func, idx)}
                            on:mouseenter={() => { name = item.name }}
                            on:mouseleave={() => { name = "Закрыть" }}
                        />
                    </svg>

                    <div class="circle__inner_action-content">
                        <div class="info">
                            <h1>{item.name}</h1>
                        </div>
                    </div>
                </div>
            {/each}
        {/if}
    </div>

    {#if selectedInner !== -1}
        <div class="circle__outer">
            {#each popupData[selectedInner].menu as item, idx}
                <div
                    class="circle__outer_action"
                    style={`--rotate: ${(360 / 12) * idx}deg;--rotate2: -${(360 / 12) * idx}deg;`}
                    on:mouseenter={() => (name = item.name)}
                    on:mouseleave={() => (name = "Закрыть")}
                >
                    <h1>{item.name}</h1>
                </div>
            {/each}
        </div>
    {/if}
</div>