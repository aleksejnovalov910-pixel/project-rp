function lifeHudErrorText(error) {
    if (error == null) return "Ошибка";
    if (typeof error === "string") return error;
    return error.message || String(error);
}

function lifeHudNotify(type, text) {
    if (typeof window.serverAPI !== "undefined") {
        if (type === "success" && typeof window.serverAPI.notifySuccess === "function") {
            window.serverAPI.notifySuccess(text);
            return;
        }
        if (typeof window.serverAPI.notifyError === "function") {
            window.serverAPI.notifyError(text);
            return;
        }
    }
    if (typeof UI_notify_send === "function") {
        UI_notify_send(type, text);
    }
}

function lifeHudBridgeOk(result) {
    if (typeof window.lifeHudNormalizeBridgeResult === "function") {
        return window.lifeHudNormalizeBridgeResult(result);
    }
    if (result === "ok") return "ok";
    if (result && typeof result === "object" && result.data === "ok") return "ok";
    return result;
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

const organizationMenu = new MenuManager("organization", {
    data: {
        loaded: false,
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
            try {
                const result = lifeHudBridgeOk(await factionMenuServerCall("server_faction_manage_notify", text));
                if (result === "ok") {
                    this.notify.text = text;
                    this.form.notifySetResponse = "Оповещение установлено.";
                    this.form.notifySetHasError = false;
                } else {
                    this.form.notifySetResponse = String(result || "Ошибка");
                    this.form.notifySetHasError = true;
                    lifeHudNotify('error', result);
                }
            } catch (e) {
                this.form.notifySetResponse = lifeHudErrorText(e);
                this.form.notifySetHasError = true;
                lifeHudNotify('error', e);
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
            if (!String(title || '').trim() || !String(text || '').trim()) {
                lifeHudNotify('error', 'Заполните заголовок и текст');
                return;
            }
            try {
                const result = lifeHudBridgeOk(await factionMenuServerCall("server_faction_manage_new_news", [title, text]));
                if (result === "ok") {
                    this.form.newsAddResponse = "Новость создана.";
                    this.form.newsAddHasError = false;
                    this.form.newsTitle = "";
                    this.form.newsText = "";
                    lifeHudNotify('success', 'Новость создана');
                } else {
                    this.form.newsAddResponse = String(result || "Ошибка");
                    this.form.newsAddHasError = true;
                    lifeHudNotify('error', result);
                }
            } catch (e) {
                this.form.newsAddResponse = lifeHudErrorText(e);
                this.form.newsAddHasError = true;
                lifeHudNotify('error', e);
            }
        },
        changeRank: async function(member, mode) {
            if (window.mp && window.mp.localTestBrowser) {
                return;
            }
            try {
                const result = await factionMenuServerCall("server_faction_manage_members_rank", {
                    uuid: member.uuid,
                    name: member.name.replace(/ /g, "_"),
                    rankN: member.rankN,
                    mode: mode
                });
                const rankResult = String(result || "");
                if (!rankResult || rankResult.indexOf('Ошибка') === 0 || rankResult.indexOf('Участник') === 0 || rankResult.indexOf('Нельзя') === 0 || rankResult.indexOf('Не удалось') === 0) {
                    lifeHudNotify('error', result || 'Не удалось изменить ранг');
                    return;
                }
            } catch (e) {
                lifeHudNotify('error', e);
            }
        },
        changeWarehouseCloseStatus: async function(status) {
            if (window.mp && window.mp.localTestBrowser) {
                this.warehouseCloseStatus = status;
                return;
            }
            try {
                const result = lifeHudBridgeOk(await factionMenuServerCall("server_faction_manage_warehouse_closeStatus", status));
                if (result === "ok") {
                    this.warehouseCloseStatus = status;
                    lifeHudNotify('success', status ? 'Склад закрыт' : 'Склад открыт');
                } else {
                    lifeHudNotify('error', result);
                }
            } catch (e) {
                lifeHudNotify('error', e);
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
                    lifeHudNotify('error', error);
                    return;
                }
            } catch (e) {
                lifeHudNotify('error', lifeHudErrorText(e));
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
                this.applyRankEditLocally();
                return;
            }
            try {
                const result = lifeHudBridgeOk(await factionMenuServerCall("server_faction_manage_rank_setPermission", [
                    this.rankEdit.index,
                    this.rankEdit.rank,
                    this.rankEdit.permissions
                ]));
                if (result && result !== "ok") {
                    lifeHudNotify('error', result);
                    return;
                }
                this.applyRankEditLocally();
                lifeHudNotify('success', 'Сохранено');
            } catch (e) {
                lifeHudNotify('error', lifeHudErrorText(e));
            }
        },
        applyRankEditLocally() {
            const rankIndex = this.rankEdit.index;
            const newName = String(this.rankEdit.rank || "");
            this.$set(this.rankNameList, rankIndex, newName);
            this.rankPermissions[rankIndex] = this.rankEdit.permissions.slice();
            this.members.forEach((member) => {
                if (member.rankN === rankIndex) {
                    member.rank = newName;
                }
            });
            this.vehList.forEach((veh) => {
                if (Number(veh.rank) === rankIndex + 1) {
                    veh.rankName = newName;
                }
            });
            this.settingTab = 0;
        },
        async findCar(veh) {
            if (window.mp && window.mp.localTestBrowser) {
                console.log("[OrgMenu demo] waypoint", veh.number);
                return;
            }
            mp.trigger("client.org.main.vehicleGps", veh.number || "");
        },
        async setFactionVehRant(veh, vehIndex, delta) {
            if (window.mp && window.mp.localTestBrowser) {
                veh.rank += delta;
                veh.rank = Math.max(1, Math.min(veh.rank, this.rankNameList.length));
                veh.rankName = this.rankNameList[veh.rank - 1];
                return;
            }
            try {
                const rankName = await factionMenuServerCall("server_faction_manage_vehicle_setRank", [veh.id, veh.rank + delta]);
                veh.rank += delta;
                veh.rankName = rankName;
            } catch (e) {
                lifeHudNotify("error", e);
            }
        },
        async factionVehRespawn(veh) {
            if (window.mp && window.mp.localTestBrowser) {
                console.log("[FracMenu demo] respawn", veh.id);
                return;
            }
            try {
                await factionMenuServerCall("server_faction_manage_vehicle_spawn", veh.id);
                lifeHudNotify("success", "Готово");
            } catch (e) {
                lifeHudNotify("error", e);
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
                const ok = await factionMenuServerCall("server_faction_acr_accept", id);
                if (ok) {
                    this.acrList = this.acrList.filter((a) => a.id !== id);
                }
            } catch (e) {
                lifeHudNotify("error", e);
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
                await factionMenuServerCall("server_faction_acr_cancel", id);
                this.acrList = this.acrList.filter((a) => a.id !== id);
            } catch (e) {
                lifeHudNotify("error", e);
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
                await factionMenuServerCall("server_faction_manage_editOrCreateWeaponSet", {
                    id: this.weaponSetForm.id,
                    name: this.weaponSetForm.name,
                    rank: this.weaponSetForm.rank,
                    timeout: this.weaponSetForm.timeout,
                    weapon: this.weaponSetForm.weaponList
                        .filter((w) => w.enable || w.currentAmmo >= 0)
                        .map((w) => ({ hash: w.hash, enable: w.enable, ammo: w.currentAmmo }))
                });
                this.settingTab = 0;
                lifeHudNotify("success", "Готово");
            } catch (e) {
                lifeHudNotify("error", e);
            }
        },
        async deleteWeaponSet(index) {
            if (window.mp && window.mp.localTestBrowser) {
                this.weaponSetList.splice(index, 1);
                return;
            }
            try {
                await factionMenuServerCall("server_faction_manage_deleteWeaponSet", index);
                this.weaponSetList.splice(index, 1);
            } catch (e) {
                lifeHudNotify("error", e);
            }
        },
        async setWeaponListEnable(enable) {
            if (window.mp && window.mp.localTestBrowser) {
                this.weaponSetEnable = enable;
                return;
            }
            try {
                await factionMenuServerCall("server_faction_manage_weaponSetEnable", enable);
                this.weaponSetEnable = enable;
            } catch (e) {
                lifeHudNotify("error", e);
            }
        }
    },
    load(data) {
        const pad = (n) => (n < 10 ? "0" + n : "" + n);
        const keepView = this.loaded;
        const membersScrollTop = keepView && this.$refs.membersScroll
            ? this.$refs.membersScroll.scrollTop
            : 0;

        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('lifehud.setTableOrgMode', true);
        }

        data = data || {};
        this.permissions = Object.assign({
            isLeader: false,
            changeRank: false,
            unInvite: false,
            canEditSubdivision: false,
            manageWarehouse: false,
            tableWall: false
        }, data.permissions || {});
        this.news = Array.isArray(data.news) ? data.news : [];
        this.notify = data.notify || { text: "", leader: "" };
        this.vehList = Array.isArray(data.vehList) ? data.vehList : [];
        this.warehouseCloseStatus = !!data.warehouseCloseStatus;
        this.bank = Number(data.bank) || 0;
        this.rankPermissions = Array.isArray(data.rankPermissions) ? data.rankPermissions : [];
        this.rankAllPermissions = Array.isArray(data.rankAllPermissions) ? data.rankAllPermissions : [];
        this.rankNameList = Array.isArray(data.rankNameList) ? data.rankNameList : [];

        this.members = (Array.isArray(data.members) ? data.members : [])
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

        this.weaponSetList = data.weaponSetList || [];
        this.weaponForSetList = data.weaponForSetList || [];
        this.weaponSetEnable = !!data.weaponSetEnable;
        if (!keepView) {
            this.tab = 0;
        }
        this.loaded = true;
        if (keepView) {
            this.$nextTick(() => {
                if (this.$refs.membersScroll) {
                    this.$refs.membersScroll.scrollTop = membersScrollTop;
                }
            });
        }
    },
    close() {
        if (typeof window.lifeHudCloseEmbeddedMenus === "function") {
            window.lifeHudCloseEmbeddedMenus();
        }
    },
    mounted() {}
});

window.organizationMenu = organizationMenu;
