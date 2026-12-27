
import { ItemType, ItemId } from 'json/itemsInfo.js'

const ALCOCLUB = "package://cef/AlcoClub/";

const itemIdToClubBarImg = {
	[ItemId.LcnDrink1]: ALCOCLUB + "img/asti.svg",
	[ItemId.LcnDrink2]: ALCOCLUB + "img/martini.svg",
	[ItemId.LcnDrink3]: ALCOCLUB + "img/rum.svg",
	[ItemId.RusDrink1]: ALCOCLUB + "img/vodka.svg",
	[ItemId.RusDrink2]: ALCOCLUB + "img/samogon.svg",
	[ItemId.RusDrink3]: ALCOCLUB + "img/erofeich.svg",
	[ItemId.RusDrink4]: ALCOCLUB + "img/medovukha.svg",
	[ItemId.YakDrink1]: ALCOCLUB + "img/sake.svg",
	[ItemId.YakDrink2]: ALCOCLUB + "img/martini.svg",
	[ItemId.YakDrink3]: ALCOCLUB + "img/tequila.svg",
	[ItemId.ArmDrink1]: ALCOCLUB + "img/whiskey.svg",
	[ItemId.ArmDrink2]: ALCOCLUB + "img/wine.svg",
	[ItemId.ArmDrink3]: ALCOCLUB + "img/wine.svg",
	[ItemId.MexDrink1]: ALCOCLUB + "img/tequila.svg",
	[ItemId.MexDrink2]: ALCOCLUB + "img/rum.svg",
	[ItemId.MexDrink3]: ALCOCLUB + "img/beer.png",
	[ItemId.AmoreDrink1]: ALCOCLUB + "img/amore.svg",
	[ItemId.MartiniDrink2]: ALCOCLUB + "img/martini.svg",
	[ItemId.AstiDrink2]: ALCOCLUB + "img/asti.svg",
	[ItemId.CinzaroDrink3]: ALCOCLUB + "img/chinzaro.svg",
	[ItemId.BaroloDrink4]: ALCOCLUB + "img/barolo.svg",
	[ItemId.SakeDrink4]: ALCOCLUB + "img/sake.svg",
	[ItemId.TequilaDrink4]: ALCOCLUB + "img/tequila.svg",
};

const Bool = (text) => {
    return String(text).toLowerCase() === "true";
}

export const getPngToItemId = (data) => {
    let title = data.Name;
    let png = data.Png;

    switch (data.Type)
    {
        case 0:
            const itemInfo = window.getItem (data.ItemId)
            png = getPng (data, itemInfo);

            if (title.length < 1) {
                if (data.ItemId === ItemId.CarCoupon) {
                    title = data.Data.toLowerCase();
                } else {
                    title = itemInfo.Name;
                }
            }
            break;
        case 1:
            switch (data.ItemId)
            {
                case 1:
                    png = document.cloud + "img/roulette/items_13.png";
                    if (title.length < 1)
                        title = "VIP Silver";
                    break;
                case 2:
                    png = document.cloud + "img/roulette/items_14.png";
                    if (title.length < 1)
                        title = "VIP Gold";
                    break;
                case 3:
                    png = document.cloud + "img/roulette/items_15.png";
                    if (title.length < 1)
                        title = "VIP Platinum";
                    break;
                case 4:
                    png = document.cloud + "img/roulette/items_16.png";
                    if (title.length < 1)
                        title = "VIP Diamond";
                    break;
            }
            break;
        case 2:
            png = document.cloud + "img/roulette/items_0.png";
            if (title.length < 1)
                title = "Игровая валюта";
            break;
        case 3:
            png = document.cloud + "img/roulette/items_5.png";
            if (title.length < 1)
                title = "DP";
            break;
    }
    return {
        name: title,
        png: png
    }
}

export const isPng = (url) => {
    return /^((ftp|http|https):\/\/)?(www\.)?([A-Za-zА-Яа-я0-9]{1}[A-Za-zА-Яа-я0-9\-]*\.?)*\.{1}[A-Za-zА-Яа-я0-9-]{2,8}(\/([\w#!:.?+=&%@!\-\/])*)?/.test(url);
}

export const getPng = (localItem, iconInfo) => {
    try {
        if (localItem.ItemId === ItemId.Spank)
            return ALCOCLUB + "img/tonic.svg";
        if (localItem.ItemId === ItemId.WeakPainkiller)
            return "package://interface/lifehud/Inventory/UI/Items/pills.svg";
        if (itemIdToClubBarImg[localItem.ItemId] !== undefined)
            return itemIdToClubBarImg[localItem.ItemId];
        if (localItem.ItemId === ItemId.Beer)
            return ALCOCLUB + "img/vodka.svg";

        if (localItem.ItemId !== ItemId.BodyArmor && iconInfo.functionType === ItemType.Clothes) {
            let pngDirectory = "inventoryItems/clothes";
            
            let dataParse;
            if (localItem.Data.split("_").length) 
                dataParse = localItem.Data.split("_");
    
            
            let drawableId = 0;
            let textureId = 0;

            if (dataParse[0] != undefined)
                drawableId = Number (dataParse[0]);

            if (dataParse[1] != undefined)
                textureId = Number (dataParse[1]);

            if (Bool (dataParse[2])) 
                pngDirectory += "/male"
            else 
                pngDirectory += "/female"
            
            switch (localItem.ItemId) {
                case ItemId.Mask:
                    pngDirectory += "/masks"
                    break;
                case ItemId.Glasses:
                    pngDirectory += "/glasses"
                    break;                 
                case ItemId.Ears:
                    pngDirectory += "/ears"
                    break;
                case ItemId.Jewelry:
                    pngDirectory += "/accessories"
                    break;                   
                case ItemId.Bracelets:
                    pngDirectory += "/bracelets"
                    break;
                case ItemId.Hat:
                    pngDirectory += "/hats"
                    break;
                case ItemId.Leg:
                    pngDirectory += "/legs"
                    break;
                case ItemId.Feet:
                    pngDirectory += "/shoes"
                    break;  
                case ItemId.Top:
                    pngDirectory += "/tops"
                    break;
                case ItemId.Undershit:
                    pngDirectory += "/undershit"
                    break;
                case ItemId.Watches:
                    pngDirectory += "/watches"
                    break;                    
                case ItemId.Bag:
                    pngDirectory += "/bags"
                    break;
                case ItemId.Gloves:
                    pngDirectory += "/gloves"
                    break;
            }
            pngDirectory += `/${drawableId}_${textureId}`
            return document.cloud + pngDirectory + '.png';
        } else if (localItem.ItemId === ItemId.CarCoupon) {
            return document.cloud + "inventoryItems/vehicle" + `/${localItem.Data.toLowerCase()}.png`;
        }
        // File icons (lifehud Inventory/UI/Items) — junk.png, metaldetector.png, etc.
        if (iconInfo && iconInfo.Icon && /\.(png|svg|jpg|webp)$/i.test(iconInfo.Icon)) {
            return "package://interface/lifehud/Inventory/UI/Items/" + iconInfo.Icon.replace(/^.*[\\/]/, "");
        }
        return document.cloud + "inventoryItems/items" + `/${localItem.ItemId}.png`;
    }
    catch (e) 
    {
        console.log("asdas - " + e.toString())
    }
}