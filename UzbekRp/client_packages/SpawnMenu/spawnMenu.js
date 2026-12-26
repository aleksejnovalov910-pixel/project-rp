const playerSpawnSelectMenu = new MenuManager("playerSpawnSelect", {
    data: {
        currentData: null,
        spawnData: [],
        lastCoords: [],
        waitCamera: false,
        waitRequest: false
    },
    methods: {
        async select(spawn) {
            if (this.waitRequest) return;
            this.currentData = spawn;

            if (spawn.coordsForShow.length === 4) {
                if (
                    this.lastCoords[0] === spawn.coordsForShow[0] &&
                    this.lastCoords[1] === spawn.coordsForShow[1] &&
                    this.lastCoords[2] === spawn.coordsForShow[2]
                ) {
                    this.currentData = spawn;
                    return;
                }

                this.waitCamera = true;

                this.lastCoords[0] = spawn.coordsForShow[0];
                this.lastCoords[1] = spawn.coordsForShow[1];
                this.lastCoords[2] = spawn.coordsForShow[2];

                mp.trigger(
                    "__client_spawnMenu_moveCameraTo",
                    spawn.coordsForShow[0],
                    spawn.coordsForShow[1],
                    spawn.coordsForShow[2],
                    spawn.spawnType === 'last'
                );
            }
        },

        async confirmSpawn() {
            if (this.waitRequest || !this.currentData) return;

            this.waitRequest = true;

            try {
                mp.trigger(
                    "__client_spawnMenu_confirm",
                    JSON.stringify({
                        spawnIndex: this.currentData.spawnIndex,
                        spawnSubIndex: this.currentData.spawnSubIndex,
                        needCameraIn: this.currentData.needCameraIn,
                        coordsForSpawn: this.currentData.coordsForSpawn
                    })
                );

                this.currentMenu.close();
            } catch (err) {
                if (typeof serverAPI !== "undefined" && serverAPI.notifyError) {
                    serverAPI.notifyError(`${err}`);
                }
            }

            this.waitRequest = false;
        }
    },

    load(rawData) {
        this.waitRequest = false;
        this.currentData = null;
        this.spawnData = [];
        this.lastCoords = [];

        const sanitizeCoords = (coords) => {
            if (!Array.isArray(coords) || coords.length < 3) return null;
            const x = Number(coords[0]);
            const y = Number(coords[1]);
            const z = Number(coords[2]);
            if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
            if (Math.abs(x) < 1 && Math.abs(y) < 1) return null;
            if (x < -4500 || x > 5500 || y < -5500 || y > 8500) return null;
            if (z < -200 || z > 2000) return null;
            const heading = coords.length > 3 && Number.isFinite(Number(coords[3])) ? Number(coords[3]) : 0;
            return [
                parseFloat(x.toFixed(3)),
                parseFloat(y.toFixed(3)),
                parseFloat(z.toFixed(3)),
                heading
            ];
        };

        let factionSubIndex = 0;

        for (const entry of JSON.parse(rawData)) {
            if (entry[1].indexOf("f%") !== -1) {
                const showCoords = sanitizeCoords(entry[2]);
                const spawnCoords = sanitizeCoords(entry[3]) || showCoords;
                if (!showCoords || !spawnCoords) continue;

                this.spawnData.push({
                    spawnIndex: entry[0],
                    spawnSubIndex: factionSubIndex,
                    spawnType: "faction",
                    spawnName: entry[1].replace("f%", ""),
                    coordsForShow: showCoords,
                    coordsForSpawn: spawnCoords,
                    needCameraIn: entry[4],
                    warning: true
                });
                factionSubIndex++;
                continue;
            }

            const names = {
                def: "АРЕНДА Т/С",
                last: "ПОСЛЕДНЕЕ МЕСТО",
                house: "ДОМ",
                apt: "КВАРТИРА",
                pfHouse: "ОСОБНЯК"
            };

            const showCoords = sanitizeCoords(entry[2]);
            const spawnCoords = sanitizeCoords(entry[3]) || showCoords;
            if (!showCoords || !spawnCoords) continue;

            this.spawnData.push({
                spawnIndex: entry[0],
                spawnSubIndex: 0,
                spawnType: entry[1],
                spawnName: names[entry[1]] || entry[1],
                coordsForShow: showCoords,
                coordsForSpawn: spawnCoords,
                needCameraIn: entry[4],
                warning: entry[1] !== "last"
            });
        }

        this.currentData = null;
    },

    close() {}
});

window.playerSpawnSelectMenu = playerSpawnSelectMenu;

async function openSpawnMenuPreview() {
    await playerSpawnSelectMenu.vue.load(SPAWN_MENU_MOCK_DATA);
}

if (typeof mp !== "undefined" && mp.localTestBrowser) {
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", openSpawnMenuPreview);
    } else {
        openSpawnMenuPreview();
    }
}
