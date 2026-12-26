const driverSchoolTestMenu = new MenuManager('driverSchool_test', {
    data: {
        data: [],
        ans: [],
        allAnsGet: false,
    },
    methods: {
        selectAns(index, value) {
            Vue.set(this.ans, index, value);
            this.allAnsGet = this.ans.filter((a) => a !== '').length >= this.data.length;
        },
        endTest() {
            if (!this.allAnsGet) return;
            if (typeof mp !== 'undefined' && mp.trigger) {
                mp.trigger('client.lifehud.driverSchool.endTest', JSON.stringify(this.ans));
            } else if (typeof rpc !== 'undefined' && rpc.triggerServer) {
                rpc.triggerServer('server_driverSchool_endTest', this.ans);
            }
            this.currentMenu.close();
        },
    },
    load(payload) {
        this.data = Array.isArray(payload) ? payload : [];
        this.ans = new Array(this.data.length).fill('');
        this.allAnsGet = false;
    },
    close() {},
    mounted() {},
});
