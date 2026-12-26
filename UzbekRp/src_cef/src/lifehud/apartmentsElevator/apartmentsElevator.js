const apartmentsElevatorMenu = new MenuManager('apartmentsElevator', {
    data: {
        floorCount: 0,
        hasGarage: true,
        currentFloor: '01',
        currentPos: 1,
    },
    methods: {
        send(floor) {
            // ponytail: CEF mp.trigger drops bare negative ints; String() matches door menu.
            const target = Number(floor);
            if (!Number.isNaN(target) && target !== 0 && typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
                mp.trigger('__client_apartmentsElevator_floor', String(target));
            }
            this.currentMenu.close();
        },
        add(digit) {
            if (this.currentPos === 0) {
                this.currentFloor = String(digit) + this.currentFloor.charAt(1);
                this.currentPos = 1;
            } else if (this.currentPos === 1) {
                this.currentFloor = this.currentFloor.charAt(0) + String(digit);
                this.currentPos = 0;
            }
        },
    },
    load(a) {
        let data = a;
        if (typeof a === 'string') {
            try {
                data = JSON.parse(a);
            } catch (e) {
                data = {};
            }
        }
        data = data && typeof data === 'object' ? data : {};
        this.floorCount = data.floorCount != null ? parseInt(data.floorCount, 10) : 0;
        this.hasGarage = data.hasGarage !== false && data.hasGarage !== 0;
        const floor = parseInt(data.currentFloor, 10);
        this.currentFloor = !Number.isNaN(floor) && floor > 0
            ? String(floor).padStart(2, '0')
            : '01';
        this.currentPos = 1;
        const wrap = document.getElementById('apartmentsElevatorWrapper');
        if (wrap) {
            wrap.style.display = 'flex';
            wrap.style.pointerEvents = 'auto';
            wrap.classList.add('apartment-elevator-open');
            document.body.classList.add('lifehud-embedded-menu-front');
        }
    },
    close() {
        const wrap = document.getElementById('apartmentsElevatorWrapper');
        if (wrap) {
            wrap.style.display = 'none';
            wrap.style.pointerEvents = 'none';
            wrap.classList.remove('apartment-elevator-open');
        }
        if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
            mp.trigger('client_menuManager_taskClose', 'apartmentsElevator');
        }
    },
    mounted() {},
});

window.apartmentsElevatorMenu = apartmentsElevatorMenu;
