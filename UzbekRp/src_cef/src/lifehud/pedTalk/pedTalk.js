const TALK_STATUS = { STARTING: 0, TALKING: 1, WAITINGANS: 2 };

const pedTalkMenu = new MenuManager("pedTalk", {
    data: {
        talkData: null,
        currentTextIndex: 0,
        talkStatus: TALK_STATUS.STARTING,
        talkTimer: null,
        disableAnswer: false,
        openModal: false,
        promiseData: { resolve: null, reject: null },
        modalParams: [],
        currentAudio: null,
    },
    methods: {
        talk() {
            if (this.talkTimer != null) {
                clearTimeout(this.talkTimer);
                this.talkTimer = null;
            }
            if (this.talkStatus !== TALK_STATUS.TALKING) return;

            if (this.currentTextIndex >= this.talkData.text.length) {
                this.talkStatus = TALK_STATUS.WAITINGANS;
                this.currentTextIndex = this.talkData.text.length - 1;
                return;
            }

            const line = this.talkData.text[this.currentTextIndex].text;
            if (line === "__END_TEXT__") {
                if (this.talkData.text.length === 1) this.endTalk();
                else {
                    this.currentTextIndex--;
                    this.endTalk();
                }
                return;
            }

            const words = line.split(" ").length;
            let base = 0.5;
            let perWord = 0.4;
            if (words >= 2) {
                base = 1;
                perWord = 0.25;
            }
            if (words >= 20) {
                base = 6.5;
                perWord = 0.47;
            }
            if (words >= 30) {
                base = 7.5;
                perWord = 0.5;
            }

            const delay = 1000 * (base + words * perWord) * (this.talkData.text.length === 1 ? 0 : 1);
            this.talkTimer = setTimeout(() => {
                this.currentTextIndex++;
                this.talk();
            }, delay);
        },
        async sendAnswer(index) {
            if (this.disableAnswer) return;
            this.disableAnswer = true;

            const answer = this.talkData.answers[index];
            if (answer.type === "sound") {
                if (this.currentAudio) {
                    this.currentAudio.pause();
                    this.currentAudio = null;
                } else {
                    this.currentAudio = new Audio(answer.url);
                    this.currentAudio.volume = 0.8;
                    this.currentAudio.loop = false;
                    this.currentAudio.play();
                }
                this.disableAnswer = false;
                return;
            }

            let params = [];
            if (Array.isArray(answer.params) && answer.params.length > 0) {
                try {
                    params = await this.getParamsAsync(answer.params);
                    this.openModal = false;
                } catch (e) {
                    this.openModal = false;
                    this.disableAnswer = false;
                    return;
                }
            }

            let response;
            if (typeof rpc !== "undefined" && typeof rpc.callClient === "function") {
                response = await rpc.callClient("client.pedTalk.request", { index: index, params: params });
            } else if (typeof window.__pedTalkRequest === "function") {
                response = await window.__pedTalkRequest(index, params);
            } else {
                this.disableAnswer = false;
                return;
            }

            if (!response) {
                this.disableAnswer = false;
                return;
            }

            if (response.isEnd) {
                this.endTalk();
                return;
            }
            if (response.error) {
                this.disableAnswer = false;
                if (typeof rpc !== "undefined" && typeof rpc.triggerClient === "function") {
                    rpc.triggerClient("clientFunc_notifyError", response.errorText || "Ошибка");
                } else if (typeof UI_notify_send === "function") {
                    UI_notify_send("error", response.errorText || "Ошибка");
                }
                return;
            }
            if (response.talkData) {
                await this.load(response.talkData);
            } else {
                this.disableAnswer = false;
            }
        },
        endTalk() {
            this.currentMenu.close();
        },
        keyHandler(e) {
            if ((e.which === 27 || e.which === 32) && this.talkTimer !== null) {
                this.currentTextIndex++;
                this.talk();
            }
        },
        async getParamsAsync(names) {
            // playerTakeItemMenu layout via inventoryPopups; title "Количество" (not "Поднять")
            const isQty = Array.isArray(names) && names.length === 1 &&
                String(names[0] || '').toLowerCase().indexOf('количество') !== -1;
            if (isQty && window.lifeHudInvPopups && typeof window.lifeHudInvPopups.openQuantity === 'function') {
                return new Promise((resolve, reject) => {
                    window.lifeHudInvPopups.openQuantity({
                        title: 'Количество',
                        hint: 'Введите количество',
                        max: 100,
                        value: 1,
                        confirmText: 'Подтвердить',
                        onConfirm: (value) => resolve([String(value)]),
                        onCancel: () => reject(),
                    });
                });
            }
            return new Promise((resolve, reject) => {
                this.promiseData.resolve = resolve;
                this.promiseData.reject = reject;
                this.modalParams = names.map((name) => ({ name: name, value: name === 'Количество' ? '1' : '' }));
                this.openModal = true;
            });
        },
        resolveModal() {
            if (this.promiseData.resolve) {
                this.promiseData.resolve(this.modalParams.map((p) => p.value));
            }
        },
        rejectModal() {
            if (this.promiseData.reject) {
                this.promiseData.reject();
            }
        },
        setModalMax() {
            for (const p of this.modalParams) {
                if (String(p.name || '').toLowerCase().indexOf('количество') !== -1) p.value = '100';
            }
        },
    },
    load(data) {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio = null;
        }

        const copy = JSON.parse(JSON.stringify(data));
        copy.answers = (copy.answers || []).map((item) => {
            if (item && typeof item === "object" && !Array.isArray(item) && item.text) return item;
            if (!Array.isArray(item)) return item;
            if (item[0] === "action" && item.length === 3) {
                return { type: item[0], text: item[1], params: item[2] };
            }
            if (item[0] === "sound") {
                return { type: item[0], text: item[1], url: item[2] };
            }
            return { type: item[0], text: item[1] };
        });

        this.talkData = copy;
        this.currentTextIndex = 0;
        this.talkStatus = TALK_STATUS.TALKING;
        this.talk();
        this.disableAnswer = false;

        if (!this.loaded) {
            document.addEventListener("keyup", this.keyHandler);
        }
    },
    close() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio = null;
        }
        document.removeEventListener("keyup", this.keyHandler);
    },
});

window.pedTalkMenu = pedTalkMenu;
