<script>
    import { onMount, onDestroy } from 'svelte';
    import { executeClient } from 'api/rage';

    let tick;
    let hold = 0;
    const maxHold = 1000;
    let timeout = 5500;
    
    let left = 0;
    let top = 0;
    
    let velX = 0;
    let velY = 0;
    
    let mouseX = 0;
    let mouseY = 0;
    
    let chips = [];
    let chipCooldown = 0;
    
    let mainEl;
    let knifeEl;
    let containerEl;
    
    let mainH = 50;
    let mainW = 50;
    let knifeH = 500;
    let knifeW = 50;
    
    const getRndInteger = (a, b) => Math.floor(Math.random() * (b - a)) + a;

    const randomizeVel = () => {
        const min = hold < maxHold / 2 ? 0.6 : 1;
        const max = hold < maxHold / 2 ? 1.1 : 1.5;
        velX = parseFloat((Math.random() * (max - min) + min).toFixed(4)) * (Math.random() < 0.5 ? 1 : -1);
        velY = parseFloat((Math.random() * (max - min) + min).toFixed(4)) * (Math.random() < 0.5 ? 1 : -1);
    };

    const finish = (success) => {
        clearInterval(tick);
        window.removeEventListener("mousemove", onMove);
        executeClient("client.demorgan.turner.finish", success);
    };

    const onMove = (e) => {
        mouseX = e.pageX;
        mouseY = e.pageY;
    };

    onMount(() => {
        left = getRndInteger(100, 500);
        top = getRndInteger(50, 200);
        
        knifeEl.style.top = top - knifeH + "px";
        knifeEl.style.left = left + knifeW / 2 - mainW / 2 + "px";
        
        randomizeVel();
        
        window.addEventListener("mousemove", onMove);
        
        tick = setInterval(() => {
            if (left + velX > 500 || top + velY > 200 || left + velX < 100 || top + velY < 50) {
                randomizeVel();
                return;
            }
            if (--timeout <= 0) return finish(false);
            
            left += velX;
            top += velY;
            
            mainEl.style.top = top + "px";
            mainEl.style.left = left + "px";
            knifeEl.style.left = left + knifeW / 2 - mainW / 2 + "px";
            
            const rect = mainEl.getBoundingClientRect();
            const dist = Math.sqrt(
                Math.pow(rect.left + mainW / 2 - mouseX, 2) + Math.pow(rect.top + mainH / 2 - mouseY, 2)
            );
            
            if (!(dist < mainH * 0.7)) {
                if (hold > 0) hold--;
                knifeEl.style.top = top - knifeH - 30 + "px";
            } else {
                hold++;
                knifeEl.style.top = top - knifeH - 10 + "px";
                if (chips.length < 25 && chipCooldown === 0) {
                    const newChip = {
                        id: Math.random(),
                        rot: getRndInteger(0, 360),
                        top: top + (Math.random() < 0.5 ? -1 : 1) * getRndInteger(30, 40),
                        left: left + (Math.random() < 0.5 ? -1 : 1) * getRndInteger(30, 40),
                        time: 0,
                        scale: parseFloat((Math.random() * (1.5 - 0.4) + 0.4).toFixed(4))
                    };
                    chips = [...chips, newChip];
                    chipCooldown = 10;
                }
            }
            
            if (hold > maxHold) return finish(true);
            
            mainEl.style.background = `rgba(${255 - (255 * hold) / maxHold}, ${(255 * hold) / maxHold}, 0, ${0.5 * (hold / maxHold) + 0.4})`;
            
            if (chipCooldown > 0) chipCooldown--;
            
            chips = chips.map(c => {
                c.time++;
                if (c.time > 150) {
                    return null;
                }
                c.rot += 5 * Math.random();
                c.top += 1.5;
                return c;
            }).filter(c => c !== null);
            
        }, 10);
    });

    onDestroy(() => {
        clearInterval(tick);
        window.removeEventListener("mousemove", onMove);
    });
</script>

<style>
    .prison-turner-bg {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
    }
    
    .jobsGame-outer-bottom {
        position: absolute;
        bottom: 10%;
        left: 50%;
        transform: translateX(-50%);
    }
</style>

<div class="prison-turner-bg">
    <div id="prisonTurnerGame" class="d-flex column center jobsGame-outer-bottom">
        <div id="prisonTurnerContainer" bind:this={containerEl} style="height: 300px; width: 600px; position: relative;">
            <img id="prisonTurnerKnife" bind:this={knifeEl} src="images/prison_turner/knife.png" style="position: absolute; width: 50px; height: 500px; transform: rotate(180deg);" alt="knife">
            <img src="images/prison_turner/wood-rotation.gif" style="height: 300px; width: 600px;" alt="wood">
            <div id="prisonTurnerMain" bind:this={mainEl} style="border-radius: 50%; height: 50px; width: 50px; background: rgba(255, 0, 0, 0.2); position: absolute;"></div>
            
            {#each chips as chip (chip.id)}
                <img src="images/prison_turner/struzhka.png" 
                     style="position: absolute; top: {chip.top}px; left: {chip.left}px; transform: rotate({chip.rot}deg); height: {16 * chip.scale}px; width: {10 * chip.scale}px;" 
                     alt="chip">
            {/each}
        </div>
    </div>
</div>
