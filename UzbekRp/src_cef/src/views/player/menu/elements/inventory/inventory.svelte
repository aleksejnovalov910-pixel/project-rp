<script>
    import { translateText } from 'lang'
    export let visible;
    import { charGender, charMoney } from 'store/chars'
    import { executeClient } from 'api/rage'
    import { ItemType, ItemId, itemsInfo } from 'json/itemsInfo.js'
    import { clothesData, ItemToWeaponHash, WeaponHashToItem, stageItem, clearSlot, defaulSelectItem, defaulHoverItem, maxSlots, tradeDisplaySlots, otherName, otherType, clothes, clothesId, clothesName, itemIdCaseToId } from './functions.js';
    import { format } from 'api/formatter'
    import wComponents from './wComponents.js';
    import wMaxHP from './wMaxHP.js';
    import rangeslider from 'components/rangeslider/index'
    import Slot from "./slot.svelte";
    import { onMount } from 'svelte';
    import { spring } from 'svelte/motion';
    import '../../fonts/newinv/style.css'
    import '../../fonts/montserrat/fonts.css'
    import { getPng } from './getPng.js'

    const TRADE_MONEY_MAX = 200000000;

    import inventoryWeapons from 'json/inventoryweapons.js'

    let inventoryCenter = false;
    window.inventoryState = window.inventoryState || {};
    window.inventoryState.setCenter = (value) => {
        inventoryCenter = !!value;
    };

    let
        fastSlots = [1, 2, 3, 4, 5],
        clickTime = 0,
        invOpacity = 1,
        invOldOpacity = -1,
        ItemStack = -1,
        StackValue = 1,
        tradeMoney = "",
        tradeTab = 0,
        useInventoryArea = false,
        mouseLeaveSelectedItem = false,
        mainInventoryArea = false,
        selectItem = defaulSelectItem,
        hoverItem = defaulHoverItem,
        infoItem = defaulHoverItem,
        isMoveBlock = false,
        moveBlock = {
            accessories: [null, null],
            inventory: [null, null],
            backpack: [null, null],
            other: [null, null],
            fastSlots: [null, null],
            trade: [null, null],
            with_trade: [null, null],
        },
        ItemsData = {
            accessories: Array(maxSlots.accessories).fill(clearSlot),
            inventory: Array(maxSlots.inventory).fill(clearSlot),
            backpack: Array(maxSlots.backpack).fill({ ...clearSlot, use: false }),
            other: Array(maxSlots.other).fill(clearSlot),
            fastSlots: Array(maxSlots.fastSlots).fill(clearSlot),
            trade: Array(maxSlots.trade).fill(clearSlot),
            with_trade: Array(maxSlots.with_trade).fill(clearSlot),
        },
        SlotToPrice = [],
        tradeInfo = {
            Active: false,
            
            YourStatus: false,		 	// Статус готовности обмена
            YourStatusChange: false, 	// Нажата кнопка "Обмен"
            YourMoney: 0,
    
            WithName: "Deluxe",			// Имя игрока, с которым вы обмениваетесь
            WithStatus: false,			// Статус готовности обмена игрока, с которым вы обмениваетесь
            WithStatusChange: false, 	// Нажата кнопка "Обмен"
            WithMoney: 0
        },
        PlayerInfo = {
            Sex: 0,
            Name: "",
            Backpack: false
        },
        OtherInfo = {
            Id: 0,
            Name: "",
        },
        OtherItemId = 0,
        OtherSqlId = 0,
        isArmyCar = false,
        isInVehicle = false;
    
    /* Functions */
    let coords = spring({ x: 0, y: 0 }, {
        stiffness: 1.0,
        damping: 1.0
    });
    
    const Close = () => {
        tradeInfo = {
            Active: false,
            
            YourStatus: false,		 	// Статус готовности обмена
            YourStatusChange: false, 	// Нажата кнопка "Обмен"
            YourMoney: "",
    
            WithName: "Deluxe",			// Имя игрока, с которым вы обмениваетесь
            WithStatus: false,			// Статус готовности обмена игрока, с которым вы обмениваетесь
            WithStatusChange: false, 	// Нажата кнопка "Обмен"
            WithMoney: ""
        }
        OtherInfo.Id = otherType.None;
        OtherInfo.Name = "";
        ItemsData.other = Array(maxSlots.other).fill(clearSlot);
        ItemsData.trade = Array(maxSlots.trade).fill(clearSlot);
        ItemsData.with_trade = Array(maxSlots.with_trade).fill(clearSlot);

        if (invOldOpacity != -1) {
            invOpacity = invOldOpacity;
            invOldOpacity = -1;
        }
        itemNoUse (1);
    }
    window.getItemToCount = (_ItemId) => {
        let count = 0;
        for (let arrayName in ItemsData) {
            if (arrayName !== "other" && arrayName !== "trade" && arrayName !== "with_trade" && arrayName !== "backpack") 
            {
                ItemsData[arrayName].forEach((i) => {
                    if (i.ItemId == _ItemId) {
                        count += Math.round (i.Count);
                    }
                })
            }
        }
        return count;
    }
    window.isItem = (_ItemsId) => {
        _ItemsId = JSON.parse (_ItemsId);
        let rItemId = [];
        for (let arrayName in ItemsData) {
            if (arrayName !== "other" && arrayName !== "trade" && arrayName !== "with_trade" && arrayName !== "backpack") 
            {
                ItemsData[arrayName].forEach((i) => {
                    if (_ItemsId.includes(i.ItemId)) {
                        rItemId.push(i.ItemId);
                    }
                })
            }
        }
        if (rItemId.length > 0) {
            executeClient ("client.inventory.GetItem", JSON.stringify(rItemId), true);
            return true;
        } else {
            executeClient ("client.inventory.GetItem", _ItemsId, false);
            return false;
        }
    }
    const Bool = (text) => {
        return String(text).toLowerCase() === "true";
    }

    //Выгрука

    const InitData = (json, use = true) => {
        let itemsArray = JSON.parse(json);
        for (let arrayName in itemsArray) {
            ItemsData[arrayName] = LoadData (maxSlots [arrayName], itemsArray [arrayName], use);
        }
    }
    
    let maxSlotBackpack = 0;
	const InitMyData = (maxSlot, json, use = true) => {
        maxSlotBackpack = maxSlot;
		ItemsData["backpack"] = LoadData (maxSlot, JSON.parse(json), use);
    }

    const UpdateSpecialVars = (isInVehicle_info = false) => {
        isInVehicle = isInVehicle_info;
    }
    
    const LoadData = (maxSlot, json, use = true) => {
        let returnArray = [];
        let indexItem;
        let itemsIndex = 0;
        let itemsArray = json;
        
        Array(maxSlot).fill(0).forEach((item, index) => {
            if (itemsArray && itemsArray.length && itemsArray[itemsIndex]) {
                item = itemsArray[itemsIndex];
                indexItem = item.Index;
            } else {
                indexItem = -1;
            }

            if (indexItem === index) {
                itemsIndex++;
                returnArray = [ ...returnArray, {
                    ...clearSlot,
                    ...item,
                    use: use,
                }];
            } else {
                returnArray = [ ...returnArray, {
                    ...clearSlot,
                    use: use,
                }];
            }
        });
        
        return returnArray;
    }

    const InitSlotToPrice = (json = "[]") => {
        SlotToPrice = JSON.parse(json);
    }
    
    const InitOtherData = (otherId, otherName, json, maxSlot = 20, selectItemId = 0, isArmyCar_info = false, _isMyTent = false, _SlotToPrice = "[]") => {
        if (otherId == otherType.None) {
            if (OtherInfo.Id == otherType.None) return;
            closeOther ();
            return;
        }
        OtherInfo.Id = otherId;
        OtherInfo.Name = otherName;
        OtherInfo.IsMyTent = _isMyTent;
        if (selectItemId != 0 && selectItemId.split("_").length) {
            OtherItemId = selectItemId.split("_")[0];
            OtherSqlId = selectItemId.split("_")[1];
        }
    
        let returnArray = [];
        let indexItem;
        let itemsIndex = 0;
        let itemsArray = JSON.parse(json);

        SlotToPrice = JSON.parse(_SlotToPrice);

        /*if (OtherInfo.Id === otherType.Storage) {
            itemsArray.forEach(item => {
                returnArray = [ ...returnArray, {
                    ...clearSlot,
                    ...item,
                }];
            });
        } else {*/
            Array(maxSlot).fill(0).forEach((item, index) => {            
                if (itemsArray && itemsArray.length && itemsArray[itemsIndex]) {
                    item = itemsArray[itemsIndex];
                    indexItem = item.Index;
                } else {
                    indexItem = -1;
                }

                if (indexItem === index) {
                    itemsIndex++;
                    returnArray = [ ...returnArray, {
                        ...clearSlot,
                        ...item,
                    }];
                } else {
                    returnArray = [ ...returnArray, {
                        ...clearSlot
                    }];
                }
            });
        //}

        ItemsData.other = returnArray;
        isArmyCar = isArmyCar_info;
    }

    const InitTradeData = (Name) => {
        tradeInfo.Active = true;

        tradeInfo.YourStatus = false;
        tradeInfo.YourStatusChange = false;
        ItemsData.trade = Array(maxSlots ["trade"]).fill(clearSlot);
        tradeInfo.YourMoney = "";

        tradeInfo.WithStatus = false;
        tradeInfo.WithStatusChange = false;
        tradeInfo.WithName = Name;
        tradeInfo.WithMoney = "";
        
        ItemsData.with_trade = Array(maxSlots ["with_trade"]).fill(clearSlot);
    }
    
    const UpdateSlot = (inventoryType, inventoryIndex, json, isInfo) => {
        const item = JSON.parse(json);

        window.events.callEvent ("cef.events.UpdateSlot", json);
        
        const oldItem = ItemsData[inventoryType][inventoryIndex];

        ItemsData[inventoryType][inventoryIndex] = {
            ...oldItem,
            ...item
        }
        let hoverIndex = -1,
            hoverArrayName = -1;
            
        if (hoverItem !== defaulHoverItem) {
            hoverIndex = hoverItem.index;
            hoverArrayName = hoverItem.arrayName;
        }
        //hoverItem = defaulHoverItem;
        if (hoverIndex === -1 && hoverArrayName === -1) infoItem = defaulHoverItem;
        else {            
            const _Item = getItemToIndex (hoverIndex, hoverArrayName);
            if (_Item.ItemId != 0) {
                infoItem = {
                    ..._Item,
                    index: hoverIndex,
                    arrayName: hoverArrayName
                };
            } else infoItem = defaulHoverItem;
        }

        
        /*if (res.name === "weapons" && temsArray["fastSlots"][res.index].active) {
            dataUser.updateCharName ("weapon", {
                icon: window.getItem (temsArray["fastSlots"][res.index].ItemId).icon,
                ammo: ItemsData.basic["fastSlots"][res.index].item_amount
            });
        }*/
    }

    window.getItem = (item) => {
        if (itemsInfo [item]) {
            return itemsInfo [item];
        }
        return {
            Name: "",
            icon: "",
            Type: "",
            Text: "",
            functionType: 0,
        }
    }

    const FastSlots = (json) => {
        fastSlots = JSON.parse(json);
    }
    onMount(() => {

        // Инициализация инвентаря игрока
        window.events.addEvent("cef.inventory.InitData", InitData);

        window.events.addEvent("cef.inventory.InitMyData", InitMyData);

        window.events.addEvent("cef.inventory.UpdateSpecialVars", UpdateSpecialVars);
        
        // Инициализация инвентаря при взаимодействии с чем то
        window.events.addEvent("cef.inventory.InitOtherData", InitOtherData);
        
        // Инициализация инвентаря при трейде
        window.events.addEvent("cef.inventory.InitTradeData", InitTradeData);

        // Обновление слота в любом ивентаре
        window.events.addEvent("cef.inventory.UpdateSlot", UpdateSlot);

        // Инициализация инвентаря игрока
        window.events.addEvent("cef.inventory.TradeUpdate", TradeUpdate);
        
        // Инициализация инвентаря игрока
        window.events.addEvent("cef.inventory.tradeMoney", handleInputChange);
        
        // Обновление информации о бучтрых слотах
        window.events.addEvent("cef.inventory.fastSlots", FastSlots);

        // Закрытие инвентаря
        window.events.addEvent("cef.inventory.Close", Close);

        window.events.addEvent("cef.inventory.SlotToPrice", InitSlotToPrice);
    });

    import { onDestroy } from 'svelte'
    onDestroy(() => {
        // Инициализация инвентаря игрока
        window.events.removeEvent("cef.inventory.InitData", InitData);
        
        window.events.removeEvent("cef.inventory.InitMyData", InitMyData);

        window.events.removeEvent("cef.inventory.UpdateSpecialVars", UpdateSpecialVars);
        
        // Инициализация инвентаря при взаимодействии с чем то
        window.events.removeEvent("cef.inventory.InitOtherData", InitOtherData);
        
        // Инициализация инвентаря при трейде
        window.events.removeEvent("cef.inventory.InitTradeData", InitTradeData);

        // Обновление слота в любом ивентаре
        window.events.removeEvent("cef.inventory.UpdateSlot", UpdateSlot);

        // Обновление информации о items
        window.events.removeEvent("cef.inventory.Init", Init);

        // Инициализация инвентаря игрока
        window.events.removeEvent("cef.inventory.TradeUpdate", TradeUpdate);
        
        // Инициализация инвентаря игрока
        window.events.removeEvent("cef.inventory.tradeMoney", handleInputChange);
        
        // Обновление информации о бучтрых слотах
        window.events.removeEvent("cef.inventory.fastSlots", FastSlots);

        // Закрытие инвентаря
        window.events.removeEvent("cef.inventory.Close", Close);

        window.events.removeEvent("cef.inventory.SlotToPrice", InitSlotToPrice);
    });
    
    const onKeyDown = (event) => {
        if (!visible) return;
        if (event.which === 17 && invOldOpacity === -1) {
            invOldOpacity = invOpacity;
            invOpacity = 0;
        }
    }

    const onKeyUp = (event) => {  
        if (!visible) return;
        if (event.which === 17 && invOldOpacity != -1) {
            invOpacity = invOldOpacity;
            invOldOpacity = -1;
        }
    }
    // Слот
	const handleSlotMouseEnter = (event, index, arrayName) => {
        if (selectItem.use === stageItem.move && hoverItem === defaulHoverItem) {            
            hoverItem = {
                index: index,
                arrayName: arrayName
            }
        }
        
        if (selectItem.use !== stageItem.useItem && selectItem.use !== stageItem.move && getItemToIndex (index, arrayName).ItemId) {
            const target = event.target.getBoundingClientRect();
            coords.set({ x: (target.x + target.width/2), y: target.y });
            infoItem = {
                ...getItemToIndex(index, arrayName),
                index: index,
                arrayName: arrayName
            };
        }
    }
	
	// Когда выходим из зоны ячейки
	const handleSlotMouseLeave = (e) => {
		if (hoverItem !== defaulHoverItem) hoverItem = defaulHoverItem;
        if (infoItem !== defaulHoverItem) infoItem = defaulHoverItem;
        
        if (mouseLeaveSelectedItem === false) mouseLeaveSelectedItem = true;
        
    }
    //

    const closeOther = () => {
        OtherInfo.Id = otherType.None;
        OtherItemId = 0;
        OtherSqlId = 0;
        OtherInfo.Name = "";
        ItemsData.other = Array(maxSlots.other).fill(clearSlot);
        executeClient ("client.inventory.OtherClose");
    }

    const handleSlotMouseUp = () => {
        if (selectItem.use === stageItem.info && clickTime >= new Date().getTime()) {
            const index = selectItem.index;
            const arrayName = selectItem.arrayName;
            const _sItem = getItemToIndex (index, arrayName);
            const _sInfoItem = window.getItem (_sItem.ItemId);

            if (selectItem.arrayName === "other" || selectItem.arrayName === "backpack") {
                let MaxStakcItems = 0;
                if ((MaxStakcItems = getMaxStakcItems (_sItem, _sInfoItem)) == -1) {
                    itemNoUse (2);
                    return;
                }
                if (MaxStakcItems > 0) executeClient ("client.gamemenu.inventory.stack", arrayName, index, 2, MaxStakcItems);
                else executeClient ("client.gamemenu.inventory.stack", arrayName, index, 2, _sItem.Count);
            } else if (_sInfoItem.functionType === ItemType.Cases && itemIdCaseToId [Number (_sItem.ItemId)] !== undefined) {
                window.router.setPopUp("PopupRoulette", itemIdCaseToId [Number (_sItem.ItemId)]);
            } else if (OtherSqlId && Number (OtherSqlId) === Number (_sItem.SqlId)) {
                closeOther ();
                executeClient ("client.gamemenu.inventory.use", arrayName, index);                
            } else executeClient ("client.gamemenu.inventory.use", arrayName, index);
            itemNoUse (3);
        }
        else if (selectItem.use === stageItem.get || selectItem.use === stageItem.info) {
            //if (getItemsUse (selectItem) !== false && (arrayName === "accessories" || arrayName === "inventory" || arrayName === "backpack" || arrayName === "other" || arrayName === "other")) {
                const index = selectItem.index;

                const arrayName = selectItem.arrayName;

                if (updateItem(index, arrayName, "hover")) {
                    selectItem = {
                        ...getItemToIndex(index, arrayName),
                        use: stageItem.info,
                        index: index,
                        arrayName: arrayName
                    }
                } else selectItem = defaulSelectItem;
            //} else itemNoUse (4);
        }
    }

    const setAccessories = () => {
        if (selectItem === defaulSelectItem) return;
        else if (hoverItem === defaulHoverItem && selectItem.use === stageItem.move && selectItem.arrayName !== "accessories") {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;
            const _sItem = getItemToIndex (selectIndex, selectArrayName);
            const _sInfoItem = window.getItem (_sItem.ItemId);
            if (selectArrayName !== "inventory") {
                itemNoUse (5);
                window.notificationAdd(4, 9, translateText('player1', 'Сначала переложите предмет в собственный инвентарь!'), 3000);
                return;
            }
            
            let hoverIndex = setClothes (_sItem.ItemId);

            if (hoverIndex == -2) return itemNoUse (6);

            hoverIndex = hoverIndex.slotId;
            const hoverArrayName = "accessories";

            const _hItem = getItemToIndex (hoverIndex, hoverArrayName);

            const _hInfoItem = window.getItem (_hItem.ItemId);

            if (isMove (hoverIndex, hoverArrayName, _sItem, _sInfoItem) == -2) {
                itemNoUse (7);
                return;
            }

            executeClient ("client.gamemenu.inventory.move", selectArrayName, selectIndex, hoverArrayName, hoverIndex);

            //{"Name":"Маска","Description":"","Icon":"item-pizza","Type":"Одежда","Model":3887136870,"Stack":1,"functionType":1}
            if (_hItem.ItemId === _sItem.ItemId && Number (_hInfoItem.Stack) > 1) {
                const amount = (_hItem.Count === undefined || _hItem.Count < 2 || !isNumber(_hItem.Count)) ? 1 : _hItem.Count;

                if (Number (_hInfoItem.Stack) >= (amount + _sItem.Count)) {
                    _sItem.Count += amount;
                    setItem (hoverIndex, hoverArrayName, _sItem);
                    setItem (selectIndex, selectArrayName, clearSlot);

                } else {
                    _hItem.Count = (amount + _sItem.Count) - _hInfoItem.Stack;
                    _sItem.Count = _hInfoItem.Stack;
                    setItem (hoverIndex, hoverArrayName, _sItem);
                    setItem (selectIndex, selectArrayName, _hItem);
                }
            } else {
                setItem (hoverIndex, hoverArrayName, _sItem);
                setItem (selectIndex, selectArrayName, _hItem);
            }
            itemNoUse (8);
        }
    }
    
    const UpdateClothes = (event, componentId, drawableId, textureId) => {
        
        executeClient (event, componentId, drawableId, textureId);
    }

    const handleMouseDown = (event, index, arrayName) => {
        if (event.which == 1) {
            
            const item = getItemToIndex(index, arrayName);

            if (((selectItem.use === stageItem.info && (selectItem.index !== index || selectItem.arrayName !== arrayName)) ||
                selectItem.use !== stageItem.info) && item.ItemId != 0 && item.use) {

                if (arrayName === "other" && OtherInfo.Id === otherType.Nearby) {
                    if (OtherInfo.Id === otherType.Nearby && item.remoteId) 
                        return executeClient ("client.gamemenu.inventory.nearby", item.remoteId);
                } else if (arrayName === "other" && OtherInfo.Id === otherType.Tent) {

                    let _infoItem = window.getItem (item.ItemId);

                    const _selectItem = {
                        ...item,
                        use: stageItem.useItem,
                        index: index,
                        arrayName: arrayName,
                        tent: true,
                        info: _infoItem
                    }

                    unHoverAll ();
                    updateItem(index, arrayName, "hover", true);
                    infoItem = defaulHoverItem;
                    
                    coords.set({ x: event.clientX, y: event.clientY });

                    clickTime = new Date().getTime() + 200;
                    
                    StackValue = 1;

                    selectItem = _selectItem;
                    if (item.Count > 1) {
                        rangeslidercreate (item.Count);
                    }

                    return;
                }
                if (OtherSqlId && Number (OtherSqlId) === Number (getItemToIndex(index, arrayName).SqlId)) {
                    closeOther ();
                }

                itemNoUse (9);

                const target = event.target.getBoundingClientRect();

                const offsetInElementX = (target.width - (target.right - event.clientX));
                const offsetInElementY = (target.height - (target.bottom - event.clientY));

                coords.set({ x: event.clientX, y: event.clientY });

                clickTime = new Date().getTime() + 1000;
                selectItem = {
                    ...getItemToIndex(index, arrayName),
                    use: stageItem.get,
                    width: target.width,
                    height: target.height,
                    offsetInElementX: offsetInElementX,
                    offsetInElementY: offsetInElementY,
                    clientX: event.clientX,
                    clientY: event.clientY,
                    index: index,
                    arrayName: arrayName
                }

                mouseLeaveSelectedItem = false;

            }
        } else if (event.which == 3 && (arrayName !== "other" || (arrayName === "other" && OtherInfo.Id !== otherType.Nearby && OtherInfo.Id !== otherType.Tent)) && ItemsData[arrayName][index].ItemId != 0 && getItemToIndex(index, arrayName).use) {
            const item = getItemToIndex(index, arrayName);
            const itemInfo = window.getItem(item.ItemId);

            if (arrayName === "inventory" && (itemInfo.functionType === ItemType.Weapons || itemInfo.functionType === ItemType.MeleeWeapons)) {
                let freeFastSlot = -1;
                for (let i = 0; i < 3; i++) {
                    if (!ItemsData.fastSlots[i] || ItemsData.fastSlots[i].ItemId === 0) {
                        freeFastSlot = i;
                        break;
                    }
                }
                if (freeFastSlot >= 0) {
                    executeClient("client.gamemenu.inventory.move", "inventory", index, "fastSlots", freeFastSlot);
                    itemNoUse(9);
                } else {
                    window.notificationAdd(4, 9, translateText('player1', 'Нет свободного быстрого слота'), 3000);
                }
                return;
            }

            const _selectItem = {
                ...item,
                use: stageItem.useItem,
                index: index,
                arrayName: arrayName
            }
            if (getItemsUse (selectItem) === false && OtherInfo.Id <= otherType.None && item.Count <= 0 && getDropItem (arrayName, item.ItemId) === false) return;

            unHoverAll ();
            updateItem(index, arrayName, "hover", true);
            infoItem = defaulHoverItem;
            
            coords.set({ x: event.clientX, y: event.clientY });

            selectItem = _selectItem;
        }
    }

    const handleInputChange = (name, value) => {
        value = Math.round(value.replace(/\D+/g, ""));
        if (value < 0) value = 0;
        else if (value > TRADE_MONEY_MAX) value = TRADE_MONEY_MAX;
        tradeInfo[name] = value;
        
        if (name === "YourMoney") executeClient ("client.gamemenu.inventory.tradeMoney", value);
    }

    const onBlur = () => {
        if (tradeInfo.YourMoney < 0) {
            window.notificationAdd(4, 9, translateText('player1', 'Сумма не может быть меньше 0.'), 3000);
            tradeInfo.YourMoney = 0;
            //return;
        } else if (tradeInfo.YourMoney > TRADE_MONEY_MAX) {
            window.notificationAdd(4, 9, `Сумма не может быть больше $${TRADE_MONEY_MAX.toLocaleString('ru-RU')}.`, 3000);
            tradeInfo.YourMoney = TRADE_MONEY_MAX;
            //return;
        } else if (Number($charMoney) < tradeInfo.YourMoney) {
			tradeInfo.YourMoney = Number($charMoney);
            window.notificationAdd(4, 9, `${translateText('player1', 'Сумма не может быть больше')} ${format("money", tradeInfo.YourMoney)}.`, 3000);
            //return;
        }
        executeClient ("client.gamemenu.inventory.tradeMoney", Math.round(tradeInfo.YourMoney));
    }

    $: dlReceiveItems = (ItemsData && ItemsData.with_trade ? ItemsData.with_trade : [])
        .filter (i => i && i.ItemId && i.ItemId !== 0)
        .map (i => {
            const info = window.getItem (i.ItemId);
            const nm = (info && info.Name) ? info.Name : ("#" + i.ItemId);
            return (i.Count > 1) ? `${nm} (x${Math.round (i.Count)})` : nm;
        });

    $: dlInvCount = (ItemsData && ItemsData.inventory ? ItemsData.inventory.slice(0, tradeDisplaySlots) : [])
        .filter (i => i && i.ItemId && i.ItemId !== 0).length;

    $: if (typeof document !== 'undefined') {
        const menu = document.getElementById('box-menu');
        if (menu) menu.classList.toggle('inventory-trade-open', tradeInfo.Active);
    }
    
    //Глобальные
    const handleGlobalMouseMove = (event) => {
        if (!visible) return;
        else if (isMoveBlock) {
            moveBlock[isMoveBlock] = [
                event.clientY - selectItem.offsetInElementY,
                event.clientX - selectItem.offsetInElementX
            ]
            
            if (moveBlock[isMoveBlock][0] + selectItem.height > window.innerHeight) moveBlock[isMoveBlock][0] = window.innerHeight - selectItem.height;
            else if (moveBlock[isMoveBlock][0] < 0) moveBlock[isMoveBlock][0] = 0;

            if (moveBlock[isMoveBlock][1] + selectItem.width > window.innerWidth) moveBlock[isMoveBlock][1] = window.innerWidth - selectItem.width;
            else if (moveBlock[isMoveBlock][1] < 0) moveBlock[isMoveBlock][1] = 0;
        }
        else if (infoItem !== defaulHoverItem) {
            boxInfoLeft = fixOutToCenter ($coords.x, boxItemInfo);
            boxInfoTop = fixOutToTop ($coords.y, boxItemInfo);
        }
        else if ((selectItem.use === stageItem.move && infoItem === defaulHoverItem) || (selectItem.use !== stageItem.useItem && selectItem.use !== stageItem.get && infoItem === defaulHoverItem)) {
            let clientX = event.clientX;
            let clientY = event.clientY;
            
            if (clientY + selectItem.height > window.innerHeight) clientY = window.innerHeight - selectItem.height;
            else if (clientY < 0) clientY = 0;

            if (clientX + selectItem.width > window.innerWidth) clientX = window.innerWidth - selectItem.width;
            else if (clientX < 0) clientX = 0;
            
            coords.set({ x: clientX, y: clientY });

        } else if (selectItem.use === stageItem.get && (selectItem.clientX !== event.clientX || selectItem.clientY !== event.clientY)) {
            unHoverAll ();
            selectItem = {
                ...selectItem,
                use: stageItem.move,
            }
            let clientX = event.clientX;
            let clientY = event.clientY;
            
            if (clientY + selectItem.height > window.innerHeight) clientY = window.innerHeight - selectItem.height;
            else if (clientY < 0) clientY = 0;

            if (clientX + selectItem.width > window.innerWidth) clientX = window.innerWidth - selectItem.width;
            else if (clientX < 0) clientX = 0;

            coords.set({ x: clientX, y: clientY });            
        }
    }

    const onUseItem = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;

            const Item = getItemToIndex(selectIndex, selectArrayName);
            const InfoItem = window.getItem (Item.ItemId);

            if (InfoItem.functionType === ItemType.Cases && itemIdCaseToId [Number (Item.ItemId)] !== undefined) {
                window.router.setPopUp("PopupRoulette", itemIdCaseToId [Number (Item.ItemId)] );
            } else if (OtherSqlId && Number (OtherSqlId) === Number (Item.SqlId)) {
                closeOther ();
            } else {
                executeClient ("client.gamemenu.inventory.use", selectArrayName, selectIndex);
            }
            itemNoUse (10);
        }
    }

    const onDropItem = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;
            const _sItem = getItemToIndex(selectIndex, selectArrayName);

            if (isStackableItem(_sItem) && withInvPopups((popups) => {
                popups.openDrop(getPopupSlot(_sItem, selectArrayName), (slot, value) => {
                    itemNoUse(11);
                    dropInventoryItem(selectArrayName, selectIndex, value, _sItem.Count);
                });
            })) {
                return;
            }

            if (selectItem.Count > 1) {
                ItemStack = 1;
                rangeslidercreate (selectItem.Count);
            } else {
                itemNoUse (11);
                executeClient ("client.gamemenu.inventory.drop", selectArrayName, selectIndex);
            }
        }
    }

    const onTransfer = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;
            const _sItem = getItemToIndex(selectIndex, selectArrayName);
            const _sInfoItem = window.getItem(_sItem.ItemId);

            if (selectItem.Count > 1 && isStackableItem(_sItem) && withInvPopups((popups) => {
                popups.openTransfer(getPopupSlot(_sItem, selectArrayName), (slot, value) => {
                    if (selectItem.arrayName !== "other" && isMove(selectIndex, "other", _sItem, _sInfoItem) == -2) {
                        itemNoUse(12);
                        return;
                    }
                    let MaxStakcItems = 0;
                    if ((selectItem.arrayName === "other" || selectItem.arrayName === "backpack") && (MaxStakcItems = getMaxStakcItems(_sItem, _sInfoItem)) == -1) {
                        itemNoUse(13);
                        return;
                    }
                    const transferCount = MaxStakcItems > 0 ? MaxStakcItems : value;
                    executeClient("client.gamemenu.inventory.stack", selectArrayName, selectIndex, 2, transferCount);
                    itemNoUse(14);
                });
            })) {
                return;
            }

            if (selectItem.Count > 1) {
                ItemStack = 2;
                rangeslidercreate (selectItem.Count);
            } else {            
                const _sItem = getItemToIndex (selectIndex, selectArrayName);
                const _sInfoItem = window.getItem (_sItem.ItemId);
                if (selectItem.arrayName !== "other" && isMove (selectIndex, "other", _sItem, _sInfoItem) == -2) {
                    itemNoUse (12);
                    return;
                } else if ((selectItem.arrayName === "other" || selectItem.arrayName === "backpack") && getMaxStakcItems (_sItem, _sInfoItem) != 0) {
                    itemNoUse (13);
                    return;
                }
                executeClient ("client.gamemenu.inventory.stack", selectArrayName, selectIndex, 2, 1);
                itemNoUse (14);
            }
        }
    }

    const handleInputStackChange = (value) => {
        value = Math.round(value.replace(/\D+/g, ""));
        if (value < 0) value = 0;
        else if (ItemStack === 0 && value > selectItem.Count - 1) value = selectItem.Count - 1;
        else if (ItemStack !== 0 && value > selectItem.Count) value = selectItem.Count;
        StackValue = value;
    }
    
    const onBlurStack = () => {
        if (StackValue < 1) StackValue = 1;
        else if (StackValue > selectItem.Count - 1) StackValue = selectItem.Count - 1;
    }

    const onStack = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;
            if (ItemStack == 2) {
                const _sItem = getItemToIndex (selectIndex, selectArrayName);
                const _sInfoItem = window.getItem (_sItem.ItemId);
                if (selectItem.arrayName !== "other" && isMove (selectIndex, "other", _sItem, _sInfoItem) == -2) {
                    itemNoUse (15);
                    return;
                }
                let MaxStakcItems = 0;
                if ((selectItem.arrayName === "other" || selectItem.arrayName === "backpack") && (MaxStakcItems = getMaxStakcItems (_sItem, _sInfoItem)) == -1) {
                    itemNoUse (16);
                    return;
                }
                if (MaxStakcItems > 0) StackValue = MaxStakcItems;
            }
            executeClient ("client.gamemenu.inventory.stack", selectArrayName, selectIndex, ItemStack, StackValue);
            itemNoUse (17);
        }
    }

    const onBuy = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;
            executeClient ("client.gamemenu.inventory.buy", selectArrayName, selectIndex, StackValue);
            itemNoUse (17);
        }
    }
    
    const setClothes = (ItemId) => {
        if (ItemId === 12 || ItemId === 15) {
            return clothes["Bags"];
        } else if (ItemId === -15) {
            return clothes["Watches"];
        }
        let returnSlotId = -2;
        clothesId.forEach((item) => {
            if (clothes[item].itemId === ItemId) returnSlotId = clothes[item];
        });
        return returnSlotId;
    }
 
    const isMove = (index, arrayName, item, itemInfo) => {
        const OtherInfoId = OtherInfo.Id;
        let dataParse;
        if (item.ItemId != 0 && item.Data.split("_").length) dataParse = item.Data.split("_");

        if (arrayName === "accessories" && index === 8 && (getItemToIndex (8, "accessories").ItemId === 12 || getItemToIndex (8, "accessories").ItemId === 15))
        {
            window.notificationAdd(4, 9, translateText('player1', 'Это действие недоступно'), 3000);
            return -2;
        }
        else if (arrayName === "accessories" && item.ItemId != 0 && item.ItemId != -9 && item.ItemId != -5 && item.ItemId != -1 && itemInfo.functionType === ItemType.Clothes && dataParse && dataParse.length >= 2 && Bool(dataParse[2]) !== Bool($charGender)) {
            window.notificationAdd(4, 9, `Это ${Bool(dataParse[2]) ? translateText('player1', 'мужская') : translateText('player1', 'женская')} ${translateText('player1', 'одежда')}`, 3000);
            return -2;
        } else if (arrayName === "accessories" && item.ItemId != 0 && (clothes[clothesId[index]].itemId !== item.ItemId || (index === 8 && item.ItemId !== 12 && item.ItemId !== 15) || (index === 11 && item.ItemId !== -15))) {
            const _id = setClothes (item.ItemId);
            if (_id == -2) {
                window.notificationAdd(4, 9, translateText('player1', 'Данный слот не доступен!'), 3000);
                return -2;
            }
            //else if (_id.itemId == item.ItemId) return -2;
            return _id.slotId;
        } else if (arrayName === "accessories" && item.ItemId != 0 && index === 1 && !$charGender && (item.Data === "127_0_True" || item.Data === "127_2_True")) {
            window.notificationAdd(4, 9, translateText('player1', 'Вы не можете надеть этот уникальный аксессуар'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Safe && item.ItemId != 0 && itemInfo.functionType !== ItemType.Weapons &&  itemInfo.functionType !== ItemType.MeleeWeapons) {//Оружейный сейф
            window.notificationAdd(4, 9, translateText('player1', 'В данный сейф можно положить только оружие'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Chiffonier && item.ItemId != 0 && itemInfo.functionType !== ItemType.Clothes) {//Cейф под одежду
            window.notificationAdd(4, 9, translateText('player1', 'В данный шкаф можно положить только одежду'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Wardrobe && item.ItemId != 0 && (item.ItemId == 109 || item.ItemId == 12 || item.ItemId == 15 || item.ItemId == 19 || item.ItemId == 40 || item.ItemId == 41 || itemInfo.functionType === ItemType.Clothes || itemInfo.functionType === ItemType.Weapons)) {
            window.notificationAdd(4, 9, translateText('player1', 'Эта вещь не предназначена для этого шкафа'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Fraction && item.ItemId != 0 && itemInfo.functionType !== ItemType.Weapons && itemInfo.functionType !== ItemType.Ammo && item.ItemId != -9) {
            window.notificationAdd(4, 9, translateText('player1', 'На склад можно положить только оружие или патроны'), 3000);
            return -2;
        } else if ((arrayName === "inventory" || arrayName === "backpack") && OtherInfoId === otherType.Fraction && item.ItemId != 0) {
            let checkItem = getItemToIndex (index, arrayName);
            if (checkItem.ItemId != 0) {
                window.notificationAdd(4, 9, translateText('player1', 'Переложить можно только в пустой слот'), 3000);
                return -2;
            }

            /*let success = true;
            let count = item.Count;
            ItemsData[arrayName].forEach((i) => {
                if (success && item.ItemId == i.ItemId && item.SqlId != i.SqlId) {
                    count += i.Count;
                    if (count > itemInfo.Stack) {
                        success = false;
                        window.notificationAdd(4, 9, translateText('player1', 'Недостаточно места для такого количества'), 3000);
                    }
                }
            })*/
            if (getMaxStakcItems (item, itemInfo) === -1) return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Organization && item.ItemId != 0 && itemInfo.functionType !== ItemType.Weapons &&  itemInfo.functionType !== ItemType.Ammo && item.ItemId != -9) {
            window.notificationAdd(4, 9, translateText('player1', 'На склад можно положить только оружие или патроны'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Key && item.ItemId != 0 && item.ItemId != 19) {
            window.notificationAdd(4, 9, translateText('player1', 'Только ключи от т/c'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Nearby) {
            window.notificationAdd(4, 9, translateText('player1', 'Данное действие недоступно!'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.Tent && !OtherInfo.IsMyTent) {
            window.notificationAdd(4, 9, translateText('player1', 'Данное действие недоступно!'), 3000);
            return -2; 
        } else if (arrayName === "other" && OtherInfoId === otherType.Tent && OtherInfo.IsMyTent && item.ItemId != 0 && (item.ItemId == 19)) {
            window.notificationAdd(4, 9, translateText('player1', 'Нельзя продавать этот предмет.'), 3000);
            return -2;
        } else if (OtherInfoId === otherType.Vehicle && isArmyCar === true && item.ItemId != 0 && (item.ItemId == 237 || item.ItemId == 238 || item.ItemId == 239 || item.ItemId == 240 || item.ItemId == 241 || item.ItemId == 242)) {
            window.notificationAdd(4, 9, translateText('player1', 'Нельзя перекладывать этот предмет.'), 3000);
            return -2;
        } else if (arrayName === "other" && OtherInfoId === otherType.wComponents && item.ItemId != 0) {            
            const weaponHash = ItemToWeaponHash [OtherItemId];
            let success = 0;
            if (!(item.ItemId >= 206 && 217 >= item.ItemId)) {
                window.notificationAdd(4, 9, translateText('player1', 'Этот слот предназначен только для модификаций'), 3000);
                return -2;
            }
            else if (item.ItemId >= 206 && 217 >= item.ItemId) {
                if (Number (dataParse[0]) == Number (weaponHash)) {
                    success = 1;
                }
                if (wComponents [weaponHash] && wComponents [weaponHash].Components) {
                    let componentHash;
                    let typeId = -1;
                    //Сначала проверяем есть ли он в списке компонентов
                    for (componentHash in wComponents [weaponHash].Components) {
                        if (Number (dataParse[1]) == Number (componentHash)) {
                            success = 1;
                            typeId = wComponents [weaponHash].Components [dataParse[1]].Type;
                        }
                    }
                    //Затем проверяемм есть ли уже такой тип 
                    if (success == 1) {
                        ItemsData["other"].forEach((i) => {
                            if (success != -1 && i.ItemId != 0 && i.Data.split("_").length) {
                                let dParse = i.Data.split("_");                    
                                if (wComponents [weaponHash].Components [dParse[1]] && wComponents [weaponHash].Components [dParse[1]].Type == typeId) {
                                    success = -1;
                                }
                            }
                        })
                    }
                }
            }
            if (success == 1) return -1;
            else if (success == -1) window.notificationAdd(4, 9, translateText('player1', 'Модификация такого типа уже установлена на данномм оружие!'), 3000);
            else window.notificationAdd(4, 9, translateText('player1', 'Данная модификация не подходит к этому оружию!'), 3000);
            return -2;
        } else if (arrayName === "fastSlots" && index === 4 &&
                item.ItemId != 0 &&
                item.ItemId != -1) {
            window.notificationAdd(4, 9, translateText('player1', 'Этот слот предназначен только для масок'), 3000);
            return -2;
        } else if (arrayName === "fastSlots" && index !== 4 &&
                    item.ItemId != 0 &&
                    itemInfo.functionType !== ItemType.Weapons &&
                    itemInfo.functionType !== ItemType.MeleeWeapons &&
                    item.ItemId != 6 &&
                    item.ItemId != 7 &&
                    item.ItemId != 8 &&
                    item.ItemId != 3 &&
                    item.ItemId != 5 &&
                    item.ItemId != 9 &&
                    item.ItemId != 10 &&
                    item.ItemId != 1 &&
                    item.ItemId != 280 &&
                    item.ItemId != 225 &&
                    item.ItemId != 226 &&
                    item.ItemId != 227 &&
                    item.ItemId != 228 &&
                    item.ItemId != 229 &&
                    item.ItemId != 230 &&
                    item.ItemId != 22 &&
                    item.ItemId != 21 &&
                    item.ItemId != 20 &&
                    item.ItemId != 231 &&
                    item.ItemId != 232 &&
                    item.ItemId != 233 &&
                    item.ItemId != 388 &&
                    item.ItemId != 389 &&
                    item.ItemId != 600 &&
                    item.ItemId != 601 &&
                    item.ItemId != 602 &&
                    item.ItemId != ItemId.VehicleNumber) {
            window.notificationAdd(4, 9, `${translateText('player1', 'Вы не можете положить сюда')} ${itemInfo.Name}`, 3000);
            return -2;
        }/* else if (arrayName === "other" && !getMaxStakcItems (item, itemInfo)) {
            window.notificationAdd(4, 9, `Вы не можете больше вместить ${itemInfo.Name}`, 3000);
            return -2;
        }*/
		else if ((arrayName === "backpack" && (item.ItemId == -5 || item.ItemId == 12)) || (arrayName === "other" && ((item.ItemId === -5 && Number(item.Data.split("_")[0]) == 40) || item.ItemId == 12))) 
		{
			window.notificationAdd(4, 9, `${translateText('player1', 'Вы не можете положить сюда')} ${itemInfo.Name}`, 3000);
            return -2;
        }
		else if ((arrayName !== "backpack" && arrayName !== "other") && (item.ItemId == 13 || item.ItemId == 1)) 
		{
            let success = true;
            let count = 0;
            ItemsData[arrayName].forEach((i) => {
                if (success && item.ItemId == i.ItemId && item.SqlId != i.SqlId) {
                    count += i.Count;
                    if (count >= itemInfo.Stack) {
                        success = false;
                        window.notificationAdd(4, 9, `${translateText('player1', 'Вы не можете положить')} ${itemInfo.Name}`, 3000);
                    }
                }
            })
            if (success) return -1;
            else return -2;
        } else if (arrayName === "other" && (OtherInfoId === otherType.Storage || OtherInfoId === otherType.Case) && item.ItemId != 0) {
            window.notificationAdd(4, 9, translateText('player1', 'Данный склад предназначен лишь для изъятия предметов из него.'), 3000);
            return -2;
        }
        return -1;
    }

    const maxItemCount = 3;
    const getMaxStakcItems = (item, itemInfo) => {
        if (item.ItemId == 0) return true;
        //if ([237, 238, 239, 240, 241, 242, 245, 246, 247].includes (item.ItemId)) 
        //    return item.Count;
        let countItems = 0;
        let maxStack = itemInfo.Stack;
        if (itemInfo.Stack <= 1) {
            if (itemInfo.functionType === ItemType.Weapons && item.ItemId != 109 && item.ItemId != 150) {
                const WeaponsAmmoTypes = {"100":200,"101":200,"102":200,"103":200,"104":200,"105":200,"106":200,"107":200,"108":200,"110":200,"111":200,"112":200,"113":200,"114":200,"151":200,"152":200,"115":201,"116":201,"117":201,"118":201,"119":201,"120":201,"121":201,"122":201,"123":201,"124":201,"125":201,"153":201,"126":202,"127":202,"128":202,"129":202,"130":202,"131":202,"132":202,"133":202,"134":202,"135":202,"136":203,"137":203,"138":203,"139":203,"140":203,"154":200,"155":200,"156":200,"157":200,"158":200,"159":200,"160":200,"161":200,"162":200,"141":204,"142":204,"143":204,"144":204,"145":204,"146":204,"147":204,"148":204,"149":204};
                const ammoType = WeaponsAmmoTypes[item.ItemId];
                let success = 0;
                for (let arrayName in ItemsData) {
                    if (arrayName !== "other" && arrayName !== "backpack" && arrayName !== "trade" && arrayName !== "with_trade") 
					{
						ItemsData[arrayName].forEach((i) => {
							if (!success && ((ammoType && ammoType == WeaponsAmmoTypes[i.ItemId]) || item.ItemId === i.ItemId)) {
                                if (++countItems >= maxItemCount) {
                                    success = -1;
                                    window.notificationAdd(4, 9, `Невозможно взять ${itemInfo.Name}, потому что в инвентаре уже есть оружие такого типа.`, 3000);
                                }
							}                   
						})
					}
                }
                return success;
            } else if (itemInfo.functionType === ItemType.MeleeWeapons || item.ItemId == -5 || item.ItemId == 41 || item.ItemId == 109 || item.ItemId == 150) {
                let success = 0;
                for (let arrayName in ItemsData) {
                    if (arrayName !== "other" && arrayName !== "backpack" && arrayName !== "trade" && arrayName !== "with_trade") 
					{
						ItemsData[arrayName].forEach((i) => {
							if (!success && item.ItemId == i.ItemId) {
								success = -1;
								window.notificationAdd(4, 9, `${translateText('player1', 'У Вас уже есть')} ${itemInfo.Name}`, 3000);
							}
						})
					}
                }
                return success;
            } else if (item.ItemId == 12 || item.ItemId == 15) {
				let success = 0;
                for (let arrayName in ItemsData) {
                    if (arrayName !== "other" && arrayName !== "backpack" && arrayName !== "trade" && arrayName !== "with_trade") 
					{
						ItemsData[arrayName].forEach((i) => {
							if (!success && (i.ItemId == 12 || i.ItemId == 15)) {
								success = -1;
								window.notificationAdd(4, 9, `${translateText('player1', 'У Вас уже есть')} ${itemInfo.Name}`, 3000);
							}
						})
					}
                }
				return success;
            } else if (item.ItemId == -9) {
				let success = 0;
                for (let arrayName in ItemsData) {
                    if (arrayName !== "other" && arrayName !== "backpack" && arrayName !== "trade" && arrayName !== "with_trade") 
					{
						ItemsData[arrayName].forEach((i) => {
							if (!success && i.ItemId == -9) {                                
                                if (++countItems >= maxItemCount) {
                                    success = -1;
                                    window.notificationAdd(4, 9, `У Вас уже есть ${itemInfo.Name}`, 3000);
                                }
							}
						})
					}
                }
				return success;
            }
        } else {
            let count = 0;
            for (let arrayName in ItemsData) {
                if (arrayName !== "other" && arrayName !== "backpack" && arrayName !== "trade" && arrayName !== "with_trade") 
                {
                    ItemsData[arrayName].forEach((i) => {
                        if (i.ItemId == item.ItemId) {
                            count += Math.round (i.Count);
                        }
                    })
                }
            }

            if (itemInfo.functionType == ItemType.Ammo)
                maxStack *= maxItemCount;

            if (Math.round (maxStack) === Math.round (count)) {
                window.notificationAdd(4, 9, `Нет места для ${itemInfo.Name}, максимум можно иметь при себе - ${maxStack} шт. | У вас ${count} шт.`, 3000);
                return -1;
            }
            else if (Math.round (maxStack) >= Math.round (count + item.Count)) return 0;
            else {
                return Math.round (maxStack) - count;
            }
        }
        return 0;
    }

    const handleGlobalMouseUp = (event) => {
        if (!visible) return;
        else if (event.which !== 1) return;
        if (isMoveBlock) {
            selectItem = defaulSelectItem;
            isMoveBlock = false;
            return;
        }
        else if (selectItem.use === stageItem.move) {
            if (hoverItem === defaulHoverItem && tradeInfo.Active === false && selectItem !== defaulSelectItem && getDropItem (selectItem.arrayName, selectItem.ItemId) !== false) {
                const selectIndex = selectItem.index;
                const selectArrayName = selectItem.arrayName;
                const _dragItem = getItemToIndex(selectIndex, selectArrayName);
                
                // Если мышка покинула первоначальную ячейку, и перенос был в несуществубщую ячейку, то дропаем
                if (mouseLeaveSelectedItem === true && mainInventoryArea === false/* && (selectArrayName === "inventory" || selectArrayName === "backpack")*/) {
                    if (isStackableItem(_dragItem) && withInvPopups((popups) => {
                        popups.openDrop(getPopupSlot(_dragItem, selectArrayName), (slot, value) => {
                            dropInventoryItem(selectArrayName, selectIndex, value, _dragItem.Count);
                            itemNoUse(18);
                        });
                    })) {
                        return;
                    }
                    executeClient ("client.gamemenu.inventory.drop", selectArrayName, selectIndex);                    
                }
                itemNoUse(18);
            } else if (hoverItem !== defaulHoverItem && (hoverItem.index !== selectItem.index || hoverItem.arrayName !== selectItem.arrayName)) {
                //Item на который наводимся
                let hoverIndex = hoverItem.index;
                const hoverArrayName = hoverItem.arrayName;
                let _hItem = getItemToIndex (hoverIndex, hoverArrayName);
                let _hInfoItem = window.getItem (_hItem.ItemId);
                //Выбранный
                let selectIndex = selectItem.index;
                const selectArrayName = selectItem.arrayName;
                let _sItem = getItemToIndex (selectIndex, selectArrayName);
                let _sInfoItem = window.getItem (_sItem.ItemId);

                let returnMove = -1;
                if (!_hItem.use || hoverArrayName === "with_trade") {
                    itemNoUse (19);
                    window.notificationAdd(4, 9, translateText('player1', 'Данный слот не доступен!'), 3000);
                    return;
                } else if ((hoverArrayName === "accessories" || hoverArrayName === "fastSlots") && selectArrayName !== "inventory") {
                    itemNoUse (20);
                    window.notificationAdd(4, 9, translateText('player1', 'Сначала переложите предмет в собственный инвентарь!'), 3000);
                    return;
                } else if ((selectArrayName === "accessories" || selectArrayName === "fastSlots") && hoverArrayName !== "inventory") {
                    itemNoUse (21);
                    window.notificationAdd(4, 9, translateText('player1', 'Сначала переложите предмет в собственный инвентарь!'), 3000);
                    return;
                } else if (hoverArrayName === "other" && OtherInfo.Id === otherType.Nearby) {
                    executeClient ("client.gamemenu.inventory.drop", selectArrayName, selectIndex);   
                    itemNoUse(18);
                    return;
                }          
                
                if (hoverArrayName !== selectArrayName && (returnMove = isMove (hoverIndex, hoverArrayName, _sItem, _sInfoItem)) == -2) {
                    itemNoUse (22);
                    return;
                }
                
                if (hoverArrayName === "other" && OtherInfo.Id === otherType.Tent && OtherInfo.IsMyTent) {
                    executeClient ("client.gamemenu.inventory.stack", selectArrayName, selectIndex, 2, _sItem.Count);
                    itemNoUse(18);
                    return;
                }  

                if (returnMove !== -1) {
                    hoverIndex = returnMove;
                    _hItem = getItemToIndex (hoverIndex, hoverArrayName);
                    _hInfoItem = window.getItem (_hItem.ItemId);
                    if (isMove (hoverIndex, hoverArrayName, _sItem, _sInfoItem) == -2) {
                        itemNoUse (23);
                        return;
                    }
                }
                returnMove = -1;
                
                if (hoverArrayName !== selectArrayName && (returnMove = isMove (selectIndex, selectArrayName, _hItem, _hInfoItem)) == -2) {
                    itemNoUse (24);
                    return;
                }

                if (returnMove !== -1) {
                    selectIndex = returnMove;
                    _sItem = getItemToIndex (selectIndex, selectArrayName);
                    _sInfoItem = window.getItem (_sItem.ItemId);
                
                    if (isMove (selectIndex, selectArrayName, _hItem, _hInfoItem) == -2) {
                        itemNoUse (25);
                        return;
                    }
                }

                let MaxStakcItems = 0;
                if ((hoverArrayName !== "other" && hoverArrayName !== "backpack") && (selectArrayName === "other" || selectArrayName === "backpack") && ![0, 237, 238, 239, 240, 241, 242, 245, 246, 247].includes (_sItem.ItemId) && (MaxStakcItems = getMaxStakcItems (_sItem, _sInfoItem)) == -1) {
                    //window.notificationAdd(4, 9, `Нет места для ${itemInfo.Name}, максимум можно иметь при себе - ${itemInfo.Stack} шт. | У вас ${count + item.Count} шт.`, 3000);
                    itemNoUse (26);
                    return;
                }

                if (MaxStakcItems > 0) {
                    if (_hItem.ItemId === _sItem.ItemId || _hItem.ItemId === 0) {
                        executeClient ("client.gamemenu.inventory.move.stack", selectArrayName, selectIndex, hoverArrayName, hoverIndex, MaxStakcItems);
                        /*if (_hItem.ItemId === _sItem.ItemId && _hItem.Count === _sInfoItem.Stack) {                            
                            setItem (hoverIndex, hoverArrayName, _sItem);
                            setItem (selectIndex, selectArrayName, _hItem);
                        }
                        else */if (_hItem.ItemId === _sItem.ItemId) {
                            _hItem.Count += MaxStakcItems;
                            _sItem.Count -= MaxStakcItems;
                            setItem (hoverIndex, hoverArrayName, _hItem);
                            setItem (selectIndex, selectArrayName, _sItem);
                        } else {
                            _sItem.Count -= MaxStakcItems;
                            setItem (selectIndex, selectArrayName, _sItem);
                            _hItem = _sItem;
                            _hItem.Count = MaxStakcItems;
                            setItem (hoverIndex, hoverArrayName, _hItem);
                        }
                    }
                    else window.notificationAdd(4, 9, `${translateText('player1', 'Нет места для')} ${_sInfoItem.Name}, ${translateText('player1', 'максимум можно иметь при себе')} - ${_sInfoItem.Stack} ${translateText('player1', 'шт.')}`, 3000);
                    itemNoUse (27);
                    return;
                }

                MaxStakcItems = 0;
                if ((selectArrayName !== "other" && selectArrayName !== "backpack") && (hoverArrayName === "other" || hoverArrayName === "backpack") && ![0, 237, 238, 239, 240, 241, 242, 245, 246, 247].includes (_hItem.ItemId) && _hItem.ItemId != _sItem.ItemId && (MaxStakcItems = getMaxStakcItems (_hItem, _hInfoItem)) == -1) {
                    itemNoUse (28);
                    return;
                }

                if (MaxStakcItems > 0) {
                    /*if (_hItem.Count === _hInfoItem.Stack) {      
                        executeClient ("client.gamemenu.inventory.move.stack", selectArrayName, selectIndex, hoverArrayName, hoverIndex, MaxStakcItems);                      
                        setItem (hoverIndex, hoverArrayName, _sItem);
                        setItem (selectIndex, selectArrayName, _hItem);
                    } else */if (_hItem.ItemId === _sItem.ItemId) {
                        executeClient ("client.gamemenu.inventory.move.stack", selectArrayName, selectIndex, hoverArrayName, hoverIndex, MaxStakcItems);
                        _sItem.Count += MaxStakcItems;
                        _hItem.Count -= MaxStakcItems;
                        setItem (hoverIndex, hoverArrayName, _hItem);
                        setItem (selectIndex, selectArrayName, _sItem);
                    }
                    else window.notificationAdd(4, 9, `${translateText('player1', 'Нет места для')} ${_sInfoItem.Name}, ${translateText('player1', 'максимум можно иметь при себе')} - ${_sInfoItem.Stack} ${translateText('player1', 'шт.')}`, 3000);
                    itemNoUse (29);
                    return;
                }
                executeClient ("client.gamemenu.inventory.move", selectArrayName, selectIndex, hoverArrayName, hoverIndex);

                //{"Name":"Маска","Description":"","Icon":"item-pizza","Type":"Одежда","Model":3887136870,"Stack":1,"functionType":1}                
                if (_hItem.ItemId === _sItem.ItemId && Number (_hInfoItem.Stack) > 1 && Number (_hInfoItem.Stack) > _sItem.Count && Number (_hInfoItem.Stack) > _hItem.Count) {
                    const amount = (_hItem.Count === undefined || _hItem.Count < 2 || !isNumber(_hItem.Count)) ? 1 : _hItem.Count;

                    if (Number (_hInfoItem.Stack) >= (amount + _sItem.Count)) {
                        _sItem.Count += amount;
                        setItem (hoverIndex, hoverArrayName, _sItem);
                        setItem (selectIndex, selectArrayName, clearSlot);
                    } else {
                        _hItem.Count = (amount + _sItem.Count) - _hInfoItem.Stack;
                        _sItem.Count = _hInfoItem.Stack;
                        setItem (hoverIndex, hoverArrayName, _sItem);
                        setItem (selectIndex, selectArrayName, _hItem);
                    }
                } else {
                    setItem (hoverIndex, hoverArrayName, _sItem);
                    setItem (selectIndex, selectArrayName, _hItem);
                }
            }
            itemNoUse (30, true);
        }
    }
    
    const handleGlobalMouseDown = (event) => {
        if (!visible) return;
        else if (event.which !== 1) return;
        else if (selectItem.tent && clickTime >= new Date().getTime()) return;
        else if (selectItem.use === stageItem.useItem && !useInventoryArea) {
            itemNoUse (31);
        }
    }

	const getItemToIndex = (index, arrayName) => {
        return ItemsData[arrayName][index];
    }

    const unHoverAll = () => {
        for (let arrayName in ItemsData) {
            ItemsData[arrayName].forEach((item, index) => {
                if (item.hover) updateItem(index, arrayName, "hover");                 
            })
        }
    }

    const isNumber = (value) => {
        return /^[-]?\d+$/.test(value);
    }

    const updateItem = (index, arrayName, name, value = null) => {
        if (!arrayName && !index) return;
        if (ItemsData[arrayName][index].ItemId != 0) {
            value = (value === null) ? !ItemsData[arrayName][index][name] : value;
            ItemsData[arrayName][index][name] = value;
            return value;
        }
        return -9;
    }

	// Обновление полного массива item`а
	const setItem = (index, arrayName, item) => {
        if (item.active) item.active = false;
        ItemsData[arrayName][index] = {
            ...item,
            index: index
        };
        
        //window.CallServer("UpdateSlotData", getInfo[arrayName], index, item.item_id, item.ItemId, item.item_amount, item.item_trade, item.item_money);
    }

    const itemNoUse = (hash, toggled = false) => {
        let hoverIndex = -1,
            hoverArrayName = -1;
        if (selectItem !== defaulSelectItem) updateItem(selectItem.index, selectItem.arrayName, "hover", false);

        clickTime = 0;
        
        selectItem = defaulSelectItem;

        if (hoverItem !== defaulHoverItem) {
            hoverIndex = hoverItem.index;
            hoverArrayName = hoverItem.arrayName;
        }
        //hoverItem = defaulHoverItem;
        if (hoverIndex === -1 && hoverArrayName === -1) infoItem = defaulHoverItem;
        else {            
            const _Item = getItemToIndex (hoverIndex, hoverArrayName);
            if (_Item.ItemId != 0) {
                infoItem = {
                    ..._Item,
                    index: hoverIndex,
                    arrayName: hoverArrayName
                };
            } else infoItem = defaulHoverItem;
        }
        //toggledSplitter = false;

        ItemStack = -1;
        StackValue = 1;
        
    }

    const fixOutToX = (coordsX, element) => {
        if (!element) return coordsX;
        else if (document.querySelector('.box-inventory')) {
            let mainWidth = document.querySelector('.box-inventory').getBoundingClientRect().width;
            let elementWidth = element.getBoundingClientRect().width;
            if ((elementWidth + coordsX) >= mainWidth) return coordsX - elementWidth;
            return coordsX;
        }
        return coordsX;
    }

    const fixOutToY = (coordsY, element) => {
        if (!element) return coordsY;
        else if (document.querySelector('.box-inventory')) {
            let mainHeight = document.querySelector('.box-inventory').getBoundingClientRect().height;
            let elementHeight = element.getBoundingClientRect().height;
            if ((coordsY - elementHeight) < 0) return coordsY;
            return coordsY - elementHeight;
        }
        return coordsY;
    }

    const fixOutToCenter = (coordsX, element) => {
        if (!element) return coordsX;
        let elementWidth = element.getBoundingClientRect().width / 2;
        return coordsX - elementWidth;
    }

    const fixOutToTop = (coordsY, element) => {
        if (!element) return coordsY;
        let elementHeight = element.getBoundingClientRect().height;
        return coordsY - (elementHeight + (elementHeight * 0.2));
    }
    
    const animItems = (index, arrayName) => {
        ItemsData[arrayName][index] = {
            ...ItemsData[arrayName][index],
            anim: false
        };
        
        setTimeout(() => {
            ItemsData[arrayName][index] = {
                ...ItemsData[arrayName][index],
                anim: true
            };
        }, 0);
    }

    /* Трейд */
    const TradeCancel = () => {
        if (tradeInfo.YourStatus) {
            tradeInfo.YourStatus = false;
            tradeInfo.YourStatusChange = false;
            ItemsData.trade.forEach((item, index) => {
                ItemsData.trade[index] = {
                    ...ItemsData.trade[index],
                    use: true
                };
            });
            executeClient ("client.gamemenu.inventory.trade", 0);
        }
    }

    const hasTradeItems = (arrayName) => {
        return ItemsData[arrayName].some((item) => item && item.ItemId !== 0);
    }

    const TradeSelect = () => {   
        if (!tradeInfo.YourStatus) {
            let seccuss = hasTradeItems("trade") || Number(tradeInfo.YourMoney) > 0;

            if (tradeInfo.WithStatus && !seccuss) {
                seccuss = hasTradeItems("with_trade") || Number(tradeInfo.WithMoney) > 0;
                if (!seccuss) {
                    window.notificationAdd(4, 9, 'Для начала выберите предмет или укажите сумму!', 3000);
                    return;
                }
            }         
            executeClient ("client.gamemenu.inventory.trade", 1);
        } else if (tradeInfo.YourStatus && tradeInfo.WithStatus && !tradeInfo.YourStatusChange) {
            executeClient ("client.gamemenu.inventory.trade", 2);
        }
    }

    const TradeUpdate = (status) => {
        if (status == -1) {
            tradeInfo.YourStatus = true;
            ItemsData.trade.forEach((item, index) => {
                ItemsData.trade[index] = {
                    ...ItemsData.trade[index],
                    use: false
                };
            });   
            return;
        }
        if (status == -2) {
            tradeInfo.YourStatusChange = true;
            window.notificationAdd(4, 9, translateText('player1', 'Вы подтвердили свою готовность!'), 3000);
            return;
        }
        let lastWithStatus = tradeInfo.WithStatus;
        if (!status) {
            tradeInfo.YourStatus = false;
            tradeInfo.WithStatus = false;
            tradeInfo.WithStatusChange = false;
            tradeInfo.YourStatusChange = false;
            ItemsData.trade.forEach((item, index) => {
                ItemsData.trade[index] = {
                    ...ItemsData.trade[index],
                    use: true
                };
            });
        }
        else if (status === 1) tradeInfo.WithStatus = true;
        else if (status === 2) tradeInfo.WithStatusChange = true;

        ItemsData.with_trade.forEach((item, index) => {
            ItemsData.with_trade[index] = {
                ...ItemsData.with_trade[index],
                use: tradeInfo.WithStatus ? false : true
            };
        });

        if (lastWithStatus !== tradeInfo.WithStatus) {            
            selectItem = defaulSelectItem;
            isMoveBlock = false;
            if (!tradeInfo.YourStatus) {
                ItemsData.trade.forEach((item, index) => {
                    ItemsData.trade[index] = {
                        ...ItemsData.trade[index],
                        use: tradeInfo.WithStatus ? false : true
                    };
                });
            }
        }
        if (status === 1 && !tradeInfo.YourStatus) {
            window.notificationAdd(4, 9, `${tradeInfo.WithName} ${translateText('player1', 'выбрал предметы для трейда')}!`, 3000);
        } else if (status === 1 && tradeInfo.YourStatus) {
            window.notificationAdd(4, 9, `${translateText('player1', 'Вы и')} ${tradeInfo.WithName} ${translateText('player1', 'выбрали предметы для трейда')}`, 3000);
        } else if (status === 0) {
            window.notificationAdd(4, 9, `${tradeInfo.WithName} ${translateText('player1', 'выбирает предметы')}`, 3000);
        } else if (status === 2) {
            window.notificationAdd(4, 9, `${tradeInfo.WithName} ${translateText('player1', 'готов к обмену')}`, 3000);
        }
    }

    const rangeslidercreate = (max) => {
        StackValue = Math.round(max / 2);
        setTimeout(() => {
            rangeslider.create(document.getElementById("stack"), {min: 1, max: max, value: Math.round(max / 2), step: 1, onSlide: (value, percent, position) => {
                StackValue = Number(value);
            }});
        }, 0);

    }

    const createRangeSlider = () => {
        rangeslider.create(document.getElementById("invOpacity"), {min: 0, max: 1, value: invOpacity, step: 0.1, onSlide: (value, percent, position) => {
            invOpacity = value;
        }});
    }
    const entityMap = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
        '/': '&#x2F;',
        '`': '&#x60;',
        '=': '&#x3D;'
    };
    
    const escapeHtml = (str) => {
        return String(str).replace(/[&<>"'`=\/]/g, function (s) {
            return entityMap[s];
        });
    }
    const clothesTypeByItemId = {
        [-12]: "Hats", [-1]: "Masks", [-2]: "Ears", [-13]: "Glasses",
        [-7]: "Accessories", [-11]: "Tops", [-8]: "Undershirts",
        [-5]: "Bags", [-4]: "Legs", [-15]: "Bracelets", [-14]: "Watches",
        [-3]: "Torsos", [-6]: "Shoes"
    };
    const getClothesName = (Item) => {
        const type = clothesTypeByItemId[Item.ItemId];
        const data = String(Item.Data || "").split("_");
        if (!type || data.length < 3) return "";
        const suffix = Number(data[2]) ? "M" : "F";
        return clothesName[`${type}_${data[0]}_${suffix}`] || clothesName[`${type}_${data[0]}`] || "";
    };
    const getName = (Item, arrayName) => {
        const _infoItem = window.getItem (Item.ItemId);
        let name = escapeHtml(getClothesName(Item) || _infoItem.Name);
        if (Item.ItemId == 19 && Item.Data.split("_")) {
            name += `<span>${Item.Data.split("_")[0]} | ${Item.Data.split("_")[1]}</span>`;
        } 
        else if (_infoItem.Stack > 1 && Item.Count > 1) {
            name += ` | ${Item.Count} шт.`;
        } else if (_infoItem.functionType === ItemType.Modification && Item.Data.split("_").length) {
            let dataParse = Item.Data.split("_");
            if (WeaponHashToItem [dataParse[0]]) name += `<span>Weapon: ${window.getItem (WeaponHashToItem [dataParse[0]]).Name}</span>`;
        } else if (Item.ItemId == 220) {
            name += `<span>${Item.Data}</span>`;
        }
        else if (Item.ItemId == 234 || Item.ItemId == 235 || Item.ItemId == 236 || Item.ItemId == 244
            || Item.ItemId == 225 || Item.ItemId == 229 || Item.ItemId == 249) {
            let ItemValue = 300;

            switch (Item.ItemId) {
                case 234:
                    ItemValue = 300;
                    break;
                case 235:
                    ItemValue = 1248;
                    break;
                case 236:
                    ItemValue = 2250;
                    break;
                case 244:
                    ItemValue = 1250;
                    break;
                case 225:
                    ItemValue = 100;
                    break;
                case 229:
                    ItemValue = 420;
                    break;
                case 249:
                    ItemValue = 1000;
                    break;
            }
            
            name += `<span>${translateText('player1', 'Состояние')}: ${weaponCondition (Item.Data, wMaxHP [Item.ItemId])}%</span>`;
        }
        else if (Item.ItemId == ItemId.SimCard || Item.ItemId == ItemId.VehicleNumber)
            name += `<span>${Item.Data}</span>`;
        return name;
    }

    const getNameToData = (Item, arrayName) => {
        const _infoItem = window.getItem (Item.ItemId);
        let name = "";
        if (_infoItem.functionType === ItemType.Weapons) {
            return Item.Data;
        }
        return name;
    }

    const getDropItem  = (arrayName, ItemId) => {
        if (arrayName === "fastSlots") return false;
        switch (ItemId) {
            case 2: return false;
            //case 243: return false;
        }
        return true;
    }

    const isStackableItem = (item) => {
        if (!item || item.ItemId === 0) return false;
        const info = window.getItem(item.ItemId);
        return info && Number(info.Stack) > 1 && Number(item.Count) > 1;
    }

    const getPopupSlot = (item, arrayName) => {
        const info = window.getItem(item.ItemId);
        let name = getClothesName(item) || (info ? info.Name : 'предмет');
        if (item.ItemId == 19 && item.Data && item.Data.split("_")) {
            name = item.Data.split("_")[0];
        }
        return {
            id: item.ItemId,
            name: name,
            count: item.Count,
            trade: getDropItem(arrayName, item.ItemId)
        };
    }

    const withInvPopups = (handler) => {
        const popups = window.lifeHudInvPopups;
        if (popups && typeof handler === 'function') {
            handler(popups);
            return true;
        }
        return false;
    }

    const dropInventoryItem = (arrayName, index, count, totalCount) => {
        if (count >= totalCount) {
            executeClient("client.gamemenu.inventory.drop", arrayName, index);
        } else {
            executeClient("client.gamemenu.inventory.stack", arrayName, index, 1, count);
        }
    }
    

    const getItemsUse  = (Item) => {
        if (Item.arrayName !== "inventory" && Item.arrayName !== "accessories" && Item.arrayName !== "fastSlots") return false;
        else if (Item.arrayName === "accessories" && (Item.ItemId === 12 || Item.ItemId === 15)) return false;
        const _infoItem = window.getItem (Item.ItemId);
        if (_infoItem.functionType === ItemType.Clothes || _infoItem.functionType === ItemType.Weapons || _infoItem.functionType === ItemType.MeleeWeapons || _infoItem.functionType === ItemType.Alco || _infoItem.functionType === ItemType.Cases) return true;
        else if (Item.ItemId == 41 && ((OtherInfo.Id !== otherType.None && OtherInfo.Id !== otherType.Key) || tradeInfo.Active)) return false;
        switch (Item.ItemId) {
            case 220:
            case 4:
            case 41:
            case 19:
            case 13:
            case 6:
            case 14:
            case 9:
            case 2:
            case 1:
            case 280:
            case 7:
            case 11:
            case 16:
            case 5:
            case 8:
            case 10:
            case 3:
            case 40:
            case 12:
            case 225:
            case 15:
            case 248:
            case 229:
            case ItemId.SimCard:return true;
            //case 249: return true;
        }
        return false;
    }

    const getItemsClickInfo = (info) => {
        let _infoItem = window.getItem (info.ItemId);
        if (info.arrayName === "accessories") return `<span class="inventoryicons-shipment inventoryicon-use"></span> ${translateText('player1', 'снять')}`;
        else if (_infoItem.functionType === ItemType.Clothes) return `<span class="inventoryicons-fashion inventoryicon-use"></span> ${translateText('player1', 'надеть')}`;
        else if (info.arrayName !== "fastSlots" && (_infoItem.functionType === ItemType.Weapons || _infoItem.functionType === ItemType.MeleeWeapons) && ItemToWeaponHash [info.ItemId] && wComponents [ItemToWeaponHash [info.ItemId]] && wComponents [ItemToWeaponHash [info.ItemId]].Components) return `<span class="inventoryicons-rifle inventoryicon-use"></span> ${translateText('player1', 'модификации')}`;
        else if (info.arrayName !== "fastSlots" && (_infoItem.functionType === ItemType.Weapons || _infoItem.functionType === ItemType.MeleeWeapons)) return `<span class="inventoryicons-hand inventoryicon-use"></span> ${translateText('player1', 'взять')}`;
        else if (_infoItem.functionType === ItemType.Alco || _infoItem.functionType === ItemType.Water || info.ItemId == 409) return `<span class="inventoryicons-soft-drink inventoryicon-use"></span> ${translateText('player1', 'выпить')}`;
        else if (_infoItem.functionType === ItemType.Eat) return `<span class="inventoryicons-restaurant inventoryicon-use"></span> ${translateText('player1', 'съесть')}`;
        else if (info.ItemId == 41 && OtherInfo.Id === otherType.None) return `<span class="inventoryicons-open-padlock inventoryicon-use"></span> ${translateText('player1', 'открыть')}`;
        else if ((OtherInfo.Id === otherType.wComponents || OtherInfo.Id === otherType.Key) && OtherSqlId && Number (OtherSqlId) === Number (info.SqlId)) return `<span class="inventoryicons-padlock inventoryicon-use"></span> ${translateText('player1', 'закрыть')}`;
        else if ((info.ItemId == 225 || info.ItemId == 229) && OtherInfo.Id === otherType.None) return `<span class="inventoryicons-smoking inventoryicon-use"></span> ${translateText('player1', 'курить')}`;
        else if (_infoItem.functionType === ItemType.Cases) return `<span class="inventoryicons-open-padlock inventoryicon-use"></span> ${translateText('player1', 'открыть')}`;
        else if (info.ItemId == ItemId.SimCard) return `<span class="inventoryicons-open-padlock inventoryicon-use"></span> ${translateText('player1', 'Вставить')}`;
        return `<span class="inventoryicons-settings inventoryicon-use"></span> ${translateText('player1', 'использовать')}`;
    }

    const onItemsHands = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;

            executeClient ("client.gamemenu.inventory.hands", selectArrayName, selectIndex);
            itemNoUse (32);
        }
    }

    const getToPut = (ItemId) => {
        switch (ItemId) {
            case 234:
            case 235:
            case 236:
            case 237:
            case 238:
            case 239:
            case 240:
            case 241:
            case 242:
            case 248:
            case 229: return false;
            //case 249: return false;
        }
        return true;
    }

    const onToPut = () => {
        if (selectItem.use === stageItem.useItem) {
            const selectIndex = selectItem.index;
            const selectArrayName = selectItem.arrayName;

            executeClient ("client.gamemenu.inventory.toput", selectArrayName, selectIndex);
            itemNoUse (33);
        }
    }
    
    const handleMouseDownBlock = (event, eClass, arrayName) => {
        /*if (event.which == 1) {
            if (selectItem.use === stageItem.none) {
                itemNoUse (34);

                const target = document.querySelector('.box-inventory .' + eClass).getBoundingClientRect();

                const offsetInElementX = (target.width - (target.right - event.clientX));
                const offsetInElementY = (target.height - (target.bottom - event.clientY));

                selectItem = {
                    use: stageItem.moveBlock,
                    width: target.width,
                    height: target.height,
                    offsetInElementX: offsetInElementX,
                    offsetInElementY: offsetInElementY,
                } 
                moveBlock[arrayName] = [
                    event.clientY - offsetInElementY,
                    event.clientX - offsetInElementX,
                    //event.clientX - offsetInElementX
                ]

                isMoveBlock = arrayName;

            }
        }*/
    }

    let boxItemInfo;
    let boxInfoLeft = 0;
    let boxInfoTop = 0;

    $: if (boxItemInfo) {
        boxInfoLeft = fixOutToCenter ($coords.x, boxItemInfo);
        boxInfoTop = fixOutToTop ($coords.y, boxItemInfo);
    }

    let boxPopup;

    const weaponCondition = (hp, maxHp) => {
        const condition = Math.floor((hp / maxHp) * 100);
        if (!condition || isNaN(condition)) {
            return 0;
        }
        return condition;
    }

    const onOpenBattlePass = () => {}
</script>

<svelte:window on:mousemove={handleGlobalMouseMove} on:mouseup={handleGlobalMouseUp} on:mousedown={handleGlobalMouseDown} on:keyup={onKeyUp} on:keydown={onKeyDown} />

{#if visible}
<div class="box-inventory" class:inventory-center={inventoryCenter} class:inventory-trade-only={tradeInfo.Active}>
    {#if (selectItem.use === stageItem.move)}
        <div class="dragonDrop" style="width: {selectItem.width}px;height: {selectItem.height}px;top: {$coords.y - selectItem.offsetInElementY}px;left: {$coords.x - selectItem.offsetInElementX}px;">
            <Slot
                item={selectItem}
                iconInfo={window.getItem (selectItem.ItemId)} />
        </div>
    {/if}

    <!--Информация о предмете-->
    {#if (infoItem !== defaulHoverItem && selectItem.use !== stageItem.move)} 
        <div class="box-item-info" style="top: {boxInfoTop}px;left: {boxInfoLeft}px;" bind:this={boxItemInfo}>
            <div class="bg-info">
                <div class="title">{@html getName (infoItem, infoItem.arrayName)}</div>
                {#if wMaxHP [infoItem.ItemId] && infoItem.Data && infoItem.Data.split("_") && infoItem.Data.split("_").length > 1 && infoItem.Data.split("_")[1] != undefined}
                    <div class="type" style="color: #FFA07A"> | Состояние: {weaponCondition (infoItem.Data.split("_")[1], wMaxHP [infoItem.ItemId])}% </div>
                {/if}
<!--            <span class={`${window.getItem (infoItem.ItemId).Icon} icon`} />
                <div class="type">{window.getItem (infoItem.ItemId).Type}</div>
                <div class="desc">{window.getItem (infoItem.ItemId).Description}</div> -->
                {#if OtherInfo.Id == otherType.Tent && infoItem.Price}
                    <div class="type" style="color: #FFA07A">Цена за 1 ед. $ {format("money", infoItem.Price)}</div>
                {/if}
            </div>
        </div>
    {/if}

    {#if selectItem.use === stageItem.useItem && selectItem.tent && !OtherInfo.IsMyTent}
        <div bind:this={boxPopup} class="box-stack" 
            style="top: {fixOutToY ($coords.y, boxPopup)}px;left: {fixOutToX ($coords.x, boxPopup)}px;"
            on:mouseenter={e => useInventoryArea = true} on:mouseleave={e => useInventoryArea = false}>
            <div class="box-text">
                <span class='icon {selectItem.info.Icon}' />{@html getName (selectItem, selectItem.arrayName)}
            </div>
            <div class="box-number">
                {translateText('player1', 'Кол-во')}: <input type="number" bind:value={StackValue} class="box-number-input" on:input={(event) => handleInputStackChange (event.target.value)} onBlur={onBlurStack} />
            </div>
            {#if selectItem.Count > 1}
            <div class="slider box-slider">
                <input type="range" id="stack" />
            </div>
            {/if}
            <div class="btn-slap" on:click={onBuy}>Купить</div>
            <div class="box-cancel"><span class='icon inv-close' on:click={e => selectItem = defaulSelectItem} /></div>
        </div>
    {:else if selectItem.use === stageItem.useItem && ItemStack === -1}
    <div bind:this={boxPopup} class="box-use" 
        style="top: {fixOutToY ($coords.y, boxPopup)}px;left: {fixOutToX ($coords.x, boxPopup)}px;"
        on:mouseenter={e => useInventoryArea = true} on:mouseleave={e => useInventoryArea = false}>
        
        <div class="box-item-weapon">
            <div class="bg-info">
               <div class="box-column">
                    <div class="box-item-weapon__image" style="background-image: url({getPng(selectItem, itemsInfo [selectItem.ItemId])})"></div>
                    <div class="box-item-weapon__line"></div>
                    <div class="title">
                        {@html getName (selectItem, selectItem.arrayName)}
                    </div>
                    <div class="type">{itemsInfo [selectItem.ItemId].Type}</div>
                </div>
                <div class="title left">{translateText('player1', 'Описание')}</div>
                <div class="desc left">{itemsInfo [selectItem.ItemId].Description}</div>
                {#if itemsInfo [selectItem.ItemId].functionType === ItemType.Weapons && inventoryWeapons [selectItem.ItemId]}
                    <div class="title left">{translateText('player1', 'Характеристики')}</div>
                    {#if wMaxHP [selectItem.ItemId] && selectItem.Data && selectItem.Data.split("_") && selectItem.Data.split("_").length > 1 && selectItem.Data.split("_")[1] != undefined}
                        <div class="box-item-weapon__element">
                            <div>{translateText('player1', 'Состояние')}</div>
                            <div class="weapon__progress">
                                <div class="weapon__progress-line" style="width: {Math.floor((selectItem.Data.split("_")[1] / wMaxHP [selectItem.ItemId]) * 100)}%"></div>
                            </div>
                        </div>
                    {/if}
                    <div class="box-item-weapon__element">
                        <div>{translateText('player1', 'Урон')}</div>
                        <div class="weapon__progress">
                            <div class="weapon__progress-line" style="width: {inventoryWeapons [selectItem.ItemId].damage}%"></div>
                        </div>
                    </div>
                    <div class="box-item-weapon__element">
                        <div>{translateText('player1', 'Скорость')}</div>
                        <div class="weapon__progress">
                            <div class="weapon__progress-line" style="width: {inventoryWeapons [selectItem.ItemId].firerate}%"></div>
                        </div>
                    </div>
                    {#if inventoryWeapons [selectItem.ItemId].accuracy}
                        <div class="box-item-weapon__element">
                            <div>{translateText('player1', 'Точность')}</div>
                            <div class="weapon__progress">
                                <div class="weapon__progress-line" style="width: {inventoryWeapons [selectItem.ItemId].accuracy}%"></div>
                            </div>
                        </div>
                    {/if}
                    <div class="box-item-weapon__element">
                        <div>{translateText('player1', 'Дальность')}</div>
                        <div class="weapon__progress">
                            <div class="weapon__progress-line" style="width: {inventoryWeapons [selectItem.ItemId].range}%"></div>
                        </div>
                    </div>
                    {#if inventoryWeapons [selectItem.ItemId].ammo}
                        <div class="box-item-weapon__element">
                            <div>{translateText('player1', 'Патронов в магазине')}</div>
                            <div>{inventoryWeapons [selectItem.ItemId].ammo}</div>
                        </div>
                    {/if}

                {/if}
                <!--<div class="title left">Особенности</div>
                <div class="box-item-weapon__element">
                    <div>Масса</div>
                    <div> 2 кг</div>
                </div>-->
            </div>
            {#if itemsInfo [selectItem.ItemId].functionType === ItemType.Weapons}
            <div class="box-item-weapon__serial">
                <div class="weapon__serial_title">{translateText('player1', 'Серийный номер')}</div>
                <div class="weapon__serial_subtitle">{getNameToData (selectItem, selectItem.arrayName)}</div>
            </div>
            {:else if OtherInfo.Id == otherType.Tent && selectItem.Price}
            <div class="box-item-weapon__serial">
                <div class="weapon__serial_title">{translateText('player1', 'Цена за 1 ед')}</div>
                <div class="weapon__serial_subtitle">${format("money", selectItem.Price)}</div>
            </div>
            {/if}
        </div>
        {#if OtherInfo.Id == otherType.Tent && OtherInfo.IsMyTent && selectItem.arrayName === "other"}
            <div class="item" on:click={onTransfer}><span class="inventoryicons-backpack inventoryicon-use"></span>{translateText('player1', 'забрать')}</div>
        {:else}
            {#if getItemsUse (selectItem) !== false}
                <div class="item" on:click={onUseItem}>{@html getItemsClickInfo (selectItem)}</div>
            {/if}
            {#if getToPut (selectItem.ItemId) !== false && getDropItem (selectItem.arrayName, selectItem.ItemId) !== false && selectItem.arrayName === "inventory"}
                <div class="item" on:click={onToPut}><span class="inventoryicons-near inventoryicon-use"></span>{translateText('player1', 'поставить')}</div>
            {/if}
            {#if OtherInfo.Id != otherType.Tent && (OtherInfo.Id > otherType.None || (maxSlotBackpack > 0 && ItemsData["backpack"].length) || tradeInfo.Active === true) && selectItem.arrayName !== "fastSlots" && selectItem.arrayName !== "accessories"}
                <div class="item" on:click={onTransfer}><span class="inventoryicons-hand inventoryicon-use"></span>{(selectItem.arrayName === "other" || selectItem.arrayName === "backpack" || selectItem.arrayName === "trade") ? translateText('player1', 'взять') : translateText('player1', 'передать')}</div>
            {:else if OtherInfo.Id == otherType.Tent && OtherInfo.IsMyTent && (selectItem.arrayName === "inventory" || selectItem.arrayName === "backpack" )}
                <div class="item" on:click={onTransfer}><span class="inventoryicons-shop-cart inventoryicon-use"></span>{translateText('player1', 'продать')}</div>
            {/if}
            {#if selectItem.Count > 1 && selectItem.arrayName !== "fastSlots"}
                <div class="item" on:click={e => {
                    const splitItem = getItemToIndex(selectItem.index, selectItem.arrayName);
                    if (isStackableItem(splitItem) && withInvPopups((popups) => {
                        popups.openSplit(getPopupSlot(splitItem, selectItem.arrayName), (slot, value) => {
                            executeClient("client.gamemenu.inventory.stack", selectItem.arrayName, selectItem.index, 0, value);
                            itemNoUse(17);
                        });
                    })) {
                        return;
                    }
                    ItemStack = 0;
                    rangeslidercreate (selectItem.Count - 1);
                }}><span class="inventoryicons-razdel inventoryicon-use"></span>{translateText('player1', 'разделить')}</div>
            {/if}
            {#if getDropItem (selectItem.arrayName, selectItem.ItemId) !== false}
                <div class="item" on:click={onDropItem}><span class="inventoryicons-drop inventoryicon-use"></span>{translateText('player1', 'выбросить')}</div>
            {/if}
        {/if}
    </div>
    {:else if selectItem.use === stageItem.useItem && ItemStack !== -1}
    <div bind:this={boxPopup} class="box-stack" 
        style="top: {fixOutToY ($coords.y, boxPopup)}px;left: {fixOutToX ($coords.x, boxPopup)}px;"
        on:mouseenter={e => useInventoryArea = true} on:mouseleave={e => useInventoryArea = false}>
        <div class="box-text">
            <span class='icon inv-slap' />{translateText('player1', 'Разделение предмета')}
        </div>
        <div class="box-number">
            {translateText('player1', 'Кол-во')}: <input type="number" bind:value={StackValue} class="box-number-input" on:input={(event) => handleInputStackChange (event.target.value)} onBlur={onBlurStack} />
        </div>
        {#if selectItem.Count > 2}
        <div class="slider box-slider">
            <input type="range" id="stack" />
        </div>
        {/if}
        <div class="box-between" style="width: 100%">
            <div class="btn-slap" on:click={onStack}>{!ItemStack ? translateText('player1', 'Разделить') : ItemStack == 1 ? translateText('player1', 'Выбросить') : translateText('player1', 'Передать')}</div>
            <div class="box-cancel" on:click={e => ItemStack = -1}>{translateText('player1', 'Отмена')}</div>
        </div>
    </div>
    {/if}

    {#if tradeInfo.Active}
    <div class="dl-trade-overlay">
        <svg width="0" height="0" style="position:absolute;">
            <defs>
                <linearGradient id="ykTabGradActive" gradientTransform="rotate(90)">
                    <stop offset="0%" stop-color="#FFB800"/>
                    <stop offset="100%" stop-color="#FA5C01"/>
                </linearGradient>
                <linearGradient id="inventoryTradeMoney_gradient" x1="15.0011" y1="5.79883" x2="15.0011" y2="24.2091" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#FFB800"/>
                    <stop offset="1" stop-color="#FF5C00"/>
                </linearGradient>
            </defs>
        </svg>

        <div class="dl-trade">
            <div class="yk-block dl-trade-head">
                <div class="yk-tab-block-h">
                    <button on:click={() => tradeTab = 0} class="yk-tab-button" class:active={tradeTab === 0}>
                        <svg class="yk-tab-button-ico" width="20" height="20" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M5 14H15C17.7614 14 20 16.2386 20 19C20 19.5523 19.5523 20 19 20C18.4872 20 18.0645 19.614 18.0067 19.1166L17.9949 18.8237C17.907 17.3072 16.6928 16.093 15.1763 16.0051L15 16H5C3.34315 16 2 17.3431 2 19C2 19.5523 1.55228 20 1 20C0.447715 20 0 19.5523 0 19C0 16.3112 2.12231 14.1182 4.78311 14.0046L5 14H15H5ZM10 0C13.3137 0 16 2.68629 16 6C16 9.31371 13.3137 12 10 12C6.68629 12 4 9.31371 4 6C4 2.68629 6.68629 0 10 0ZM10 2C7.79086 2 6 3.79086 6 6C6 8.20914 7.79086 10 10 10C12.2091 10 14 8.20914 14 6C14 3.79086 12.2091 2 10 2Z"/>
                        </svg>
                        <span class="yk-tab-button-text">ОБМЕН ВЕЩАМИ</span>
                    </button>
                    <button on:click={() => tradeTab = 1} class="yk-tab-button" class:active={tradeTab === 1}>
                        <svg class="yk-tab-button-ico" width="20" height="20" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M9 0H11C12.5977 0 13.9037 1.24892 13.9949 2.82373L14 3V4H17C18.6569 4 20 5.34315 20 7V17C20 18.6569 18.6569 20 17 20H3C1.34315 20 0 18.6569 0 17V7C0 5.34315 1.34315 4 3 4H6V3C6 1.40232 7.24892 0.0963391 8.82373 0.00509269L9 0H11H9ZM18 14H2V17C2 17.5523 2.44772 18 3 18H17C17.5523 18 18 17.5523 18 17V14ZM17 6H3C2.44772 6 2 6.44772 2 7V12H18V7C18 6.44772 17.5523 6 17 6ZM11 2H9C8.48716 2 8.06449 2.38604 8.00673 2.88338L8 3V4H12V3C12 2.48716 11.614 2.06449 11.1166 2.00673L11 2Z"/>
                        </svg>
                        <span class="yk-tab-button-text">ОБМЕН ИМУЩЕСТВОМ</span>
                    </button>
                    <svg on:click={TradeCancel} class="ml-auto dl-trade-close" width="14" height="14" viewBox="0 0 14 14">
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M8.41425 7.00025L13.7072 1.70725C14.0982 1.31625 14.0982 0.68425 13.7072 0.29325C13.3162 -0.09775 12.6842 -0.09775 12.2933 0.29325L7.00025 5.58625L1.70725 0.29325C1.31625 -0.09775 0.68425 -0.09775 0.29325 0.29325C-0.09775 0.68425 -0.09775 1.31625 0.29325 1.70725L5.58625 7.00025L0.29325 12.2933C-0.09775 12.6842 -0.09775 13.3162 0.29325 13.7072C0.48825 13.9022 0.74425 14.0002 1.00025 14.0002C1.25625 14.0002 1.51225 13.9022 1.70725 13.7072L7.00025 8.41425L12.2933 13.7072C12.4882 13.9022 12.7443 14.0002 13.0002 14.0002C13.2562 14.0002 13.5122 13.9022 13.7072 13.7072C14.0982 13.3162 14.0982 12.6842 13.7072 12.2933L8.41425 7.00025Z" fill="#4D5E77"/>
                    </svg>
                </div>
            </div>

            <div class="d-flex mt-20 dl-trade-body" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                <div class="yk-block yk-content dl-trade-left">
                    {#if tradeTab === 0}
                        <div class="d-flex space-between center-align">
                            <div class="yk-text w-6 s-14 dl-muted">ВАШИ ПРЕДМЕТЫ</div>
                            <div class="yk-text w-6 s-14 dl-muted">{dlInvCount} из {tradeDisplaySlots}</div>
                        </div>
                        <div class="dl-grid dl-grid-inv mt-10">
                            {#each ItemsData["inventory"].slice(0, tradeDisplaySlots) as item, index}
                                <Slot
                                    key={index}
                                    item={item}
                                    iconInfo={window.getItem (item.ItemId)}
                                    on:mousedown={(event) => handleMouseDown(event, index, "inventory")}
                                    on:mouseup={handleSlotMouseUp}
                                    on:mouseenter={(event) => handleSlotMouseEnter(event, index, "inventory")}
                                    on:mouseleave={handleSlotMouseLeave} />
                            {/each}
                        </div>
                    {:else}
                        <div class="yk-text w-6 s-14 dl-muted">ВАШЕ ИМУЩЕСТВО</div>
                        <div class="dl-empty-property yk-text s-14 mt-20">Нет имущества для обмена</div>
                    {/if}
                </div>

                <div class="yk-block yk-content d-flex column ml-20 dl-trade-right">
                    <div class="yk-text w-6 s-14 text-center upper dl-muted">ВЫ ОТДАЁТЕ {tradeInfo.WithName}</div>
                    <div class="d-flex center mt-10">
                        <svg width="30" height="30" viewBox="0 0 30 30">
                            <path d="M15 0C6.73141 0 0 6.73141 0 15C0 23.2686 6.73141 30 15 30C23.2686 30 30 23.2686 30 15C30 6.73141 23.2686 0 15 0ZM15 26.8946C8.44215 26.8946 3.10537 21.5579 3.10537 15C3.10537 8.44215 8.44215 3.10537 15 3.10537C21.5579 3.10537 26.8946 8.44215 26.8946 15C26.8946 21.5579 21.5579 26.8946 15 26.8946Z" fill="url(#inventoryTradeMoney_gradient)"/>
                            <path d="M17.5591 14.157C16.8338 13.7541 16.0653 13.4565 15.3029 13.1404C14.8628 12.9607 14.4413 12.7437 14.0694 12.4462C13.338 11.8574 13.4743 10.909 14.3359 10.5309C14.5777 10.4255 14.8318 10.3884 15.0921 10.376C16.09 10.3202 17.0322 10.5061 17.9372 10.94C18.3834 11.157 18.5322 11.0888 18.6872 10.6239C18.8483 10.128 18.9847 9.62596 19.1272 9.1301C19.2264 8.79539 19.1024 8.57224 18.7863 8.43588C18.2099 8.18175 17.6148 7.9958 16.9888 7.90282C16.1768 7.77266 16.1768 7.77266 16.1706 6.95448C16.1644 5.79538 16.1644 5.79538 15.0115 5.80158C14.8442 5.80158 14.6768 5.79538 14.5095 5.80158C13.9702 5.82018 13.8772 5.91315 13.8648 6.45241C13.8586 6.69415 13.8648 6.94208 13.8648 7.18381C13.8586 7.90902 13.8586 7.89662 13.1644 8.14456C11.4909 8.752 10.4558 9.89249 10.3442 11.721C10.245 13.3388 11.088 14.4297 12.4144 15.2231C13.2326 15.7127 14.1376 16.0041 15.0053 16.3884C15.3462 16.5371 15.6686 16.7107 15.9475 16.9462C16.7843 17.6342 16.6293 18.7809 15.6376 19.2148C15.1045 19.4441 14.5467 19.5061 13.9764 19.4317C13.09 19.3202 12.2409 19.0908 11.4475 18.6756C10.9826 18.4338 10.8462 18.4958 10.6851 19.0041C10.5487 19.4441 10.4248 19.8842 10.307 20.3243C10.1458 20.9194 10.2016 21.0619 10.7719 21.3346C11.4909 21.6818 12.2657 21.8615 13.0529 21.9917C13.6665 22.0908 13.6913 22.1156 13.6975 22.7541C13.6975 23.0454 13.7037 23.3367 13.7037 23.6218C13.7099 23.9875 13.8834 24.1983 14.2615 24.2045C14.6892 24.2107 15.1169 24.2107 15.5446 24.2045C15.8917 24.1983 16.0715 24.0061 16.0777 23.6528C16.0777 23.2561 16.0962 22.8594 16.0838 22.4627C16.0653 22.0598 16.2388 21.8553 16.6293 21.7499C17.5219 21.5082 18.2843 21.0247 18.8731 20.3119C20.4847 18.3284 19.8648 15.4338 17.5591 14.157Z" fill="url(#inventoryTradeMoney_gradient)"/>
                        </svg>
                        <div class="yk-input-block ml-10 dl-money">
                            <input type="number" class="yk-input" bind:value={tradeInfo.YourMoney} on:input={(event) => handleInputChange ("YourMoney", event.target.value)} onBlur={onBlur} disabled={!(!tradeInfo.YourStatusChange && !tradeInfo.YourStatus)}>
                            <div class="yk-text w-6 ml-10 dl-muted"> / {$charMoney}$</div>
                        </div>
                    </div>
                    <div class="d-flex center mt-10">
                        <div class="dl-grid dl-grid-give">
                            {#each ItemsData["trade"] as item, index}
                                <Slot
                                    key={index}
                                    item={item}
                                    iconInfo={window.getItem (item.ItemId)}
                                    on:mousedown={(event) => handleMouseDown(event, index, "trade")}
                                    on:mouseup={handleSlotMouseUp}
                                    on:mouseenter={(event) => handleSlotMouseEnter(event, index, "trade")}
                                    on:mouseleave={handleSlotMouseLeave} />
                            {/each}
                        </div>
                    </div>
                    <div class="yk-text w-6 s-14 text-center upper mt-20 dl-muted">ВЫ ПОЛУЧИТЕ</div>
                    <div class="yk-scroll playerInventory-trade-scroll mt-10 dl-receive">
                        {#if tradeInfo.WithMoney > 0}
                            <div class="yk-text list-mt-5">Деньги: <span class="menu-color-green">{tradeInfo.WithMoney}</span>$</div>
                        {/if}
                        {#each dlReceiveItems as name}
                            <div class="yk-text mt-5">{name}</div>
                        {/each}
                    </div>
                    <div class="d-flex center mt-auto dl-trade-foot">
                        <div class="yk-checkbox-block" on:click={() => tradeInfo.YourStatus ? TradeCancel() : TradeSelect()}>
                            <input type="checkbox" class="yk-checkbox" checked={tradeInfo.YourStatus} disabled style="pointer-events: none;">
                            <span class="yk-checkbox-text">Готов к обмену</span>
                        </div>
                        <div class="dl-trade-btns">
                            <button on:click={TradeSelect} disabled={!(tradeInfo.YourStatus && tradeInfo.WithStatus) || tradeInfo.YourStatusChange} class="yk-btn s-15 green dl-btn">Подтвердить</button>
                            <button on:click={TradeCancel} class="yk-btn s-15 purple ml-10 dl-btn">Отменить</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="dl-trade-warn">
                <div class="yk-text s-16">
                    <div>Каждый обмен совершается на Ваш страх и риск, не доверяйте людям, которые представляются администрацией или медиа и требуют им что-то передать.</div>
                    <div>В случае обмана имущество Вам возвращено не будет, администрация — не гарант Ваших договоров и сделок.</div>
                </div>
            </div>
        </div>
    </div>
    {:else}
    <div class="box-KeyInfo">
        <div class="KeyInfo text">Ctrl</div>
        {translateText('player1', 'Скрыть')}
    </div>
    <div class="box-between">
        <div class="box-width-457 accessories box-column" style="position: {moveBlock["accessories"][0] == null ? "unset" : "unset"}">
            <div class="box-accessories" style="top: {moveBlock["accessories"][0]}px;left: {moveBlock["accessories"][1]}px;" on:mousedown={(event) => handleMouseDownBlock(event, "box-accessories", "accessories")} on:mouseup={setAccessories} on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                <div class={"skin " + (Bool($charGender) || "women")} />
                <div class="inventory__accessories">
                    <div class="box-column">
                        <div class="inventory__title">{translateText('player1', 'Персонаж')}</div>
                        <div class="inventory__text">{translateText('player1', 'Одежда, надетая на персонажа')}.</div>
                    </div>
                    <div class="box-between box-align-center">
                        <Slot
                        item={ItemsData["accessories"][clothes.Masks.slotId]}
                        iconInfo={window.getItem (ItemsData["accessories"][clothes.Masks.slotId].ItemId)}
                        defaultIcon={clothes.Masks.icon}
                        defaultName={translateText('player1', 'маска')}
                        on:mousedown={(event) => handleMouseDown(event, clothes.Masks.slotId, "accessories")}
                        on:mouseup={handleSlotMouseUp}
                        on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Masks.slotId, "accessories")}
                        on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Armors.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Armors.slotId].ItemId)}
                            defaultIcon={clothes.Armors.icon}
                            defaultName={translateText('player1', 'бронежилет')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Armors.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Armors.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Bags.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Bags.slotId].ItemId)}
                            defaultIcon={clothes.Bags.icon}
                            defaultName={translateText('player1', 'рюкзак')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Bags.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Bags.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                    </div>
                    <div class="inventory__accessories_lines"></div>
                    
                    <div class="inventory_grid">
                        <Slot
                            item={ItemsData["accessories"][clothes.Ears.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Ears.slotId].ItemId)}
                            defaultIcon={clothes.Ears.icon}
                            defaultName={translateText('player1', 'уши')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Ears.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Ears.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />  
                        <Slot
                            item={ItemsData["accessories"][clothes.Hats.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Hats.slotId].ItemId)}
                            defaultIcon={clothes.Hats.icon}
                            defaultName={translateText('player1', 'шапка')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Hats.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Hats.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
    
                        <Slot
                            item={ItemsData["accessories"][clothes.Glasses.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Glasses.slotId].ItemId)}
                            defaultIcon={clothes.Glasses.icon}
                            defaultName={translateText('player1', 'очки')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Glasses.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Glasses.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Accessories.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Accessories.slotId].ItemId)}
                            defaultIcon={clothes.Accessories.icon}
                            defaultName={translateText('player1', 'шея')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Accessories.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Accessories.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Undershirts.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Undershirts.slotId].ItemId)}                               
                            defaultIcon={clothes.Undershirts.icon}
                            defaultName={translateText('player1', 'футболка')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Undershirts.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Undershirts.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Tops.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Tops.slotId].ItemId)}
                            defaultIcon={clothes.Tops.icon}
                            defaultName={translateText('player1', 'верх')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Tops.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Tops.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Watches.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Watches.slotId].ItemId)}
                            defaultIcon={clothes.Watches.icon}
                            defaultName={translateText('player1', 'часы')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Watches.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Watches.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Legs.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Legs.slotId].ItemId)}
                            defaultIcon={clothes.Legs.icon}
                            defaultName={translateText('player1', 'штаны')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Legs.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Legs.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Bracelets.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Bracelets.slotId].ItemId)}
                            defaultIcon={clothes.Bracelets.icon}
                            defaultName={translateText('player1', 'браслет')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Bracelets.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Bracelets.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />

                        <Slot
                            item={ItemsData["accessories"][clothes.Torsos.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Torsos.slotId].ItemId)}
                            defaultIcon={"inv-item-hand-right"}
                            defaultName={translateText('player1', 'перчатки')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Torsos.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Torsos.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                        <Slot
                            item={ItemsData["accessories"][clothes.Shoes.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Shoes.slotId].ItemId)}
                            defaultIcon={clothes.Shoes.icon}
                            defaultName={translateText('player1', 'обувь')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Shoes.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Shoes.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                    </div>
                    <div class="inventory__accessories_line"></div>
                    <div class="box-center">  
                        <Slot
                            item={ItemsData["accessories"][clothes.Suit.slotId]}
                            iconInfo={window.getItem (ItemsData["accessories"][clothes.Suit.slotId].ItemId)}
                            defaultIcon={clothes.Suit.icon}
                            defaultName={translateText('player1', 'украшения')}
                            on:mousedown={(event) => handleMouseDown(event, clothes.Suit.slotId, "accessories")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, clothes.Suit.slotId, "accessories")}
                            on:mouseleave={handleSlotMouseLeave} />
                    </div>
                </div>
            </div>
        </div>
        <div class="e-player">
            <div class="box-absolute-player" style="position: absolute;top: {moveBlock["inventory"][0]}px;left: {moveBlock["inventory"][1]}px;" on:mousedown={(event) => handleMouseDownBlock(event, "box-absolute-player", "inventory")}>
                <div class="box-column" style="opacity: {invOpacity}">
                    <div class="inventory__title">{translateText('player1', 'Инвентарь')}</div>
                    <div class="inventory__text"><span class="inventoryicons-user inventory__icon"></span>{translateText('player1', 'Предметы, которые находятся у персонажа')}.</div>
                </div>
                <div class="box-player" style="opacity: {invOpacity}" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    {#each ItemsData["inventory"] as item, index}
                        <Slot
                            key={index}
                            item={item}
                            iconInfo={window.getItem (item.ItemId)}
                            on:mousedown={(event) => handleMouseDown(event, index, "inventory")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, index, "inventory")}
                            on:mouseleave={handleSlotMouseLeave} />
                    {/each}
                </div>
                {#if maxSlotBackpack > 0 && ItemsData["backpack"].length && ItemsData["backpack"][0] !== undefined && ItemsData["backpack"][0].use !== undefined} <!--  || (ItemsData["backpack"][0].use === false && OtherInfo.Id === otherType.None) -->
                    <div style="opacity: {invOpacity}">
                        <div class="box-column">
                            <div class="inventory__title">{translateText('player1', 'Рюкзак')}</div>
                            <div class="inventory__text"><span class="inventoryicons-backpack inventory__icon"></span>{translateText('player1', 'Переносное хранилище предметов')}.</div>
                        </div>
                        <div class="box-other box-between inventory__box_backpack" style="opacity: {!ItemsData["backpack"][0].use ? "0.5": 1}" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                            <div class="box-list backpack">
                            {#each ItemsData["backpack"] as item, index}
                                <Slot
                                    key={index}
                                    item={item}
                                    iconInfo={window.getItem (item.ItemId)}
                                    on:mousedown={(event) => handleMouseDown(event, index, "backpack")}
                                    on:mouseup={handleSlotMouseUp}
                                    on:mouseenter={(event) => handleSlotMouseEnter(event, index, "backpack")}
                                    on:mouseleave={handleSlotMouseLeave} />
                            {/each}
                            </div>
                        </div>
                    </div>
                {/if}
            </div>
        </div>
        {#if tradeInfo.Active === false}
            <div class="box-width-457 box-other-main">
                <div class="other">
                    
                    {#if OtherInfo.Id > otherType.None}
                        <!--<div class="box-between">
                            <div class="box-column">
                                <div class="inventory__title">Машина</div>
                                <div class="inventory__text"><span class="inventoryicons-car inventory__icon"></span>Toyota Supra (LV2281337)<span class="inventoryicons-padlock inventory__icon carlock" style="color: {true ? "#CDF15C" : "#5CC48B"}"></span></div>
                            </div>
                            <div class="box-column box-control">
                                <span class="inventoryicons-top inventory__icon"></span>
                                <div class="box-flex inventory__text">
                                    <span class="inventoryicons-open-box inventory__icon"></span>
                                    12/15
                                </div>
                            </div>
                        </div> -->
                        <div class="box-other" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                            
                            <div class="box-between height-box">
                                <div class="box-column height-box">
                                    <div class="inventory__title">{otherName[OtherInfo.Id].name}</div>
                                    <div class="inventory__text"><span class="{otherName[OtherInfo.Id].icon} inventory__icon"></span>{otherName[OtherInfo.Id].descr}</div>
                                </div>
                            </div>
                            <div class="box-list">
                                {#each ItemsData["other"] as item, index}
                                    <Slot
                                        key={index}
                                        item={item}
                                        iconInfo={window.getItem (item.ItemId)}
                                        on:mousedown={(event) => handleMouseDown(event, index, "other")}
                                        on:mouseup={handleSlotMouseUp}
                                        on:mouseenter={(event) => handleSlotMouseEnter(event, index, "other")}
                                        on:mouseleave={handleSlotMouseLeave} />
                                {/each}
                            </div>
                        </div>
                    {/if}
                </div>
           </div>
        {:else}
        <div class="box-width-457 box-other-trade">
            <div class="box-width-356 trade">
                <div class="box-between" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    <div class="box-column">
                        <div class="inventory__title">{translateText('player1', 'Обмен с')} {tradeInfo.WithName}</div>
                        <div class="inventory__text"><span class="trade-square" class:active={tradeInfo.YourStatus}>{@html !tradeInfo.YourStatus ? "&#10006;" : "&#10003;"}</span>{!tradeInfo.YourStatus ? translateText('player1', 'Не готов к обмену') : translateText('player1', 'Готов к обмену')}</div>
                    </div>
                    <div class="box-column box-control">
                        <span class="inventoryicons-top inventory__icon" style="opacity:0"></span>
                        <div class="box-flex inventory__text">
                            <span class="inventoryicons-open-box inventory__icon"></span>
                            {translateText('player1', 'Вы отдаёте')}
                        </div>
                    </div>
                </div>
                <div class="box-trade" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    {#each ItemsData["trade"] as item, index}
                        <Slot
                            key={index}
                            item={item}
                            iconInfo={window.getItem (item.ItemId)}
                            on:mousedown={(event) => handleMouseDown(event, index, "trade")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, index, "trade")}
                            on:mouseleave={handleSlotMouseLeave} />
                    {/each}
                </div>
                <div class="box-input margin-top-8" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    
                    <input type="number" bind:value={tradeInfo.YourMoney} class="input" on:input={(event) => handleInputChange ("YourMoney", event.target.value)} onBlur={onBlur} placeholder="Сумма для перевода" disabled={!(!tradeInfo.YourStatusChange && !tradeInfo.YourStatus)} />
                    <div class="box-icon">
                        <span class="icon-dollar" />
                    </div>
                </div>
                <div class="box-between" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    <div class="box-column">
                        <div class="inventory__title">{translateText('player1', 'Предметы')} {tradeInfo.WithName}</div>
                        <div class="inventory__text"><span class="trade-square" class:active={tradeInfo.WithStatus}>{@html !tradeInfo.WithStatus ? "&#10006;" : "&#10003;"}</span>{!tradeInfo.WithStatus ? translateText('player1', 'Не готов к обмену') : translateText('player1', 'Готов к обмену')}</div>
                    </div>
                    <div class="box-column box-control">
                        <span class="inventoryicons-top inventory__icon" style="opacity:0"></span>
                        <div class="box-flex inventory__text">
                            <span class="inventoryicons-delivery-box inventory__icon"></span>
                            {translateText('player1', 'Вы получите')}
                        </div>
                    </div>
                </div>
                <div class="box-trade margin-top-8" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    {#each ItemsData["with_trade"] as item, index}
                        <Slot
                            key={index}
                            item={item}
                            iconInfo={window.getItem (item.ItemId)}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, index, "with_trade")}
                            on:mouseleave={handleSlotMouseLeave} />
                    {/each}
                </div>
                <div class="box-input margin-top-8" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                    <input type="number" value={tradeInfo.WithMoney} class="input" placeholder="0" disabled />
                    <div class="box-icon">
                        <span class="icon-dollar" />
                    </div>
                </div>
                {#if tradeInfo.Active}
                    <div class="btn-box-trade" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
                        {#if tradeInfo.YourStatus === true && tradeInfo.WithStatus === true}
                        <div class="btn-trade" style="opacity: {tradeInfo.YourStatusChange ? "0.5" : 1}" on:click={TradeSelect}>{translateText('player1', 'Подтвердить')}</div>
                        {:else}
                        <div class="btn-trade" style="opacity: {tradeInfo.YourStatus ? "0.5" : 1}" on:click={TradeSelect}>{translateText('player1', 'Готов')}</div>
                        {/if}
                        <div class="btn-trade red" style="opacity: {!tradeInfo.YourStatusChange && !tradeInfo.YourStatus ? "0.5" : 1}" on:click={TradeCancel}>{translateText('player1', 'Отменить')}</div>
                    </div>                    
                {/if}
            </div>
        </div>
        {/if}
    </div>
    <div class="box-footer">
        <div class="box-width-457" />
        <div class="box-width-617" style="opacity: {invOpacity}" on:mouseenter={e => mainInventoryArea = true} on:mouseleave={e => mainInventoryArea = false}>
            <div class="box-quickuse">
                {#each ItemsData["fastSlots"] as item, index}
                    <div class="fastslots">
                        {#if index != -1}<div class="id">{index+1}</div>{/if}
                        <Slot
                            key={index}
                            index={fastSlots [index]}
                            item={item}
                            iconInfo={window.getItem (item.ItemId)}
                            defaultStyle="smoll"
                            on:mousedown={(event) => handleMouseDown(event, index, "fastSlots")}
                            on:mouseup={handleSlotMouseUp}
                            on:mouseenter={(event) => handleSlotMouseEnter(event, index, "fastSlots")}
                            on:mouseleave={handleSlotMouseLeave} />
                    </div>
                {/each}
            </div>
        </div>
        
        <div class="box-width-457">
            
        </div>
    </div>
    {/if}
</div>
{/if}

<style>
    :global(#box-menu.inventory-trade-open) {
        background: transparent !important;
        padding: 0 !important;
    }

    :global(#box-menu.inventory-trade-open .box-nav) {
        display: none !important;
    }

    :global(#box-menu.inventory-trade-open > :not(.box-inventory)) {
        display: none !important;
    }

    .box-inventory.inventory-trade-only {
        width: 100%;
        height: 100%;
        background: transparent !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    .dl-trade-overlay {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 50;
        font-family: Montserrat, 'Geometria Regular', sans-serif;
        background: transparent;
        pointer-events: none;
    }

    .dl-trade-overlay > * {
        pointer-events: auto;
    }
    .dl-trade {
        display: flex;
        flex-direction: column;
        align-items: center;
        position: relative;
    }

    /* yk-block / content */
    .dl-trade :global(.yk-block) {
        background: #1D2634;
        border-radius: 10px;
        border: 1px solid #30343A;
    }
    .dl-trade :global(.yk-content) {
        padding: 10px;
    }

    .dl-trade-head {
        background: radial-gradient(122.31% 217.44% at 1.56% 94.83%, #293342 0%, #121720 100%) !important;
        width: 718px;
    }

    /* tabs */
    .yk-tab-block-h {
        display: flex;
        align-items: center;
        padding: 0px 20px;
    }
    .yk-tab-button {
        position: relative;
        display: inline-flex;
        align-items: center;
        padding: 15px 15px;
        font-family: Montserrat, 'Geometria Regular', sans-serif;
        font-weight: 600;
        font-size: 14px;
        color: #4D5E77;
        fill: #4D5E77;
        background: none;
        border: none;
        outline: none;
        box-shadow: none;
        appearance: none;
        -webkit-appearance: none;
        cursor: pointer;
    }
    .yk-tab-button:hover {
        color: #7C98C2;
        fill: #7C98C2;
    }
    .yk-tab-button.active {
        color: #FFF;
        fill: url(#ykTabGradActive);
    }
    .yk-tab-button.active:before {
        content: '';
        position: absolute;
        width: 130%;
        height: 3px;
        top: -1px;
        left: 50%;
        transform: translateX(-50%);
        border-radius: 50%;
        background: linear-gradient(to left, transparent 0%, #FF7A00 36.98%, #FFB800 52.08%, #FF7A00 65.62%, transparent 100%);
        pointer-events: none;
    }
    .yk-tab-button.active:after {
        content: '';
        position: absolute;
        width: 150%;
        height: 100%;
        top: -1px;
        left: 50%;
        transform: translateX(-50%);
        background: radial-gradient(ellipse at top, rgba(255, 46, 0, 0.48) 10%, rgba(255, 61, 0, 0.14) 35%, transparent 55%);
        pointer-events: none;
    }
    .yk-tab-button-text {
        position: relative;
        z-index: 2;
        pointer-events: none;
    }
    .yk-tab-button-ico {
        position: relative;
        z-index: 2;
        fill: inherit;
        margin-right: 5px;
        pointer-events: none;
    }
    .dl-trade-close {
        cursor: pointer;
    }

    /* layout blocks */
    .dl-trade-left {
        width: 360px;
        height: 478px;
        box-sizing: border-box;
    }
    .dl-trade-right {
        width: 300px;
        height: 478px;
        box-sizing: border-box;
    }

    /* item grids */
    .dl-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-content: flex-start;
    }
    .dl-grid-inv {
        width: 100%;
        max-height: none;
        overflow: visible;
        padding-right: 0;
    }
    .dl-grid-inv::-webkit-scrollbar {
        width: 7px;
    }
    .dl-grid-inv::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
        border-radius: 1px;
    }
    .dl-grid-inv::-webkit-scrollbar-thumb {
        background: #37425F;
        border-radius: 1px;
    }
    .dl-grid-give {
        width: 246px;
    }

    .dl-grid :global(.box-item) {
        width: 76px !important;
        height: 76px !important;
        min-width: 76px !important;
        min-height: 76px !important;
        margin: 0 !important;
        background: linear-gradient(360deg, rgba(36, 48, 65, 0.84) 0%, rgba(31, 45, 66, 0.84) 186%) !important;
        border: 1px solid #495269 !important;
        border-radius: 0 !important;
        box-sizing: border-box;
    }

    .dl-muted {
        color: #495779;
    }

    .dl-money {
        width: 207px;
    }

    .dl-receive {
        height: 145px;
        width: 100%;
        overflow-y: auto;
        box-sizing: border-box;
    }

    .dl-trade-foot {
        position: relative;
        width: 100%;
    }
    .dl-trade-btns {
        position: absolute;
        left: 50%;
        bottom: -55px;
        transform: translateX(-50%);
        display: flex;
    }
    .dl-btn {
        width: 150px;
    }
    .dl-empty-property {
        color: #4D5E77;
        text-align: center;
    }

    .dl-trade-warn {
        margin-top: 50px;
        width: 688px;
        background: rgba(165, 0, 0, 0.41);
        border-radius: 9px;
        padding: 15px;
        text-align: center;
        box-sizing: border-box;
    }
    .dl-trade-warn :global(div) {
        line-height: 1.35;
    }

    /* yk-text */
    .dl-trade :global(.yk-text) {
        font-family: Montserrat, 'Geometria Regular', sans-serif;
        font-size: 14px;
        color: #fff;
        text-transform: none;
    }
    .dl-trade :global(.yk-text.w-6) { font-weight: 600; }
    .dl-trade :global(.yk-text.s-14) { font-size: 14px; }
    .dl-trade :global(.yk-text.s-15) { font-size: 15px; }
    .dl-trade :global(.yk-text.s-16) { font-size: 16px; }
    .dl-trade :global(.yk-text.upper) { text-transform: uppercase; }
    .dl-trade :global(.menu-color-green) { color: #4eff00 !important; }

    /* yk-input */
    .yk-input-block {
        display: flex;
        align-items: center;
        padding: 10px;
        background: #171D27;
        box-shadow: inset 0px 4px 4px rgba(0, 0, 0, 0.07);
        border-radius: 4px;
        border: none;
        box-sizing: border-box;
    }
    .yk-input {
        min-width: 0px;
        flex: 1;
        background: none;
        border: none;
        outline: none;
        box-shadow: none;
        appearance: none;
        -webkit-appearance: none;
        font-family: Montserrat, 'Geometria Regular', sans-serif;
        font-weight: 500;
        font-size: 16px;
        color: #fff;
        resize: none;
    }
    .yk-input::placeholder { color: #2F3C4F; }
    .yk-input::-webkit-outer-spin-button,
    .yk-input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
    }

    /* checkbox */
    .yk-checkbox-block {
        display: flex;
        align-items: center;
        cursor: pointer;
    }
    .yk-checkbox {
        position: relative;
        height: 23px;
        width: 23px;
        appearance: none;
        -webkit-appearance: none;
        border: none;
        background: #161B23;
        box-shadow: inset 0px 4px 4px rgba(0, 0, 0, 0.07);
        border-radius: 3px;
    }
    .yk-checkbox-text {
        margin-left: 5px;
        font-family: Montserrat, 'Geometria Regular', sans-serif;
        font-weight: 500;
        font-size: 15px;
        color: #fff;
    }
    .yk-checkbox:checked {
        background: linear-gradient(180deg, #FFB800 0%, #FF5C00 100%);
        box-shadow: none;
    }
    .yk-checkbox:checked:before {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        height: 16px;
        width: 16px;
        background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'><path d='M7.6 13.6 4 10l-1.4 1.4 5 5L17.4 6.6 16 5.2z' fill='white'/></svg>") no-repeat center;
        background-size: 100% 100%;
    }

    /* buttons */
    .yk-btn {
        display: inline-flex;
        justify-content: center;
        align-items: center;
        background: none;
        border: none;
        outline: none;
        box-shadow: none;
        appearance: none;
        -webkit-appearance: none;
        padding: 10px 30px;
        font-family: Montserrat, 'Geometria Regular', sans-serif;
        font-weight: 500;
        font-size: 20px;
        color: #fff;
        text-shadow: 0px 1px 2px rgba(0, 103, 47, 0.46);
        text-align: center;
        background: linear-gradient(270deg, #2D3957 0%, #4C6283 100%);
        border-radius: 4px;
        cursor: pointer;
    }
    .yk-btn.s-15 { font-size: 15px; }
    .yk-btn.green { background: linear-gradient(270deg, #00CE3A 0%, #BDFF00 100%); }
    .yk-btn.green:hover { box-shadow: -2px 1px 31px rgba(51, 255, 0, 0.46); }
    .yk-btn.purple { background: linear-gradient(270deg, #AC43FF 0%, #4232FF 100%); }
    .yk-btn.purple:hover { box-shadow: -2px 1px 31px #4232FF; }
    .yk-btn:disabled, .yk-btn[disabled] {
        opacity: 0.7;
        box-shadow: none !important;
        cursor: default;
    }

    /* helpers */
    .d-flex { display: flex; }
    .d-flex.column { flex-direction: column; }
    .d-flex.center { align-items: center; justify-content: center; }
    .d-flex.center-align { align-items: center; }
    .d-flex.space-between { justify-content: space-between; }
    .ml-10 { margin-left: 10px; }
    .ml-20 { margin-left: 20px; }
    .ml-auto { margin-left: auto; }
    .mt-5 { margin-top: 5px; }
    .mt-10 { margin-top: 10px; }
    .mt-20 { margin-top: 20px; }
    .mt-auto { margin-top: auto; }
    .text-center { text-align: center; }
    .list-mt-5 { margin-top: 5px; }
    .list-mt-5:first-child { margin-top: 0px; }
</style>