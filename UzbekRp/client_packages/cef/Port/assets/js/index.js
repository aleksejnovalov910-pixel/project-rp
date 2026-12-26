const keys = [
    { name: "H", keyCode: 72 },
    { name: "X", keyCode: 88 },
    { name: "Z", keyCode: 90 },
    { name: "Q", keyCode: 81 },
    { name: "E", keyCode: 69 },
    { name: "S", keyCode: 83 },
    { name: "F", keyCode: 70 },
    { name: "G", keyCode: 71 },
]

var app = new Vue({
    el: '#app',
    data: {
        opened: false,
        key: 0,

        smallBlockPosition: -1,
        widthBigBlock: 79.2,
        direction: 1,
    },
    mounted() {
        setInterval(() => {
            if (this.smallBlockPosition >= 70) {
                this.direction = -10; // Изменение направления на влево
            } else if (this.smallBlockPosition <= 0) {
                this.direction = 10; // Изменение направления на вправо
            }
            this.smallBlockPosition += this.direction; // Перемещение блока
        }, 100);
    },
    methods: {
        init() {
            this.opened = true;
            this.key = Math.floor(Math.random() * keys.length);
        },

        keyUp(event) {
            if (!this.opened) return;

            var keyData = keys[this.key];
            if (keyData === undefined) return;

            if (event.keyCode === keyData.keyCode) {
                if (this.smallBlockPosition >= 10 && this.smallBlockPosition <= 42) {
                    this.opened = false;
                    // alert('suc')
                    mp.trigger("client.portmenu.end");
                    mp.trigger("client.portmenu.yes");

                    stop;
                }
                else{
                    this.opened = false;
                    // alert('err')
                    mp.trigger("client.portmenu.no");

                    stop;
                }
            }
        }
    }
});
document.addEventListener("keyup", app.keyUp);