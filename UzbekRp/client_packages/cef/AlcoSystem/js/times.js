(function bootAlcoVue() {
    if (typeof Vue === "undefined") {
        setTimeout(bootAlcoVue, 30);
        return;
    }
    window.__alcoVue = new Vue({
        el: "#app",
        data: {
            activeEffects: {}
        },
        methods: {
            updateEffect(name, time) {
                if (time <= 0) {
                    this.$delete(this.activeEffects, name);
                    return;
                }
                this.$set(this.activeEffects, name, { time });
            },
            removeEffect(name) {
                this.$delete(this.activeEffects, name);
            }
        }
    });
})();