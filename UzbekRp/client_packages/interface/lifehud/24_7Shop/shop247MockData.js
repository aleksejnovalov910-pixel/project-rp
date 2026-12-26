function getShop247MockData() {
    return {
        name: "24/7",
        categoryId: "categoryFood",
        products: [
            {
                name: "Бургер",
                price: 45,
                ico: "item-burger.svg",
                categoryId: "categoryFood",
                data: [
                    { type: "text", text: "Готовый бургер. Быстро восстанавливает сытость." },
                    { type: "satiety", value: 35 },
                    { type: "weight", v: 0.3 }
                ]
            },
            {
                name: "Пиво",
                price: 25,
                ico: "item-beer.svg",
                categoryId: "categoryFood",
                data: [
                    { type: "text", text: "Банка пива." },
                    { type: "mood", value: 10 },
                    { type: "weight", v: 0.5 }
                ]
            },
            {
                name: "Сигареты",
                price: 120,
                ico: "item-sig.svg",
                categoryId: "categoryHouse",
                data: [
                    { type: "text", text: "Пачка сигарет." },
                    { type: "mood", value: 5 },
                    { type: "weight", v: 0.1 }
                ]
            },
            {
                name: "Бинт",
                price: 80,
                ico: "item-bandage.svg",
                categoryId: "categoryOther",
                data: [
                    { type: "text", text: "Перевязочный бинт для первой помощи." },
                    { type: "weight", v: 0.2 }
                ]
            },
            {
                name: "Аптечка",
                price: 350,
                ico: "item-firstaidkit.svg",
                categoryId: "categoryOther",
                data: [
                    { type: "text", text: "Набор для оказания первой помощи." },
                    { type: "weight", v: 1.2 }
                ]
            },
            {
                name: "Гаечный ключ",
                price: 220,
                ico: "wrench.svg",
                categoryId: "categoryTools",
                data: [
                    { type: "text", text: "Инструмент для мелкого ремонта транспорта." },
                    { type: "weight", v: 0.8 }
                ]
            },
            {
                name: "Молоток",
                price: 180,
                ico: "hammer.svg",
                categoryId: "categoryTools",
                data: [
                    { type: "text", text: "Универсальный молоток." },
                    { type: "weight", v: 1.0 }
                ]
            },
            {
                name: "Набор инструментов",
                price: 890,
                ico: "toolkit.svg",
                categoryId: "categoryTools",
                data: [
                    { type: "text", text: "Комплект базовых инструментов." },
                    { type: "weight", v: 3.5 }
                ]
            },
            {
                name: "Фонарик",
                price: 95,
                ico: "torch.svg",
                categoryId: "categoryHouse",
                data: [
                    { type: "text", text: "Портативный источник света." },
                    { type: "weight", v: 0.4 }
                ]
            }
        ]
    };
}
