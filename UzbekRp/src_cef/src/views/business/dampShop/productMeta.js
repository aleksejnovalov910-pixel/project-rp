/** Маппинг 24/7 — 1:1 Damp shop_product */
const FOOD = 'categoryFood';
const HOUSE = 'categoryHouse';
const TOOLS = 'categoryTools';
const OTHER = 'categoryOther';

export const dampCatalog = [
    { name: 'Чипсы', categoryId: FOOD, ico: 'item-chips.png', busKeys: ['Чипсы'] },
    { name: 'Бургер', categoryId: FOOD, ico: 'item-burger.svg', busKeys: ['Бургер'] },
    { name: 'Шоколадка', categoryId: FOOD, ico: 'chocolate.png', busKeys: ['Шоколадка', 'Шоколад'] },
    { name: 'Пицца', categoryId: FOOD, ico: 'pizza.png', busKeys: ['Пицца'] },
    { name: 'Кола', categoryId: FOOD, ico: 'cocacola.png', busKeys: ['Кола', 'eCola'] },
    { name: 'Мясо', categoryId: FOOD, ico: 'fresh-meat.png', busKeys: ['Мясо'] },
    { name: 'Пиво', categoryId: FOOD, ico: 'item-beer.svg', busKeys: ['Пиво'] },
    { name: 'Вино', categoryId: FOOD, ico: 'wine.svg', busKeys: ['Вино'] },
    { name: 'Яйца х10', categoryId: FOOD, ico: 'egg.svg', busKeys: ['Яйца х10', 'Яйца ×10'] },
    { name: 'Сахар х10', categoryId: FOOD, ico: 'sugar.svg', busKeys: ['Сахар х10', 'Сахар ×10'] },
    { name: 'Рисовая крупа х10', categoryId: FOOD, ico: 'rice.svg', busKeys: ['Рисовая крупа х10', 'Рисовая крупа ×10'] },
    { name: 'Мука х10', categoryId: FOOD, ico: 'flour.svg', busKeys: ['Мука х10', 'Мука ×10'] },
    { name: 'Лёд х10', categoryId: FOOD, ico: 'ice.svg', busKeys: ['Лёд х10', 'Лёд ×10'] },
    { name: 'Молоко х10', categoryId: FOOD, ico: 'milk.svg', busKeys: ['Молоко х10', 'Молоко ×10'] },
    { name: 'Овощи х10', categoryId: FOOD, ico: 'vegetables.svg', busKeys: ['Овощи х10', 'Овощи ×10'] },
    { name: 'Фрукты х10', categoryId: FOOD, ico: 'fruits.svg', busKeys: ['Фрукты х10', 'Фрукты ×10'] },
    { name: 'Сигареты', categoryId: HOUSE, ico: 'ciggy.png', busKeys: ['Сигареты'] },
    { name: 'Ремонтный набор (3)', categoryId: TOOLS, ico: 'toolkit.svg', busKeys: ['Ремонтный набор (3)', 'Ремонтный набор'] },
    { name: 'Канистра с бензином', categoryId: TOOLS, ico: 'canister_fuel.png', busKeys: ['Канистра с бензином', 'Канистра'] },
    { name: 'Балончик', categoryId: TOOLS, ico: 'spraypaint.png', busKeys: ['Балончик', 'Балончик с краской'] },
    { name: 'Фонарик', categoryId: TOOLS, ico: 'torch.svg', busKeys: ['Фонарик'] },
    { name: 'Молоток', categoryId: TOOLS, ico: 'hammer.svg', busKeys: ['Молоток'] },
    { name: 'Гаечный ключ', categoryId: TOOLS, ico: 'wrench.svg', busKeys: ['Гаечный ключ', 'Ключ'] },
    { name: 'Лом', categoryId: TOOLS, ico: 'lom.png', busKeys: ['Лом'] },
    { name: 'Бинты', categoryId: OTHER, ico: 'item-bandage.svg', busKeys: ['Бинты', 'Бинт'] },
    { name: 'Малая аптечка', categoryId: OTHER, ico: 'item-firstaidkit.svg', busKeys: ['Малая аптечка', 'Аптечка'] },
    { name: 'Сим-карта', categoryId: OTHER, ico: 'sim.png', busKeys: ['Сим-карта'] },
    { name: 'Зонтик', categoryId: OTHER, ico: 'umbrella.png', busKeys: ['Зонтик'] },
    { name: 'Ключница', categoryId: OTHER, ico: 'keyholder.png', busKeys: ['Ключница', 'Связка ключей'] },
    { name: 'Пустая записка', categoryId: OTHER, ico: 'note-shop.png', busKeys: ['Пустая записка', 'Записка'] },
    { name: 'Боди-камера', categoryId: OTHER, ico: 'bodycamera.svg', busKeys: ['Боди-камера', 'Камера'] },
];

const byName = Object.fromEntries(
    dampCatalog.flatMap((entry) => {
        const keys = [entry.name, ...(entry.busKeys || [])];
        return keys.map((key) => [key, entry]);
    })
);

export const categoryListDefault = [FOOD, HOUSE, TOOLS, OTHER];

export const categoryLabels = {
    [FOOD]: 'ЕДА',
    [HOUSE]: 'БЫТОВЫЕ',
    [TOOLS]: 'ИНСТРУМЕНТЫ',
    [OTHER]: 'ПРОЧЕЕ',
};

function normalizeKey(value) {
    return String(value || '')
        .replace(/<[^>]+>/g, '')
        .trim()
        .toLowerCase()
        .replace(/×/g, 'х');
}

export function mapShopItem(element, index, itemsInfo = {}) {
    const rawName = (element.Name || '').replace(/<[^>]+>/g, '').trim();
    const entry = byName[rawName] || byName[normalizeKey(rawName)] || null;
    const name = entry ? entry.name : rawName;
    const meta = entry || {};
    const priceNum = parseInt(String(element.Price || '').replace(/[^\d]+/g, ''), 10) || 0;
    const itemInfo = element.ItemId > 0 ? itemsInfo[element.ItemId] : null;
    const desc = itemInfo && itemInfo.Description ? itemInfo.Description : null;

    return {
        id: element.Id !== undefined ? element.Id : index,
        name,
        price: priceNum,
        priceText: `${priceNum}$`,
        categoryId: meta.categoryId || FOOD,
        ico: meta.ico || null,
        icon: element.Icon,
        itemId: element.ItemId,
        desc,
        buyCount: 1,
        buyInfo: false,
        openInfo: false,
        _rawName: rawName,
    };
}

export function mergeShopWithDampCatalog(rawItems, itemsInfo = {}) {
    const serverItems = (rawItems || []).map((el, index) => mapShopItem(el, index, itemsInfo));
    const usedIds = new Set();
    const products = [];

    dampCatalog.forEach((entry) => {
        const keys = [entry.name, ...(entry.busKeys || [])].map(normalizeKey);
        const match = serverItems.find((row) => {
            if (usedIds.has(row.id)) return false;
            return keys.includes(normalizeKey(row._rawName || row.name));
        });

        if (match) {
            usedIds.add(match.id);
            products.push({
                ...match,
                name: entry.name,
                categoryId: entry.categoryId,
                ico: entry.ico,
            });
        } else {
            products.push({
                id: -1,
                name: entry.name,
                price: 0,
                priceText: '0$',
                categoryId: entry.categoryId,
                ico: entry.ico,
                itemId: 0,
                desc: null,
                buyCount: 1,
                buyInfo: false,
                openInfo: false,
            });
        }
    });

    return products;
}
