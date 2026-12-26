<script>
    import { translateText } from 'lang'
    export let popupData;
    import { onDestroy } from 'svelte';
    import {executeClient, executeClientAsync} from 'api/rage'
    import './main.sass';

    let caseData = {}
    const rouletteImage = (image) => {
        const value = String(image || '').trim();
        if (/^(https?:|package:)/i.test(value)) return value;
        const fileName = /\.png$/i.test(value) ? value : `${value}.png`;
        return `package://interface/lifehud/CasinoMenu/assets/vehicles/optimized/${fileName}`;
    };
    const getData = () => {
        executeClientAsync("donate.roulette.getCaseOne").then((result) => {
            if (result && typeof result === "string") {
                caseData = JSON.parse(result);
                selectCaseToItems = caseData.items;
                casesData = GetRouletteData ()
                isLoad = true;
            }
        });
    }
    
    executeClient ("client.donate.roulette.loadCase", popupData);

    let isLoad = false;

    import { addListernEvent } from 'api/functions';
    addListernEvent ("donate.roulette.initCase", getData)
    
    import PoputWin from './popupprise.svelte'
    let dataPopup;
    let isPopup;

    const maxCount = 8;

    const SetPopup = (toggled = false, data = null) => {
        dataPopup = data;
        isPopup = toggled;
    } 

    let antiFlud = 0;
    let rouletteSound;

    const getRndInteger = (min, max) => {
        return Math.floor(Math.random() * (max - min + 1) ) + min;
    }

    const GetRouletteData = () => {
        let _casesData = [];
        for(let i = 0; i < maxCount; i++) {
            let newItems = [];
            const sCase = caseData.items;
            let randToIndex;

            for (let i = 0; i < 50; i++) {
                randToIndex = getRndInteger (0, sCase.length - 1);
                newItems = [
                    ...newItems,
                    sCase[randToIndex]
                ]
            }

            _casesData.push({
                randomBlocks: newItems,
                startRandomBlocks: newItems,
                winBlock: {},
                carousel: 0,
                carouselStart: 0,
                fixСarousel: true,
                IntervalId: null,
            });
        }
        return _casesData;
    }

    let currentCount = 1;
    let
        casesData = {},
        toggledFast = false,
        selectCaseToItems = [];

    let isConfirm = false;
    let stopScrollIndex = null;

    const onServerStopScroll = (winningItemIndex) => {
        const idx = Number(winningItemIndex);
        if (Number.isInteger(idx)) stopScrollIndex = idx;
    };

    const onCaseActionSuccess = () => SetPopup(false);

    // RAGE CEF does not interpolate CSS transitions and often ignores scrollLeft.
    // Move the reel with left each frame (no transform, no overflow scroll).
    const SPIN_MS = 6200;
    let tickAudioCtx = null;
    const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
    const playReelTick = (volume) => {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            if (!tickAudioCtx) tickAudioCtx = new AC();
            if (tickAudioCtx.state === "suspended") tickAudioCtx.resume().catch(() => {});
            const osc = tickAudioCtx.createOscillator();
            const gain = tickAudioCtx.createGain();
            osc.type = "square";
            osc.frequency.value = 1400;
            gain.gain.value = Math.max(0.01, 0.08 * volume);
            osc.connect(gain);
            gain.connect(tickAudioCtx.destination);
            const now = tickAudioCtx.currentTime;
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
            osc.start(now);
            osc.stop(now + 0.03);
        } catch (e) {}
    };
    const viewportEl = (caseindex) =>
        document.querySelector(`#popuponate__roulette .newdonate__roulette-main:nth-child(${caseindex + 1})`);
    const reelEl = (caseindex) =>
        document.querySelector(`#popuponate__roulette .newdonate__roulette-main:nth-child(${caseindex + 1}) .newdonate__roulette-elements`);
    const paintReel = (caseindex, px) => {
        const el = reelEl(caseindex);
        const x = Math.max(0, Number(px) || 0);
        if (!el) return;
        el.style.transition = "none";
        el.style.transform = "none";
        el.style.willChange = "left";
        el.style.marginLeft = "0px";
        el.style.position = "relative";
        el.style.left = `${-x}px`;
    };
    const resetReel = (caseindex) => {
        paintReel(caseindex, 0);
        const view = viewportEl(caseindex);
        if (view) void view.offsetWidth;
    };
    const runCarouselSpin = (caseindex, target, onDone) => {
        if (casesData[caseindex].IntervalId != null) {
            cancelAnimationFrame(casesData[caseindex].IntervalId);
            casesData[caseindex].IntervalId = null;
        }
        const travel = Math.max(1, Number(target) || 0);
        casesData[caseindex].carousel = 0;
        casesData[caseindex].fixСarousel = false;
        resetReel(caseindex);

        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            if (casesData[caseindex].IntervalId != null) {
                cancelAnimationFrame(casesData[caseindex].IntervalId);
                casesData[caseindex].IntervalId = null;
            }
            paintReel(caseindex, travel);
            casesData[caseindex].carousel = travel;
            casesData[caseindex].fixСarousel = true;
            casesData = casesData;
            onDone();
        };

        const startedAt = performance.now();
        let nextTickAt = 0;
        const tick = (now) => {
            const t = Math.min(1, (now - startedAt) / SPIN_MS);
            const eased = easeOutQuint(t);
            paintReel(caseindex, travel * eased);
            if (now >= nextTickAt) {
                playReelTick(Math.max(0.2, 1 - t));
                nextTickAt = now + (40 + t * 160);
            }
            if (t >= 1) {
                finish();
                return;
            }
            casesData[caseindex].IntervalId = requestAnimationFrame(tick);
        };
        casesData[caseindex].IntervalId = requestAnimationFrame(tick);
        setTimeout(finish, SPIN_MS + 200);
    };

    const Confirm = (data) => {
        if (isConfirm)
            return;

        isConfirm = true;
        data.forEach((caseItem, caseindex) => {
            // stopScroll — подсказка стопа; ItemIndex с сервера приоритетнее для multi-open.
            if (Number.isInteger(stopScrollIndex) && !Number.isInteger(caseItem.ItemIndex))
                caseItem.ItemIndex = stopScrollIndex;
            const elemWidthEl = document.querySelector(`#popuponate__roulette .newdonate__roulette-main:nth-child(${caseindex + 1}) .newdonate__roulette-element:first-child`);
            const step = (elemWidthEl && elemWidthEl.clientWidth) ? elemWidthEl.clientWidth : 160;
            let newItems = casesData [caseindex].startRandomBlocks;
            let randToIndex;
            for (let index = newItems.length; index < 50; index++) {
                
                if (index === caseItem.Index) {
                    newItems = [
                        ...newItems,
                        selectCaseToItems[caseItem.ItemIndex]
                    ];
                } else {
                    randToIndex = getRndInteger (0, selectCaseToItems.length - 1);

                    newItems = [
                        ...newItems,
                        selectCaseToItems[randToIndex]
                    ];
                }                    
            }

            const randomCarousel = Math.round(getRndInteger (0 - (step / 2) + 10, step / 2) - 10);

            casesData [caseindex] = {
                fixСarousel: false,
                winBlock: caseItem,
                randomBlocks: newItems,
                startRandomBlocks: newItems,
                carouselStart: randomCarousel,
                carousel: 0,
                IntervalId: null,
            }
            casesData = casesData;
            // Ждём paint: иначе nth-child(Index) ещё не в DOM → NaN → бесконечное кручение.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const root = `#popuponate__roulette .newdonate__roulette-main:nth-child(${caseindex + 1})`;
                const first = document.querySelector(`${root} .newdonate__roulette-element:nth-child(4)`);
                const realCarousel = document.querySelector(`${root} .newdonate__roulette-element:nth-child(${caseItem.Index + 1})`);
                let target = (caseItem.Index - 3) * step + randomCarousel;
                if (first && realCarousel) {
                    target = realCarousel.getBoundingClientRect().x - first.getBoundingClientRect().x + randomCarousel;
                }
                if (!Number.isFinite(target)) {
                    target = (Number(caseItem.Index) || 20) * step + randomCarousel;
                }

                if (toggledFast) {
                    paintReel(caseindex, target);
                    casesData [caseindex].carousel = target;
                    casesData [caseindex].fixСarousel = true;
                    casesData = casesData;
                    openPopup ();
                    return;
                }
                runCarouselSpin(caseindex, target, openPopup);
            }));
        });
        return;
    }

    const openPopup = () => {
        let toggled = false;
        
        casesData.forEach((caseItem) => {
            if (!caseItem.fixСarousel && caseItem.winBlock && caseItem.winBlock.Item) {
                toggled = true;
            }
        })
        
        if (!toggled)
            SetPopup (true, casesData);
    }
    
    window.events.addEvent("cef.roullete.confirm", Confirm);
    window.events.addEvent("cef.case.stopScroll", onServerStopScroll);
    window.events.addEvent("cef.case.actionSuccess", onCaseActionSuccess);

    onDestroy(() => {
        if (rouletteSound) {
            rouletteSound.pause();
            rouletteSound.currentTime = 0;
        }
        for(let i = 0; i < maxCount; i++) {
            if (casesData [i].IntervalId !== null) {
                cancelAnimationFrame(casesData [i].IntervalId);
                casesData [i].IntervalId = null;
            }
        }
        window.events.removeEvent("cef.roullete.confirm", Confirm);
        window.events.removeEvent("cef.case.stopScroll", onServerStopScroll);
        window.events.removeEvent("cef.case.actionSuccess", onCaseActionSuccess);
        executeClient ("client.roullete.confirm", false, -1);      
    });

    const onOpen = (_toggledFast = false) => {
        if (isConfirm)
            return;
        else if (antiFlud > new Date().getTime())
            return;
        //else if ($accountRedbucks < getPrice (caseData.price * currentCount, caseData.index, $accountUnique))
        //    return window.notificationAdd(4, 9, `Недостаточно Coins!`, 3000);
        antiFlud = new Date().getTime() + 2500;
        toggledFast = _toggledFast;
        rouletteSound = rouletteSound || new Audio("https://files.gta5rp.com/sound/casino_luckywheel.mp3");
        rouletteSound.currentTime = 0;
        rouletteSound.volume = 0.5;
        rouletteSound.play().catch(() => {});
        executeClient ("client.roullete.open", caseData.index, currentCount);
    }

    const onCurrentCount = (count) => {
        if (isConfirm)
            return;
        else if (antiFlud > new Date().getTime())
            return;
            
        currentCount  = count;
    }

    let isEndPopup = isPopup;
    $: {
        if (isPopup !== isEndPopup) {
            isEndPopup = isPopup;
            if (!isPopup && isConfirm) {                
                for(let i = 0; i < maxCount; i++) {
                    casesData [i].winBlock = {};
                }
                isConfirm = false;
            }
        }
    }

    const getPrice = (price, index, unique) => {
        if (unique && unique.split("_")) {
            let getData = unique.split("_");
            if (getData[0] === "cases" && Number (getData[1]) === index && Number (getData[2]) === 0) {
                price = Math.round (price * 0.7);
            }
        }
        return price;
    }
</script>

{#if isLoad}
<div id="popuponate__roulette">
    {#if isPopup}
    <div id="newdonate__popup" class:active={true}>
        <PoputWin {SetPopup} popupData={dataPopup} /> 
    </div>
    {/if}
    
    <div class="newdonate__header">{caseData.name}</div>
    <div class="newdonate__roulette-title">{translateText('popups', 'Количество прокрутов')}</div>
    <div class="newdonate__roulette-count">
        <div class="newdonate__roulette-circle" class:active={currentCount === 1} on:click={() => onCurrentCount (1)}>1</div>
        <div class="newdonate__roulette-circle" class:active={currentCount === 2} on:click={() => onCurrentCount (2)}>2</div>
        <div class="newdonate__roulette-circle" class:active={currentCount === 3} on:click={() => onCurrentCount (3)}>3</div>
        <div class="newdonate__roulette-circle" class:active={currentCount === 5} on:click={() => onCurrentCount (5)}>5</div>
        <div class="newdonate__roulette-circle" class:active={currentCount === maxCount} on:click={() => onCurrentCount (maxCount)}>{maxCount}</div>
    </div>
    <div class="newdonate__roulette-container">
        {#each casesData as caseData, indexCase}
        {#if currentCount > indexCase}
        <div class="newdonate__roulette-main">
            <div class="newdonate__roulette-main-line"/>
            <div class="newdonate__roulette-elements" class:case-spinning={!caseData.fixСarousel}>
                {#each (!caseData.fixСarousel ? caseData.randomBlocks : caseData.startRandomBlocks) as item, index (`${index}-${item.image}-${item.title}`)}
                <div class="newdonate__roulette-element margin-22 {item.color}" tooltip={item.title}>
                    <div class="roulette-element__img" style="background-image: url({rouletteImage(item.image)})" />
                </div>
                {/each}
            </div>
        </div>
        {/if}
        {/each}
        <div class="newdonate__roulette-buttons">
            <div class="newdonate__button_small" on:click={() => onOpen()}>
                <div class="newdonate__button-text">{translateText('popups', 'Крутить')}</div>
            </div>
            <div class="newdonate__button_small yellow" on:click={() => onOpen(true)}>
                <div class="newdonate__button-text">{translateText('popups', 'Быстро')}</div>
            </div>
            <div class="newdonate__button_small" on:click={() => window.router.setPopUp ("")}>
                <div class="newdonate__button-text">{translateText('popups', 'Закрыть')}</div>
            </div>
        </div>
        <div class="newdonate__roulette-info">
            {translateText('popups', 'Что есть в кейсе')}?
        </div>
        <div class="newdonate__roulette-items">        
            {#each caseData.items as value, index (`${index}-${value.image}-${value.title}`)}
            <div class="newdonate__roulette-element {value.color}" tooltip={value.title}>
                <div class="roulette-element__img" style="background-image: url({rouletteImage(value.image)})" />
            </div>
            {/each}
        </div>
    </div>
</div>
{/if}
