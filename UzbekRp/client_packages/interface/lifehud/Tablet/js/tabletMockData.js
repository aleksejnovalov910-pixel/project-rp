function getPoliceTabletMockLoadData() {
    return [
        [101, "16:41", "10-50", "Citizen_4821", "Shmoxie_Adminov", "320", "ДТП на Alta Street, нужна помощь"],
        [102, "16:38", "10-31", "Anonymous", "", "890", "Подозрительный автомобиль без номеров"],
        [103, "16:35", "10-80", "Store_Clerk", "Officer_Jones", "120", "Ограбление 24/7, подозреваемый на Sultan RS"],
        [104, "16:22", "10-16", "EMS_Dispatch", "Shmoxie_Adminov, Officer_Smith", "540", "Подкрепление на вызов EMS"]
    ];
}

function getPoliceTabletMockGpsList() {
    return [
        { id: 1, owner: "Shmoxie Adminov", model: "Police Cruiser", dist: "0.12" },
        { id: 2, owner: "Officer Smith", model: "Buffalo STX", dist: "1.45" },
        { id: 3, owner: "Officer Jones", model: "Vapid Scout", dist: "2.80" }
    ];
}

function getPoliceTabletMockTheftList() {
    return [
        { id: 1, plate: "RANCHO1", model: "Infernus", color: "Красный", zone: "Downtown", time: "16:20", status: "В розыске" },
        { id: 2, plate: "LS42UG", model: "Sultan RS", color: "Чёрный", zone: "Davis", time: "15:55", status: "В розыске" },
        { id: 3, plate: "E5S123", model: "Elegy RH8", color: "Синий", zone: "Vinewood", time: "14:10", status: "Задержан" },
        { id: 4, plate: "88THEFT", model: "Zentorno", color: "Белый", zone: "La Mesa", time: "13:02", status: "В розыске" }
    ];
}

function mockPoliceTabletSearch(type, text) {
    var q = (text || "").trim().toLowerCase();
    if (!q) {
        return null;
    }
    if (type === 2) {
        var vehicles = [
            {
                model: "Infernus",
                owner: "Shmoxie Adminov",
                plate: "RANCHO1",
                ownerCount: 2,
                isStolen: true,
                stolenInfo: "Угон 03.06.2026 16:20",
                color: [[220, 30, 30], [10, 10, 10]],
                rgbColor1: "rgb(220, 30, 30)",
                rgbColor2: "rgb(10, 10, 10)"
            },
            {
                model: "Buffalo STX",
                owner: "Michael De Santa",
                plate: "LS88PD",
                ownerCount: 1,
                isStolen: false,
                color: [[30, 60, 120], [20, 20, 20]],
                rgbColor1: "rgb(30, 60, 120)",
                rgbColor2: "rgb(20, 20, 20)"
            }
        ];
        return vehicles.filter(function (v) {
            return v.plate.toLowerCase().indexOf(q) !== -1 || v.model.toLowerCase().indexOf(q) !== -1;
        });
    }
  var chars = {
        shmoxie: {
            name: "Shmoxie Adminov",
            age: 28,
            phoneNumber: "555-0142",
            faction: "LSPD",
            isMan: true,
            houseInfo: "#142, Downtown Alta Street",
            aptInfo: null,
            guestHouseInfo: null,
            wantedLevel: 0,
            theftRecord: "Нет записей об угонах"
        },
        adminov: {
            name: "Shmoxie Adminov",
            age: 28,
            phoneNumber: "555-0142",
            faction: "LSPD",
            isMan: true,
            houseInfo: "#142, Downtown Alta Street",
            wantedLevel: 0,
            theftRecord: "Нет записей об угонах"
        },
        "555-0142": {
            name: "Shmoxie Adminov",
            age: 28,
            phoneNumber: "555-0142",
            faction: "LSPD",
            isMan: true,
            houseInfo: "#142, Downtown Alta Street",
            wantedLevel: 0,
            theftRecord: "Нет записей об угонах"
        },
        "5550142": {
            name: "Shmoxie Adminov",
            age: 28,
            phoneNumber: "555-0142",
            faction: "LSPD",
            isMan: true,
            houseInfo: "#142, Downtown Alta Street",
            wantedLevel: 0,
            theftRecord: "Нет записей об угонах"
        }
    };
    var key = q.replace(/[^a-z0-9\-]/g, "");
    if (chars[key]) {
        return chars[key];
    }
    if (q.indexOf("shmoxie") !== -1 || q.indexOf("adminov") !== -1) {
        return chars.shmoxie;
    }
    if (q.indexOf("555") !== -1) {
        return chars["555-0142"];
    }
    return {
        name: text,
        age: 25,
        phoneNumber: "555-0000",
        faction: "Нет",
        isMan: true,
        houseInfo: null,
        aptInfo: null,
        guestHouseInfo: null,
        wantedLevel: 0,
        theftRecord: "Нет данных"
    };
}
