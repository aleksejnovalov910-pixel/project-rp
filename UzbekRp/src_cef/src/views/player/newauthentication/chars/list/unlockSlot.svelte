<script>
    import { selectIndex, selectType, settings } from './../store.js';
    export let charid;
    import { executeClient } from 'api/rage'

    const onSelectSlot = () => {
        selectIndex.set (charid);
        selectType.set (settings.buy);
    }

    const onBuy = () => {
        executeClient('buyNewSlot', $selectIndex);
    }

</script>
{#if charid == 2 }
    <div class="blockpers" class:active={$selectIndex === charid} on:keypress={() => {}} on:click={onSelectSlot}>
        <div class="persinfotop">
            <div class="left">
                <h1>Заблокированый Слот</h1>
            </div>
            <div class="right">
                <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fill-rule="evenodd" clip-rule="evenodd" d="M10.417 25C9.2664 25 8.33366 25.9328 8.33366 27.0834V41.6667C8.33366 42.8173 9.2664 43.75 10.417 43.75H39.5837C40.7342 43.75 41.667 42.8173 41.667 41.6667V27.0834C41.667 25.9328 40.7342 25 39.5837 25H10.417ZM4.16699 27.0834C4.16699 23.6316 6.96521 20.8334 10.417 20.8334H39.5837C43.0354 20.8334 45.8337 23.6316 45.8337 27.0834V41.6667C45.8337 45.1185 43.0354 47.9167 39.5837 47.9167H10.417C6.96521 47.9167 4.16699 45.1185 4.16699 41.6667V27.0834Z" fill="white"></path>
                    <path fill-rule="evenodd" clip-rule="evenodd" d="M25 6.25004C22.7899 6.25004 20.6702 7.12801 19.1074 8.69082C17.5446 10.2536 16.6667 12.3732 16.6667 14.5834V22.9167C16.6667 24.0673 15.7339 25 14.5833 25C13.4327 25 12.5 24.0673 12.5 22.9167V14.5834C12.5 11.2682 13.817 8.08874 16.1612 5.74454C18.5054 3.40033 21.6848 2.08337 25 2.08337C28.3152 2.08337 31.4946 3.40033 33.8388 5.74454C36.183 8.08874 37.5 11.2682 37.5 14.5834V22.9167C37.5 24.0673 36.5673 25 35.4167 25C34.2661 25 33.3333 24.0673 33.3333 22.9167V14.5834C33.3333 12.3732 32.4554 10.2536 30.8926 8.69082C29.3298 7.12801 27.2101 6.25004 25 6.25004Z" fill="white"></path>
                </svg>   
            </div>
        </div>
        <div class="persinfobot">
            <div class="persbottom" on:keypress={() => {}} on:click={onBuy}>Разблокировать за 50000 Coins</div>
        </div>
    </div>
{/if}