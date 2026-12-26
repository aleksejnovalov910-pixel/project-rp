const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const VEH_DIR = path.join(ROOT, "client_packages", "interface", "lifehud", "CasinoMenu", "assets", "vehicles");
const BUS = path.join(ROOT, "dotnet", "resources", "NeptuneEvo", "Core", "Businesses.cs");
const MAIN = path.join(ROOT, "dotnet", "resources", "NeptuneEvo", "VehicleModel", "Main.cs");
const OUT = path.join(ROOT, "settings", "rouletteCasesData.json");

// --- available local images (lowercase spawn names) ---
const images = new Set(
    fs.readdirSync(VEH_DIR)
        .filter((f) => f.toLowerCase().endsWith(".png"))
        .map((f) => f.slice(0, -4).toLowerCase())
);

// --- vehicle prices from VehicleModel/Main.cs (last int in VehicleInfo(...)) ---
const priceByName = {};
{
    const src = fs.readFileSync(MAIN, "utf8");
    const re = /GetHashKey\("([^"]+)"\)\s*,\s*new VehicleInfo\(([^)]*)\)/g;
    let m;
    while ((m = re.exec(src)) !== null) {
        const name = m[1].toLowerCase();
        const nums = m[2].match(/\d+/g);
        if (nums && nums.length) priceByName[name] = parseInt(nums[nums.length - 1], 10);
    }
}

// --- CarsNames tiers from Businesses.cs ---
const busSrc = fs.readFileSync(BUS, "utf8");
const startIdx = busSrc.indexOf("CarsNames = new List<string>[5]");
const block = busSrc.slice(startIdx, busSrc.indexOf("\n        };", startIdx));
const parts = block.split("new List<string>()").slice(1);
const tiers = parts.map((p) => [...p.matchAll(/"([^"]+)"/g)].map((x) => x[1]));
// tiers[0]=premium, [1]=sport/luxor, [2]=middle/low, [3]=moto, [4]=elite
const withImg = (arr) => arr.filter((n) => images.has(n.toLowerCase()));

const premium = withImg(tiers[0]);
const sport = withImg(tiers[1]);
const middle = withImg(tiers[2]);

// Build pools (dedupe, preserve order)
function dedupe(arr) {
    const seen = new Set();
    const out = [];
    for (const n of arr) {
        const k = n.toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(n);
    }
    return out;
}

// Gold = supercars/sport + premium sports (high tier)
const goldPool = dedupe([...sport]).slice(0, 50);
// Silver = standard premium + middle (everyday cars)
const silverPool = dedupe([...premium, ...middle]).slice(0, 50);

// Unknown prices treated as mid-range so they land in the middle tiers.
const MID_PRICE = 500000;
function priceOf(name) {
    return priceByName[name.toLowerCase()] || MID_PRICE;
}

// Assign rarity by price rank; sell price derived from the rarity tier (consistent).
// color: 0 Blue, 1 Yellow, 2 Pink, 3 Red
function buildCarPrizes(pool, sellByColor) {
    const sorted = [...pool].sort((a, b) => priceOf(b) - priceOf(a));
    const n = sorted.length;
    const redCut = Math.max(1, Math.round(n * 0.08));
    const pinkCut = redCut + Math.max(1, Math.round(n * 0.16));
    const yellowCut = pinkCut + Math.max(1, Math.round(n * 0.30));

    return sorted.map((name, i) => {
        let color, percent;
        if (i < redCut) { color = 3; percent = 8; }
        else if (i < pinkCut) { color = 2; percent = 22; }
        else if (i < yellowCut) { color = 1; percent = 55; }
        else { color = 0; percent = 110; }

        return {
            Name: name,
            Desc: "",
            Image: name.toLowerCase(),
            ValueMin: 1,
            ValueMax: 1,
            ReturnRB: sellByColor[color],
            Percent: percent,
            Color: color,
            IsChatMessage: false,
            IsHudMessage: false,
            ItemId: "Debug",
            ItemData: ""
        };
    });
}

function moneyPrize(min, max, percent, color) {
    return {
        Name: "Игровая валюта",
        Desc: "",
        Image: "money",
        ValueMin: min,
        ValueMax: max,
        ReturnRB: 0,
        Percent: percent,
        Color: color,
        IsChatMessage: false,
        IsHudMessage: false,
        ItemId: "Debug",
        ItemData: ""
    };
}

function armorPrize(percent, color) {
    return {
        Name: "Бронежилет",
        Desc: "",
        Image: "armor",
        ValueMin: 1,
        ValueMax: 1,
        ReturnRB: 0,
        Percent: percent,
        Color: color,
        IsChatMessage: false,
        IsHudMessage: false,
        ItemId: "BodyArmor",
        ItemData: "100"
    };
}

// sell prices (DP) by color tier: [Blue, Yellow, Pink, Red]
const goldItems = [
    ...buildCarPrizes(goldPool, [150, 280, 480, 850]),
    moneyPrize(50000, 150000, 60, 1),
    moneyPrize(150000, 400000, 25, 2),
];

const silverItems = [
    ...buildCarPrizes(silverPool, [60, 130, 230, 360]),
    moneyPrize(15000, 60000, 90, 0),
    moneyPrize(60000, 150000, 35, 1),
];

// Armor case: body armor (100%) in varied colors + money fillers
const armorItems = [];
const armorColors = [0, 1, 2, 0, 1, 3, 0, 1, 2, 0, 1, 0, 2, 0, 1];
armorColors.forEach((c, i) => armorItems.push(armorPrize(c === 3 ? 12 : c === 2 ? 30 : c === 1 ? 60 : 110, c)));
armorItems.push(moneyPrize(10000, 40000, 80, 0));
armorItems.push(moneyPrize(40000, 100000, 30, 1));

const cases = [
    {
        ItemId: 253,
        Name: "Silver Case",
        Price: 200,
        BpPrice: 50,
        RouletteItemsData: silverItems,
        Image: "keys_3",
        Desc: "Silver Case — стандартные автомобили и игровая валюта."
    },
    {
        ItemId: 254,
        Name: "Gold Case",
        Price: 400,
        BpPrice: 100,
        RouletteItemsData: goldItems,
        Image: "keys_4",
        Desc: "Gold Case — спорткары и суперкары повышенной редкости."
    },
    {
        ItemId: 255,
        Name: "Summer Case",
        Price: 499,
        BpPrice: 0,
        RouletteItemsData: [],
        Image: "keys_5",
        Desc: "Летний кейс"
    },
    {
        ItemId: 256,
        Name: "Кейс новичка",
        Price: 999,
        BpPrice: 0,
        RouletteItemsData: [],
        Image: "keys_6",
        Desc: "Кейс для старта"
    },
    {
        ItemId: 257,
        Name: "Armor Case",
        Price: 300,
        BpPrice: 150,
        RouletteItemsData: armorItems,
        Image: "keys_14",
        Desc: "Armor Case — бронежилеты и игровая валюта."
    }
];

fs.writeFileSync(OUT, JSON.stringify(cases, null, 2), "utf8");
console.log("Written:", OUT);
console.log("Silver cars:", silverPool.length, "Gold cars:", goldPool.length, "Armor items:", armorItems.length);
console.log("Sample gold:", buildCarPrizes(goldPool, [150, 280, 480, 850]).slice(0, 6).map(x => `${x.Name}=${x.ReturnRB}DP c${x.Color}`).join(", "));
console.log("Known prices:", Object.keys(priceByName).length);
