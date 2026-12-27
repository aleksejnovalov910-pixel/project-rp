<script>
    import { executeClient } from 'api/rage';
    import { onMount, onDestroy } from 'svelte';

    import './assets/css/petrol.css';
    import './assets/css/style.css';

    export let viewData = null;

    let maxLiters = 100;
    let liters = 0;
    let pricePerLiter = 5;

    $: liters = Math.max(0, Math.min(Number(liters) || 0, maxLiters));
    $: totalPrice = Math.round(liters * pricePerLiter);
    $: sliderFillWidth = maxLiters > 0 ? (liters / maxLiters) * 100 : 0;
    $: sliderThumbLeft = maxLiters > 0 ? (liters / maxLiters) * 100 : 0;

    const parseViewData = (raw) => {
        if (!raw) return null;
        if (typeof raw === 'string') {
            try {
                return JSON.parse(raw);
            } catch (e) {
                return null;
            }
        }
        return raw;
    };

    const applyData = (raw) => {
        const data = parseViewData(raw);
        if (!data) return;

        maxLiters = Math.max(0, Number(data.maxLiters ?? 0));
        pricePerLiter = Number(data.pricePerLiter ?? 5);
        liters = Math.max(0, Math.min(Number(data.liters ?? 0), maxLiters));
    };

    $: applyData(viewData);

    const petrolApi = {
        reset: () => {
            liters = 0;
            maxLiters = 100;
            pricePerLiter = 5;
        },
        setData: (data) => applyData(data),
    };

    onMount(() => {
        window.petrol = petrolApi;
        applyData(viewData);
    });

    onDestroy(() => {
        if (window.petrol === petrolApi) window.petrol = null;
    });

    const full = () => {
        liters = maxLiters;
    };

    const buy = (payType = 0) => {
        if (liters <= 0) return;
        executeClient('petrol', parseInt(liters, 10), payType);
    };

    const buyGov = () => {
        executeClient('petrol.gov');
    };

    const close = () => {
        executeClient('closePetrol');
    };

    const HandleKeyDown = (event) => {
        if (event.keyCode !== 27) return;
        close();
    };
</script>

<svelte:window on:keyup={HandleKeyDown} />

<div class="petrol-wrap">
    <div class="petrol-menu yk-block" style="position: relative;">
        <div class="yk-content" style="padding: 35px 35px 50px 35px">
            <div class="yk-text w-6 s-24 text-center" style="color: #495779;">ТОПЛИВО</div>
            <div class="yk-text w-6 s-16 text-center mt-20">{liters} из {maxLiters} л.</div>

            <div class="d-flex center-align" style="margin-top: 30px;">
                <div class="yk-slider" style="width: 431px;">
                    <div class="slider-fill" style={`width: ${sliderFillWidth}%;`}></div>
                    <div class="slider-thumb" style={`left: ${sliderThumbLeft}%;`}></div>
                    <input
                        class="slider"
                        type="range"
                        min="0"
                        max={maxLiters}
                        step="1"
                        bind:value={liters}
                        disabled={maxLiters <= 0}
                    />
                </div>
                <button class="yk-btn s-15 p-10-15 orange ml-10" on:click={full} disabled={maxLiters <= 0}>Полный бак</button>
            </div>

            <div class="text-center mt-20">
                <div class="d-flex center-align yk-text w-6 s-22" style="display: inline-flex;">
                    <svg class="price-icon ml-5" width="29" height="29" viewBox="0 0 29 29">
                        <defs>
                            <linearGradient id="gasStation_ico_gradient" x1="14.5" y1="0" x2="14.5" y2="29" gradientUnits="userSpaceOnUse">
                                <stop stop-color="#DBFF00"/>
                                <stop offset="1" stop-color="#00AA3A"/>
                            </linearGradient>
                        </defs>
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M0 14.5C0 6.50703 6.50703 0 14.5 0C22.493 0 29 6.50703 29 14.5C29 22.493 22.493 29 14.5 29C6.50703 29 0 22.493 0 14.5ZM3.00186 14.5C3.00186 20.8393 8.16074 25.9981 14.5 25.9981C20.8393 25.9981 25.9981 20.8393 25.9981 14.5C25.9981 8.16074 20.8393 3.00186 14.5 3.00186C8.16074 3.00186 3.00186 8.16074 3.00186 14.5ZM15.1198 12.8361C15.7495 13.0946 16.3784 13.3528 16.9767 13.6853C19.2056 14.9196 19.8048 17.7177 18.247 19.6351C17.6778 20.3241 16.9408 20.7915 16.078 21.0251C15.7005 21.127 15.5327 21.3247 15.5507 21.7142C15.5582 21.9539 15.554 22.1935 15.5498 22.4332C15.5472 22.577 15.5447 22.7208 15.5447 22.8646C15.5387 23.2061 15.3649 23.3919 15.0294 23.3979C14.616 23.4039 14.2026 23.4039 13.7891 23.3979C13.4236 23.3919 13.2559 23.1882 13.2499 22.8346C13.2499 22.6976 13.2484 22.559 13.2469 22.4197C13.2454 22.2789 13.2439 22.1374 13.2439 21.9958C13.2379 21.3786 13.2139 21.3547 12.6207 21.2588C11.8598 21.133 11.1108 20.9592 10.4158 20.6237C9.86453 20.3601 9.81061 20.2222 9.96639 19.647C10.0802 19.2216 10.2001 18.7962 10.3319 18.3708C10.4877 17.8795 10.6195 17.8196 11.0689 18.0532C11.8358 18.4547 12.6567 18.6764 13.5135 18.7842C14.0647 18.8561 14.604 18.7962 15.1193 18.5745C16.078 18.1551 16.2278 17.0466 15.4189 16.3815C15.1492 16.1539 14.8377 15.9861 14.5081 15.8423C14.2428 15.7248 13.9738 15.6162 13.705 15.5078C13.1242 15.2734 12.5443 15.0394 12.0036 14.7158C10.7214 13.9489 9.90648 12.8944 10.0023 11.3305C10.1102 9.56295 11.1108 8.46047 12.7286 7.87328C12.7399 7.86924 12.751 7.86527 12.762 7.86136C13.3997 7.63381 13.3998 7.63377 13.4057 6.94456C13.4057 6.86688 13.405 6.78855 13.4043 6.70999C13.403 6.55221 13.4016 6.39354 13.4057 6.23753C13.4176 5.71625 13.5075 5.62637 14.0288 5.6084C14.1366 5.6044 14.2445 5.60574 14.3523 5.60707C14.4063 5.60773 14.4602 5.6084 14.5141 5.6084C15.0704 5.60541 15.349 5.60391 15.4893 5.74247C15.6301 5.88152 15.6316 6.16163 15.6346 6.72286C15.6406 7.51377 15.6406 7.52377 15.6406 7.81378C15.6406 8.01364 15.6365 8.22485 15.6323 8.43626C15.6282 8.64767 15.624 8.85928 15.624 9.07071C15.628 9.37175 15.6022 9.63274 15.3836 9.86948C14.9742 10.2993 14.4249 10.3265 13.9296 10.2152C13.1886 10.0494 12.6924 9.58821 12.5725 8.85353C12.5425 8.66213 12.5245 8.46227 12.5185 8.26836C12.5125 8.08252 12.5065 7.89667 12.5065 7.71083C12.5065 7.46711 12.5005 7.46116 12.2368 7.55705C11.1393 7.97049 10.4158 8.7354 10.1992 9.88027C10.0494 10.7221 10.5777 11.3902 11.2418 11.7846C11.6073 12.0073 11.9908 12.1997 12.3862 12.3735C12.9866 12.6308 13.5931 12.8715 14.1842 13.1326C14.3878 13.2305 14.5903 13.3285 14.7909 13.4281L15.1198 12.8361Z" fill="url(#gasStation_ico_gradient)"/>
                    </svg>
                    <span class="ml-5">{totalPrice} $</span>
                </div>
            </div>
        </div>

        <div class="yk-btn-h-list w-100" style="position: absolute; left: 50%; bottom: -15px; transform: translateX(-50%); text-align: center;">
            <button class="yk-btn s-15 p-10-15 green" style="width: 150px;" on:click={() => buy(0)} disabled={liters <= 0}>Наличные</button>
            <button class="yk-btn s-15 p-10-15 purple" style="width: 150px;" on:click={() => buy(1)} disabled={liters <= 0}>Карта</button>
            <button class="yk-btn s-15 p-10-15" style="width: 150px;" on:click={buyGov}>GOV</button>
        </div>
    </div>

    <div class="yk-text w-6 s-13 text-center" style="color: #7083C7; text-shadow: 0px 0px 10px rgba(0, 0, 0, 0.3); margin-top: 40px; cursor: pointer;" on:click={close}>
        ЗАКРЫТЬ МЕНЮ <span style="color: #fff;">(ESC)</span>
    </div>
</div>
