<script>
    import { translateText } from 'lang'
    import './main.sass'

    export let viewData;

    if (!viewData)
        viewData = false;

    let isUpdateType = viewData;

    import { executeClient } from 'api/rage'

    const HandleKeyUp = (event) => {
        const { keyCode } = event;
        
        switch (keyCode) {
            case 9:
                UpdateType ();
                break;
            case 13:
                onEnter ();
                break;
            case 27: 
                onClose ();
                break;
        }
    }

    const UpdateType = () => {
        if (isUpdateType)
            return;
        viewData = !viewData;
        executeClient ("client.dropinfo.updateType", viewData);
    }
    const onEnter = () => {
        executeClient ("client.dropinfo.enter");
    }
    const onClose = () => {
        executeClient ("client.dropinfo.close");
    }
</script>

<svelte:window on:keyup={HandleKeyUp} />

<div class="box-dropinfo">
    <div class="box-KeyInfo" on:click={onEnter}>
        <div class="KeyInfo text">ENTER</div>
        <span>Поставить</span>
    </div>
    <div class="box-KeyInfo" on:click={onClose}>
        <div class="KeyInfo text">Esc</div>
        <span>Отменить</span>
    </div>
</div>