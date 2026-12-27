<script>
    import { fade, fly } from "svelte/transition";

    import { format } from "api/formatter";
    import { executeClient } from "api/rage";

    import "./style.scss";

    import EngineIcon from "./pictures/engine.svg";
    import BrakesIcon from "./pictures/brakes.svg";
    import TransmissionIcon from "./pictures/transmission.svg";
    import TurboIcon from "./pictures/turbo.svg";

    export let viewData;

    $: if (viewData != null && typeof(viewData) == "string") {
        vehicleInfo = JSON.parse(viewData);
        confirmed = false;
    }

    let confirmed = false,
        vehicleInfo = {
            Number: "XX666XX",
            Model: "comet2",
            Name: "Pfhister Comet II",
            Price: 100000,
            GovPrice: 50000,

            Owner: {
                Id: 1,
                Name: "Ilya_Merumond"
            },

            Capacity: 10,
            Mileage: 0,
            FuelType: "Regular",

            Components: {
                Engine: 1,
                Brakes: 1,
                Transmission: 1,
                Turbo: 0
            }
        };

    const onAction = (type) => {
        if (type == "buy" && !confirmed)
            return;

        executeClient("e-dev.vehicleMarket.place_action", type);
    }
</script>

<section transition:fade={{ duration: 200 }} class="vehicleMarket">
    <div transition:fly={{ y: 500, duration: 300, delay: 200 }} class="sell-container column-block vehicle">
        <button on:click={() => onAction("cancel")} class="close flex-block">
            <svg xmlns="http://www.w3.org/2000/svg" width="1.5853703703703703vh" height="1.5852777777777776vh" viewBox="0 0 17.122 17.121"> <g transform="translate(1.061 1.061)" stroke="#fff"> <path d="M0,0,15,15" fill="none" stroke-linecap="square" stroke-miterlimit="10" stroke-width="2"></path> <path d="M6.929,0l-15,15" transform="translate(8.071)" stroke-linecap="square" stroke-miterlimit="10" stroke-width="2"></path> </g> </svg>
        </button>
        <div class="seller-info full-width row-block align-center justify-start">
            <div class="seller-info__text-hint">Продавец:</div>
            <div class="seller-info__text-nickname">{ vehicleInfo.Owner.Name.replace("_", " ") }</div>
            <div class="seller-info__text-id">#{ vehicleInfo.Owner.Id }</div>
        </div>
        <div class="picture-viewbox justify-center full-width column-block vehicle">
            <div class="vehicle-name row-block">
                <div class="title-container">
                    <span class="vehicle-name__text">{ vehicleInfo.Name }</span>
                </div>
            </div>
            <div class="vehicle-data column-block align-end">
                <div class="vehicle-number align-center row-block">
                    <span class="vehicle-number__text">{ vehicleInfo.Number }</span>
                </div>
                <div class="capacity align-center">
                    <span class="capacity__text">{ vehicleInfo.Capacity }</span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="1.2962962962962963vh" height="1.2962962962962963vh" viewBox="0 0 14 14" class="capacity__icon"> <g id="вес" transform="translate(-1 -1)"> <rect width="14" height="14" rx="3" transform="translate(1 1)" fill="#fcfcfc" opacity="0.2"></rect> <path d="M5.309-1.808H3.835L2.4-4.244l-.439.691v1.745H.708V-8.033H1.959v2.828L3.713-8.033H5.169L3.181-5.1Zm2.6.112A2.342,2.342,0,0,1,6-2.583a3.576,3.576,0,0,1-.723-2.333A3.572,3.572,0,0,1,6-7.254a2.347,2.347,0,0,1,1.909-.882,2.034,2.034,0,0,1,1.274.4,2.588,2.588,0,0,1,.8,1.031l-1.017.476a1.135,1.135,0,0,0-1.055-.793,1.121,1.121,0,0,0-.975.56,2.8,2.8,0,0,0-.369,1.549,2.8,2.8,0,0,0,.369,1.549,1.121,1.121,0,0,0,.975.56,1.2,1.2,0,0,0,.943-.373v-.943H7.689v-1.1h2.352v2.539A2.671,2.671,0,0,1,7.913-1.7Z" transform="translate(2.625 12.916)" fill="#fcfcfc"></path> </g> </svg>
                </div>
            </div>
            <img src={  document.cloud + `inventoryItems/vehicle/${vehicleInfo.Model.toLowerCase()}.png` } class="full-width vehicle-picture full-height" alt="" />
            <div class="vehicle-meta">
                <div class="original-price column-block align-start justify-start">
                    <span class="original-price__text">Гос. цена:</span>
                    <span class="original-price__value">${ format("money", vehicleInfo.GovPrice) }</span>
                </div>
                <div class="fuel-type column-block align-center justify-start">
                    <span class="fuel-type__text">Тип топлива:</span>
                    <span class="fuel-type__value">{ vehicleInfo.FuelType }</span>
                </div>
                <div class="mileage column-block align-end justify-start">
                    <span class="mileage__text">Пробег:</span>
                    <span class="mileage__value">{ vehicleInfo.Mileage } км</span>
                </div>
            </div>
        </div>
        <div class="container full-width column-block vehicle">
            <div class="content column-block">
                <div class="column-block full-width tuning">
                    <div class="tuning__title">
                        Технический тюнинг:
                    </div>
                    <div class="tune-items row-block">
                        <div class="row-block align-center tune">
                            <img class="tune__picture" src="/src/views/eternal-dev/vehicleMarket/pictures/engine.svg" alt="" />
                            <div class="tune__level">{ vehicleInfo.Components.Engine + 1 }</div>
                        </div>
                        <div class="row-block align-center tune">
                            <img class="tune__picture" src="/src/views/eternal-dev/vehicleMarket/pictures/brakes.svg" alt="" />
                            <div class="tune__level">{ vehicleInfo.Components.Brakes + 1 }</div>
                        </div>
                        <div class="row-block align-center tune">
                            <img class="tune__picture" src="/src/views/eternal-dev/vehicleMarket/pictures/transmission.svg" alt="" />
                            <div class="tune__level">{ vehicleInfo.Components.Transmission + 1 }</div>
                        </div>
                        <div class="row-block align-center tune">
                            <img class="tune__picture" src="/src/views/eternal-dev/vehicleMarket/pictures/turbo.svg" alt="" />
                            <div class="tune__level">{ vehicleInfo.Components.Turbo + 1 }</div>
                        </div>
                    </div>
                </div>
                <div class="vehicle-price row-block align-center justify-between full-width">
                    <span class="vehicle-price__text">Стоимость транспорта:</span>
                    <span class="vehicle-price__value">${ format("money", vehicleInfo.Price) }</span>
                </div>
                <div class="confirm-action align-center row-block">
                    <div class="checkbox" class:confirmed={confirmed}>
                        <input on:click={() => confirmed = !confirmed} id="confirm" type="checkbox" class="checkbox__input" />
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13.398 10.113"><path d="M5.435,8.915l3.816,3.73,8.184-8" transform="translate(-4.736 -3.929)" fill="none" stroke-width="2"></path></svg>
                    </div>
                    <label for="confirm" class="confirm-action__text">Чтобы продолжить нажмите галочку</label>
                </div>
            </div>
            <div class="control-buttons full-width row-block align-center justify-between">
                <button on:click={() => onAction("buy")} class:disabled={!confirmed} class:active={confirmed} class="control-button buy full-width">
                    Купить
                </button>
                <button on:click={() => onAction("cancel")} class="control-button full-width">
                    Отменить
                </button>
            </div>
        </div>
    </div>
</section>
