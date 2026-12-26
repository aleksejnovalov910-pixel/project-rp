var Demorgan = new Vue({
    el: "#Demorgan",
    data: {
        Opened: false,

		demorganadmin: "UzbekRP Admin",
		demorgantime: "30",
		demorganreason: "ДМ",
    },
    methods: {
        Open() {
            this.Opened = true;
        },
        Close() {
            this.Opened = false;
        },
    }
});