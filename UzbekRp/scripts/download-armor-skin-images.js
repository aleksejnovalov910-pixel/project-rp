/**
 * Скачивает превью скинов бронежилетов для меню ArmorSkins (AlcoClub).
 *
 * UI ожидает: client_packages/cef/AlcoClub/ArmorSkins/assets/pictures/{0..19}.png
 *
 * Источники (по порядку):
 * 1. CDN GTA5RP / RAGE CDN (несколько шаблонов URL)
 * 2. Рендеры одежды bodyarmors по drawable_texture из Repository.cs
 * 3. Локальная копия 0.png (если CDN недоступен)
 *
 * Запуск: node scripts/download-armor-skin-images.js
 */
const fs = require("fs");
const path = require("path");
const https = require("https");

const ROOT = path.join(__dirname, "..");
const OUTPUT_DIR = path.join(
    ROOT,
    "client_packages",
    "cef",
    "AlcoClub",
    "ArmorSkins",
    "assets",
    "pictures"
);
const FALLBACK_ICON = path.join(
    ROOT,
    "client_packages",
    "cef",
    "PlayerMenu",
    "Menu",
    "UI",
    "Inventory",
    "Items",
    "clothes-armor.png"
);

const DELAY_MS = 100;

/** ArmorSkin id -> drawable_texture (male, из NeptuneEvo Chars/Repository.cs) */
const ARMOR_SKIN_TEXTURES = {
    0: "28_6",
    1: "28_0",
    2: "28_2",
    3: "28_1",
    4: "28_5",
    5: "28_4",
    6: "64_3",
    7: "63_0",
    8: "28_3",
    9: "63_2",
    10: "28_7",
    11: "28_8",
    12: "28_6",
    13: "28_9",
    14: "63_3",
    15: "28_6",
    16: "28_6",
    17: "60_0",
    18: "63_1",
    19: "15_1",
};

const SKIN_IDS = Object.keys(ARMOR_SKIN_TEXTURES)
    .map(Number)
    .sort((a, b) => a - b);

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildUrlCandidates(skinId) {
    const combo = ARMOR_SKIN_TEXTURES[skinId];
    const id = String(skinId);
    const urls = [
        `https://files.gta5rp.com/AlcoClub/ArmorSkins/assets/pictures/${id}.png`,
        `https://files.gta5rp.com/ArmorSkins/${id}.png`,
        `https://files.gta5rp.com/ArmorRenderHires/${id}.png`,
        `https://files.gta5rp.com/ArmorRender/${id}.png`,
        `https://storage.gta5rp.com/AlcoClub/ArmorSkins/assets/pictures/${id}.png`,
        `https://cdn-ra3.ragemp.su/cloud/inventoryItems/clothes/male/bodyarmors/${combo}.png`,
        `https://cdn-ra3.ragemp.pro/cloud/inventoryItems/clothes/male/bodyarmors/${combo}.png`,
        `https://cdn-ra3.ragemp.su/cloud/inventoryItems/clothes/male/bodyArmors/${combo}.png`,
        `https://files.gta5rp.com/inventoryItems/clothes/male/bodyarmors/${combo}.png`,
    ];
    return urls;
}

function downloadUrl(url, timeoutMs = 5000) {
    return new Promise((resolve) => {
        const req = https.get(url, (res) => {
            if (res.statusCode !== 200) {
                res.resume();
                resolve(null);
                return;
            }

            const chunks = [];
            res.on("data", (chunk) => chunks.push(chunk));
            res.on("end", () => resolve(Buffer.concat(chunks)));
        });

        req.on("error", () => resolve(null));
        req.setTimeout(timeoutMs, () => {
            req.destroy();
            resolve(null);
        });
    });
}

async function downloadSkin(skinId) {
    const outputPath = path.join(OUTPUT_DIR, `${skinId}.png`);

    if (fs.existsSync(outputPath)) {
        const size = fs.statSync(outputPath).size;
        if (size > 5000) {
            console.log(`[Пропуск] ${skinId}.png уже есть (${size} байт)`);
            return { skinId, status: "skipped" };
        }
    }

    for (const url of buildUrlCandidates(skinId)) {
        const data = await downloadUrl(url);
        if (data && data.length > 500) {
            fs.writeFileSync(outputPath, data);
            console.log(`[OK] ${skinId}.png <= ${url}`);
            return { skinId, status: "downloaded", url };
        }
    }

    const fallback =
        fs.existsSync(path.join(OUTPUT_DIR, "0.png")) && skinId !== 0
            ? path.join(OUTPUT_DIR, "0.png")
            : FALLBACK_ICON;

    if (fs.existsSync(fallback)) {
        fs.copyFileSync(fallback, outputPath);
        console.log(`[Fallback] ${skinId}.png <= ${path.basename(fallback)} (CDN не ответил)`);
        return { skinId, status: "fallback" };
    }

    console.log(`[Ошибка] Не удалось получить ${skinId}.png`);
    return { skinId, status: "failed" };
}

async function main() {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    let downloaded = 0;
    let skipped = 0;
    let fallback = 0;
    let failed = 0;

    console.log(`Папка: ${OUTPUT_DIR}`);
    console.log(`Скинов: ${SKIN_IDS.length}\n`);

    for (const skinId of SKIN_IDS) {
        const result = await downloadSkin(skinId);
        if (result.status === "downloaded") downloaded++;
        else if (result.status === "skipped") skipped++;
        else if (result.status === "fallback") fallback++;
        else failed++;
        await sleep(DELAY_MS);
    }

    console.log("\n--- Итог ---");
    console.log(`Скачано: ${downloaded}`);
    console.log(`Пропущено (уже были): ${skipped}`);
    console.log(`Fallback (копия иконки): ${fallback}`);
    console.log(`Ошибок: ${failed}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
