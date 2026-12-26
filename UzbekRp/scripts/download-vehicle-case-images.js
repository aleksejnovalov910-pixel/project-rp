/**
 * Скачивает рендеры машин с CDN GTA5RP для локальных assets кейсов F10 (CasinoMenu).
 *
 * Источники spawn-имён:
 * 1. dotnet/resources/NeptuneEvo/VehicleModel/Main.cs (все машины сервера)
 * 2. client_packages/game_resources/dlcpacks/gta5rp_veh_* (короткое имя + полное имя папки)
 * 3. остальные папки dlcpacks (имя папки как spawn)
 *
 * Запуск: node scripts/download-vehicle-case-images.js
 */
const fs = require("fs");
const path = require("path");
const https = require("https");

const ROOT = path.join(__dirname, "..");
const DLCPACKS_DIR = path.join(ROOT, "client_packages", "game_resources", "dlcpacks");
const VEHICLE_MAIN_CS = path.join(ROOT, "dotnet", "resources", "NeptuneEvo", "VehicleModel", "Main.cs");
const OUTPUT_DIR = path.join(
    ROOT,
    "client_packages",
    "interface",
    "lifehud",
    "CasinoMenu",
    "assets",
    "vehicles"
);
const CDN_BASE = "https://files.gta5rp.com/VehicleRenderHires/";
const DELAY_MS = 100;
const { spawnSync } = require("child_process");
const RESIZE_SCRIPT = path.join(__dirname, "resize-roulette-assets.ps1");

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function collectSpawnCandidates() {
    const order = [];
    const seen = new Set();

    function push(name) {
        const value = String(name || "").trim();
        if (!value) return;

        const variants = value === value.toLowerCase()
            ? [value]
            : [value.toLowerCase(), value];

        for (const variant of variants) {
            const key = variant.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            order.push(variant);
        }
    }

    if (fs.existsSync(VEHICLE_MAIN_CS)) {
        const source = fs.readFileSync(VEHICLE_MAIN_CS, "utf8");
        const re = /GetHashKey\("([^"]+)"\),\s*new VehicleInfo/g;
        let match;
        while ((match = re.exec(source)) !== null) {
            push(match[1]);
        }
    } else {
        console.warn(`[Предупреждение] Не найден ${VEHICLE_MAIN_CS}`);
    }

    if (fs.existsSync(DLCPACKS_DIR)) {
        const folders = fs
            .readdirSync(DLCPACKS_DIR, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort((a, b) => a.localeCompare(b));

        for (const folder of folders) {
            if (folder.startsWith("gta5rp_veh_")) {
                push(folder.slice("gta5rp_veh_".length));
                push(folder);
            } else {
                push(folder);
            }
        }
    }

    return order;
}

function downloadImage(spawnName) {
    const url = `${CDN_BASE}${encodeURIComponent(spawnName)}.png`;

    return new Promise((resolve, reject) => {
        const request = https.get(url, (response) => {
            if (response.statusCode === 404) {
                response.resume();
                resolve({ status: "skip", spawnName });
                return;
            }

            if (response.statusCode !== 200) {
                response.resume();
                resolve({ status: "error", spawnName, code: response.statusCode });
                return;
            }

            const chunks = [];
            response.on("data", (chunk) => chunks.push(chunk));
            response.on("end", () => {
                resolve({
                    status: "ok",
                    spawnName,
                    data: Buffer.concat(chunks),
                });
            });
        });

        request.on("error", reject);
    });
}

async function main() {
    if (!fs.existsSync(DLCPACKS_DIR)) {
        console.error(`Папка dlcpacks не найдена: ${DLCPACKS_DIR}`);
        process.exit(1);
    }

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    const spawnNames = collectSpawnCandidates();

    console.log(`Папка dlcpacks: ${DLCPACKS_DIR}`);
    console.log(`Справочник машин: ${VEHICLE_MAIN_CS}`);
    console.log(`Сохранение в: ${OUTPUT_DIR}`);
    console.log(`Уникальных spawn-имён для проверки: ${spawnNames.length}`);
    console.log("");

    let downloaded = 0;
    let skipped = 0;
    let errors = 0;

    for (let i = 0; i < spawnNames.length; i++) {
        const spawnName = spawnNames[i];

        try {
            const result = await downloadImage(spawnName);

            if (result.status === "ok") {
                const fileName = `${result.spawnName}.png`;
                fs.writeFileSync(path.join(OUTPUT_DIR, fileName), result.data);
                console.log(`[Скачано] ${fileName}`);
                downloaded++;
            } else if (result.status === "skip") {
                console.log(`[Пропуск] Машины ${spawnName} нет на CDN`);
                skipped++;
            } else {
                console.log(`[Ошибка] ${spawnName}: HTTP ${result.code}`);
                errors++;
            }
        } catch (err) {
            console.log(`[Ошибка] ${spawnName}: ${err.message}`);
            errors++;
        }

        if (i < spawnNames.length - 1) {
            await sleep(DELAY_MS);
        }
    }

    console.log("");
    console.log(`Готово. Скачано: ${downloaded}, пропущено: ${skipped}, ошибок: ${errors}`);

    // Hires CDN files (~2MB 2560p) kill CEF; always shrink after download.
    if (fs.existsSync(RESIZE_SCRIPT)) {
        console.log("Сжимаю ассеты до 512px...");
        const resize = spawnSync(
            "powershell",
            ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", RESIZE_SCRIPT],
            { stdio: "inherit" }
        );
        if (resize.status !== 0) {
            console.warn("resize-roulette-assets.ps1 завершился с ошибкой — проверьте вручную");
        }
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
