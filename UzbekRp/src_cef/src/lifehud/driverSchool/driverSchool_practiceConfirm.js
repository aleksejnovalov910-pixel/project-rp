let driverSchoolPracticeCancelSent = false;

function driverSchoolSendPracticeCancel() {
    if (driverSchoolPracticeCancelSent) return;
    driverSchoolPracticeCancelSent = true;
    if (typeof mp !== 'undefined' && mp.trigger) {
        mp.trigger('client.lifehud.driverSchool.cancelPractice');
    } else if (typeof rpc !== 'undefined' && rpc.triggerServer) {
        rpc.triggerServer('server_driverSchool_cancelPractice');
    }
}

const driverSchoolPracticeConfirmMenu = new MenuManager('driverSchool_practiceConfirm', {
    data: {},
    methods: {
        confirm() {
            driverSchoolPracticeCancelSent = true;
            if (typeof mp !== 'undefined' && mp.trigger) {
                mp.trigger('client.lifehud.driverSchool.confirmPractice');
            } else if (typeof rpc !== 'undefined' && rpc.triggerServer) {
                rpc.triggerServer('server_driverSchool_confirmPractice');
            }
            this.currentMenu.close();
        },
        cancel() {
            driverSchoolSendPracticeCancel();
            this.currentMenu.close();
        },
    },
    load() {
        driverSchoolPracticeCancelSent = false;
    },
    close() {
        if (!driverSchoolPracticeCancelSent) {
            driverSchoolSendPracticeCancel();
        }
        driverSchoolPracticeCancelSent = false;
    },
    mounted() {},
});
