function emptySlot() {
    return { id: "E", name: "", ico: "E", count: 0, weight: 0 };
}

function itemSlot(id, name, ico, count, weight) {
    return { id: id, name: name, ico: ico, count: count, weight: weight };
}

function clothesSlot(name, ico, filled, slot) {
    if (!filled) {
        return emptySlot();
    }
    return { id: "I_CLOTHES", name: name, ico: ico, count: 1, weight: 0, slot: slot };
}

function getInventoryMockData() {
    var items = [];
    var i;
    for (i = 0; i < 20; i++) {
        items.push(emptySlot());
    }
    items[0] = itemSlot("I_FOOD", "Бургер", "item-burger.svg", 3, 0.3);
    items[1] = itemSlot("I_FOOD", "Пиво", "item-beer.svg", 2, 0.5);
    items[2] = itemSlot("I_MED", "Бинт", "item-bandage.svg", 5, 0.2);
    items[3] = itemSlot("I_MED", "Аптечка", "item-firstaidkit.svg", 1, 1.2);
    items[4] = itemSlot("I_OTHER", "Сигареты", "item-sig.svg", 1, 0.1);
    items[5] = itemSlot("I_TOOL", "Фонарик", "torch.svg", 1, 0.4);
    items[6] = itemSlot("I_TOOL", "Гаечный ключ", "wrench.svg", 1, 0.8);
    items[7] = itemSlot("I_FOOD", "Вода", "item-beer.svg", 4, 0.5);

    var weight = 0;
    for (i = 0; i < items.length; i++) {
        if (items[i].id !== "E" && items[i].count > 0) {
            weight += items[i].weight * items[i].count;
        }
    }

    return {
        type: "playerInventory",
        enableCenterInventory: false,
        weight: Math.round(weight * 100) / 100,
        maxWeight: 10,
        player: {
            mood: 72,
            satiety: 58
        },
        clothes: {
            glasses: clothesSlot("Очки", "clothes-accessories.svg", false, -1),
            hat: clothesSlot("Шапка", "clothes_work_pack.svg", true, 0),
            mask: clothesSlot("Маска", "clothes-accessories.svg", false, 1),
            ears: clothesSlot("Серьги", "clothes-accessories.svg", false, -2),
            top: clothesSlot("Торс", "clothes_work_pack.svg", true, 11),
            armor: clothesSlot("Броня", "emt_kit.svg", false, 9),
            under: clothesSlot("Рубашка", "clothes_work_pack.svg", true, 8),
            legs: clothesSlot("Ноги", "clothes_work_pack.svg", true, 4),
            foot: clothesSlot("Обувь", "clothes_work_pack.svg", true, 6),
            watch: clothesSlot("Часы", "clothes-watch.svg", true, -6),
            accessories: clothesSlot("Аксессуары", "clothes-accessories.svg", true, 7),
            bracelets: clothesSlot("Браслет", "clothes-accessories.svg", false, -7),
            gloves: clothesSlot("Перчатки", "clothes_work_pack.svg", false, 12)
        },
        weapons: [emptySlot(), emptySlot(), emptySlot()],
        items: items
    };
}
