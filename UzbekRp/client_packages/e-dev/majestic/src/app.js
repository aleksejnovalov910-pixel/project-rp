const convecotrs = {
    PxToVW(px) {
        return (px / window.innerWidth) * 100;
    },
    PxToVH(px) {
        return (px / window.innerHeight) * 100;
    }
}

Vue.filter('formatThousands', (x) => { return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") })

Number.prototype.formatZero = function() {
    return this > 9 ? this : '0' + this;
}