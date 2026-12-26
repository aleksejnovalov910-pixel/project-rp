const driverSchoolTheoryConfirmMenu = new MenuManager('driverSchool_theoryConfirm', {
    data: {},
    methods: {
        confirm() {
            if (typeof mp !== 'undefined' && mp.trigger) {
                mp.trigger('client.lifehud.driverSchool.confirmTheory');
            } else if (typeof rpc !== 'undefined' && rpc.triggerServer) {
                rpc.triggerServer('server_driverSchool_confirmTheory');
            }
            this.currentMenu.close();
        },
    },
    load() {},
    close() {},
    mounted() {},
});
