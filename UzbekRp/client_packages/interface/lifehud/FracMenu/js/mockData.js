function getFracMenuMockData() {
    const now = Math.floor(Date.now() / 1000);
    const day = 86400;

    return {
        permissions: {
            isLeader: true,
            changeRank: true,
            unInvite: true
        },
        news: [
            {
                title: "Собрание состава",
                text: "В пятницу в 20:00 общее собрание на базе организации.",
                date: "01/06/2026 12:00"
            },
            {
                title: "Набор",
                text: "Открыт набор новых участников. Обращаться к лидеру.",
                date: "28/05/2026 18:30"
            }
        ],
        notify: {
            text: "Следите за дисциплиной и посещаемостью. Нарушения фиксируются руководством.",
            leader: "John Doe"
        },
        members: [
            ["John_Doe", true, 7, now - 3600],
            ["Jane_Smith", false, 5, now - day]
        ],
        vehList: [
            { id: 1, number: "ABC123", rank: 3, rankName: "Сержант", pos: [120.5, -1020.2, 29.3] },
            { id: 2, number: "XYZ777", rank: 5, rankName: "Лидер", pos: [215.1, -810.4, 30.7] }
        ],
        warehouseCloseStatus: false,
        bank: 248500,
        rankPermissions: [
            [],
            [],
            [],
            [],
            [],
            ["invite", "uninvite"],
            ["invite", "uninvite", "changeRank"],
            ["invite", "uninvite", "changeRank", "warehouse"]
        ],
        rankAllPermissions: [
            { code: "invite", name: "Принимать в организацию" },
            { code: "uninvite", name: "Исключать из организации" },
            { code: "changeRank", name: "Менять ранг участникам" },
            { code: "warehouse", name: "Управление складом" },
            { code: "news", name: "Публиковать новости" }
        ],
        rankNameList: [
            "Стажёр",
            "Рядовой",
            "Капрал",
            "Сержант",
            "Лидер",
            "Офицер",
            "Командование",
            "Куратор"
        ],
        acrList: [
            [1, "Заявка на поставку", "Нужны медикаменты и бронежилеты", "Jane Smith", "02/06/2026 14:20"]
        ],
        weaponSetList: [
            { name: "Патруль", rank: 3, timeout: 30, weaponList: [{ hash: "weapon_pistol", ammoCount: 12 }] }
        ],
        weaponForSetList: [
            { name: "Пистолет", hash: "weapon_pistol", ammoCount: 12 },
            { name: "Дробовик", hash: "weapon_pumpshotgun", ammoCount: 8 },
            { name: "Карабин", hash: "weapon_carbinerifle", ammoCount: 30 }
        ],
        weaponSetEnable: true
    };
}
