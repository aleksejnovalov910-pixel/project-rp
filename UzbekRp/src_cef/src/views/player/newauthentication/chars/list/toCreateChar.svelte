<script>
    import { translateText } from 'lang'
    export let charid;
    import { executeClient } from 'api/rage'
    export let isSendCreator = false;
    import InputCustom from 'components/input/oneInput.svelte'
    import { selectIndex, selectType, settings } from './../store.js';
    import { gender, updateGender, updateIndex, FirstName, updateFirstName, LastName, updateLastName } from 'store/customization';
    import { validate } from 'api/validation';

    const onError = (text) => {
        isCreate = false;
        window.notificationAdd(4, 9, text, 3000);
    }

    window.events.addEvent("cef.customization.error", onError);

    import { onDestroy } from 'svelte'
    onDestroy(() => {
        window.events.removeEvent("cef.customization.error", onError);
    });

    
    let FirstNameLocal = "";
    $: if (FirstNameLocal) {
        updateFirstName (FirstNameLocal)
    }

    FirstName.subscribe(value => {
        FirstNameLocal = value;
    });

    let LastNameLocal = "";
    $: if (LastNameLocal) {
        updateLastName (LastNameLocal)
    }

    LastName.subscribe(value => {
        LastNameLocal = value;
    });

    const onSelectChar = () => {
        updateIndex (charid);
        selectIndex.set (charid);
        executeClient('client_character_startEdit', JSON.stringify({
            slot: charid,
            firstName: $FirstName || '',
            lastName: $LastName || '',
            defaultSex: true,
            defalutData: {},
            defaultHair: [-1, -1, -1],
            changeSex: true,
            changeParents: true,
            changeFace: true,
            changeHair: true,
            changeSkin: true,
            changeClothes: true,
        }));
    }

    let isCreate = false;

    const onCreate = () => {
        if (isCreate)  
            return;
        if (!isSendCreator) {
            let check;

            check = validate("name", $FirstName);
            if(!check.valid) {
                window.notificationAdd(4, 9, check.text, 3000);
                return;
            }

            check = validate("surname", $LastName);
            if(!check.valid) {
                window.notificationAdd(4, 9, check.text, 3000);
                return;
            }
        }
        isCreate = true;
        executeClient ('client.characters.customization.create', $selectIndex, $FirstName, $LastName, $gender);
    }

    const onKeyUp = (event) => {
        const { keyCode } = event;
        
        if(keyCode == 13) {
            onCreate ();
        }
    }
    
</script>

<svelte:window on:keyup={onKeyUp} />

{#if charid >= 0}
    <div class="blockpers" on:keypress={() => {}} on:click={onSelectChar} class:active={$selectIndex === charid}>
        <div class="persinfotop">
            <div class="left">
                <h1>Создать нового персонажа</h1>
            </div>
            <div class="right">
                <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M39.5832 47.9167H10.4165C6.979 47.9167 4.1665 45.1042 4.1665 41.6667V27.0834C4.1665 23.6459 6.979 20.8334 10.4165 20.8334H39.5832C43.0207 20.8334 45.8332 23.6459 45.8332 27.0834V41.6667C45.8332 45.125 43.0207 47.9167 39.5832 47.9167ZM10.4165 25C9.27067 25 8.33317 25.9375 8.33317 27.0834V41.6667C8.33317 42.8125 9.27067 43.75 10.4165 43.75H39.5832C40.729 43.75 41.6665 42.8125 41.6665 41.6667V27.0834C41.6665 25.9375 40.729 25 39.5832 25H10.4165Z" fill="white"></path>
                    <path d="M35.2091 25C36.355 25 37.2925 24.0625 37.2925 22.9167V14.5833C37.2925 11.4792 36.1466 8.5 34.0633 6.1875C31.98 3.875 29.1258 2.4375 26.0425 2.125C22.9591 1.8125 19.8758 2.66667 17.3758 4.5C14.8758 6.33334 13.1675 9.04167 12.5425 12.0833C12.3133 13.2083 13.0425 14.3125 14.1675 14.5417C15.2925 14.7708 16.3966 14.0417 16.6258 12.9167C17.0425 10.8958 18.1883 9.10417 19.855 7.85417C21.5216 6.625 23.5841 6.0625 25.6258 6.27084C27.6883 6.47917 29.5841 7.4375 30.98 8.97917C32.3758 10.5208 33.1258 12.5208 33.1258 14.5833V22.9167C33.1258 24.0833 34.0633 25 35.2091 25Z" fill="white"></path>
                </svg>  
            </div>
        </div>
        <div class="persinfobot">
            <div class="persbottom" on:keypress={() => {}} on:click={onSelectChar}>Создать нового персонажа</div>
        </div>
    </div>
{/if}
{#if false}
    <div class="blockpers" on:keypress={() => {}} on:click={onSelectChar} class:active={$selectIndex === charid}>
        <div class="persinfotop">
            <div class="left">
                <h1>Свободный Слот</h1>
            </div>
            <div class="right">
                <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M39.5832 47.9167H10.4165C6.979 47.9167 4.1665 45.1042 4.1665 41.6667V27.0834C4.1665 23.6459 6.979 20.8334 10.4165 20.8334H39.5832C43.0207 20.8334 45.8332 23.6459 45.8332 27.0834V41.6667C45.8332 45.125 43.0207 47.9167 39.5832 47.9167ZM10.4165 25C9.27067 25 8.33317 25.9375 8.33317 27.0834V41.6667C8.33317 42.8125 9.27067 43.75 10.4165 43.75H39.5832C40.729 43.75 41.6665 42.8125 41.6665 41.6667V27.0834C41.6665 25.9375 40.729 25 39.5832 25H10.4165Z" fill="white"></path>
                    <path d="M35.2091 25C36.355 25 37.2925 24.0625 37.2925 22.9167V14.5833C37.2925 11.4792 36.1466 8.5 34.0633 6.1875C31.98 3.875 29.1258 2.4375 26.0425 2.125C22.9591 1.8125 19.8758 2.66667 17.3758 4.5C14.8758 6.33334 13.1675 9.04167 12.5425 12.0833C12.3133 13.2083 13.0425 14.3125 14.1675 14.5417C15.2925 14.7708 16.3966 14.0417 16.6258 12.9167C17.0425 10.8958 18.1883 9.10417 19.855 7.85417C21.5216 6.625 23.5841 6.0625 25.6258 6.27084C27.6883 6.47917 29.5841 7.4375 30.98 8.97917C32.3758 10.5208 33.1258 12.5208 33.1258 14.5833V22.9167C33.1258 24.0833 34.0633 25 35.2091 25Z" fill="white"></path>
                </svg>  
            </div>
        </div>
        <div class="persinfobot">
            <div class="persbottom" on:keypress={() => {}} on:click={onSelectChar}>Создать персонажа</div>
        </div>
    </div>
{/if}

