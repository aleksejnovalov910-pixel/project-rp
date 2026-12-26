/** Каталог 24/7 — 1:1 с Damp LIFE shop_product MOCK */
(function () {
    var FOOD = 'categoryFood';
    var HOUSE = 'categoryHouse';
    var TOOLS = 'categoryTools';
    var OTHER = 'categoryOther';

  window.SHOP247_DAMP_CATALOG = [
    { name: 'Чипсы', categoryId: FOOD, ico: 'item-chips.png', defaultPrice: 50, data: [{ type: 'text', text: 'Закуска.' }, { type: 'satiety', value: 10 }, { type: 'weight', v: 0.1 }], busKeys: ['Чипсы'] },
    { name: 'Бургер', categoryId: FOOD, ico: 'item-burger.svg', defaultPrice: 109, data: [{ type: 'text', text: 'Готовый бургер.' }, { type: 'satiety', value: 40 }, { type: 'weight', v: 0.1 }], busKeys: ['Бургер'] },
    { name: 'Шоколадка', categoryId: FOOD, ico: 'chocolate.png', defaultPrice: 61, data: [{ type: 'text', text: 'Сладости.' }, { type: 'satiety', value: 5 }, { type: 'mood', value: 10 }, { type: 'weight', v: 0.1 }], busKeys: ['Шоколадка', 'Шоколад'] },
    { name: 'Пицца', categoryId: FOOD, ico: 'pizza.png', defaultPrice: 231, data: [{ type: 'text', text: 'Готовая пицца.' }, { type: 'satiety', value: 30 }, { type: 'mood', value: 50 }, { type: 'weight', v: 0.4 }], busKeys: ['Пицца'] },
    { name: 'Кола', categoryId: FOOD, ico: 'cocacola.png', defaultPrice: 163, data: [{ type: 'text', text: 'Газировка.' }, { type: 'satiety', value: 5 }, { type: 'mood', value: 50 }, { type: 'weight', v: 0.5 }], busKeys: ['Кола', 'eCola'] },
    { name: 'Мясо', categoryId: FOOD, ico: 'fresh-meat.png', defaultPrice: 57, data: [{ type: 'text', text: 'Полуфабрикат для гриля.' }, { type: 'weight', v: 0.1 }], busKeys: ['Мясо'] },
    { name: 'Пиво', categoryId: FOOD, ico: 'item-beer.svg', defaultPrice: 148, data: [{ type: 'text', text: 'Алкогольный напиток.' }, { type: 'satiety', value: 5 }, { type: 'mood', value: 50 }, { type: 'weight', v: 0.5 }], busKeys: ['Пиво'] },
    { name: 'Вино', categoryId: FOOD, ico: 'wine.svg', defaultPrice: 3399, data: [{ type: 'text', text: 'Алкогольный напиток.' }, { type: 'satiety', value: 5 }, { type: 'mood', value: 50 }, { type: 'weight', v: 0.7 }], busKeys: ['Вино'] },
    { name: 'Яйца х10', categoryId: FOOD, ico: 'egg.svg', defaultPrice: 204, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'weight', v: 2 }], busKeys: ['Яйца х10', 'Яйца ×10'] },
    { name: 'Сахар х10', categoryId: FOOD, ico: 'sugar.svg', defaultPrice: 204, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'weight', v: 2 }], busKeys: ['Сахар х10', 'Сахар ×10'] },
    { name: 'Рисовая крупа х10', categoryId: FOOD, ico: 'rice.svg', defaultPrice: 204, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'weight', v: 2 }], busKeys: ['Рисовая крупа х10', 'Рисовая крупа ×10'] },
    { name: 'Мука х10', categoryId: FOOD, ico: 'flour.svg', defaultPrice: 204, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'weight', v: 2 }], busKeys: ['Мука х10', 'Мука ×10'] },
    { name: 'Лёд х10', categoryId: FOOD, ico: 'ice.svg', defaultPrice: 204, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'weight', v: 2 }], busKeys: ['Лёд х10', 'Лёд ×10'] },
    { name: 'Молоко х10', categoryId: FOOD, ico: 'milk.svg', defaultPrice: 238, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'satiety', value: 5 }, { type: 'mood', value: 5 }, { type: 'weight', v: 2 }], busKeys: ['Молоко х10', 'Молоко ×10'] },
    { name: 'Овощи х10', categoryId: FOOD, ico: 'vegetables.svg', defaultPrice: 238, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'satiety', value: 5 }, { type: 'weight', v: 2 }], busKeys: ['Овощи х10', 'Овощи ×10'] },
    { name: 'Фрукты х10', categoryId: FOOD, ico: 'fruits.svg', defaultPrice: 238, data: [{ type: 'text', text: 'Ингредиент для кулинарии.' }, { type: 'satiety', value: 5 }, { type: 'mood', value: 5 }, { type: 'weight', v: 2 }], busKeys: ['Фрукты х10', 'Фрукты ×10'] },
    { name: 'Сигареты', categoryId: HOUSE, ico: 'ciggy.png', defaultPrice: 68, data: [{ type: 'text', text: 'Пачка сигарет.' }, { type: 'mood', value: 25 }, { type: 'weight', v: 0.05 }], busKeys: ['Сигареты'] },
    { name: 'Ремонтный набор (3)', categoryId: TOOLS, ico: 'toolkit.svg', defaultPrice: 1224, data: [{ type: 'text', text: 'Починка транспорта, 3 применения.' }, { type: 'weight', v: 2.5 }], busKeys: ['Ремонтный набор (3)', 'Ремонтный набор'] },
    { name: 'Канистра с бензином', categoryId: TOOLS, ico: 'canister_fuel.png', defaultPrice: 408, data: [{ type: 'text', text: 'Заправка транспорта.' }, { type: 'weight', v: 1 }], busKeys: ['Канистра с бензином', 'Канистра'] },
    { name: 'Балончик', categoryId: TOOLS, ico: 'spraypaint.png', defaultPrice: 45, data: [{ type: 'text', text: 'Краска для граффити.' }, { type: 'weight', v: 0.3 }], busKeys: ['Балончик', 'Балончик с краской'] },
    { name: 'Фонарик', categoryId: TOOLS, ico: 'torch.svg', defaultPrice: 544, data: [{ type: 'text', text: 'Источник света.' }, { type: 'weight', v: 1.5 }], busKeys: ['Фонарик'] },
    { name: 'Молоток', categoryId: TOOLS, ico: 'hammer.svg', defaultPrice: 408, data: [{ type: 'text', text: 'Холодное оружие / инструмент.' }, { type: 'weight', v: 1.5 }], busKeys: ['Молоток'] },
    { name: 'Гаечный ключ', categoryId: TOOLS, ico: 'wrench.svg', defaultPrice: 408, data: [{ type: 'text', text: 'Холодное оружие / инструмент.' }, { type: 'weight', v: 1.5 }], busKeys: ['Гаечный ключ', 'Ключ'] },
    { name: 'Лом', categoryId: TOOLS, ico: 'lom.png', defaultPrice: 680, data: [{ type: 'text', text: 'Холодное оружие.' }, { type: 'weight', v: 1.5 }], busKeys: ['Лом'] },
    { name: 'Бинты', categoryId: OTHER, ico: 'item-bandage.svg', defaultPrice: 116, data: [{ type: 'text', text: 'Первая помощь.' }, { type: 'weight', v: 0.1 }], busKeys: ['Бинты', 'Бинт'] },
    { name: 'Малая аптечка', categoryId: OTHER, ico: 'item-firstaidkit.svg', defaultPrice: 476, data: [{ type: 'text', text: 'Восстанавливает здоровье.' }, { type: 'weight', v: 0.8 }], busKeys: ['Малая аптечка', 'Аптечка'] },
    { name: 'Сим-карта', categoryId: OTHER, ico: 'sim.png', defaultPrice: 2720, data: [{ type: 'text', text: 'Случайный номер телефона.' }, { type: 'weight', v: 0.01 }], busKeys: ['Сим-карта'] },
    { name: 'Зонтик', categoryId: OTHER, ico: 'umbrella.png', defaultPrice: 1360, data: [{ type: 'text', text: 'Зонт в руки.' }, { type: 'weight', v: 0.5 }], busKeys: ['Зонтик'] },
    { name: 'Ключница', categoryId: OTHER, ico: 'keyholder.png', defaultPrice: 6800, data: [{ type: 'text', text: 'До 5 ключей в одном слоте.' }, { type: 'weight', v: 0.1 }], busKeys: ['Ключница', 'Связка ключей'] },
    { name: 'Пустая записка', categoryId: OTHER, ico: 'note-shop.png', defaultPrice: 136, data: [{ type: 'text', text: 'Написать и передать записку.' }, { type: 'weight', v: 0.05 }], busKeys: ['Пустая записка', 'Записка'] },
    { name: 'Боди-камера', categoryId: OTHER, ico: 'bodycamera.svg', defaultPrice: 1360, data: [{ type: 'text', text: 'Для IC-видеозаписи.' }, { type: 'weight', v: 0.3 }], busKeys: ['Боди-камера', 'Камера'] },
  ];
})();
