/**
 * Копирует ассеты паспорта/лицензий/медкарты GTA5RP в LifeHud Documents.
 *
 * PNG лежат в клиентском пакете Menu (не на публичном CDN files.gta5rp.com).
 * Источник: client_packages/cef/PlayerMenu/Menu/UI/Doc/
 * Назначение: client_packages/interface/lifehud/Documents/UI/Doc/
 *
 * Запуск: node scripts/copy-passport-assets.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SOURCE_DIR = path.join(
    ROOT,
    "client_packages",
    "cef",
    "PlayerMenu",
    "Menu",
    "UI",
    "Doc"
);
const OUTPUT_DIR = path.join(
    ROOT,
    "client_packages",
    "interface",
    "lifehud",
    "Documents",
    "UI",
    "Doc"
);

const PASSPORT_FILES = [
    "playerPas-bg.png",
    "playerLic-bg.png",
    "playerMed-bg.png",
    "playerPas-ico.png",
    "playerPas-ico-active.png",
    "playerLic-ico.png",
    "playerLic-ico-active.png",
    "playerMed-ico.png",
    "playerMed-ico-active.png",
    "playerLic-lic-bg.png",
    "playerLic-lic-driver.png",
    "playerLic-lic-plane.png",
    "playerLic-lic-water.png",
    "playerLic-lic-weapon.png",
    "playerLic-lic-biz.png",
    "playerLic-lic-lay.png",
    "playerLic-lic-army.png",
];

function main() {
    if (!fs.existsSync(SOURCE_DIR)) {
        console.error(`Источник не найден: ${SOURCE_DIR}`);
        process.exit(1);
    }

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    let copied = 0;
    let missing = 0;

    for (const file of PASSPORT_FILES) {
        const src = path.join(SOURCE_DIR, file);
        const dst = path.join(OUTPUT_DIR, file);

        if (!fs.existsSync(src)) {
            console.log(`[Пропуск] Нет файла: ${file}`);
            missing++;
            continue;
        }

        fs.copyFileSync(src, dst);
        copied++;
        console.log(`[OK] ${file}`);
    }

    for (const entry of fs.readdirSync(OUTPUT_DIR)) {
        if (entry.endsWith(".svg") && entry.startsWith("player")) {
            fs.unlinkSync(path.join(OUTPUT_DIR, entry));
            console.log(`[Удалён placeholder] ${entry}`);
        }
    }

    console.log(`\nГотово: скопировано ${copied}, пропущено ${missing}`);
    console.log(`Папка: ${OUTPUT_DIR}`);
}

main();
