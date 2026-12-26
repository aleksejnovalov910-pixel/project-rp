function lifeHudBridgeOk(result) {
    if (typeof window.lifeHudNormalizeBridgeResult === "function") {
        return window.lifeHudNormalizeBridgeResult(result);
    }
    if (result === "ok") return "ok";
    if (result && typeof result === "object" && result.data === "ok") return "ok";
    return result;
}

const factionMenu = new MenuManager("faction", {
    data: {
        tab: 0,
        permissions: { isLeader: false, changeRank: false, unInvite: false },
        news: [],
        notify: { text: "", leader: "" },
        members: [],
        membersCount: 0,
        membersOnline: 0,
        membersSearch: "",
        enableOnlineSort: false,
        vehList: [],
        rankPermissions: [],
        rankAllPermissions: [],
        rankNameList: [],
        bank: 0,
        warehouseCloseStatus: false,
        settingTab: 0,
        rankEdit: { rank: "", index: 0, permissions: [] },
        acrList: [],
        acrWait: false,
        weaponSetList: [],
        weaponForSetList: [],
        weaponSetEnable: false,
        weaponSetForm: { id: -1, name: "", rank: 1, timeout: 1, weaponList: [] },
        form: {
            notifyText: "",
            notifySetResponse: "",
            notifySetHasError: false,
            bankSum: 0,
            newsTitle: "",
            newsText: "",
            newsAddResponse: "",
            newsAddHasError: false
        }
    },
    computed: {
        membersList() {
            const list = this.members.filter((m) => {
                if (this.membersSearch.length < 1) {
                    return true;
                }
                return m.name.indexOf(this.membersSearch.replace("_", " ")) !== -1;
            });
            if (this.enableOnlineSort) {
                return list.sort((a, b) => (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0));
            }
            return list;
        }
    },
    methods: {
        setNotify: async function(text) {
            if (window.mp && window.mp.localTestBrowser) {
                this.notify.text = text;
                this.form.notifySetResponse = "Оповещение установлено.";
                this.form.notifySetHasError = false;
                return;
            }
            let result = "";
            try {
                result = await rpc.callServer("server_faction_manage_notify", text);
            } catch (e) {
                result = "Ошибка клиента.";
            }
            if (lifeHudBridgeOk(result) === "ok") {
                this.form.notifySetResponse = "Оповещение установлено.";
                this.form.notifySetHasError = false;
            } else {
                this.form.notifySetResponse = result;
                this.form.notifySetHasError = true;
                serverAPI.notifyError(result);
            }
        },
        createNews: async function(title, text) {
            if (window.mp && window.mp.localTestBrowser) {
                this.news.unshift({
                    title: title,
                    text: text,
                    date: new Date().toLocaleString("ru-RU")
                });
                this.form.newsTitle = "";
                this.form.newsText = "";
                return;
            }
            let result = "";
            try {
                result = await rpc.callServer("server_faction_manage_new_news", [title, text]);
            } catch (e) {
                result = "Ошибка клиента.";
            }
            if (lifeHudBridgeOk(result) === "ok") {
                this.form.newsAddResponse = "Новость создана.";
                this.form.newsAddHasError = false;
                this.form.newsTitle = "";
                this.form.newsText = "";
            } else {
                this.form.newsAddResponse = result;
                this.form.newsAddHasError = true;
                serverAPI.notifyError(result);
            }
        },
        changeRank: async function(member, mode) {
            if (window.mp && window.mp.localTestBrowser) {
                if (mode === "+") {
                    member.rankN = Math.min(member.rankN + 1, this.rankNameList.length);
                } else {
                    member.rankN = Math.max(member.rankN - 1, 1);
                }
                member.rank = this.rankNameList[member.rankN - 1];
                return;
            }
            try {
                const newRankName = await serverAPI.getAsync("server_faction_manage_members_rank", {
                    name: member.name.replace(" ", "_"),
                    mode: mode
                });
                member.rank = newRankName;
                if (mode === "+") {
                    member.rankN++;
                } else {
                    member.rankN--;
                }
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        changeWarehouseCloseStatus: async function(status) {
            if (window.mp && window.mp.localTestBrowser) {
                this.warehouseCloseStatus = status;
                return;
            }
            let result = "";
            try {
                result = await rpc.callServer("server_faction_manage_warehouse_closeStatus", status);
            } catch (e) {
                serverAPI.errorNotify(e);
            }
            if (lifeHudBridgeOk(result) === "ok") {
                this.warehouseCloseStatus = status;
            } else {
                serverAPI.errorNotify(result);
            }
        },
        unInvite: async function(member) {
            if (window.mp && window.mp.localTestBrowser) {
                this.members = this.members.filter((m) => m.name !== member.name);
                this.membersCount = this.members.length;
                this.membersOnline = this.members.filter((m) => m.isOnline).length;
                return;
            }
            const { error } = await rpc.callServer("server_faction_manage_members_unInvite", member.name.replace(" ", "_"));
            if (error !== 1) {
                this.members = this.members.filter((m) => m.name !== member.name);
            }
        },
        startRankEdit(index) {
            this.rankEdit.rank = this.rankNameList[index];
            this.rankEdit.index = index;
            this.rankEdit.permissions = this.rankPermissions[index] == null ? [] : this.rankPermissions[index].slice();
            this.settingTab = 1;
        },
        async saveRankSetting() {
            if (window.mp && window.mp.localTestBrowser) {
                this.rankNameList[this.rankEdit.index] = this.rankEdit.rank;
                this.rankPermissions[this.rankEdit.index] = this.rankEdit.permissions.slice();
                this.settingTab = 0;
                return;
            }
            try {
                await serverAPI.getAsync("server_faction_manage_rank_setPermission", [
                    this.rankEdit.index,
                    this.rankEdit.rank,
                    this.rankEdit.permissions
                ]);
                this.rankPermissions[this.rankEdit.index] = this.rankEdit.permissions;
                this.settingTab = 0;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async findCar(veh) {
            if (window.mp && window.mp.localTestBrowser) {
                console.log("[FracMenu demo] waypoint", veh.number);
                return;
            }
            mp.trigger("client.frac.main.vehicleGps", veh.number || "");
        },
        async setFactionVehRant(veh, vehIndex, delta) {
            if (window.mp && window.mp.localTestBrowser) {
                veh.rank += delta;
                veh.rank = Math.max(1, Math.min(veh.rank, this.rankNameList.length));
                veh.rankName = this.rankNameList[veh.rank - 1];
                return;
            }
            try {
                const rankName = await serverAPI.getAsync("server_faction_manage_vehicle_setRank", [veh.id, veh.rank + delta]);
                veh.rank += delta;
                veh.rankName = rankName;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async factionVehRespawn(veh) {
            if (window.mp && window.mp.localTestBrowser) {
                console.log("[FracMenu demo] respawn", veh.id);
                return;
            }
            try {
                await serverAPI.getAsync("server_faction_manage_vehicle_spawn", veh.id);
                serverAPI.notifySuccess("Готово");
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async acrAccept(id) {
            if (this.acrWait) {
                return;
            }
            this.acrWait = true;
            if (window.mp && window.mp.localTestBrowser) {
                this.acrList = this.acrList.filter((a) => a.id !== id);
                this.acrWait = false;
                return;
            }
            try {
                const ok = await serverAPI.getAsync("server_faction_acr_accept", id);
                if (ok) {
                    this.acrList = this.acrList.filter((a) => a.id !== id);
                }
            } catch (e) {
                serverAPI.notifyError(e);
            }
            this.acrWait = false;
        },
        async acrCancel(id) {
            if (this.acrWait) {
                return;
            }
            this.acrWait = true;
            if (window.mp && window.mp.localTestBrowser) {
                this.acrList = this.acrList.filter((a) => a.id !== id);
                this.acrWait = false;
                return;
            }
            try {
                await serverAPI.getAsync("server_faction_acr_cancel", id);
                this.acrList = this.acrList.filter((a) => a.id !== id);
            } catch (e) {
                serverAPI.notifyError(e);
            }
            this.acrWait = false;
        },
        startCreateNewWeaponSet() {
            this.weaponSetForm.id = -1;
            this.weaponSetForm.name = "";
            this.weaponSetForm.rank = 1;
            this.weaponSetForm.timeout = 10;
            this.weaponSetForm.weaponList = this.weaponForSetList.map((w) => ({
                name: w.name,
                hash: w.hash,
                ammoCount: w.ammoCount,
                enable: false,
                currentAmmo: 0
            }));
            this.settingTab = 2;
        },
        startEditWeaponSet(wSet, wSetIndex) {
            this.weaponSetForm.id = wSetIndex;
            this.weaponSetForm.name = wSet.name;
            this.weaponSetForm.rank = wSet.rank;
            this.weaponSetForm.timeout = wSet.timeout;
            this.weaponSetForm.weaponList = this.weaponForSetList.map((w) => {
                const found = wSet.weaponList.find((x) => x.hash === w.hash);
                return {
                    name: w.name,
                    hash: w.hash,
                    ammoCount: w.ammoCount,
                    enable: !!found && found.ammoCount >= 0,
                    currentAmmo: found ? Math.abs(found.ammoCount) : 0
                };
            });
            this.settingTab = 2;
        },
        async saveWeaponSet() {
            if (window.mp && window.mp.localTestBrowser) {
                const entry = {
                    name: this.weaponSetForm.name,
                    rank: parseInt(this.weaponSetForm.rank, 10) || 1,
                    timeout: parseInt(this.weaponSetForm.timeout, 10) || 10,
                    weaponList: this.weaponSetForm.weaponList
                        .filter((w) => w.enable || w.currentAmmo >= 0)
                        .map((w) => ({ hash: w.hash, ammoCount: w.currentAmmo }))
                };
                if (this.weaponSetForm.id >= 0) {
                    this.$set(this.weaponSetList, this.weaponSetForm.id, entry);
                } else {
                    this.weaponSetList.push(entry);
                }
                this.settingTab = 0;
                return;
            }
            try {
                await serverAPI.getAsync("server_faction_manage_editOrCreateWeaponSet", {
                    id: this.weaponSetForm.id,
                    name: this.weaponSetForm.name,
                    rank: this.weaponSetForm.rank,
                    timeout: this.weaponSetForm.timeout,
                    weapon: this.weaponSetForm.weaponList
                        .filter((w) => w.enable || w.currentAmmo >= 0)
                        .map((w) => ({ hash: w.hash, enable: w.enable, ammo: w.currentAmmo }))
                });
                this.settingTab = 0;
                serverAPI.notifySuccess("Готово");
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async deleteWeaponSet(index) {
            if (window.mp && window.mp.localTestBrowser) {
                this.weaponSetList.splice(index, 1);
                return;
            }
            try {
                await serverAPI.getAsync("server_faction_manage_deleteWeaponSet", index);
                this.weaponSetList.splice(index, 1);
            } catch (e) {
                serverAPI.notifyError(e);
            }
        },
        async setWeaponListEnable(enable) {
            if (window.mp && window.mp.localTestBrowser) {
                this.weaponSetEnable = enable;
                return;
            }
            try {
                await serverAPI.getAsync("server_faction_manage_weaponSetEnable", enable);
                this.weaponSetEnable = enable;
            } catch (e) {
                serverAPI.notifyError(e);
            }
        }
    },
    load(data) {
        const pad = (n) => (n < 10 ? "0" + n : "" + n);

        this.permissions = data.permissions;
        this.news = data.news;
        this.notify = data.notify;
        this.vehList = data.vehList;
        this.warehouseCloseStatus = data.warehouseCloseStatus;
        this.bank = data.bank;
        this.rankPermissions = data.rankPermissions;
        this.rankAllPermissions = data.rankAllPermissions;
        this.rankNameList = data.rankNameList;

        this.members = data.members
            .map((row) => {
                const date = new Date(row[3] * 1000);
                return {
                    name: row[0].replace("_", " "),
                    isOnline: row[1],
                    rank: this.rankNameList[row[2] - 1],
                    rankN: row[2],
                    lastActive: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
                };
            })
            .sort((a, b) => b.rankN - a.rankN);

        this.settingTab = 0;
        this.membersCount = this.members.length;
        this.membersOnline = this.members.filter((m) => m.isOnline).length;
        this.membersSearch = "";
        this.form.notifyText = this.notify.text;

        this.acrList = data.acrList.map((row) => ({
            id: row[0],
            name: row[1],
            desc: row[2],
            creator: row[3],
            date: row[4]
        }));

        this.weaponSetList = data.weaponSetList;
        this.weaponForSetList = data.weaponForSetList;
        this.weaponSetEnable = data.weaponSetEnable;
        this.tab = 0;
    },
    close() {
        if (window.parent !== window) {
            window.parent.postMessage({ source: "fracmenu", action: "closed" }, "*");
        }
    },
    mounted() {}
});
