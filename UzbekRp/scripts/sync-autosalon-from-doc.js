/** Run: node scripts/sync-autosalon-from-doc.js */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DOC = path.join(ROOT, "scripts/output/autosalon-doc.txt");
const DLC_JSON = path.join(ROOT, "settings/dlc_vehicles.json");
const BUS_DUMP = path.join(ROOT, "DB/_bus_products_dump.tsv");
const SQL_OUT = path.join(ROOT, "DB/migrations/2026-07-27_autosalon_catalog_from_doc.sql");

const SECTIONS = {
    moto: "\u0410\u0432\u0442\u043e\u0441\u0430\u043b\u043e\u043d \u041c\u043e\u0442\u043e",
    platinum: "\u0410\u0432\u0442\u043e\u0441\u0430\u043b\u043e\u043d Platinum",
    classic: "\u0410\u0432\u0442\u043e\u0441\u0430\u043b\u043e\u043d \u043a\u043b\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043a\u0438\u0439",
    water: "\u0412\u043e\u0434\u043d\u044b\u0439 \u0421\u0430\u043b\u043e\u043d",
};

const BRANDS = [
    "Declasse", "Albany", "Dundreary", "Vulcar", "Cheval", "Vapid", "Karin", "Maibatsu", "Ubermacht", "Annis",
    "Dinka", "Benefactor", "Grotti", "Pegassi", "Progen", "Ocelot", "Truffade", "Overflod", "Emperor", "BF",
    "Bollokan", "Principe", "Western", "Nagasaki", "Shitzu", "LCC", "Lampadati", "Fathom", "Weeny", "Obey",
    "Canis", "Bravado", "Invetero", "Pfister", "Enus", "Coil", "HVY", "Jobuilt", "MTL",
];

const MOTO_OVERRIDES = {
    "maibatsu sanchez": "Sanchez2",
    "dinka enduro": "Enduro",
    "whippet race bike": "tribike2",
    "endurex race bike": "tribike",
    "tri cycles race bike": "tribike3",
    "maibatsu manchez scout c": "manchez2",
    "maibatsu manchez scout": "manchez",
    "maibatsu manchez": "manchez",
    "shitzu pcj 600": "PCJ",
    "principe lectro": "Lectro",
    "lcc hexer": "Hexer",
    "shitzu hakuchou": "Hakuchou",
    "pegassi ruffian": "Ruffian",
    "pegassi esskey": "Esskey",
    "nagasaki bf400": "BF400",
    "nagasaki carbon rs": "CarbonRS",
    "western daemon n2": "Daemon2",
    "western daemon": "Daemon",
    "lcc avarus": "Avarus",
    "shitzu vader": "Vader",
    "western wolfsbane": "Wolfsbane",
    "western zombie bobber": "Zombiea",
    "western zombie chopper": "Zombieb",
    "pegassi bati 801rr": "Bati2",
    "pegassi bati 801": "Bati",
    "principe diabolus custom": "Diablous2",
    "dinka double t": "Double",
    "shitzu defiler": "Defiler",
    "principe diabolus": "Diablous",
    "western cliffhanger": "Cliffhanger",
    "nagasaki blazer": "Blazer",
    "dinka akuma": "Akuma",
    "western rat bike": "Ratbike",
    "nagasaki hot rod blazer": "Blazer3",
    "dinka vindicator": "Vindicator",
    "dinka verus": "Verus",
    "dinka thrust": "Thrust",
    "nagasaki street blazer": "Blazer4",
    "western gargoyle": "Gargoyle",
    "western apocalypse deathbike": "Deathbike",
    "western nightblade": "Nightblade",
    "western reever": "reever",
    "nagasaki shinobi": "shinobi",
    "western powersurge": "powersurge",
    "western sovereign": "Sovereign",
    "western bagger": "Bagger",
    "principe nemesis": "Nemesis",
};

const BOAT = {
    seashark: "seashark",
    "seashark n3": "seashark3",
    "nagasaki dinghy": "dinghy",
    "nagasaki dinghy n2": "dinghy2",
    "nagasaki dinghy n3": "dinghy3",
    "nagasaki dinghy n4": "dinghy4",
    "shitzu suntrap": "suntrap",
    "shitzu jetmax": "jetmax",
    "shitzu squalo": "squalo",
    "shitzu tropic": "tropic",
    "shitzu tropic n2": "tropic2",
    "pegassi speeder": "speeder",
    "pegassi speeder n2": "speeder2",
    "shitzu longfin": "longfin",
    "lampadati toro": "toro",
    "lampadati toro n2": "toro2",
    "dinka marquis": "marquis",
};

function norm(s) {
    return String(s || "")
        .toLowerCase()
        .replace(/\u2116/g, "n")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

function detectSection(line) {
    const t = line.trim();
    if (t === SECTIONS.moto || t.includes("\u041c\u043e\u0442\u043e") && t.includes("\u0410\u0432\u0442\u043e\u0441\u0430\u043b\u043e\u043d")) return "moto";
    if (t === SECTIONS.platinum || t.includes("Platinum")) return "platinum";
    if (t.includes("\u043a\u043b\u0430\u0441") && t.includes("\u0410\u0432\u0442\u043e\u0441\u0430\u043b\u043e\u043d")) return "classic";
    if (t === SECTIONS.water || t.includes("\u0412\u043e\u0434\u043d")) return "water";
    return null;
}

function parseDoc(text) {
    const lines = text.split(/\r?\n/);
    const out = { moto: [], platinum: [], classic: [], water: [] };
    let cur = null;
    for (const raw of lines) {
        const t = raw.trim();
        if (!t) continue;
        const sec = detectSection(t);
        if (sec) {
            cur = sec;
            continue;
        }
        if (!cur) continue;
        if (cur === "water") {
            const m = t.match(/^(.+?)\s+(\d[\d\s]*)$/);
            if (m) {
                out.water.push({ name: m[1].trim(), price: parseInt(m[2].replace(/\s/g, ""), 10) });
                continue;
            }
        }
        if (/^[0-9]+$/.test(t.replace(/\s/g, ""))) {
            const price = parseInt(t.replace(/\s/g, ""), 10);
            const arr = out[cur];
            if (arr.length && !arr[arr.length - 1].price) arr[arr.length - 1].price = price;
            continue;
        }
        if (/^\d+\./.test(t)) continue;
        out[cur].push({ name: t, price: null });
    }
    return out;
}

function loadDisplayMap() {
    const map = new Map();
    const raw = fs.readFileSync(path.join(ROOT, "settings/rouletteCasesData.json"), "utf8").replace(/^\uFEFF/, "");
    const cases = JSON.parse(raw);
    for (const c of cases) {
        for (const p of c.RouletteItemsData || []) {
            const id = String(p.ItemData || "");
            if (!id.startsWith("vehicle:")) continue;
            map.set(String(p.Name || "").trim().toLowerCase(), id.slice(8));
        }
    }
    return map;
}

function stripBrand(name) {
    let x = String(name || "").trim();
    for (const b of BRANDS) {
        const re = new RegExp("^" + b + "\\s+", "i");
        if (re.test(x)) return x.replace(re, "").trim();
    }
    return x;
}

function scoreTokens(docName, candidate) {
    const stop = new Set(["the", "line", "type", "custom", "sport", "gr", "hs", "mk", "mk1", "mk2"]);
    const dt = norm(stripBrand(docName)).split(" ").filter((w) => w.length > 1 && !stop.has(w));
    const ct = norm(candidate).replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
    const cs = norm(candidate).replace(/\s+/g, "");
    let score = 0;
    for (const t of dt) {
        if (cs.includes(t)) score += 2;
        else if (ct.some((c) => c.includes(t) || t.includes(c))) score += 1;
    }
    return score;
}

function loadCarsNames() {
    const cs = fs.readFileSync(path.join(ROOT, "dotnet/resources/NeptuneEvo/Core/Businesses.cs"), "utf8");
    const lists = [];
    const parts = cs.split("new List<string>()");
    for (const part of parts.slice(1, 6)) {
        const names = [];
        const re = /"([^"]+)"/g;
        let m;
        while ((m = re.exec(part.split("};")[0]))) names.push(m[1]);
        if (names.length > 5) lists.push(names);
    }
    return lists;
}

function sqlStr(s) {
    return "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
}

function resolve(name, displayMap, spawnIndex, dlcNames) {
    const k = name.trim().toLowerCase();
    if (displayMap.has(k)) return displayMap.get(k);
    const n = norm(name);
    if (MOTO_OVERRIDES[n]) return MOTO_OVERRIDES[n];
    if (BOAT[n]) return BOAT[n];
    if (spawnIndex.has(n)) return spawnIndex.get(n);

    const stripped = norm(stripBrand(name));
    if (MOTO_OVERRIDES[stripped]) return MOTO_OVERRIDES[stripped];
    if (spawnIndex.has(stripped)) return spawnIndex.get(stripped);

    const compact = stripped.replace(/\bn(\d+)\b/g, "$1").replace(/\s+/g, "");
    for (const [key, val] of spawnIndex) {
        if (key.replace(/\s+/g, "") === compact) return val;
    }

    // Declasse Tornado №3 → Tornado3 (vanilla suffix models not always in CarsNames yet)
    const numM = stripped.match(/^(.+?)\s+n(\d+)$/);
    if (numM) {
        const guess = (numM[1].replace(/\s+/g, "") + numM[2]).toLowerCase();
        for (const [key, val] of spawnIndex) {
            if (key.replace(/\s+/g, "") === guess) return val;
        }
        for (const cand of dlcNames) {
            if (String(cand).toLowerCase().replace(/\s+/g, "") === guess) return cand;
        }
        // Title-case GTA style: tornado3 → Tornado3
        const titled = guess.charAt(0).toUpperCase() + guess.slice(1);
        if (/^[a-z]+\d+$/i.test(guess)) return titled;
    }

    let best = null;
    let bestScore = 0;
    for (const cand of [...spawnIndex.values(), ...dlcNames]) {
        const s = scoreTokens(name, cand);
        if (s > bestScore) {
            bestScore = s;
            best = cand;
        }
    }
    return bestScore >= 3 ? best : null;
}

function main() {
    const doc = parseDoc(fs.readFileSync(DOC, "utf8"));
    const displayMap = loadDisplayMap();
    const spawnIndex = new Map();
    for (const list of loadCarsNames()) {
        for (const n of list) spawnIndex.set(norm(n), n);
    }
    const dlc = JSON.parse(fs.readFileSync(DLC_JSON, "utf8").replace(/^\uFEFF/, ""));
    const dlcBy = new Map(dlc.map((e) => [e.name.toLowerCase(), e]));
    for (const e of dlc) spawnIndex.set(norm(e.name), e.name);

    const bus = new Map();
    for (const line of fs.readFileSync(BUS_DUMP, "utf8").split(/\r?\n/)) {
        const p = line.split("\t");
        if (p.length >= 4) bus.set(p[0].toLowerCase(), p[0]);
    }

    const salonCars = { moto: [], platinum: [], classic: [], water: [] };
    const report = {};
    const sql = ["-- Autosalon catalog from Google Doc", "USE nextconfig;", ""];

    for (const salon of Object.keys(doc)) {
        report[salon] = [];
        for (const row of doc[salon]) {
            if (!row.price) continue;
            let spawn = resolve(row.name, displayMap, spawnIndex, dlc.map((e) => e.name));
            if (!spawn && dlcBy.has(norm(row.name))) spawn = dlcBy.get(norm(row.name)).name;
            report[salon].push({ doc: row.name, spawn, price: row.price });
            if (!spawn) continue;
            salonCars[salon].push(spawn);
            // classic/moto doc prices are in thousands; INT price column max 2^31-1
            let busPrice = salon === "platinum" || salon === "water" ? row.price : row.price * 100;
            if (busPrice > 2147483647) busPrice = 2147483647;
            const btype = salon === "moto" || salon === "water" ? -1 : -3;
            sql.push(
                `INSERT INTO bus_products (name, price, otherPrice, percent, maxCount, type, itemId, toggled) VALUES (${sqlStr(spawn)}, ${busPrice}, 0, 0, 100, ${btype}, 0, 1) ` +
                    `ON DUPLICATE KEY UPDATE price = VALUES(price), toggled = 1;`
            );
            const de = dlcBy.get(spawn.toLowerCase());
            if (de) {
                de.price = busPrice;
                de.shop = true;
                de.class = salon === "moto" ? "Motoroom" : salon === "water" ? "Water Autoroom" : "Elite Autoroom";
            }
        }
    }

    fs.writeFileSync(DLC_JSON, JSON.stringify(dlc, null, 4) + "\n");
    fs.writeFileSync(path.join(ROOT, "scripts/output/autosalon-catalog.json"), JSON.stringify({ salonCars, report }, null, 2));
    fs.writeFileSync(SQL_OUT, sql.join("\n") + "\n");

    for (const k of Object.keys(report)) {
        const tot = doc[k].filter((r) => r.price).length;
        const ok = report[k].filter((r) => r.spawn).length;
        console.log(k, ok + "/" + tot, "catalog", salonCars[k].length);
    }

    patchCarsNames(salonCars, loadCarsNames());
}

function uniqNames(arr) {
    const seen = new Set();
    return arr.filter((x) => {
        const k = String(x).toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
    });
}

function replaceCarsListBlock(cs, startMarker, endMarker, names) {
    const start = cs.indexOf(startMarker);
    const end = cs.indexOf(endMarker, start);
    if (start < 0 || end < 0) throw new Error("CarsNames block not found: " + startMarker);
    const body = uniqNames(names).map((n) => `                "${n}",`).join("\n");
    return cs.slice(0, start + startMarker.length) + "\n            {\n" + body + "\n            " + cs.slice(end);
}

function patchCarsNames(salonCars, existing) {
    const csPath = path.join(ROOT, "dotnet/resources/NeptuneEvo/Core/Businesses.cs");
    let cs = fs.readFileSync(csPath, "utf8");
    const classic = uniqNames(salonCars.classic || []);
    const moto = uniqNames(salonCars.moto || []);
    const platinum = uniqNames(salonCars.platinum || []);
    cs = replaceCarsListBlock(cs, "new List<string>() // premium", "            }, // premium", classic);
    cs = replaceCarsListBlock(cs, "new List<string>() // moto", "            }, // moto", moto);
    cs = replaceCarsListBlock(cs, "new List<string>() // elite", "            } // elite", platinum);
    fs.writeFileSync(csPath, cs);
    console.log("CarsNames patched:", { classic: classic.length, moto: moto.length, platinum: platinum.length });
}

main();
