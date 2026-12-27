<script>
    import { TimeFormat } from 'api/moment'
    import { itemsInfo } from 'json/itemsInfo.js'
    import { serverDonatMultiplier, serverDateTime } from 'store/server'
    import { charWanted, charMoney, charBankMoney } from 'store/chars'
    import { isWaterMark, isPlayer, isLocalName, isTimerBox } from 'store/hud'
    import { fly } from 'svelte/transition';
    import { format } from 'api/formatter'
    import CountUp from 'api/countup';
    import Speedometr from './speedometr.svelte'
    export let SafeSone;
    
    let userData = {
        targetMoney: 0,
        changeMoney: 0,
        timerIdMoney: 0,
        Money: 0,
        targetBank: 0,
        changeBank: 0,
        timerIdBank: 0,
        Bank: 0,
    };

    let micIcon = "Off"; // "Off" | "On" | "Mute"
    let microphone = 0;
    let isMute = false;

    window.hudStore.microphone = (value) => {
        microphone = value;
        UpdateMicrophoneIcon();
    }

    window.hudStore.isMute = (value) => {
        isMute = value;
        UpdateMicrophoneIcon();
    }

    const UpdateMicrophoneIcon = () => {
        if (isMute) micIcon = "Mute";
        else if (microphone) micIcon = "On";
        else micIcon = "Off";
    }

    import { onMount } from 'svelte';
    onMount(async () => {
        //bar.animate(1.0);

        charMoney.subscribe(value => {
            if (userData.Money !== value) {
                CounterUpdate ("Money", value);
            }
        });
        charBankMoney.subscribe(value => {
            if (userData.Bank !== value) {
                CounterUpdate ("Bank", value);
            }
        });
    });

    const CounterUpdate = (args, value) => {
        if (userData["timerId" + args])
            clearTimeout (userData["timerId" + args]);
        userData["change" + args] = userData[args] > value ? (0 - (userData[args] - value)) : (value - userData[args]);
        userData[args] = value;
        userData["timerId" + args] = setTimeout (() => {
            userData["timerId" + args] = 0;
            userData["change" + args] = 0;
            if (!userData["target" + args]) {
                userData["target" + args] = new CountUp("target" + args, value);
                //userData["target" + args].start();
                //userData["target" + args].update(value);
            }
            else
                userData["target" + args].update(value);
        }, !userData["target" + args] ? 0 : 5000)
    }

    let serverName = "";
    window.setServerName = (name) => serverName = name;

    let isRotate = false;
    
    const secretFunction = () => {
        isRotate = !isRotate;

    }

    let serverPlayerId = 0;
    window.serverStore.serverPlayerId = (value) => serverPlayerId = value;

    let weaponItemId = 0;
    window.hudStore.weaponItemId = (value) => weaponItemId = value;

    let clipSize = 0;
    window.hudStore.clipSize = (value) => clipSize = value;

    let ammo = 0;
    window.hudStore.ammo = (value) => ammo = value;

    let isShow = false;

    serverDonatMultiplier.subscribe(value => {
        if (value > 1) {
            isShow = true;

            setTimeout(() => {
                isShow = false;
            }, 1000 * 30);
        }
    });

    let serverOnline = 0;
    window.serverStore.serverOnline = (value) => serverOnline = value;

    const getOnlineName = (online) => {
        if(online <= 99)
            return "Низкий";
        else if(online <= 499)
            return "Средний";

        return "Высокий";
    }
</script>

{#if $isLocalName}
<div id="up-right-block">
    <div id="name-svg">
        <svg width="40" height="26" viewBox="0 0 40 26" style="position: absolute; top: -10px; left: -20px;"><g filter="url(#filter_logoimage)"><path d="M24.5 1C17.5 4.5 13.5 11.5 15 19C16.2 25 21.5 29 27.5 29C20 29 13.5 24.5 11.5 17.5C9.5 10.5 12.5 3.5 18.5 1C20.5 0.8 22.5 0.8 24.5 1Z" fill="url(#gradient_logoimage)"/></g><defs><filter id="filter_logoimage" x="0" y="0" width="40" height="34" filterUnits="userSpaceOnUse" color-interpolation-filters="srgb"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy="4"/><feGaussianBlur stddeviation="2"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/><feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow"/><feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow" result="shape"/></filter><linearGradient id="gradient_logoimage" x1="20" y1="0" x2="20" y2="30" gradientUnits="userSpaceOnUse"><stop stop-color="#FF5C00"/><stop offset="1" stop-color="#FFD600"/></linearGradient></defs></svg>
        <span id="project-name">LIFE5</span>RP<span class="text-customizations w-6 s-10">.com</span>
    </div>
    <div class="display-settings center">
        <span id="name">{serverName} {serverOnline}</span>
        <span id="playerId" style="color: #d3d3d3ad;"> [{serverPlayerId}]</span>
    </div>
</div>
{/if}

{#if $isTimerBox}
<div id="bonus-block">
    <div class="block">
        <svg width="245" height="13" viewBox="0 0 245 13" style="margin-right: 10px;"><path d="M9.954 8.152V0.199999H2.422L2.31 3.266C2.212 6.01 1.89 8.11 0.616 8.152H0.224L0.21 12.03H2.31V10H9.226V12.03H11.326V8.152H9.954ZM4.312 3.476L4.354 2.048H7.714V8.152H3.332C4.004 7.354 4.228 5.562 4.312 3.476ZM17.5288 10.168C20.6088 10.168 22.8908 8.026 22.8908 5.1C22.8908 2.174 20.6088 0.0319998 17.5288 0.0319998C14.4348 0.0319998 12.1668 2.188 12.1668 5.1C12.1668 8.012 14.4348 10.168 17.5288 10.168ZM17.5288 8.236C15.7788 8.236 14.4628 6.962 14.4628 5.1C14.4628 3.238 15.7788 1.964 17.5288 1.964C19.2788 1.964 20.5948 3.238 20.5948 5.1C20.5948 6.962 19.2788 8.236 17.5288 8.236ZM28.6028 0.199999V10H30.8568V2.048H35.2808V10H37.5348V0.199999H28.6028ZM44.2061 0.199999H39.9641V10H42.2321V7.298H44.2061C46.8241 7.298 48.4621 5.94 48.4621 3.756C48.4621 1.558 46.8241 0.199999 44.2061 0.199999ZM44.0801 5.45H42.2321V2.048H44.0801C45.4661 2.048 46.1661 2.678 46.1661 3.756C46.1661 4.82 45.4661 5.45 44.0801 5.45ZM54.771 10.168C57.851 10.168 60.133 8.026 60.133 5.1C60.133 2.174 57.851 0.0319998 54.771 0.0319998C51.677 0.0319998 49.409 2.188 49.409 5.1C49.409 8.012 51.677 10.168 54.771 10.168ZM54.771 8.236C53.021 8.236 51.705 6.962 51.705 5.1C51.705 3.238 53.021 1.964 54.771 1.964C56.521 1.964 57.837 3.238 57.837 5.1C57.837 6.962 56.521 8.236 54.771 8.236ZM68.2221 10H70.7981L67.4941 4.932L70.7001 0.199999H68.3061L65.7301 4.162H64.1061V0.199999H61.8521V10H64.1061V6.052H65.6741L68.2221 10ZM76.1026 0.199999H71.8606V10H74.1286V7.298H76.1026C78.7206 7.298 80.3586 5.94 80.3586 3.756C80.3586 1.558 78.7206 0.199999 76.1026 0.199999ZM75.9766 5.45H74.1286V2.048H75.9766C77.3626 2.048 78.0626 2.678 78.0626 3.756C78.0626 4.82 77.3626 5.45 75.9766 5.45ZM88.258 0.199999L85.57 5.464L82.966 0.199999H80.544L84.408 7.396L84.324 7.508C83.946 8.096 83.512 8.348 82.952 8.348C82.658 8.348 82.336 8.278 81.972 8.166L81.426 9.888C81.972 10.112 82.504 10.224 83.022 10.224C84.338 10.224 85.5 9.468 86.312 7.956L90.484 0.199999H88.258ZM99.0791 0.199999H90.5811V2.048H93.7031V10H95.9431V2.048H99.0791V0.199999ZM106.845 10H109.421L106.117 4.932L109.323 0.199999H106.929L104.353 4.162H102.729V0.199999H100.475V10H102.729V6.052H104.297L106.845 10ZM110.484 10H112.626L117.302 3.63V10H119.542V0.199999H117.414L112.738 6.584V0.199999H110.484V10ZM132.289 10H134.865L131.561 4.932L134.767 0.199999H132.373L129.797 4.162H128.173V0.199999H125.919V10H128.173V6.052H129.741L132.289 10ZM140.562 10.168C143.642 10.168 145.924 8.026 145.924 5.1C145.924 2.174 143.642 0.0319998 140.562 0.0319998C137.468 0.0319998 135.2 2.188 135.2 5.1C135.2 8.012 137.468 10.168 140.562 10.168ZM140.562 8.236C138.812 8.236 137.496 6.962 137.496 5.1C137.496 3.238 138.812 1.964 140.562 1.964C142.312 1.964 143.628 3.238 143.628 5.1C143.628 6.962 142.312 8.236 140.562 8.236ZM148.602 0.199999L148.462 4.176C148.364 6.682 148.07 8.138 146.922 8.138C146.782 8.138 146.656 8.124 146.516 8.082L146.376 10C146.796 10.098 147.16 10.154 147.496 10.154C149.792 10.154 150.338 7.942 150.464 4.092L150.534 2.048H153.894V10H156.134V0.199999H148.602ZM160.835 8.18V5.912H165.385V4.148H160.835V2.02H165.987V0.199999H158.581V10H166.169V8.18H160.835ZM172.608 10.168C174.316 10.168 175.73 9.552 176.654 8.418L175.198 7.074C174.54 7.844 173.714 8.236 172.734 8.236C170.9 8.236 169.598 6.948 169.598 5.1C169.598 3.252 170.9 1.964 172.734 1.964C173.714 1.964 174.54 2.356 175.198 3.112L176.654 1.768C175.73 0.647999 174.316 0.0319998 172.622 0.0319998C169.57 0.0319998 167.302 2.146 167.302 5.1C167.302 8.054 169.57 10.168 172.608 10.168ZM185.445 10H187.825L183.443 0.199999H181.203L176.835 10H179.159L180.027 7.9H184.577L185.445 10ZM180.755 6.178L182.309 2.426L183.863 6.178H180.755ZM199.711 0.199999L197.023 5.464L194.419 0.199999H191.997L195.861 7.396L195.777 7.508C195.399 8.096 194.965 8.348 194.405 8.348C194.111 8.348 193.789 8.278 193.425 8.166L192.879 9.888C193.425 10.112 193.957 10.224 194.475 10.224C195.791 10.224 196.953 9.468 197.765 7.956L201.937 0.199999H199.711ZM211.587 8.152V0.199999H204.055L203.943 3.266C203.845 6.01 203.523 8.11 202.249 8.152H201.857L201.843 12.03H203.943V10H210.859V12.03H212.959V8.152H211.587ZM205.945 3.476L205.987 2.048H209.347V8.152H204.965C205.637 7.354 205.861 5.562 205.945 3.476ZM222.072 10H224.452L220.07 0.199999H217.83L213.462 10H215.786L216.654 7.9H221.204L222.072 10ZM217.382 6.178L218.936 2.426L220.49 6.178H217.382ZM230.823 0.199999V4.61C230.193 4.89 229.465 5.044 228.723 5.044C227.365 5.044 226.623 4.358 226.623 3.014V0.199999H224.383V3.266C224.383 5.632 225.825 6.934 228.457 6.934C229.185 6.934 229.969 6.78 230.823 6.472V10H233.063V0.199999H230.823ZM235.499 10H237.641L242.317 3.63V10H244.557V0.199999H242.429L237.753 6.584V0.199999H235.499V10Z" fill="url(#gradient_timer_luckyWheel)"/><defs><linearGradient id="gradient_timer_luckyWheel" x1="225.5" y1="7.00003" x2="-1.45656e-06" y2="7" gradientUnits="userSpaceOnUse"><stop stop-color="#FF9900"/><stop offset="1" stop-color="#FF5C01"/></linearGradient></defs></svg>
        <div class="hud-timer-text margin-00">03:00</div>
    </div>
</div>
{/if}

<div id="infoPanelBlock">
<div id="infoPanel">
        <Speedometr />
    <div>
        <svg width="34" height="36" viewBox="0 -2.5 27.5 36">
            <path 
                fill={`url(#gradient_micro${micIcon})`}
                fill-rule="evenodd" 
                clip-rule="evenodd" 
                d="M23.5779 16.2612C23.5779 19.8884 20.6269 22.8394 16.9995 22.8394C13.3723 22.8394 10.4213 19.8886 10.4213 16.2612V6.57824C10.4213 2.95101 13.3723 0 16.9995 0C20.6269 0 23.5779 2.95101 23.5779 6.57824V16.2612ZM16.9995 2.03846C14.4963 2.03846 12.4598 4.07502 12.4598 6.57824V16.2612C12.4598 18.7644 14.4963 20.801 16.9995 20.801C19.5029 20.801 21.5395 18.7644 21.5395 16.2612V6.57824C21.5395 4.07502 19.5029 2.03846 16.9995 2.03846ZM28.1179 15.2419C28.6807 15.2419 29.1371 15.6982 29.1371 16.2612C29.1371 22.6106 24.2362 27.836 18.0188 28.3554V31.9615H22.5587C23.1216 31.9615 23.5779 32.4177 23.5779 32.9807C23.5779 33.5438 23.1216 34 22.5587 34H11.4405C10.8777 34 10.4213 33.5438 10.4213 32.9807C10.4213 32.4177 10.8777 31.9615 11.4405 31.9615H15.9805V28.3554C9.76303 27.836 4.8623 22.6106 4.8623 16.2612C4.8623 15.6982 5.31865 15.2419 5.88153 15.2419C6.44442 15.2419 6.90076 15.6982 6.90076 16.2612C6.90076 21.8296 11.4312 26.3601 16.9997 26.3601C22.5682 26.3601 27.0986 21.8297 27.0986 16.2612C27.0986 15.6982 27.555 15.2419 28.1179 15.2419Z"
            />
        </svg>

        <svg height="0" width="0">
            <defs>
                <linearGradient id="gradient_microOff" x1="16.9996" y1="0" x2="16.9996" y2="22.8394" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#FFB800"/>
                    <stop offset="1" stop-color="#FF6B00"/>
                </linearGradient>
                <linearGradient id="gradient_microOn" x1="16.9996" y1="0" x2="16.9996" y2="22.8394" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#DBFF00"/>
                    <stop offset="1" stop-color="#8FFF00"/>
                </linearGradient>
                <linearGradient id="gradient_microMute" x1="16.9996" y1="0" x2="16.9996" y2="22.8394" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#8B9BB4"/>
                    <stop offset="1" stop-color="#4A5568"/>
                </linearGradient>
            </defs>
        </svg>
    </div>
    <div style="margin-left: 10px;">
        <div class="display-settings center">
            <svg width="24" height="24" viewBox="0 0 18 18" style="margin-right: 8.5px;"><path fill-rule="evenodd" clip-rule="evenodd" d="M9 1.5C13.1421 1.5 16.5 4.85786 16.5 9C16.5 13.1421 13.1421 16.5 9 16.5C4.85786 16.5 1.5 13.1421 1.5 9C1.5 4.85786 4.85786 1.5 9 1.5ZM8.99999 3C5.68628 3 2.99999 5.6863 2.99999 9C2.99999 12.3137 5.68628 15 8.99999 15C12.3137 15 15 12.3137 15 9C15 5.6863 12.3137 3 8.99999 3ZM9 4.5C9.38463 4.5 9.70163 4.78953 9.74495 5.16253L9.75 5.25V8.68934L11.0303 9.96967C11.3232 10.2626 11.3232 10.7374 11.0303 11.0303C10.76 11.3007 10.3345 11.3215 10.0403 11.0927L9.96967 11.0303L8.46967 9.53033C8.35246 9.41312 8.27805 9.2611 8.2565 9.09858L8.25 9V5.25C8.25 4.83578 8.58579 4.5 9 4.5Z" fill="white"/></svg>
            <div class="display-settings w-100 text-customizations w-5 s-15">{TimeFormat ($serverDateTime, "H:mm")}
                <span class="text-customizations w-5 s-15 margin-00" style="color: #7B93D1;">{TimeFormat ($serverDateTime, "DD.MM")}</span>
            </div>
        </div>
        <div class="display-settings center">
            <svg width="24" height="24" viewBox="0 0 18 18" style="margin-right: 8.5px;"><path fill-rule="evenodd" clip-rule="evenodd" d="M5.25 6.375C5.25 4.72188 6.55313 3.37606 8.25391 3.0669L8.25088 3.0341L8.25 2.25C8.25 1.83579 8.58579 1.5 9 1.5C9.41421 1.5 9.75 1.83579 9.75 2.25V3L9.74684 3.06704C11.4472 3.37646 12.75 4.72212 12.75 6.375C12.75 6.78921 12.4142 7.125 12 7.125C11.6154 7.125 11.2984 6.83547 11.255 6.46247L11.25 6.375C11.25 5.3634 10.2633 4.5 9 4.5C7.73674 4.5 6.75 5.3634 6.75 6.375C6.75 7.34914 7.665 8.18584 8.86081 8.24648L9 8.25C11.0504 8.25 12.75 9.73711 12.75 11.625C12.75 13.2767 11.4492 14.6216 9.75058 14.9323L9.75 15.75C9.75 16.1642 9.41421 16.5 9 16.5C8.58579 16.5 8.25 16.1642 8.25 15.75L8.25016 14.9324C6.55122 14.622 5.25 13.2769 5.25 11.625C5.25 11.2108 5.58579 10.875 6 10.875C6.41421 10.875 6.75 11.2108 6.75 11.625C6.75 12.6366 7.73674 13.5 9 13.5C10.2633 13.5 11.25 12.6366 11.25 11.625C11.25 10.6509 10.335 9.81416 9.13919 9.75352L9 9.75C6.94955 9.75 5.25 8.26289 5.25 6.375Z" fill="white"/></svg>
            <div class="display-settings w-100 text-customizations w-5 s-15" id="targetMoney">0</div>
        </div>
    </div>
</div>
</div>