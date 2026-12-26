function lifeHudErrorText(error) {
    if (error == null) return "Ошибка";
    if (typeof error === "string") return error;
    return error.message || String(error);
}

async function factionMenuServerCall(event, args) {
    const bridge = typeof window.__lifeHudBridgeCall === "function"
        ? window.__lifeHudBridgeCall
        : (typeof window.lifeHudServerCall === "function" ? window.lifeHudServerCall : null);
    if (bridge) {
        return await bridge(event, args);
    }
    if (typeof serverAPI !== "undefined" && typeof serverAPI.getAsync === "function") {
        return await serverAPI.getAsync(event, args);
    }
    throw new Error("Клиент не готов");
}

const factionMenu = new MenuManager("faction", {
    data: {
        tab: 0,
        permissions: { isLeader: false, changeRank: false, setVehicleRank: false, unInvite: false, canEditSubdivision: false },
        subdivisionModal: { open: false, member: null, text: "" },
        news: [],
        notifies: [],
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
                result = await factionMenuServerCall("server_faction_manage_notify", text);
            } catch (e) {
                result = lifeHudErrorText(e);
            }
            if (result === "ok") {
                const author = this.notify.leader || "Лидер";
                this.notifies.unshift({
                    index: (this.notifies[0] && this.notifies[0].index ? this.notifies[0].index + 1 : 1),
                    text: text,
                    author: author,
                    date: new Date().toLocaleString("ru-RU"),
                    canDelete: !!this.permissions.isLeader
                });
                this.notify.text = text;
                this.notify.leader = author;
                this.form.notifyText = "";
                this.form.notifySetResponse = "Оповещение установлено.";
                this.form.notifySetHasError = false;
            } else {
                this.form.notifySetResponse = result;
                this.form.notifySetHasError = true;
                serverAPI.notifyError(result);
            }
        },
        deleteNotify: async function(n) {
            if (window.mp && window.mp.localTestBrowser) {
                this.notifies = this.notifies.filter((x) => x !== n);
                if (this.notifies.length) {
                    this.notify.text = this.notifies[0].text;
                    this.notify.leader = this.notifies[0].author;
                } else {
                    this.notify.text = "";
                    this.notify.leader = "";
                }
                return;
            }
            if (!n || !n.index) {
                return;
            }
            try {
                const result = await factionMenuServerCall("server_faction_manage_delete_notify", n.index);
                if (result && result !== "ok") {
                    serverAPI.notifyError(result);
                    return;
                }
                this.notifies = this.notifies.filter((x) => x !== n);
                if (this.notifies.length) {
                    this.notify.text = this.notifies[0].text;
                    this.notify.leader = this.notifies[0].author;
                } else {
                    this.notify.text = "";
                    this.notify.leader = "";
                }
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
            }
        },
        deleteNews: async function(n) {
            if (window.mp && window.mp.localTestBrowser) {
                this.news = this.news.filter((x) => x !== n);
                return;
            }
            if (!n || !n.page) {
                return;
            }
            try {
                const result = await factionMenuServerCall("server_faction_manage_delete_news", n.page);
                if (result && result !== "ok") {
                    serverAPI.notifyError(result);
                    return;
                }
                this.news = this.news.filter((x) => x !== n);
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
            }
        },
        createNews: async function(title, text) {
            title = String(title || "").trim();
            text = String(text || "").trim();
            if (!title || !text) {
                this.form.newsAddResponse = "Заполните заголовок и текст.";
                this.form.newsAddHasError = true;
                return;
            }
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
                result = await factionMenuServerCall("server_faction_manage_new_news", [title, text]);
            } catch (e) {
                result = lifeHudErrorText(e);
            }
            if (result === "ok") {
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
        openSubdivision(member) {
            if (!this.permissions.canEditSubdivision) return;
            this.subdivisionModal.member = member;
            this.subdivisionModal.text = member.subdivision || "";
            this.subdivisionModal.open = true;
        },
        cancelSubdivision() {
            this.subdivisionModal.open = false;
            this.subdivisionModal.member = null;
            this.subdivisionModal.text = "";
        },
        async saveSubdivision() {
            const member = this.subdivisionModal.member;
            if (!member) return;
            const text = String(this.subdivisionModal.text || "").trim();
            if (window.mp && window.mp.localTestBrowser) {
                member.subdivision = text;
                this.cancelSubdivision();
                return;
            }
            let uuid = Number(member.uuid) || 0;
            if (uuid <= 0 && member.name) {
                const match = this.members.find((m) => m.name === member.name && Number(m.uuid) > 0);
                if (match) uuid = Number(match.uuid);
            }
            if (uuid <= 0) {
                serverAPI.notifyError("Участник не найден");
                return;
            }
            try {
                const result = await factionMenuServerCall("server_faction_manage_member_subdivision", [uuid, text]);
                if (result && result !== "ok") {
                    serverAPI.notifyError(result);
                    return;
                }
                member.subdivision = text;
                this.cancelSubdivision();
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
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
                const newRankName = await factionMenuServerCall("server_faction_manage_members_rank", {
                    uuid: member.uuid,
                    name: member.name.replace(/ /g, "_"),
                    rankN: member.rankN,
                    mode: mode
                });
                const rankText = String(newRankName || "");
                if (!rankText || rankText === "ok" || rankText.indexOf("Нельзя") === 0 || rankText.indexOf("Ошибка") === 0 || rankText.indexOf("Участник") === 0 || rankText.indexOf("Не удалось") === 0) {
                    serverAPI.notifyError(rankText || "Не удалось изменить ранг");
                    return;
                }
                member.rank = newRankName;
                if (mode === "+") {
                    member.rankN++;
                } else {
                    member.rankN--;
                }
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
            }
        },
        changeWarehouseCloseStatus: async function(status) {
            if (window.mp && window.mp.localTestBrowser) {
                this.warehouseCloseStatus = status;
                return;
            }
            let result = "";
            try {
                result = await factionMenuServerCall("server_faction_manage_warehouse_closeStatus", status);
            } catch (e) {
                serverAPI.errorNotify(lifeHudErrorText(e));
            }
            if (result === "ok") {
                this.warehouseCloseStatus = status;
            } else if (result) {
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
            try {
                const result = await factionMenuServerCall("server_faction_manage_members_unInvite", member.uuid > 0 ? member.uuid : member.name.replace(/ /g, "_"));
                const error = result && result.error;
                if (error) {
                    serverAPI.notifyError(error);
                    return;
                }
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
            }
        },
        startRankEdit(index) {
            this.rankEdit.rank = this.rankNameList[index];
            this.rankEdit.index = index;
            this.rankEdit.permissions = this.rankPermissions[index] == null ? [] : this.rankPermissions[index].slice();
            this.settingTab = 1;
        },
        toggleRankPerm(code) {
            const i = this.rankEdit.permissions.indexOf(code);
            if (i === -1) this.rankEdit.permissions.push(code);
            else this.rankEdit.permissions.splice(i, 1);
        },
        async saveRankSetting() {
            if (window.mp && window.mp.localTestBrowser) {
                this.applyRankEditLocally();
                return;
            }
            try {
                const result = await factionMenuServerCall("server_faction_manage_rank_setPermission", [
                    this.rankEdit.index,
                    this.rankEdit.rank,
                    this.rankEdit.permissions
                ]);
                if (result && result !== "ok") {
                    serverAPI.notifyError(result);
                    return;
                }
                this.applyRankEditLocally();
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
            }
        },
        applyRankEditLocally() {
            const rankIndex = this.rankEdit.index;
            const rankId = rankIndex + 1;
            const newName = String(this.rankEdit.rank || "");
            this.$set(this.rankNameList, rankIndex, newName);
            this.rankPermissions[rankIndex] = this.rankEdit.permissions.slice();
            this.members.forEach((member) => {
                if (member.rankN === rankId) {
                    member.rank = newName;
                }
            });
            this.vehList.forEach((veh) => {
                if (Number(veh.rank) === rankId) {
                    veh.rankName = newName;
                }
            });
            this.settingTab = 0;
        },
        async findCar(veh) {
            if (window.mp && window.mp.localTestBrowser) {
                console.log("[FracMenu demo] waypoint", veh.number);
                return;
            }
            mp.trigger("client.frac.main.vehicleGps", veh.number || "");
        },
        async setFactionVehRant(veh, vehIndex, delta) {
            const nextRank = Math.max(1, Math.min((veh.rank || 1) + delta, this.rankNameList.length || 99));
            if (nextRank === veh.rank) return;
            if (window.mp && window.mp.localTestBrowser) {
                veh.rank = nextRank;
                veh.rankName = this.rankNameList[veh.rank - 1];
                return;
            }
            try {
                const rankName = await serverAPI.getAsync("server_faction_manage_vehicle_setRank", [veh.number, nextRank]);
                veh.rank = nextRank;
                veh.rankName = rankName;
            } catch (e) {
                serverAPI.notifyError(lifeHudErrorText(e));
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
                        .filter((w) => w.enable || Number(w.currentAmmo) > 0)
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
                await factionMenuServerCall("server_faction_manage_editOrCreateWeaponSet", {
                    id: this.weaponSetForm.id,
                    name: this.weaponSetForm.name,
                    rank: this.weaponSetForm.rank,
                    timeout: this.weaponSetForm.timeout,
                    weapon: this.weaponSetForm.weaponList
                        .filter((w) => w.enable || Number(w.currentAmmo) > 0)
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
                await factionMenuServerCall("server_faction_manage_deleteWeaponSet", index);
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
                await factionMenuServerCall("server_faction_manage_weaponSetEnable", enable);
            } catch (e) {
                serverAPI.notifyError(e);
            }
        }
    },
    load(data) {
        const pad = (n) => (n < 10 ? "0" + n : "" + n);
        const keepView = this.loaded;

        this.permissions = data.permissions;
        this.news = data.news;
        this.notifies = data.notifies || [];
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
                const rankN = Number(row[2]);
                const rank = row[4] || this.rankNameList.find((_, i) => i === rankN) || this.rankNameList[Math.max(0, rankN - 1)] || ("Ранг " + rankN);
                return {
                    name: String(row[0]).replace(/_/g, " "),
                    isOnline: row[1],
                    rank,
                    rankN,
                    uuid: row[5] != null ? row[5] : -1,
                    subdivision: row[6] || "",
                    lastActive: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
                };
            })
            .sort((a, b) => b.rankN - a.rankN);

        if (!keepView) this.settingTab = 0;
        this.membersCount = this.members.length;
        this.membersOnline = this.members.filter((m) => m.isOnline).length;
        if (!keepView) this.membersSearch = "";
        this.form.notifyText = this.notify.text;

        this.acrList = (data.acrList || []).map((row) => ({
            id: row[0],
            name: row[1],
            desc: row[2],
            creator: row[3],
            date: row[4]
        }));

        this.weaponSetList = data.weaponSetList;
        this.weaponForSetList = data.weaponForSetList;
        this.weaponSetEnable = data.weaponSetEnable;
        if (!keepView) {
            this.tab = 0;
            this.cancelSubdivision();
        }
    },
    close() {
        if (typeof window.lifeHudCloseEmbeddedMenus === "function") {
            window.lifeHudCloseEmbeddedMenus();
        }
    },
    mounted() {}
});

window.factionMenu = factionMenu;
