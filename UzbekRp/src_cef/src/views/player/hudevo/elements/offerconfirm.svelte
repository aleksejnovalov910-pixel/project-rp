<script>
    import { fly } from 'svelte/transition';
    import { addListernEvent } from "api/functions";

    let visible = false;
    let header = "";
    let lines = [];
    let fontSize = 17;

    const decode = (value) => {
        try { return decodeURIComponent(value); } catch (e) { return value; }
    };

    addListernEvent("hud.offer", (_visible, _header, _text) => {
        if (_visible) {
            header = decode(_header || "");
            const body = decode(_text || "");

            fontSize = 17;
            if (body.length > 70) fontSize = 14;
            if (body.length > 100) fontSize = 12;

            lines = body.split("\n").filter((line) => line.length > 0 && line !== "\r");
        }
        visible = !!_visible;
    });
</script>

{#if visible}
    <div class="hud-offer-wrapper" in:fly={{ y: 50, duration: 350 }} out:fly={{ y: 50, duration: 200 }}>
        <div class="hud-offer-accept">Y</div>
        <div class="hud-offer-block">
            <div class="hud-offer-header">{header}</div>
            <div class="hud-offer-text" style="font-size: {fontSize}px;">
                {#each lines as line}
                    <div>{line}</div>
                {/each}
            </div>
        </div>
        <div class="hud-offer-cancel">N</div>
    </div>
{/if}

<style>
    .hud-offer-wrapper {
        position: fixed;
        left: 50%;
        bottom: 24px;
        transform: translateX(-50%);
        height: 96px;
        width: 520px;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 130;
        background: rgba(7, 16, 48, 0.7);
        border-radius: 141px;
        pointer-events: none;
    }

    .hud-offer-block {
        position: relative;
        width: 345px;
        display: flex;
        flex-direction: column;
        align-items: center;
        z-index: 2;
    }

    .hud-offer-header {
        font-family: 'Stratos', 'Inter', sans-serif;
        font-weight: 600;
        font-size: 17px;
        text-align: center;
        text-transform: uppercase;
        color: #98B0EE;
        letter-spacing: 0.5px;
    }

    .hud-offer-text {
        font-family: 'Stratos', 'Inter', sans-serif;
        font-weight: 400;
        text-align: center;
        color: #FFFFFF;
        margin-top: 5px;
        line-height: 1.25;
    }

    .hud-offer-accept,
    .hud-offer-cancel {
        position: absolute;
        width: 65px;
        height: 65px;
        top: 50%;
        transform: translateY(-50%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Stratos', 'Inter', sans-serif;
        font-weight: 600;
        font-size: 29px;
        color: #fff;
        box-shadow: 0px 4px 4px rgba(0, 0, 0, 0.25);
    }

    .hud-offer-accept {
        left: 15px;
        background: linear-gradient(270deg, #00AA3A 0%, #DBFF00 100%);
        color: #17661A;
    }

    .hud-offer-cancel {
        right: 15px;
        background: linear-gradient(90deg, #AC43FF 0%, #4232FF 100%);
        color: #3A13AB;
    }
</style>
