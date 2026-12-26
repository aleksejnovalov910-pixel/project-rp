const SPACE_KEY_CODE = 32;

// Скорость падения белого круга
const FALL_SPEED = 0.45;

// Насколько точно нужно попасть в зелёный круг
const HIT_DISTANCE = 7;

var app = new Vue({
    el: "#app",

    data: {
        opened: true,

        // Позиция зелёного круга
        targetY: 55,

        // Позиция белого круга
        whiteY: -15,

        // requestAnimationFrame
        animation: null,

        // Чтобы нельзя было несколько раз нажать
        finished: false,
    },

    mounted() {
        this.init();
    },

    methods: {
        init() {
            this.opened = true;
            this.finished = false;

            // Белый круг стартует сверху
            this.whiteY = -15;

            // Зелёный круг можно оставить по центру
            // или сделать рандомную позицию
            this.targetY = 55;

            if (this.animation !== null) {
                cancelAnimationFrame(this.animation);
                this.animation = null;
            }

            this.startMove();
        },

        startMove() {
            const move = () => {
                if (!this.opened || this.finished) return;

                this.whiteY += FALL_SPEED;

                // Если белый круг упал ниже зоны — провал
                if (this.whiteY > 115) {
                    this.end(false);
                    return;
                }

                this.animation = requestAnimationFrame(move);
            };

            this.animation = requestAnimationFrame(move);
        },

        keyDown(event) {
            if (!this.opened || this.finished) return;

            if (event.keyCode !== SPACE_KEY_CODE) return;

            // Защита от зажатого пробела
            if (event.repeat) return;

            const distance = Math.abs(this.whiteY - this.targetY);

            if (distance <= HIT_DISTANCE) {
                this.end(true);
            } else {
                this.end(false);
            }
        },

        end(success) {
            if (this.finished) return;

            this.finished = true;
            this.opened = false;

            if (this.animation !== null) {
                cancelAnimationFrame(this.animation);
                this.animation = null;
            }

            if (typeof mp !== "undefined") {
                mp.trigger("circleMinigame.end", success);
            } else {
                console.log("circleMinigame.end:", success);
            }
        }
    }
});

document.addEventListener("keydown", app.keyDown);