function pmBlockFormatText(adminTag, adminName, message) {
    var tag = adminTag ? "[" + adminTag + "] " : "";
    var name = adminName || "Administrator";
    var body = message || "";
    return (
        '<span class="pm_block-admin">' +
        tag +
        name +
        ":</span> " +
        body
    );
}

var pmBlockApp = new Vue({
    el: "#pm_blockApp",
    data: {
        visible: false,
        adminTag: "A",
        adminName: "",
        message: "",
    },
    computed: {
        formattedText: function () {
            return pmBlockFormatText(this.adminTag, this.adminName, this.message);
        },
    },
    methods: {},
});

function UI_pmBlock_show(data) {
    if (typeof data === "string") {
        try {
            data = JSON.parse(data);
        } catch (e) {
            data = { message: data };
        }
    }
    data = data || {};
    if (data.adminTag !== undefined) pmBlockApp.adminTag = data.adminTag;
    if (data.adminName !== undefined) pmBlockApp.adminName = data.adminName;
    if (data.message !== undefined) pmBlockApp.message = data.message;
    pmBlockApp.visible = true;
}

function UI_pmBlock_hide() {
    pmBlockApp.visible = false;
}

function UI_pmBlock_acknowledged() {}

if (typeof window.mp === "undefined") {
    window.mp = { trigger: function () {} };
}
