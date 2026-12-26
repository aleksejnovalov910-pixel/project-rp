function factionNewsRemote(event, ...args) {
    if (window.mp && typeof window.mp.trigger === "function") {
        window.mp.trigger("lifehud.serverRemote", event, ...args);
        return Promise.resolve("ok");
    }
    return serverAPI.getAsync(event, args.length <= 1 ? args[0] : args);
}

const factionNewsEndMenu = new MenuManager("faction_news_edit", {
    data: {
        tab: 0,
        selectedEditAd: null,
        selectedRemoveAd: null,
        adList: [],
        smsList: [],
        activityFund: 0,
        form: {
            adNewText: "",
            editAdError: "",
            fundCheckId: "",
            fundCheckDesc: "",
            fundCheckSum: 0
        },
        newsForm: ""
    },
    methods: {
        async startAdEdit(ad) {
            if (this.selectedEditAd || this.selectedRemoveAd || ad.status) return;
            await factionNewsRemote("server_faction_news_ad_startEdit", ad.uid);
            this.form.adNewText = "";
            this.form.editAdError = "";
            this.selectedEditAd = ad;
        },
        async confirmEdit(ad, text) {
            text = String(text || "").trim();
            if (!text) {
                this.form.editAdError = "Введите исправленный текст";
                return;
            }
            await factionNewsRemote("server_faction_news_ad_doneEdit", ad.uid, text);
            this.selectedEditAd = null;
        },
        async cancelEdit(ad) {
            await factionNewsRemote("server_faction_news_ad_cancelEdit", ad.uid);
            this.selectedEditAd = null;
        },
        removeAd(ad) {
            if (!this.selectedEditAd && !this.selectedRemoveAd) this.selectedRemoveAd = ad;
        },
        async removeAdConfirm(ad) {
            await factionNewsRemote("server_faction_news_ad_remove", ad.uid);
            this.selectedRemoveAd = null;
        },
        addNewAd(ad) {
            if (!this.adList.some((x) => Number(x.uid) === Number(ad.uid))) this.adList.unshift(ad);
        },
        removeAdById(id) {
            this.adList = this.adList.filter((x) => Number(x.uid) !== Number(id));
        },
        updateAdStatus(data) {
            const ad = this.adList.find((x) => Number(x.uid) === Number(data.uid));
            if (ad) ad.status = !!data.status;
        },
        async sendNews() {
            const text = String(this.newsForm || "").trim();
            if (!text) return;
            await factionNewsRemote("server_faction_news_sendNews", text);
            this.newsForm = "";
        },
        async sendFundCheck() {
            const rawId = String(this.form.fundCheckId == null ? "" : this.form.fundCheckId).trim();
            const id = Number(rawId);
            const sum = Number(this.form.fundCheckSum);
            const desc = String(this.form.fundCheckDesc || "").trim();
            if (!rawId || !Number.isInteger(id) || id < 0 || !sum || !desc) return;
            await factionNewsRemote("server_faction_news_afundCheck", id, desc, sum);
            this.form.fundCheckId = "";
            this.form.fundCheckDesc = "";
            this.form.fundCheckSum = 0;
            serverAPI.notifySuccess("Запрос отправлен, деньги придут после подтверждения от директора");
        },
        async setMpBlip(sprite) {
            await factionNewsRemote("server_faction_news_setBlip", sprite);
        }
    },
    load(data) {
        this.adList = data.adList || [];
        this.smsList = data.smsList || [];
        this.activityFund = Number(data.activityFund) || 0;
        this.form.fundCheckId = "";
        this.form.fundCheckDesc = "";
        this.form.fundCheckSum = 0;
        this.selectedEditAd = null;
        this.selectedRemoveAd = null;
        this.tab = 0;
    },
    close() {},
    mounted() {}
});

window.factionNewsEndMenu = factionNewsEndMenu;
