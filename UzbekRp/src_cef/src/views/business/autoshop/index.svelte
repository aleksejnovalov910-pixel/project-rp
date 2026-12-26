
<script>
    import { executeClient } from 'api/rage'
    import { translateText } from 'lang'
    import { format } from 'api/formatter'
    import './css/main.sass';
    import './fonts/style.css';
    import './css/style.css';
    import authInfo from './authInfo';
    const authColors =[ 
        "#fff",	
	    "#000", 	
        "#e60000",
        "#ff7300",
        "#f0f000",
        "#00e600",
        "#00cdff",
        "#0000e6",
        "#be3ca5",
    ];
    let list = [];
    let select = 0;
    let selectTime = -1;
    let sordId = -1;
    let colorId = 0;

    let isDonateAutoroom = false;
    let hasOrganization = false;

    window.authShop = {
        data: (value, isDonate = false, hasOrg = false) => {
            let returnList = [];
            let modelInfo;
            isDonateAutoroom = isDonate;
            hasOrganization = !!hasOrg;
            JSON.parse(value).forEach(value => {
                modelInfo = authInfo [value.modelName] || false;
                
                returnList = [
                    ...returnList, {
                        ...value,
                        speed: (!modelInfo || (modelInfo && !modelInfo.maxSpeed)) ? value.speed : modelInfo.maxSpeed,
                        boost: (!modelInfo || (modelInfo && !modelInfo.acceleration)) ? value.boost : modelInfo.acceleration,
                        seat: (!modelInfo || (modelInfo && !modelInfo.seats)) ? value.seat : modelInfo.seats,
                        invslots: (value.invslots !== undefined) ? value.invslots : 25,
                        invweight: (value.invweight !== undefined) ? value.invweight : ((value.invslots !== undefined) ? value.invslots * 10 : 250),
                        desc: !modelInfo ? false : modelInfo.desc,
                    }
                ];
            });
            list = returnList;
            return;
        }
    }


    const sort = (value) => {
        if (sordId === value) return;
        let sortList = list;
        let sortSelect = -1;
        if (select !== -1 && list[select]) sortSelect = list[select].index;
        sordId = value;
        sortList.sort(( a, b ) =>  b[value] - a[value]);
        if (sortSelect !== -1) {
            sortList.forEach((value, index) => {
                if (sortSelect === value.index) {
                    select = index;
                }
            });
        }
        list = sortList;
    }


    const setItem = (index) => {
        if (!list[index]) return;
        else if (index === select) return;
        //else if (selectTime > new Date().getTime()) return;
        //selectTime = new Date().getTime() + 1000;
        select = index;
        executeClient ('auto', 'model', list[index].index);
    }

    const setColor = (index) => {
        if (index === colorId) return;
        colorId = index;
        executeClient ('auto', 'color', index);
    }

    const startTestDrive = (type) => {
        if (select === -1 || !list[select]) return;
        executeClient ('testDrive', type);
    }

    const HandleKeyDown = (event) => {
        const { keyCode } = event;
        if (keyCode !== 27) return;

        executeClient ('closeAuto');
    }

    // LMB drag in empty center → orbit camera around car
    let shopStartRotate = false;
    let shopMouseX = 0;
    const isAutoUiTarget = (target) => {
        if (!target || !target.closest) return false;
        return !!target.closest(
            '#autoshop .yk-shadow-block-right, #autoshop .yk-shadow-block-left, #autoshop .yk-btn, #autoshop .vehicleShop-color-block, #autoshop button, #autoshop input'
        );
    };
    const mouseDown = (event) => {
        if (event.button !== 0) return;
        if (isAutoUiTarget(event.target)) return;
        shopStartRotate = true;
        shopMouseX = event.clientX;
    };
    const mouseUp = () => { shopStartRotate = false; };
    const mouseMove = (event) => {
        if (!shopStartRotate) return;
        const delta = event.clientX - shopMouseX;
        shopMouseX = event.clientX;
        if (delta !== 0) executeClient('auto', 'rotate', delta);
    };
</script>

<svelte:window on:keyup={HandleKeyDown} on:mousedown={mouseDown} on:mouseup={mouseUp} on:mousemove={mouseMove} />
<div id="autoshop">
    <div class="yk-shadow-block-right" style="width: 297px;">
        <div style="position: relative; padding: 10px 0px; height: 100%;">
            <div class="yk-scroll hidden" style="height: calc(100% - 50px);">
                {#each list as value, index}
                <div class="yk-shadow-block-item" class:active={select === index} on:click={() => setItem (index)} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && setItem(index)}>
                    <div class="yk-text w-4 s-18" style="padding: 0px 20px;">{value.modelName}</div>
                </div>
                {/each}
            </div>
            <div style="position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%);">
                <svg width="26" height="25" viewBox="0 0 26 25">
                    <path fill-rule="evenodd" clip-rule="evenodd" d="M23.0003 8.10027C23.0003 8.38187 22.8914 8.66347 22.6747 8.87797L13.7858 17.6779C13.3514 18.108 12.6492 18.108 12.2147 17.6779L3.32583 8.87797C2.89139 8.44787 2.89139 7.75267 3.32583 7.32257C3.76028 6.89248 4.4625 6.89248 4.89694 7.32257L13.0003 15.3448L21.1036 7.32257C21.538 6.89248 22.2403 6.89248 22.6747 7.32257C22.8914 7.53707 23.0003 7.81867 23.0003 8.10027Z" fill="#3B4662"/>
                </svg>
            </div>
        </div>
    </div>
    {#if (select !== -1 && list[select])}
    <div class="yk-shadow-block-left" style="width: 297px;">
        <div class="yk-shadow-block-main-content-left">
            <div class="d-flex center-align" style="justify-content: space-between; flex-wrap: nowrap; gap: 6px;">
                <div class="d-flex" style="flex-shrink: 0; white-space: nowrap;">
                    <svg width="23" height="23" viewBox="0 0 23 23">
                        <path d="M22.0331 21.6462L19.5913 8.02264C19.493 7.47418 19.0158 7.07494 18.4585 7.07494H14.3975C15.1589 6.32494 15.6321 5.28304 15.6321 4.13234C15.6321 1.85374 13.7784 0 11.4998 0C9.22115 0 7.36734 1.85374 7.36734 4.13234C7.36734 5.28304 7.84053 6.32494 8.60196 7.07494H4.54089C3.98361 7.07494 3.5065 7.47418 3.40815 8.02264L0.966289 21.6462C0.906219 21.9816 0.997743 22.3263 1.21647 22.5876C1.43511 22.8489 1.75833 22.9999 2.09903 22.9999H20.9004C21.2411 22.9999 21.5643 22.8489 21.783 22.5876C22.0016 22.3263 22.0932 21.9816 22.0331 21.6462ZM11.4998 2.30154C12.5093 2.30154 13.3306 3.12281 13.3306 4.13234C13.3306 5.14187 12.5093 5.96322 11.4998 5.96322C10.4902 5.96322 9.66888 5.14187 9.66888 4.13234C9.66888 3.12281 10.4902 2.30154 11.4998 2.30154Z" fill="white"/>
                    </svg>
                    <div class="yk-text w-7 s-20 ml-5">{list[select].invslots || 25}</div>
                </div>
                <div class="d-flex" style="flex-shrink: 0; white-space: nowrap;">
                    <svg width="23" height="23" viewBox="0 0 23 23">
                        <path d="M8.16774 0.0646973H14.5218V6.41628H8.16774V0.0646973ZM8.16774 8.23244H14.5218V14.584H8.16774V8.23244ZM0 8.23244H6.35158V14.584H0V8.23244ZM0 0.0646973H6.35158V6.41628H0V0.0646973ZM0.00249017 16.5828H6.35158V22.936H0.00249017V16.5828ZM8.17023 16.5828H14.5218V22.936H8.17023V16.5828ZM16.6459 0.0646973H23V6.41628H16.6459V0.0646973ZM16.6459 8.23244H23V14.584H16.6459V8.23244ZM16.6459 16.5828H23V22.936H16.6459V16.5828Z" fill="white"/>
                    </svg>
                    <div class="yk-text w-7 s-20 ml-5">{list[select].seat || 2}</div>
                </div>
                <div class="d-flex" style="flex-shrink: 0; white-space: nowrap;">
                    <svg width="23" height="23" viewBox="0 0 19 23">
                        <path d="M17.2051 2.83604H17.0933V2.3395C17.0933 1.04946 16.0438 0 14.7538 0H11.1399C9.84988 0 8.80041 1.04946 8.80041 2.3395V2.83604H7.41087C7.18388 2.83604 6.96625 2.9262 6.80557 3.08665L2.16571 7.72662C2.00526 7.88719 1.9151 8.10482 1.9151 8.33192V21.7425C1.9151 22.4359 2.47921 23.0001 3.17272 23.0001H17.2053C17.8987 23.0001 18.4629 22.436 18.4629 21.7425V4.09355C18.4627 3.40015 17.8986 2.83604 17.2051 2.83604ZM10.5121 2.3395C10.5121 1.99348 10.7938 1.71183 11.1398 1.71183H14.7537C15.0997 1.71183 15.3814 1.99348 15.3814 2.3395V2.83604H10.5121V2.3395Z" fill="white"/>
                    </svg>
                    <div class="yk-text w-7 s-20 ml-5">{list[select].fuelTank || 60}&nbsp;L</div>
                </div>
                <div class="d-flex" style="flex-shrink: 0; white-space: nowrap;">
                    <svg width="23" height="23" viewBox="0 0 23 23">
                        <path d="M19.1418 4.75977C18.1011 5.48427 16.6693 5.23129 15.9448 4.19629C15.2145 3.15553 15.4676 1.72378 16.5083 0.993563C17.5491 0.263295 18.9808 0.516277 19.7111 1.55704C20.4356 2.59776 20.1825 4.02951 19.1418 4.75977Z" fill="white"/>
                        <path d="M18.4402 17.2027L20.7 6.32373H23L20.7058 17.542C20.2803 20.348 17.8653 22.4237 15.0247 22.4237H6.89999V20.1237H15.0305C16.7325 20.1237 18.1815 18.8817 18.4402 17.2027Z" fill="white"/>
                        <path d="M6.63522 15.5238H12.2472L13.4259 10.8088C11.6147 11.8323 9.65397 12.5855 7.50343 12.2118V9.76808C9.37791 10.1188 11.4594 9.45181 12.8969 8.33633L14.7886 6.86431C15.0474 6.66308 15.3521 6.51931 15.6684 6.42729C16.0306 6.32379 16.4216 6.29506 16.8069 6.35829L16.8356 6.36406C18.2443 6.61133 19.1874 7.95106 18.9401 9.35979L17.3818 16.1678C17.0713 17.795 15.6511 18.9737 13.9951 18.9737H6.11762L1.72464 22.4237L-0.000358217 20.6987L6.63522 15.5238Z" fill="white"/>
                    </svg>
                    <div class="yk-text w-7 s-20 ml-5">{list[select].invweight || ((list[select].invslots || 25) * 10)}&nbsp;кг</div>
                </div>
            </div>

            <div class="yk-text w-5 s-17 mt-20">КЛАСС: <span class="yk-text w-6 s-17">{list[select].className || 'Эконом'}</span></div>

            <div class="mt-20">
                <div class="yk-text w-6 s-17">СКОРОСТЬ:</div>
                <div class="yk-progress-block mt-5">
                    <div class="yk-progress-fill orange" style="width: {Math.min(Math.round((list[select].speed || 0) / 350 * 100), 100)}%"></div>
                    <div class="yk-progress-text">{Math.min(Math.round((list[select].speed || 0) / 350 * 100), 100)} из 100%</div>
                </div>
                <div class="yk-text w-6 s-17 mt-10">УСКОРЕНИЕ:</div>
                <div class="yk-progress-block mt-5">
                    <div class="yk-progress-fill orange" style="width: {Math.min(Math.round((list[select].boost || 0) / 1 * 100), 100)}%"></div>
                    <div class="yk-progress-text">{Math.min(Math.round((list[select].boost || 0) / 1 * 100), 100)} из 100%</div>
                </div>
                <div class="yk-text w-6 s-17 mt-10">УПРАВЛЕНИЕ:</div>
                <div class="yk-progress-block mt-5">
                    <div class="yk-progress-fill orange" style="width: {Math.min(Math.round((list[select].traction || 0) / 2.8 * 100), 100)}%"></div>
                    <div class="yk-progress-text">{Math.min(Math.round((list[select].traction || 0) / 2.8 * 100), 100)} из 100%</div>
                </div>
                <div class="yk-text w-6 s-17 mt-10">ТОРМОЖЕНИЕ:</div>
                <div class="yk-progress-block mt-5">
                    <div class="yk-progress-fill orange" style="width: {Math.min(Math.round((list[select].braking || 0) / 1.5 * 100), 100)}%"></div>
                    <div class="yk-progress-text">{Math.min(Math.round((list[select].braking || 0) / 1.5 * 100), 100)} из 100%</div>
                </div>
            </div>

            <div class="mt-20">
                <div class="d-flex center-align">
                    <svg width="80" height="80" viewBox="0 0 40 40">
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M31.7969 18.8281C29.2419 18.8281 27.1577 16.7731 27.1102 14.2292C26.3969 13.9339 25.6156 13.5309 24.7534 13.0861C22.6278 11.9896 19.9825 10.625 17.5781 10.625C16.9309 10.625 16.4062 10.1003 16.4062 9.45312C16.4062 8.80594 16.9309 8.28125 17.5781 8.28125C19.9825 8.28125 22.6278 6.91664 24.7534 5.82016C25.6156 5.37531 26.3969 4.97234 27.1102 4.67703C27.1568 2.13375 29.2324 0 31.7969 0C34.1918 0 36.1018 1.84469 36.432 4.05828C38.5699 4.96391 40 7.07289 40 9.45312C40 11.8337 38.5694 13.943 36.431 14.8484C36.0888 17.0984 34.141 18.8281 31.7969 18.8281ZM5.78125 4.6875C5.13352 4.6875 4.60938 5.21164 4.60938 5.85938V8.20312H11.7188V5.85938C11.7188 5.21164 11.1946 4.6875 10.5469 4.6875H5.78125ZM15.2344 40H1.09375C0.446016 40 0 39.4759 0 38.8281V19.9219C0 18.614 0.464609 17.3804 1.06227 16.4062H15.2659C15.8635 17.3804 16.4062 18.614 16.4062 19.9219V23.5156H8.125C7.47727 23.5156 6.95312 24.0398 6.95312 24.6875V31.7188C6.95312 32.3665 7.47727 32.8906 8.125 32.8906H16.4062V38.8281C16.4062 39.4759 15.8821 40 15.2344 40ZM2.26562 14.0625H14.0625V11.7188C14.0625 11.071 13.5384 10.5469 12.8906 10.5469H3.4375C2.78977 10.5469 2.26562 11.071 2.26562 11.7188V14.0625ZM16.4062 25.8594H9.29688V30.5469H16.4062V25.8594Z" fill="white"/>
                        <path d="M27.8987 25.1V26.953H30.4147V37H32.6247V25.1H27.8987Z" fill="white"/>
                    </svg>
                    <div class="ml-10">
                        {#each authColors as value, cIndex}
                        <div class="vehicleShop-color-block" on:click={() => setColor(cIndex)} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && setColor(cIndex)} style="background: {value}; {colorId === cIndex ? 'box-sizing: content-box; border: 0.5px solid #2db0ed;' : ''}"></div>
                        {/each}
                    </div>
                </div>
                <div class="d-flex center-align mt-10">
                    <svg width="80" height="80" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M31.7969 18.8281C29.2419 18.8281 27.1577 16.7731 27.1102 14.2292C26.3969 13.9339 25.6156 13.5309 24.7534 13.0861C22.6278 11.9896 19.9825 10.625 17.5781 10.625C16.9309 10.625 16.4062 10.1003 16.4062 9.45312C16.4062 8.80594 16.9309 8.28125 17.5781 8.28125C19.9825 8.28125 22.6278 6.91664 24.7534 5.82016C25.6156 5.37531 26.3969 4.97234 27.1102 4.67703C27.1568 2.13375 29.2324 0 31.7969 0C34.1918 0 36.1018 1.84469 36.432 4.05828C38.5699 4.96391 40 7.07289 40 9.45312C40 11.8337 38.5694 13.943 36.431 14.8484C36.0888 17.0984 34.141 18.8281 31.7969 18.8281ZM5.78125 4.6875C5.13352 4.6875 4.60938 5.21164 4.60938 5.85938V8.20312H11.7188V5.85938C11.7188 5.21164 11.1946 4.6875 10.5469 4.6875H5.78125ZM15.2344 40H1.09375C0.446016 40 0 39.4759 0 38.8281V19.9219C0 18.614 0.464609 17.3804 1.06227 16.4062H15.2659C15.8635 17.3804 16.4062 18.614 16.4062 19.9219V23.5156H8.125C7.47727 23.5156 6.95312 24.0398 6.95312 24.6875V31.7188C6.95312 32.3665 7.47727 32.8906 8.125 32.8906H16.4062V38.8281C16.4062 39.4759 15.8821 40 15.2344 40ZM2.26562 14.0625H14.0625V11.7188C14.0625 11.071 13.5384 10.5469 12.8906 10.5469H3.4375C2.78977 10.5469 2.26562 11.071 2.26562 11.7188V14.0625ZM16.4062 25.8594H9.29688V30.5469H16.4062V25.8594Z" fill="white"/>
                        <path d="M29.8097 35.13L32.9887 32.104C34.6377 30.557 34.9607 29.503 34.9607 28.347C34.9607 26.239 33.2947 24.93 30.7107 24.93C28.7557 24.93 27.1067 25.661 26.1887 26.902L27.7357 28.092C28.3987 27.242 29.3677 26.851 30.5237 26.851C31.9857 26.851 32.7337 27.48 32.7337 28.568C32.7337 29.231 32.5297 29.928 31.3737 31.033L26.6477 35.521V37H35.4197V35.13H29.8097Z" fill="white"/>
                    </svg>
                    <div class="ml-10">
                        {#each authColors as value, cIndex}
                        <div class="vehicleShop-color-block" style="background: {value}"></div>
                        {/each}
                    </div>
                </div>
            </div>

            <div class="text-center mt-10">
                <button on:click={() => startTestDrive(1)} class="yk-btn s-15 p-10-15 orange w-100">Тест драйв</button>
            </div>
        </div>

        <div style="position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); width: 90%;">
            <div class="yk-text w-7 s-38 text-center">{format("money", list[select].price)}{isDonateAutoroom === true ? 'Coins' : '$'}</div>
            <div class="d-flex center mt-10">
                <button on:click={() => executeClient('buyAuto', 1)} class="yk-btn s-15 p-10-15 green flex-1">Наличные</button>
                <button on:click={() => executeClient('buyAuto', 2)} class="yk-btn s-15 p-10-15 purple flex-1 ml-5">Карта</button>
            </div>
            {#if hasOrganization && !isDonateAutoroom}
            <div class="text-center mt-10">
                <button on:click={() => executeClient('buyAuto', 3)} class="yk-btn s-15 p-10-15 gray w-100">Купить для организации</button>
            </div>
            {/if}
            <div on:click={() => executeClient('closeAuto')} on:keydown={(e) => e.key === 'Enter' && executeClient('closeAuto')} role="button" tabindex="0" class="yk-text w-6 s-13 text-center mt-10" style="cursor: pointer;">ПОКИНУТЬ МАГАЗИН (ESC)</div>
        </div>
    </div>
    {/if}
</div>